"""Render the paper games' step pictures. The first exposure is also the poster."""

import sys
from pathlib import Path
from math import pi
import numpy as np
from PIL import Image
import bake
import studio
from studio import B
import ribbon

ROOT = Path(__file__).resolve().parents[1]
quick = "--quick" in sys.argv


def camera(width, elevation, center):
    s = studio.setup(width * 16 / 9, (0, 0, center), elevation)
    s.camera.data.shift_x = -7 / 32
    s.camera.data.dof.use_dof = False
    s.cycles.samples = 3 if quick else 32
    s.cycles.adaptive_threshold = 0.115 if quick else 0.045
    s.cycles.seed = 17
    return s


def export_posts():
    camera(9, 44, 1)
    originals = ribbon.lathe, ribbon.loop, ribbon.ball
    ribbon.lathe = lambda profile, m, g: studio.lathe(profile, m, g, n=48)
    ribbon.loop = lambda p, r, w, m, g: studio.loop(p, r, w, m, g, n=36)
    ribbon.ball = lambda p, r, m, g, n: studio.ball(p, r, m, g, min(12, n))
    key = ribbon.Loom().post(0, 0)
    bake.pack({"post": key.parent, "key": key}, "posts.glb")
    ribbon.lathe, ribbon.loop, ribbon.ball = originals


def loom_shot(step):
    s = camera(9.45, 45, 0.97)
    loom = ribbon.Loom()
    s.camera.data.dof.use_dof = False
    xy = [(-2.68, 2.0), (1.94, 2.68), (2.68, -2.0), (-1.94, -2.68)]
    links = [(0, 1), (1, 2), (2, 3), (3, 0)]
    twists = [1, 0, 1, 0] if step == 1 else [0, 1, 0, 0]
    if step == 3:
        xy = [(-3.42, 0.23), (-0.46, 2.73), (0.15, -2.27), (2.83, 2.25), (3.28, -1.92)]
        links = [(0, 1), (1, 2), (2, 0), (1, 3), (3, 4), (4, 2)]
        twists = [1, 1, 1, 0, 0, 1]
        pin = (-1.35, -0.12, 0.012)
        tip = (-1.23, -0.13, 0.95)
        studio.bar(pin, tip, 0.022, loom.brass, None)
        studio.ball(tip, 0.19, loom.red, None)
    for x, y in xy:
        loom.post(x, y)
    for (a, b), half in zip(links, twists):
        band = ribbon.Band(loom)
        t = np.linspace(0, 1, band.n + 1)
        x, y = np.array(xy[a])[:, None] * (1 - t) + np.array(xy[b])[:, None] * t
        band.set(
            np.column_stack([x, y, 1.31 - 0.2 * np.sin(pi * t)]),
            pi / 2 + pi * half * t * t * (3 - 2 * t),
            0.97,
        )
    return s


SHOTS = {"gain-graphs": loom_shot}


def render(slug, step):
    s = SHOTS[slug](step)
    p = ROOT / f"{slug}-{step}.webp"
    s.render.filepath = str(p.with_suffix(".png"))
    B.ops.render.render(write_still=True)
    with Image.open(s.render.filepath) as im:
        im.save(p, quality=94)
        if step == 1:
            (ROOT / f"{slug}.webp").write_bytes(p.read_bytes())
            im.crop((700, 0, 1600, 900)).save(ROOT / f"{slug}-phone.webp", quality=94)
    Path(s.render.filepath).unlink()


if __name__ == "__main__":
    if "--props" in sys.argv:
        export_posts()
    for slug in SHOTS:
        if slug in sys.argv:
            for step in range(1, 4):
                render(slug, step)
