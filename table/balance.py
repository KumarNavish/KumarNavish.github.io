"""A turned foot, knife-edge beam and two suspended weighing pans."""

import random
from math import cos, pi, radians, sin, tau

from mathutils import Quaternion

from studio import B, V, Y, ball, bar, box, group, lathe, loop, material, place, tube


def chain(start, end, mat, root, small):
    a = V(start)
    d = V(end) - a
    v = d.normalized()
    u = v.cross(V((0, 1, 0))).normalized()
    w = v.cross(u)
    if small:
        tube([[a, a + d]], 0.018, mat, root)
        return
    rings = []
    n = int(d.length / 0.087)
    for i in range(n):
        mid = a + d * ((i + 0.5) / n)
        axis = (u + w).normalized() if i % 2 else (u - w).normalized()
        rings.append(
            [
                mid + 0.060 * cos(tau * j / 14) * v + 0.028 * sin(tau * j / 14) * axis
                for j in range(14)
            ]
        )
    tube(rings, 0.0085, mat, root, True, 1)


def mark(pan, label, r, depth, mat):
    try:
        font = B.data.fonts.load(
            "/usr/share/fonts/truetype/liberation/LiberationSerif-Bold.ttf", check_existing=True
        )
    except RuntimeError:
        font = B.data.fonts[0]
    for i, letter in enumerate(label):
        a = (i - (len(label) - 1) / 2) * 0.151
        f = B.data.curves.new("Inlay", "FONT")
        f.font = font
        f.body = letter
        f.align_x = "CENTER"
        f.align_y = "CENTER"
        f.extrude = 0.001
        f.size = 0.248
        f.bevel_depth = 0.001
        ob = place(
            B.data.objects.new("Engraved letter", f), (r * sin(a), -r * cos(a), depth), pan, mat
        )
        ob.rotation_euler = (radians(100), 0, a)


def marble(pos, hue, root):
    m = material("Art glass", hue, 0.082, trans=0.86, ior=1.51, bump=(16, 0.0007), coat=0.42)
    ball(pos, 0.505, m, root, 60)
    air = material("Seed", "ffffff", 0.06, trans=1, ior=0.665)
    for i in range(8):
        p = V(pos) + V([random.uniform(-0.25, 0.25) for _ in range(3)])
        ball(p, random.uniform(0.004, 0.015), air, root, 6)


def balance(g, ice=False, small=False, loaded=True):
    brass = material("Brushed brass", "daa45b", 0.26, 0.93, bump=(26, 0.00038))
    bright = material("Burnished edge", "efbb71", 0.155, 0.97, bump=(41, 0.0006))
    deep = material("Recess", "6e4823", 0.34, 0.89, bump=(35, 0.001))
    patina = material("Oxide", "342319", 0.58, 0.42)
    bronze = material("Pan", "dfae69", 0.30, 0.90, bump=(60, 0.00022))
    lathe(
        [
            (0.87, 0.006),
            (0.90, 0.022),
            (0.92, 0.055),
            (0.92, 0.09),
            (0.91, 0.125),
            (0.87, 0.143),
            (0.86, 0.17),
            (0.82, 0.186),
            (0.81, 0.217),
            (0.77, 0.247),
            (0.69, 0.278),
            (0.56, 0.3),
            (0.45, 0.33),
            (0.34, 0.367),
            (0.30, 0.394),
            (0.26, 0.44),
            (0.25, 0.477),
            (0.22, 0.5),
        ],
        brass,
        g,
    )
    for r, z, d, m in [
        (0.913, 0.09, 0.012, bright),
        (0.864, 0.151, 0.009, deep),
        (0.806, 0.218, 0.011, bright),
        (0.52, 0.312, 0.008, deep),
        (0.26, 0.453, 0.023, bright),
    ]:
        loop((0, 0, z), r, d, m, g)
    lathe(
        [
            (0.222, 0.47),
            (0.23, 0.51),
            (0.226, 0.54),
            (0.197, 0.569),
            (0.174, 0.612),
            (0.171, 0.675),
            (0.18, 0.687),
            (0.18, 0.727),
            (0.154, 0.763),
            (0.128, 3.02),
            (0.16, 3.062),
            (0.166, 3.10),
            (0.142, 3.13),
            (0.141, 3.73),
            (0.19, 3.86),
            (0.165, 4.02),
            (0.09, 4.148),
            (0.09, 4.21),
        ],
        brass,
        g,
    )
    for z, r in [
        (0.548, 0.214),
        (0.704, 0.18),
        (0.79, 0.154),
        (3.005, 0.13),
        (3.094, 0.17),
        (4.19, 0.10),
    ]:
        loop((0, 0, z), r, 0.011, bright, g)
    ball((0, 0, 4.236), (0.105, 0.105, 0.139), bright, g)
    beam = group((0, 0, 3.905), g)
    beam.rotation_euler.y = radians(-8.8 if ice else -8.3)
    # A pierced bow with a narrow spine and pivot bosses at each end.
    for side in (-1, 1):
        x = 2.44 * side
        for sign in (-1, 1):
            pts = []
            for i in range(34):
                t = i / 33
                pts.append((x * t, 0, sign * (0.061 + 0.104 * (1 - t) + 0.049 * sin(pi * t))))
            tube([pts], 0.057 if not loaded else 0.042, bright, beam)
        for u in (0.155, 0.85):
            h = 0.061 + 0.104 * (1 - u) + 0.049 * sin(pi * u)
            bar((u * x, 0, -h), (u * x, 0, h), 0.036, brass, beam)
        bar((x, -0.11, 0), (x, 0.11, 0), 0.101, brass, beam)
        ball((x, -0.115, 0), (0.058, 0.028, 0.058), bright, beam)
    for a, b, r, m in [
        (0.21, -0.21, 0.254, brass),
        (-0.21, -0.247, 0.221, bright),
        (-0.247, -0.26, 0.177, deep),
        (-0.26, -0.299, 0.161, brass),
        (-0.3, -0.34, 0.083, bright),
    ]:
        bar((0, a, 0), (0, b, 0), r, m, beam)
    box((0, -0.342, 0), (0.12, 0.005, 0.018), patina, beam).rotation_euler.y = 0.68

    # Calibrated crescent and pointer.
    def angle(r, a, y):
        return (r * sin(a), y, 3.905 - r * cos(a))

    arc = [angle(0.86, radians(i / 2), -0.22) for i in range(-44, 45)]
    tube([arc], 0.032, brass, g)
    for i in range(-10, 11):
        a = radians(2 * i)
        bar(
            angle(0.86, a, -0.23), angle(0.74 if i % 5 == 0 else 0.79, a, -0.23), 0.009, deep, g, 10
        )
    bar((0, -0.265, -0.13), (0, -0.265, -0.8), 0.018, bright, beam)
    ball((0, -0.265, -0.8), 0.035, deep, beam)
    pans = {}
    for side in (-1, 1):
        x = side * 2.44
        pan = group((x, 0, -2.54), beam)
        pans[side] = pan
        # Put the hanger directly below the end of the inclined beam.
        pan.location = V((x, 0, 0)) + Quaternion(Y, -beam.rotation_euler.y) @ V((0, 0, -2.54))
        pan.rotation_euler.y = -beam.rotation_euler.y
        loop((0, 0, 2.432), 0.105, 0.022, bright, pan, Y)
        bar((0, 0, 2.306), (0, 0, 2.357), 0.053, brass, pan)
        for phi in (pi / 2, pi * 7 / 6, pi * 11 / 6):
            u, v = cos(phi), sin(phi)
            p = (1.226 * u, 1.226 * v, 0.048)
            loop(p, 0.051, 0.014, bright, pan, (-v, u, 0), 28)
            chain((p[0], p[1], 0.087), (0.035 * u, 0.035 * v, 2.322), bright, pan, small)
        loop((0, 0, 0), 1.247, 0.042, bright, pan)
        if ice:
            from frost import frozen

            frozen(pan, side, bright, small, loaded)
        else:
            lathe(
                [
                    (0.001, -0.451),
                    (0.33, -0.438),
                    (0.61, -0.40),
                    (0.87, -0.341),
                    (1.09, -0.282),
                    (1.186, -0.241),
                    (1.217, -0.196),
                    (1.25, -0.008),
                    (1.248, 0.008),
                    (1.211, 0.012),
                    (1.172, -0.168),
                    (1.139, -0.21),
                    (0.96, -0.28),
                    (0.68, -0.355),
                    (0.34, -0.391),
                    (0.001, -0.405),
                ],
                bronze,
                pan,
                n=160,
            )
            loop((0, 0, -0.213), 1.205, 0.016, bright, pan)
            mark(pan, "RIGHT" if side < 0 else "WRONG", 1.237, -0.106, patina)
            if not loaded:
                continue
            if side < 0:
                marble((-0.49, -0.145, 0.17), "e0452b", pan)
                marble((0.495, 0.115, 0.164), "0c4dfe", pan)
            else:
                marble((-0.08, -0.045, 0.106), "ffa51c", pan)
    if ice and loaded:
        from frost import thaw

        thaw(g, small)
    return beam, pans
