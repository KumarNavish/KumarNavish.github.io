"""Render a tabletop still or a list of absolute animation frames with Cycles."""

import argparse
import subprocess
import time
from math import radians
from pathlib import Path

from studio import B, group, setup
from timings import PAPERS

samples = {"majority": 12, "sparse-cache": 9, "signed-drift": 8, "opening": 8}


def frame(name):
    if name in ("majority", "sparse-cache"):
        from balance import balance

        s = setup(10.85, (-0.85, 0, 1.94), 28)
        balance(group(angle=radians(6)), name == "sparse-cache")
    elif name == "signed-drift":
        from water import tray

        s = setup(11.6, (-1.22, 0, 0.66), 34)
        tray(group(angle=radians(-11)))
    elif name == "opening":
        from arrangement import opening

        s = setup(15.8, (-2.4, 0, 0.96), 33, 10)
        opening()
    else:
        raise ValueError(name)
    return s


def trim(path):
    # The paper shader fades to white before the edge. OIDN can introduce
    # a few nonwhite pixels at the actual image boundary. Reset that margin.
    subprocess.run(
        [
            "convert",
            str(path),
            "-shave",
            "4x4",
            "-bordercolor",
            "white",
            "-border",
            "4x4",
            "-strip",
            "PNG24:" + str(path),
        ],
        check=True,
    )


def parse_frames(text):
    for item in text.split(","):
        a, _, b = item.partition("-")
        start, end = int(a), int(b or a)
        step = 1 if end >= start else -1
        yield from range(start, end + step, step)


def main():
    a = argparse.ArgumentParser(description=__doc__)
    a.add_argument("scene", choices=[*samples, *PAPERS])
    a.add_argument("--samples", type=int)
    a.add_argument("--frames")
    a.add_argument("--scale", type=int, default=100)
    a.add_argument("--out", type=Path)
    args = a.parse_args()
    start = time.monotonic()
    cpu = time.process_time()
    name = args.scene
    if args.frames:
        from kinetic import render_frames

        if not args.out:
            a.error("Choose an output directory for the numbered frames with --out")
        render_frames(name, parse_frames(args.frames), args.out, args.scale, args.samples)
        return
    if name in PAPERS:
        a.error("Use --frames and --out for a filmed experiment")
    if args.out is None:
        args.out = Path(__file__).parent / "stills"
    s = frame(name)
    s.cycles.samples = args.samples or samples[name]
    s.render.resolution_percentage = args.scale
    path = (args.out / (name + ".png")).resolve()
    path.parent.mkdir(exist_ok=True, parents=True)
    s.render.filepath = str(path)
    print("Ready", name, round(time.monotonic() - start, 2), flush=True)
    B.ops.render.render(write_still=True)
    print(
        "Elapsed",
        name,
        round(time.monotonic() - start, 2),
        "CPU seconds",
        round(time.process_time() - cpu, 2),
        flush=True,
    )
    trim(path)


if __name__ == "__main__":
    main()
