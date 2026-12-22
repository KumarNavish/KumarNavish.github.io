"""A wooden street, two removable blocks and a pair of sand glasses."""

import itertools
from math import cos, pi, sin

from studio import ball, bar, box, group, lathe, loop, material, mesh, roundover
from timings import PAPER_STEPS as STEPS  # noqa: F401
from votes import bounded, ease
from workshop import hold, wood


def stationary(f):
    return hold(f, [(0, 4), (44, 51), (85, 99), (152, 167)])


def fit(pos, dim, m, g):
    return box(pos, dim, m, g, min(0.015, min(dim) * 0.19))


class Scene:
    def __init__(self, preview):
        from studio import B

        B.context.scene.camera.data.dof.aperture_fstop = 0.65
        self.ash = wood("eed5a4", "b3895a")
        self.light = wood("f7e3bb", "cfa275")
        self.oak = wood("c99762", "834017")
        self.dark = wood("936439", "502910")
        self.bronze = material("Bronze", "c89a59", 0.22, 0.89)
        self.red = material("Enamel", "e0452b", 0.19, 0.08, coat=0.42)
        self.rubber = material("Tyre", "30201a", 0.65)
        self.paper = material("Parcel wrap", "b67f4b", 0.71, bump=(83, 0.003))
        self.tiles = []
        for i, (x, y) in enumerate(
            [
                (-1.50, -1.55),
                (1.50, -1.55),
                (-3, 1.048),
                (0, 1.048),
                (3, 1.048),
                (-1.5, 3.646),
                (1.5, 3.646),
            ]
        ):
            g = group((x, y, 0.225))
            self.tiles.append(g)
            outline = [
                (1.698 * cos(pi / 6 + j * pi / 3), 1.698 * sin(pi / 6 + j * pi / 3))
                for j in range(6)
            ]
            tile = mesh(
                "Maple",
                [(u, v, z) for z in [-0.222, 0] for u, v in outline],
                [(5, 4, 3, 2, 1, 0), tuple(range(6, 12))]
                + [(j, (j + 1) % 6, (j + 1) % 6 + 6, j + 6) for j in range(6)],
                self.light if i % 2 == 0 else self.ash,
                g,
            )
            roundover(tile, 0.039, 3)
            if i == 0:
                self.house(g, -0.17, 0.54, 1.4, 0.85, True)
                self.house(g, 0.92, 0.45, 0.64, 1.25)
                self.tree(g, -1.13, 0.26, 1.06)
                for j in range(6):
                    fit((0.92, -0.81 + j * 0.167, 0.012), (0.46, 0.078, 0.024), self.oak, g)
            elif i == 1:
                self.house(g, 0.37, 0.36, 1.02, 0.85)
                self.tree(g, -0.71, 0.55, 1.25)
                self.tree(g, -0.22, -0.47, 0.86)
                self.tree(g, 0.96, -0.44, 1.04)
            else:
                self.house(g, -0.64, 0.16, 0.94, 0.72 + 0.31 * (i % 3))
                self.house(g, 0.46, 0.47, 0.86, 0.88 + 0.27 * ((i + 1) % 3))
                if i % 2:
                    self.house(g, 0.22, -0.64, 0.74, 0.7)
                self.tree(g, 0.97, -0.28, 1.05)
                self.tree(g, -0.57, -0.78, 0.72)
        # Flush approach, with the wheels on the removable tile by the stop.
        box((-3.58, -2.27, 0.112), (1.22, 0.446, 0.224), self.ash, None, 0.014)
        self.make_bike()
        self.clocks = [self.glass(-2.96), self.glass(2.96)]

    def house(self, g, x, y, w, h, shop=False):
        p = group((x, y, 0), g)
        d = 0.74 if w > 0.8 else 0.59
        fit((0, 0, h * 0.5), (w, d, h), self.ash, p)
        v = [
            (u, t, z)
            for t in (-0.53 * d, 0.53 * d)
            for u, z in ((-0.53 * w, h), (0.53 * w, h), (0, h + 0.41 * w))
        ]
        ob = mesh(
            "Gable",
            v,
            [(0, 1, 2), (5, 4, 3), (0, 3, 4, 1), (1, 4, 5, 2), (2, 5, 3, 0)],
            self.oak,
            p,
        )
        roundover(ob, 0.018, 2)
        fit((-0.26 * w, 0, h + 0.31 * w), (0.133, 0.14, 0.41), self.dark, p)
        fit((0, -0.51 * d, 0.25), (0.28 * w, 0.036, 0.5), self.dark, p)
        ball((0.065 * w, -0.51 * d - 0.026, 0.24), 0.022, self.bronze, p, 8)
        for sign in (-1, 1):
            fit((sign * 0.32 * w, -0.512 * d, h * 0.56), (0.20 * w, 0.024, 0.25), self.oak, p)
            fit((sign * 0.32 * w, -0.533 * d, h * 0.56), (0.024, 0.022, 0.25), self.light, p)
        if shop:
            for i in range(9):
                canopy = fit(
                    ((i - 4) * w / 9, -d * 0.5 - 0.156, 0.73),
                    (w / 9, 0.38, 0.065),
                    self.oak if i % 2 else self.light,
                    p,
                )
                canopy.rotation_euler.x = 0.28

    def tree(self, g, x, y, h):
        bar((x, y, 0), (x, y, h * 0.65), 0.065, self.dark, g, 12)
        ball((x, y, 0.71 * h), (0.226, 0.226, 0.375 * h), self.ash if x > 0 else self.oak, g, 20)

    def make_bike(self):
        g = self.bike = group(parent=self.tiles[0])
        self.wheels = []
        for x, r in ((-0.55, 0.262), (0.62, 0.206)):
            hub = group((x, 0, r), g)
            self.wheels.append((hub, r))
            loop((0, 0, 0), r - 0.023, 0.029, self.rubber, hub, (0, 1, 0))
            loop((0, 0, 0), r - 0.054, 0.014, self.bronze, hub, (0, 1, 0))
            for i in range(10):
                a = 2 * pi * i / 10
                bar(
                    (0, 0, 0),
                    ((r - 0.056) * cos(a), 0, (r - 0.056) * sin(a)),
                    0.0075,
                    self.bronze,
                    hub,
                    8,
                )
        for path in [
            [(-0.55, 0.26), (-0.29, 0.57), (-0.23, 0.24), (-0.55, 0.26)],
            [
                (-0.29, 0.57),
                (-0.046, 0.62),
                (-0.23, 0.24),
                (0.39, 0.19),
                (0.62, 0.21),
                (0.56, 0.47),
            ],
            [(-0.055, 0.65), (-0.07, 0.78), (-0.15, 0.79)],
        ]:
            for (a, b), (x, z) in itertools.pairwise(path):
                bar((a, -0.033, b), (x, -0.033, z), 0.029, self.red, g)
        bar((-0.15, -0.18, 0.79), (-0.15, 0.18, 0.79), 0.021, self.rubber, g)
        fit((-0.32, 0, 0.614), (0.208, 0.164, 0.07), self.rubber, g)
        fit((0.273, 0, 0.399), (0.50, 0.385, 0.297), self.red, g)
        for x, h in ((0.16, 0.21), (0.377, 0.163)):
            fit((x, 0, 0.547 + h / 2), (0.21, 0.34, h), self.paper, g)
            fit((x, 0, 0.548 + h / 2), (0.019, 0.343, h + 0.007), self.light, g)

    def glass(self, x):
        case = group((x, -5.09, 0.886))
        glass = material("Glass", "f3fbff", 0.061, trans=1, ior=1.46, through=0.974)
        for sign in (-1, 1):
            lathe(
                [
                    (0.001, -0.05),
                    (0.455, -0.05),
                    (0.476, -0.027),
                    (0.476, 0.029),
                    (0.445, 0.059),
                    (0.001, 0.059),
                ],
                self.oak,
                case,
                (0, 0, sign * 0.83),
            )
            globe = lathe(
                [
                    (0.043, 0),
                    (0.052, 0.051),
                    (0.306, 0.39),
                    (0.325, 0.49),
                    (0.328, 0.682),
                    (0.255, 0.735),
                    (0.002, 0.745),
                    (0.002, 0.721),
                    (0.25, 0.709),
                    (0.30, 0.676),
                    (0.299, 0.46),
                    (0.282, 0.40),
                    (0.036, 0.059),
                    (0.028, 0),
                ],
                glass,
                case,
            )
            globe.scale.z = sign
        for i in range(3):
            a = 2 * pi * i / 3 + pi / 2
            bar(
                (0.41 * cos(a), 0.41 * sin(a), -0.81),
                (0.41 * cos(a), 0.41 * sin(a), 0.81),
                0.028,
                self.bronze,
                case,
            )
        grain = material("Sand", "ce832e", 0.72, bump=(94, 0.009))
        # The grains gather against the neck as each timer inverts.
        neck = lathe(
            [(0.003, 0.058), (0.029, 0.058), (0.274, 0.397), (0.282, 0.430), (0.003, 0.43)],
            grain,
            case,
        )
        piles = [
            lathe([(0.002, 0), (0.283, 0), (0.281, 0.77), (0.058, 1), (0.003, 1)], grain, case)
            for i in range(2)
        ]
        stream = bar((0, 0, -0.62), (0, 0, 0.43), 0.013, grain, case)
        return case, piles, stream, neck

    def pose(self, f):
        u = 1 - (1 - bounded((f - 4) / 25)) ** 2
        self.bike.location = (-0.29 - 1.33 * (1 - u), -0.546 - 0.218 * (1 - u), 0)
        for hub, r in self.wheels:
            hub.rotation_euler.y = 1.33 * u / r
        self.tiles[0].location.z = 0.225 + 1.47 * (ease((f - 51) / 31) - ease((f - 99) / 24))
        self.tiles[1].location.z = 0.225 + 1.69 * ease((f - 119) / 33)
        for i, (case, piles, stream, neck) in enumerate(self.clocks):
            turn = ease((f - 24) / 20) if not i else 1
            case.rotation_euler.y = pi * turn
            case.location.z = 0.894 + 0.29 * sin(pi * turn)
            flow = 0.89 * ease((f - 52) / 32) if not i else 0.34 * ease((f - 117) / 33)
            inversion = ease((turn - 0.36) / 0.59)
            neck.hide_render = inversion < 0.01
            # Once only the conical tip is full, the width shrinks with
            # the height. Its volume scales with their cube.
            fill = min(1, ((1 - flow) / 0.32) ** (1 / 3))
            neck.scale = (inversion * fill, inversion * fill, -inversion * fill)
            for sign, body, portion in zip((1, -1), piles, (flow, 1 - flow)):
                body.hide_render = portion < 0.003
                if sign < 0:
                    portion = max(0, portion - 0.32 * inversion)
                    body.hide_render = portion < 0.002
                body.location.z = (
                    0.694 * sign if sign > 0 else -0.694 + inversion * (0.264 - 0.385 * portion)
                )
                body.scale = (1, 1, -sign * max(0.001, 0.38 * portion))
            stream.hide_render = not (0 < flow < (0.34 if i else 0.89))
        return (17.8, -0.56, 1.03, 35)
