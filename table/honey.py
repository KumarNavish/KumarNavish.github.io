"""A viscous lens on an everywhere-curved inner wall."""

from math import cos, pi, radians, sin, sqrt

import numpy as np

from studio import ball, group, lathe, material, rings, window
from timings import PAPER_STEPS as STEPS  # noqa: F401
from votes import bounded, ease
from workshop import hold, morning, wood


def stationary(f):
    return hold(f, [(0, 5), (37, 51), (92, 99), (154, 167)])


def floor(r):
    return 0.264 + 4.205 - np.sqrt(np.maximum(0.01, 4.205**2 - r**2))


class Drop:
    def __init__(self, m):
        # A closed cap: the contact patch follows the bowl, and the crown
        # rises as the patch narrows. Its volume is proportional to a*b*h.
        t = np.linspace(0, 2 * pi, 72, endpoint=False)
        r = np.array([0.015, 0.69, 0.94, 1.0] + list(np.cos(np.linspace(0.07, 1.56, 22))))[:, None]
        self.u = r * np.cos(t)
        self.v = r * np.sin(t)
        self.crown = np.sqrt(np.maximum(0, 1 - r * r))
        self.crown[:4] = 0
        self.p = np.zeros((*self.u.shape, 3), dtype=np.float32)
        self.p[:, :, 0] = self.u
        self.p[:, :, 1] = self.v
        self.obj = rings("Honey", self.p.tolist(), m)

    def pose(self, angle, d, a, b, amount, lift=0):
        self.obj.hide_render = amount < 0.0001
        if self.obj.hide_render:
            return
        x = d + b * self.v
        y = a * self.u
        self.p[:, :, 0] = cos(angle) * x + sin(angle) * y
        self.p[:, :, 1] = sin(angle) * x - cos(angle) * y
        self.p[:, :, 2] = floor(np.hypot(x, y)) + 0.004 + amount / (a * b) * self.crown + lift
        self.obj.data.vertices.foreach_set("co", self.p.ravel())
        self.obj.data.update()


class Scene:
    def __init__(self, preview):
        morning()
        window((-5, 5.4, 5.5), (2.3, 3.7), 310)
        glass = material("Crystal", "ecffff", 0.046, trans=0.943, ior=1.435, through=0.992)
        inner = [(r, float(floor(r))) for r in np.linspace(0.005, 3.44, 100)]
        outer = [
            (r, max(0.017, 4.34 - sqrt(4.36**2 - r * r))) for r in np.linspace(0.01, 3.565, 96)
        ]
        lathe(
            outer
            + [(3.572, 2.021), (3.554, 2.064), (3.511, 2.087), (3.473, 2.071), (3.448, 2.054)]
            + inner[::-1],
            glass,
            None,
            n=160,
        )
        honey = material(
            "Wildflower", "ff9e16", 0.077, trans=0.76, ior=1.485, coat=0.45, through=0.968
        )
        self.drops = [Drop(honey) for _ in range(4)]
        self.stick = group()
        maple = wood("edb970", "924115")
        lathe(
            [
                (0.015, 0.008),
                (0.18, 0.022),
                (0.267, 0.11),
                (0.27, 1.41),
                (0.19, 1.51),
                (0.144, 1.61),
                (0.12, 3.99),
                (0.175, 4.71),
                (0.174, 4.81),
                (0.152, 4.86),
                (0.11, 4.89),
                (0.008, 4.90),
            ],
            maple,
            self.stick,
            n=72,
        )
        for j, r in enumerate([0.42, 0.535, 0.59, 0.58, 0.51, 0.398]):
            b = 0.113 + j * 0.24
            lathe(
                [
                    (0.17, b - 0.075),
                    (r - 0.04, b - 0.073),
                    (r, b - 0.056),
                    (r + 0.014, b - 0.022),
                    (r + 0.014, b + 0.026),
                    (r, b + 0.055),
                    (r - 0.04, b + 0.074),
                    (0.17, b + 0.074),
                ],
                maple,
                self.stick,
                n=80,
            )
            if j < 4:
                lathe(
                    [
                        (0.261, b + 0.04),
                        (r * 0.93, b + 0.067),
                        (r * 0.88, b + 0.114),
                        (r * 0.93, b + 0.176),
                        (0.26, b + 0.2),
                    ],
                    honey,
                    self.stick,
                    n=72,
                )
        ball((0, -0.18, 0.04), (0.23, 0.23, 0.19), honey, self.stick)
        self.stick.rotation_euler.y = radians(73)

    def pose(self, f):
        u = ease((f - 5) / 32)
        self.stick.location = (-1.82 + 0.41 * u, 1.72, 2.59 + 0.82 * u)
        self.stick.rotation_euler.z = radians(7 - 13 * u)
        self.stick.rotation_euler.x = 0.38 * u
        s = ease((f - 51) / 41)
        pool = 0.20
        for i, (angle, place, start, a, b) in enumerate(
            [
                (32, 2.71, 100, 0.90, 0.49),
                (147, 2.47, 107, 0.56, 0.68),
                (-21, 2.48, 115, 0.77, 0.43),
            ]
        ):
            t = bounded((f - start) / 37)
            g = ease(t)
            split = ease((t - 0.64) / 0.19)
            volume = 0.095
            pool += volume * split
            air = max(0, start + 7 - f)
            self.drops[i + 1].pose(
                radians(angle),
                place * (1 - g),
                a * (1 - g) + 0.43 * g,
                b * (1 - g) + 0.42 * g,
                0 if f < start else volume * (1 - split),
                0.17 * air**2,
            )
        r = 0.64 * (pool / 0.20) ** (1 / 3)
        self.drops[0].pose(
            radians(130), 2.70 * (1 - s), 1.28 * (1 - s) + r * s, 0.47 * (1 - s) + r * s, pool
        )
        return (14.65, 0, 1.47, 35)
