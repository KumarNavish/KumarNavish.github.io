"""Encode a muted motion proof from the numbered PNGs."""

from argparse import ArgumentParser
from pathlib import Path
from subprocess import run

from votes import FPS, STEPS


def encode(frames, output, stops):
    output.parent.mkdir(exist_ok=True, parents=True)
    starts = ",".join(str(t / FPS) for t in stops[:-1])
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
            "-c:v",
            "libx264",
            "-pix_fmt",
            "yuv420p",
            "-preset",
            "slow",
            "-crf",
            "13",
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


if __name__ == "__main__":
    cli = ArgumentParser(description=__doc__)
    cli.add_argument("frames", type=Path)
    cli.add_argument("output", type=Path)
    args = cli.parse_args()
    encode(args.frames, args.output, STEPS)
