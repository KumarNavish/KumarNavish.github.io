"""Turned brass and a two-sided silk band with a woven red selvage."""

from math import pi

import numpy as np

from studio import B, ball, bar, group, lathe, loop, material, mesh
from timings import PAPER_STEPS as STEPS  # noqa: F401
from votes import ease
from workshop import hold


def stationary(f):
    return hold(f, [(0, 4), (39, 51), (91, 100), (152, 167)])


class Loom:
    def __init__(self):
        self.brass = material("Turned brass", "d99e4e", 0.245, 0.94, bump=(26, 0.0005))
        self.edge = material("Polished lip", "ffc579", 0.13, 0.96)
        self.deep = material("Aged brass", "765128", 0.4, 0.85)
        self.silk = material("Silk", "f3dfb3", 0.34, bump=(148, 0.0014))
        self.red = material("Selvage", "e0452b", 0.38, bump=(123, 0.0014))
        for m in (self.silk, self.red):
            bsdf = m.node_tree.nodes["Principled BSDF"]
            bsdf.inputs["Sheen Weight"].default_value = 0.37
            bsdf.inputs["Specular IOR Level"].default_value = 0.29
        B.context.scene.camera.data.dof.aperture_fstop = 0.75

    def post(self, x, y, k=1):
        foot = group((x, y, 0), scale=k)
        lathe(
            [
                (0.008, 0.005),
                (0.414, 0.005),
                (0.444, 0.021),
                (0.452, 0.07),
                (0.432, 0.10),
                (0.408, 0.108),
                (0.401, 0.15),
                (0.36, 0.186),
                (0.24, 0.207),
                (0.201, 0.248),
                (0.18, 0.30),
                (0.16, 0.35),
                (0.142, 0.43),
                (0.128, 1.985),
                (0.142, 2.05),
                (0.172, 2.07),
                (0.187, 2.12),
                (0.179, 2.19),
                (0.135, 2.218),
                (0.01, 2.221),
            ],
            self.brass,
            foot,
        )
        for z, r, m in (
            (0.119, 0.406, self.deep),
            (0.18, 0.35, self.edge),
            (0.262, 0.197, self.edge),
            (0.424, 0.144, self.deep),
            (1.97, 0.134, self.edge),
            (2.178, 0.18, self.deep),
        ):
            loop((0, 0, z), r, 0.015, m, foot)
        key = group((0, 0, 2.206), foot)
        ball((0, 0, 0.061), (0.109, 0.109, 0.12), self.edge, key, 22)
        bar((-0.195, 0, 0.113), (0.195, 0, 0.113), 0.033, self.deep, key)
        ball((0.21, 0, 0.113), 0.058, self.edge, key, 16)
        return key


class Band:
    def __init__(self, loom, n=116):
        self.n = n
        self.v = np.array([-0.5, -0.47, -0.38, -0.34, -0.28, -0.12, 0.04, 0.2, 0.39, 0.47, 0.5])
        count = len(self.v)
        faces = [
            (a, a + count, a + count + 1, a + 1)
            for i in range(n)
            for j in range(count - 1)
            for a in [i * count + j]
        ]
        self.ob = mesh(
            "Woven band",
            [(i, j, 0) for i in range(n + 1) for j in self.v],
            faces,
            loom.silk,
            smooth=True,
        )
        self.ob.data.materials.append(loom.red)
        self.ob.data.polygons.foreach_set(
            "material_index", np.tile([0, 1, 1, 0, 0, 0, 0, 0, 0, 0], n).astype("i")
        )
        self.ob.modifiers.new("Folded edge", "SOLIDIFY").thickness = 0.018

    def set(self, axis, angle, width):
        # Turn the transverse vector about the local tangent.
        t = np.gradient(axis, axis=0)
        t /= np.linalg.norm(t, axis=1)[:, None]
        side = np.column_stack([-t[:, 1], t[:, 0], np.zeros(len(t))])
        side /= np.linalg.norm(side, axis=1)[:, None]
        up = np.cross(t, side)
        h = np.cos(angle)[:, None] * side + np.sin(angle)[:, None] * up
        xyz = axis[:, None, :] + h[:, None, :] * (self.v * width)[None, :, None]
        xyz += up[:, None, :] * (0.013 * np.cos(self.v * 10))[None, :, None]
        self.ob.data.vertices.foreach_set("co", xyz.astype("f").ravel())
        self.ob.data.update()


def track(q):
    # Straight links, quarter-circle returns. Begin in the centre of the
    # near span where the two selvages are easy to compare.
    a = 1.98
    r = 0.62
    d = 2 * a + pi * r / 2
    p = (q * 4 * d + a) % (4 * d)
    sector = np.floor(p / d).astype(int)
    u = p - sector * d
    theta = np.maximum(0, u - 2 * a) / r
    x = -a + np.minimum(2 * a, u) + r * np.sin(theta)
    y = -a - r * np.cos(theta)
    c, s = np.cos(sector * pi / 2), np.sin(sector * pi / 2)
    return x * c - y * s, x * s + y * c


class Scene:
    def __init__(self, preview):
        loom = Loom()
        self.keys = []
        self.guides = []
        for sx, sy in ((1, -1), (1, 1), (-1, 1), (-1, -1)):
            x, y = 1.98 * sx, 1.98 * sy
            self.keys.append(loom.post(x, y))
            # Brass collar & rounded guide button at each return.
            guide = group((x, y, 1.23))
            self.guides.append(guide)
            loop((0, 0, 0), 0.154, 0.036, loom.edge, guide)
            tip = (sx * 0.62 / np.sqrt(2), sy * 0.62 / np.sqrt(2), 0)
            bar((0, 0, 0), tip, 0.032, loom.brass, guide)
            ball(tip, 0.077, loom.edge, guide, 18)
        self.band = Band(loom, 356)

    def pose(self, f):
        release = ease((f - 104) / 48)
        reach = 0.145 + 0.173 * ease((f - 4) / 35) + 0.671 * ease((f - 51) / 40) + 0.011 * release
        u = np.linspace(0, reach, self.band.n + 1)
        x, y = track(u)
        twist = pi * u * (1 - release)
        z = 1.12 + 0.11 * np.cos(8 * pi * u + pi)
        z += (1 - release) * 0.13 * np.sin(2 * pi * u)
        self.band.set(np.column_stack([x, y, z]), twist, 0.88)
        for i, key in enumerate(self.keys):
            self.guides[i].location.z = 1.23 + (1 - release) * 0.13 * np.sin(pi * (0.25 + 0.5 * i))
            key.rotation_euler.z = -0.34 + (0.97 if i == 0 else 0.29) * ease((f - 100 - 4 * i) / 20)
        return 12.6, 0, 1.04, 35
