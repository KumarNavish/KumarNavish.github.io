"""Woven weighing sieves, water and pieces of thawing ice."""

import random
from math import cos, pi, sin, sqrt, tau

from mathutils import noise

from studio import (
    V,
    ball,
    clear,
    group,
    lathe,
    loop,
    material,
    mesh,
    rings,
    skylight,
    tube,
    window,
)


def cube(parent, pos, dim, turn, ice, air, detail):
    # Round a cube by projecting a lattice onto its fillet. Low frequency
    # deviations cut away some corners and dent the faces individually.
    g = group(pos, parent)
    g.rotation_euler = turn
    verts = []
    faces = []
    lookup = {}
    n = 24 if detail else 9
    seed = V([random.random() * 15 for _ in range(3)])

    def idx(k, i, j, s):
        key = [0] * 3
        key[k] = s * n
        key[(k + 1) % 3] = i
        key[(k + 2) % 3] = j
        key = tuple(key)
        if key in lookup:
            return lookup[key]
        p = V(key) / n - V((0.5,) * 3)
        a = V([min(0.33, max(-0.33, v)) for v in p])
        d = (p - a).normalized()
        q = a + d * (
            0.167 + 0.033 * noise.noise(p * 3.3 + seed) + 0.009 * noise.noise(p * 12 + seed)
        )
        v = len(verts)
        lookup[key] = v
        verts.append(tuple(q[z] * dim[z] for z in range(3)))
        return v

    for k in range(3):
        for side in (0, 1):
            for i in range(n):
                for j in range(n):
                    face = [
                        idx(k, x, y, side)
                        for x, y in [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]
                    ]
                    faces.append(face if side else face[::-1])
    mesh("Thaw", verts, faces, ice, g, smooth=True)
    if detail:
        for i in range(64):
            x = random.gauss(0, 0.13)
            y = random.gauss(0, 0.12)
            z = random.uniform(-0.28, 0.26)
            r = random.uniform(0.005, 0.021)
            ball((x, y, z), (r, r, r * random.uniform(1.1, 3.8)), air, g, 6)

    return g


def melt():
    return material("Meltwater", "f4fbff", 0.048, trans=0.89, ior=1.333)


def frozen(pan, side, bright, small, loaded=True):
    paths = []
    for i in range(-13, 14):
        v = i / 11
        limit = sqrt(1.24**2 - v * v)
        for d in (-1, 1):
            pts = []
            for j in range(-30, 31):
                u = j * limit / 30
                z = -0.21 * (1 - (u * u + v * v) / 1.54) + d * 0.01 * cos(pi * (u * 11 + i))
                pts.append((u, v, z) if d == 1 else (v, u, z))
            paths.append(pts)
    tube(paths, 0.012, bright, pan, False, 1)
    loop((0, 0, -0.056), 1.147, 0.017, bright, pan)
    if not loaded:
        return
    ice = material("Ice", "cceaff", 0.119, trans=0.93, ior=1.31, bump=(8, 0.013), coat=0.41)
    air = material("Air", "fafcff", 0.08, trans=1, ior=0.76)
    water = melt()
    if side < 0:
        cube(pan, (-0.505, -0.17, 0.272), (0.91, 0.84, 0.86), (0.04, 0.14, -0.165), ice, air, True)
        cube(pan, (0.444, 0.185, 0.291), (0.91, 0.89, 0.91), (-0.068, -0.14, 0.14), ice, air, True)
    else:
        for i, (x, y) in enumerate(
            [
                (-0.62, -0.31),
                (-0.61, 0.02),
                (-0.39, 0.17),
                (-0.12, 0.51),
                (0.22, 0.38),
                (0.49, 0.22),
                (0.16, -0.06),
                (0.69, -0.19),
                (0.44, -0.47),
                (-0.08, -0.52),
                (-0.26, -0.24),
                (0.08, 0.165),
                (-0.36, 0.5),
            ]
        ):
            a = random.uniform(0.16, 0.319)
            cube(
                pan,
                (x, y, -0.2 + 0.136 * (x * x + y * y) + a * 0.42),
                (a, a * 0.85, a * 0.72),
                (random.uniform(-0.43, 0.43), 0.25, random.uniform(-2, 2)),
                ice,
                air,
                False,
            )
    for i in range(34):
        a = random.uniform(0, tau)
        r = random.uniform(0.5, 1.16)
        d = random.uniform(0.015, 0.053)
        ball((r * cos(a), r * sin(a), -0.23 + 0.136 * r * r), (d, d, d * 1.31), water, pan, 8)
    for x, y in [(0.14, -0.59), (-0.79, -0.21), (0.65, 0.31)]:
        z = -0.32 + 0.136 * (x * x + y * y)
        lathe(
            [
                (0.001, -0.12),
                (0.041, -0.11),
                (0.062, -0.085),
                (0.067, -0.052),
                (0.058, -0.02),
                (0.04, 0.022),
                (0.02, 0.075),
                (0.034, 0.127),
            ],
            water,
            pan,
            (x, y, z),
            32,
        )
    if side > 0:
        ball((0.14, -0.59, -0.93), (0.088, 0.088, 0.118), water, pan)
        ball((0.14, -0.59, -0.739), 0.023, water, pan)
    else:
        ball((-0.79, -0.21, -0.667), (0.067, 0.067, 0.082), water, pan)


def thaw(g, small):
    if not small:
        skylight()
    window((6.12, 7.1, 5.6), (2.5, 3.8), 320, (0.9, 0.97, 1))
    film = clear(melt(), 0.87)
    drops = clear(melt(), 0.47)
    for d, x, y in [(1.14, 2.52, -0.61), (0.63, -2.84, -0.46)]:

        def row(scale, z):
            def point(t):
                r = d * scale * (1 + 0.09 * sin(3 * t) + 0.064 * sin(8 * t) + 0.018 * sin(15 * t))
                return (
                    x + r * cos(t),
                    y + r * sin(t) * 0.81,
                    z + (0.00095 * sin(7 * r * sin(t) + 4 * r * cos(t)) if z > 0.03 else 0),
                )

            return [point(i * tau / 180) for i in range(180)]

        rings(
            "Pool",
            [
                row(r, z)
                for r, z in [
                    (0.30, 0.001),
                    (0.929, 0.001),
                    (0.97, 0.001),
                    (1, 0.006),
                    (0.993, 0.022),
                    (0.977, 0.032),
                    (0.92, 0.038),
                    (0.88, 0.038),
                    (0.77, 0.037),
                    (0.61, 0.038),
                    (0.48, 0.038),
                    (0.42, 0.036),
                    (0.39, 0.041),
                    (0.34, 0.042),
                    (0.26, 0.037),
                    (0.1, 0.038),
                ]
            ],
            film,
            g,
        )
        for j in range(23):
            a = random.uniform(0, tau)
            r = d * random.uniform(1.13, 1.43)
            k = 0.018 + 0.09 * random.random() ** 3
            ball((x + r * cos(a), y + r * sin(a) * 0.81, 0.002), (k, k, k * 0.48), drops, g, 12)
