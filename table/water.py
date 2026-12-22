"""Folded paper boats in a shallow, rolled-lip glass baking dish."""

import random
from math import cos, exp, pi, radians, sin, sqrt

from studio import group, material, mesh, rings, roundover, skylight, tube


def rectangle(w, h, r, z, steps=12, straight=1):
    pts = []
    for i in range(4):
        x = (w - r) * (1 if i in (0, 3) else -1)
        y = (h - r) * (1 if i in (0, 1) else -1)
        for j in range(steps + 1):
            a = (i + j / steps) * pi / 2
            pts.append((x + r * cos(a), y + r * sin(a), z))
        for j in range(1, straight):
            u = 1 - 2 * j / straight
            pts.append(
                (x * u, y + r * (1 if i == 0 else -1), z)
                if i % 2 == 0
                else (x + r * (1 if i == 3 else -1), y * u, z)
            )
    return pts


def boat(g, m, edge, small, lining=None):
    # Each fold has two sides and a sliver of exposed cut fibre.
    def sheet(v, faces, stock=m):
        ob = mesh("Fold", v, faces, stock, g)
        mod = ob.modifiers.new("Stock thickness", "SOLIDIFY")
        mod.thickness = 0.021 if lining else 0.009
        if lining:
            ob.data.materials.append(edge)
            mod.material_offset_rim = 1
        mod.offset = 0
        roundover(ob, 0.003, 2)

    bow = random.uniform(0.448, 0.535)
    stern = random.uniform(0.43, 0.52)
    for s in (-1, 1):
        v = [
            (-1, 0, stern),
            (-0.55, s * 0.18, -0.044),
            (0.55, s * 0.18, -0.044),
            (1, 0, bow),
            (0, s * random.uniform(0.376, 0.41), random.uniform(0.197, 0.235)),
            (-0.425, s * 0.31, 0.305),
            (0.425, s * 0.31, 0.305),
            (0, s * 0.258, -0.046),
        ]
        sheet(v, [(0, 1, 5), (5, 1, 7, 4), (4, 7, 2, 6), (6, 2, 3)])
        if not lining:
            tube([[v[k] for k in (0, 5, 4, 6, 3)]], 0.006, edge, g)
        # A return fold tucked inside the gunwale
        sheet(
            [
                (x, y * (0.89 if lining else 0.96), z - 0.006)
                for x, y, z in (v[0], v[5], v[4], v[6], v[3])
            ]
            + [(-0.44, 0.075 * s, 0.066), (0.44, 0.075 * s, 0.066)],
            [(0, 1, 5), (1, 2, 5), (2, 6, 5), (2, 3, 6), (3, 4, 6)],
            lining or m,
        )
    if not small:
        # At close range the two tucked ends are visible inside the hull.
        for side, h in [(-1, stern), (1, bow)]:
            sheet(
                [(side, 0, h), (side * 0.55, -0.18, -0.044), (side * 0.55, 0.18, -0.044)],
                [(0, 1, 2)],
                lining or m,
            )
    # The centre fold leans a little differently with each sheet.
    peak = (
        random.uniform(-0.064, 0.095),
        random.uniform(-0.042, 0.046),
        random.uniform(0.83, 0.95),
    )
    sail = [(-0.56, 0, 0.028), (0, -0.232, 0.038), (0.575, 0, 0.028), (0, 0.237, 0.038), peak]
    sheet(sail, [(i, (i + 1) % 4, 4) for i in range(4)])
    if not lining:
        tube([[sail[0], peak, sail[2]]], 0.006, edge, g)
    sheet(
        [
            (-0.55, -0.18, -0.041),
            (-0.55, 0.18, -0.041),
            (0.55, 0.18, -0.041),
            (0.55, -0.18, -0.041),
        ],
        [(0, 1, 2, 3)],
    )


fleet = [
    (-2.39, 1.16, 24, 0.94, 0),
    (-0.44, 1.41, -32, 0.77, 1),
    (1.64, 1.19, 48, 0.86, 2),
    (-1.04, -0.04, -38, 0.86, 1),
    (2.52, -0.39, 49, 0.78, 2),
    (-2.55, -1.19, -26, 0.78, 1),
    (-0.46, -1.32, 46, 0.75, 2),
    (1.36, -1.32, 16, 0.96, 0),
]


def tray(g, small=False, empty=False):
    skylight()
    glass = material(
        "Pressed glass",
        "f9ffff" if empty else "eafafb",
        0.043,
        trans=1,
        ior=1.49,
        through=0.998 if empty else 0.966,
    )
    profile = [
        (-0.49, 0.012),
        (-0.32, 0.012),
        (-0.234, 0.031),
        (-0.18, 0.076),
        (-0.14, 0.151),
        (-0.084, 0.435),
        (0.005, 0.873),
        (0.038, 0.897),
        (0.05, 0.949),
        (0.032, 0.982),
        (0, 0.993),
        (-0.065, 0.991),
        (-0.106, 0.971),
        (-0.128, 0.909),
        (-0.25, 0.317),
        (-0.281, 0.243),
        (-0.339, 0.192),
        (-0.4, 0.17),
        (-0.5, 0.16),
        (-0.63, 0.16),
    ]
    rings("Glass", [rectangle(3.74 + d, 2.5 + d, 0.77 + d, z, 22) for d, z in profile], glass, g)
    if empty:
        return
    water = material("Water", "f6fcff", 0.042, trans=0.995, ior=1.333, through=0.984)
    n = 42 if small else 136

    def outline(delta, h):
        return rectangle(3.74 + delta, 2.5 + delta, 0.77 + delta, h, 12, n)

    rows = [
        outline(d, z)
        for d, z in [
            (-0.38, 0.169),
            (-0.26, 0.264),
            (-0.157, 0.721),
            (-0.178, 0.729),
            (-0.196, 0.70),
        ]
    ]
    rim = outline(-0.244, 0.682)
    wakes = [
        (a, b, cos(radians(angle)), sin(radians(angle)), size) for a, b, angle, size, _ in fleet
    ]
    for i in range(n, 0, -1):
        pts = []
        for u, v, _ in rim:
            x = u * i / n
            y = v * i / n
            z = 0.68 + 0.002 * sin(x * 6 + y * 11) + 0.001 * sin(x * 11 - y * 6)
            for a, b, u1, v1, size in wakes:
                dist = sqrt((x - a) ** 2 + (y - b) ** 2)
                if dist < 1.6:
                    z += 0.013 * (1 - dist / 1.6) ** 2 * sin(24 * dist)
                    if not small and dist < 1.1:
                        # A capillary ridge traces the waterline. A low ring
                        # spreads outwards and breaks up the window reflection.
                        dx, dy = (x - a) / size, (y - b) / size
                        across = abs(dy * u1 - dx * v1) / 0.275
                        along = abs(dx * u1 + dy * v1) / 0.613
                        q = (along**3 + across**3) ** (1 / 3) - 1
                        z += 0.026 * exp(-24 * q * q) - 0.008 * exp(-19 * (q - 0.29) ** 2)
                        if q > 0:
                            z += 0.006 * sin(14 * q) * exp(-q * 1.6)
            pts.append((x, y, z))
        rows.append(pts)
    rings("Surface", rows, water, g)
    colors = [
        (material("Dyed paper", a, 0.67, bump=(114, 0.0017)), material("Cut", b, 0.72))
        for a, b in [("e0452b", "ff9985"), ("184ec7", "7fa1eb"), ("ffab19", "ffdc91")]
    ]
    for x, y, angle, size, col in fleet:
        ob = group((x, y, 0.688), g, radians(angle), size)
        ob.rotation_euler.x = random.uniform(-0.065, 0.065)
        ob.rotation_euler.y = random.uniform(-0.058, 0.058)
        if not small:
            ob.location.z -= 0.024
        boat(ob, *colors[col], small)
