"""The shared table. The cloth is a small prop for the wide shot only."""

from math import cos, exp, radians, sin

from balance import balance
from studio import V, ball, bar, group, material, mesh, tube
from water import tray


def swatch(g):
    silk = material("Silk", "f0e7d5", 0.32, bump=(145, 0.0007))
    b = silk.node_tree.nodes.get("Principled BSDF")
    b.inputs["Sheen Weight"].default_value = 0.53
    (b.inputs.get("Anisotropic") or b.inputs["Anisotropic IOR Level"]).default_value = 0.51
    gold = material("Pin", "eeb868", 0.18, 0.94)
    red = material("Enamel", "e0452b", 0.17, coat=0.6)
    pins = [(-1.4, -1.02), (0.97, -0.83), (-0.92, 0.98)]

    def drape(x, y):
        phase = x + 0.29 * y + 0.099 * sin(3 * y + 2 * x) + 0.04 * sin(4 * x + 5 * y)
        fold = (
            0.17 * (1 + sin(6 * phase))
            + 0.05 * (1 + cos(10 * phase - 3 * y))
            + 0.024 * sin(x * 12 + y * 5)
        )
        lift = 0.6 * exp(-((x - 1.66) ** 2 + (y - 0.91) ** 2) * 2.1)
        for a, c in pins:
            fold *= 1 - exp(-((a - x) ** 2 + (c - y) ** 2) * 8)
        return (
            x + 0.1 * sin(3 * y + x) + 0.07 * sin(7 * y + x),
            y + 0.156 * cos(x * 3 + y * 0.25) + 0.09 * sin(x * 6 - y),
            0.023 + lift + fold,
        )

    n = 144
    v = [
        drape((2 * i / n - 1) * 1.83, (2 * j / n - 1) * 1.39)
        for j in range(n + 1)
        for i in range(n + 1)
    ]
    faces = [
        (k, k + 1, k + n + 2, k + n + 1)
        for j in range(n)
        for k in range(j * (n + 1), j * (n + 1) + n)
    ]
    cloth = mesh("Swatch", v, faces, silk, g, smooth=True)
    cloth.modifiers.new("Weave", "SOLIDIFY").thickness = 0.009
    tube([v[: n + 1], v[-n - 1 :], v[:: n + 1], v[n :: n + 1]], 0.017, silk, g)
    for a, c in pins:
        foot = V(drape(a, c))
        head = foot + V((0.09 * a, 0.052 * c, 0.61))
        bar(foot, head, 0.015, gold, g)
        ball(head, 0.091, red, g)


def opening():
    balance(group((-2.65, 2.48, 0), angle=radians(3), scale=0.618), False, True)
    balance(group((2.39, 2.6, 0), angle=radians(8), scale=0.612), True, True)
    tray(group((1.92, -1.79, 0), angle=radians(-8), scale=0.64), True)
    swatch(group((-2.85, -1.88, 0), angle=radians(12)))
