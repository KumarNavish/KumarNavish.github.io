"""Encode a muted proof or deliver a desktop master and right-hand phone crop."""

from argparse import ArgumentParser
from pathlib import Path
from subprocess import run

from votes import FPS, STEPS


def encode(frames, output, stops, phone=False):
    output.parent.mkdir(exist_ok=True, parents=True)
    starts = ",".join(str(t / FPS) for t in stops[:-1])
    # White paper must stay exactly white, and brass the colour it was lit.
    colour = "format=rgb24,scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int,format=yuv420p"
    look = ("crop=ih:ih:iw-ih:0," if phone else "") + colour
    tags = [w for k in ("colorspace", "color_primaries", "color_trc") for w in (f"-{k}", "bt709")]
    run(
        [
            "ffmpeg",
            "-v",
            "error",
            "-y",
            "-framerate",
            str(FPS),
            "-i",
            str(frames / "%04d.png"),
            "-frames:v",
            str(stops[-1]),
            "-an",
            "-vf",
            look,
            *tags,
            "-c:v",
            "libx264",
            "-pix_fmt",
            "yuv420p",
            "-preset",
            "slow",
            "-threads",
            "4",
            "-crf",
            "18",
            "-force_key_frames",
            starts,
            "-x264-params",
            "scenecut=0:open-gop=0:keyint=500",
            "-movflags",
            "+faststart",
            str(output),
        ],
        check=True,
    )


def release(frames, output, stops):
    from PIL import Image

    # The opening ends on its picture; every other film starts from it.
    still = stops[-1] - 1 if output.stem == "opening" else 0
    with Image.open(frames / f"{still:04d}.png") as poster:
        if poster.size != (1600, 900):
            raise ValueError("Release requires a 1600 by 900 master")
        for phone in (False, True):
            movie = output.with_name(output.stem + ("-phone" if phone else "") + ".mp4")
            encode(frames, movie, stops, phone)
            image = poster.crop((700, 0, 1600, 900)) if phone else poster
            image.save(movie.with_suffix(".webp"), lossless=True, method=6)


if __name__ == "__main__":
    cli = ArgumentParser(description=__doc__)
    cli.add_argument("frames", type=Path)
    cli.add_argument("output", type=Path)
    cli.add_argument("--release", action="store_true")
    args = cli.parse_args()
    from timings import PAPER_STEPS, PAPERS

    if args.output.stem in PAPERS:
        STEPS = PAPER_STEPS
    if args.output.stem == "opening":
        from arrival import STEPS
    if args.output.stem == "sparse-cache":
        from melt import STEPS
    if args.output.stem == "signed-drift":
        from sail import STEPS
    for index in range(STEPS[-1]):
        frame = args.frames / f"{index:04d}.png"
        if not frame.is_file():
            cli.error(f"Missing frame {frame}")
    (release if args.release else encode)(args.frames, args.output, STEPS)
