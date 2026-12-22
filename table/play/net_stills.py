"""The open shears and a signed net, in the same room as the ribbon."""

from paper_stills import B, ROOT, studio, ribbon, bake, camera, quick
from math import pi, cos, sin
import numpy as np
import sys
from PIL import Image


def scissors():
    steel = studio.material("Polished steel", "b3c1d1", 0.21, 0.94)
    brass = studio.material("Old brass", "d59443", 0.27, 0.94)
    dark = studio.material("Patina", "664423", 0.37, 0.81)
    halves = {}
    for side, name in [(-1, "left"), (1, "right")]:
        g = studio.group()
        halves[name] = g
        pts = [
            (-1.59, 0),
            (-0.28, -0.141),
            (0.28, -0.123),
            (0.36, 0.072),
            (-1.53, 0.039),
        ]
        n = len(pts)
        studio.mesh(
            "Blade",
            [(x, y, z) for z in [-0.026, 0.026] for x, y in pts],
            [list(reversed(range(n))), list(range(n, 2 * n))]
            + [(i, (i + 1) % n, (i + 1) % n + n, i + n) for i in range(n)],
            steel,
            g,
            bevel=0.012,
        )
        studio.bar((0.18, 0, 0), (0.88, side * 0.24, 0), 0.074, brass, g)
        studio.ball((0.32, side * 0.046, 0), (0.138, 0.083, 0.086), dark, g, 12)
        studio.tube(
            [
                [
                    (1.26 + 0.467 * cos(t), side * 0.28 + 0.306 * sin(t), 0)
                    for t in np.linspace(0, 2 * pi, 68, endpoint=False)
                ]
            ],
            0.074,
            brass,
            g,
            True,
        )
        if side == 1:
            studio.ball((0, 0, 0.035), (0.153, 0.153, 0.071), brass, g, 16)
            studio.bar((-0.085, 0.035, 0.101), (0.085, -0.035, 0.101), 0.014, dark, g)
    return halves


def shot(step):
    s = camera(10, 48, 0.71)
    loom = ribbon.Loom()
    s.camera.data.dof.use_dof = False
    xy = [
        (-3.58, 2.37),
        (-0.4, 3.02),
        (3.42, 2.29),
        (3.72, -1.43),
        (0.33, -1.93),
        (-3.24, -1.53),
    ]
    for x, y in xy:
        loom.post(x, y, 0.78)
    for j, (a, b) in enumerate([(i, (i + 1) % 6) for i in range(6)] + [(1, 4)]):
        cut = (step == 2 and j == 0) or (step == 3 and j == 6)
        odd = (step == 1 and j in [0, 3]) or (step == 2 and j == 3)
        band = ribbon.Band(loom)
        t = np.linspace(0, 1, band.n + 1)
        x, y = np.array(xy[a])[:, None] * (1 - t) + np.array(xy[b])[:, None] * t
        if cut:
            x = x + 0.45
            y = y - 0.35
        lift = 0.95 if odd else (0.29 if step == 1 else 0)
        z = 0.042 + t * 0 if cut else 1.07 + lift * np.sin(pi * t)
        band.set(
            np.column_stack([x, y, z]),
            t * 0 if cut else -pi / 2 + pi * odd * t * t * (3 - 2 * t),
            0.73,
        )
    for i, g in enumerate(scissors().values()):
        g.location = (0.13, -3.33, 0.124 + i * 0.06)
        g.rotation_euler.z = 0.28 + (i * 2 - 1) * 0.16
    return s


if __name__ == "__main__":
    if "--props" in sys.argv:
        camera(10, 48, 0.71)
        bake.pack(scissors(), "shears.glb")
    for step in range(1, 4):
        s = shot(step)
        p = ROOT / f"spectral-bounds-{step}.webp"
        if quick:
            s.render.resolution_percentage = 50
            s.cycles.samples = 2
        s.render.filepath = str(p.with_suffix(".png"))
        B.ops.render.render(write_still=True)
        with Image.open(s.render.filepath) as im:
            im = im.resize((1600, 900), Image.Resampling.LANCZOS)
            im.save(p, quality=94)
            if step == 1:
                (ROOT / "spectral-bounds.webp").write_bytes(p.read_bytes())
                im.crop((700, 0, 1600, 900)).save(
                    ROOT / "spectral-bounds-phone.webp", quality=94
                )
        p.with_suffix(".png").unlink()
