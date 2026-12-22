"""A weighed pair of cubes and a sieve of crumbs."""

from math import cos, exp, pi, radians, sin, sqrt
from random import Random

from votes import HERO, PIVOT, bounded, ease, pan, response

STEPS = (0, 48, 156, 240)


def stationary(f):
    for lo, hi in [(0, 4), (40, 52), (149, 159), (225, 239)]:
        if lo <= f <= hi:
            return lo
    return f


def camera(f):
    t = ease((f - 159) / 49)
    return (15.4 - 1.32 * t, -0.1 * t, 1.88 - 0.14 * t, 31 - 2 * t, 0)


def fraction(i, f):
    if i < 2:
        return 1 - 0.084 * ease((f - 55) / 87)
    heat = bounded((f - 54 - (i * 7) % 24) / (57 + (i * 13) % 15))
    return (1 - heat * heat) ** 0.76


def tilt(f):
    if f < 48:
        t = max(0, f - 4)
        return radians(3.8) * exp(-t * 0.082) * sin(t * 0.348) * (1 - ease((t - 25) / 11))

    # Drive the damped pivot with the difference in remaining masses.
    def load(k):
        return fraction(0, k) ** 3 - sum(fraction(i, k) ** 3 for i in range(2, 32)) / 30

    q = sum(load(f - j) * (response(j + 1) - response(j)) for j in range(24))
    return radians(-17) * q


# Each bead starts as a pendant. At release it inherits the position of
# its pan, then follows a free fall. Pools grow at the impacts.
drops = [
    (1, 71, -0.24, -0.85),
    (1, 81, 0.43, -0.25),
    (-1, 88, 0.21, -0.4),
    (1, 92, -0.43, -0.88),
    (1, 101, 0.15, -0.36),
    (1, 109, 0.64, -0.46),
    (1, 117, -0.32, -0.37),
    (-1, 121, -0.26, -0.29),
    (1, 125, 0.22, -0.64),
    (1, 134, -0.05, -0.21),
    (1, 209, 0.04, -1.21),
]


def origin(side, release, x, y, f):
    u, v, z = pan(HERO, side, tilt(min(f, release)))
    return (
        u + x,
        v + y,
        z - 0.204 + 0.135 * (x * x + y * y) - (0.094 if release == 209 else 0.09),
    )


def drop(spec, f):
    release = spec[1]
    u, v, z = origin(*spec, f)
    dt = max(0, f - release)
    k = ease((f - release + 12) / 12)
    if release == 209:
        k = 0.55 * ease((f - 129) / 17) + 0.45 * ease((f - 174) / 34)
    return u, v, z - 0.048 * dt * dt, k


def volume(obj):
    mesh = next(child.data for child in obj.children if child.name.startswith("Thaw"))
    vs = [v.co.copy() for v in mesh.vertices]
    return abs(
        sum(
            vs[t.vertices[0]].dot(vs[t.vertices[1]].cross(vs[t.vertices[2]]))
            for t in mesh.loop_triangles
        )
        / 6
    )


class IceSet:
    def __init__(self, preview):
        from balance import balance
        from frost import cube
        from glazes import wet
        from kinetic import freeze
        from studio import ball, group, loop, material, rings, skylight, tube

        rng = Random(23)
        base = group()
        beam, pans = balance(base, ice=True, small=preview, loaded=False)
        self.base, self.arm, left, right = freeze([base, beam, pans[-1], pans[1]])
        self.pans = {-1: left, 1: right}
        skylight()
        ice = material(
            "Clear ice", "dbf5ff", 0.068, trans=0.99, ior=1.31, bump=(8, 0.012), coat=0.34
        )
        air = material("Trapped air", "f4fdff", 0.055, trans=1, ior=0.76)
        # Reflected rays still see the window at the depth limit.
        for m in (ice, air):
            nodes = m.node_tree.nodes
            link = m.node_tree.links.new
            output = nodes.get("Material Output").inputs[0]
            mix = nodes.new("ShaderNodeMixShader")
            depth = nodes.new("ShaderNodeMath")
            depth.operation = "GREATER_THAN"
            depth.inputs[1].default_value = 2.5
            link(nodes.new("ShaderNodeLightPath").outputs["Ray Depth"], depth.inputs[0])
            link(depth.outputs[0], mix.inputs[0])
            link(output.links[0].from_socket, mix.inputs[1])
            sky = nodes.new("ShaderNodeEmission")
            sky.inputs[0].default_value = (0.51, 0.77, 0.91, 1)
            link(sky.outputs[0], mix.inputs[2])
            link(mix.outputs[0], output)
        # Thin chips pass light through several overlapping layers. Resolve
        # their surface reflections separately so the bounce cap cannot turn
        # the centre of the heap opaque. The two large cubes refract the wire.
        chips = wet("Ice chips", 0.27, True)
        fracture = wet("Hairline", 0.62)
        self.pieces = []
        for x, y, a in [(-0.5, -0.13, -0.19), (0.495, 0.15, 0.14)]:
            ob = cube(left, (x, y, 0), (0.91, 0.89, 0.94), (0.02, -0.22 * x, a), ice, air, True)
            # Thin fissures end inside the ice and shrink with the block.
            tube(
                [
                    [
                        (0.2, -0.22, 0.4),
                        (0.11, -0.19, 0.21),
                        (0.14, -0.24, 0.17),
                        (-0.06, -0.32, -0.09),
                    ],
                    [(0.11, -0.19, 0.21), (-0.11, -0.18, 0.17), (-0.16, -0.11, 0.09)],
                    [(-0.39, -0.26, -0.24), (-0.22, -0.32, -0.1), (-0.18, -0.29, 0.05)],
                ],
                0.005,
                fracture,
                ob,
                False,
                1,
            )
            self.pieces.append((ob, volume(ob)))
        # A close-packed lower bed, and two successively smaller layers.
        for count, radius, z in [
            (1, 0, 0),
            (6, 0.446, 0),
            (12, 0.888, 0),
            (7, 0.574, 0.37),
            (3, 0.242, 0.37),
            (1, 0, 0.73),
        ]:
            for j in range(count):
                a = j * 2 * pi / count + 0.28 + z
                x, y = radius * cos(a), radius * sin(a)
                size = rng.uniform(0.34, 0.405)
                ob = cube(
                    right,
                    (x, y, 0),
                    (size, size * 0.95, size * 1.04),
                    (rng.uniform(-0.22, 0.22), rng.uniform(-0.2, 0.2), a + 0.16),
                    chips,
                    air,
                    False,
                )
                ob["layer"] = z
                self.pieces.append((ob, volume(ob)))
        # The roughened meshes themselves, rather than the bounding boxes,
        # determine the equal initial mass.
        self.ratio = (sum(v for _, v in self.pieces[:2]) / sum(v for _, v in self.pieces[2:])) ** (
            1 / 3
        )
        water = wet("Droplet", 0.92)
        film = wet("Thin water", 0.37)
        self.pools = {}
        for side in (-1, 1):

            def row(d, h, side=side):
                def rim(t):
                    r = d * (
                        1 + 0.08 * sin(3 * t + side) + 0.049 * sin(7 * t) + 0.033 * sin(t * 12)
                    )
                    return r * cos(t), r * sin(t) * 0.78, h

                return [rim(2 * pi * j / 120) for j in range(120)]

            pool = rings(
                "Pool",
                [
                    row(d, h)
                    for d, h in [
                        (0.95, 0.002),
                        (1, 0.018),
                        (0.99, 0.04),
                        (0.94, 0.048),
                        (0.86, 0.05),
                        (0.1, 0.05),
                    ]
                ],
                film,
            )
            pool.location = (side * 2.41, -0.38, 0)
            self.pools[side] = pool
        self.drops = []
        for k, spec in enumerate(drops):
            droplet = ball((0, 0, 0), 1, water, None, 18)
            trail = ball((0, 0, 0), 1, water, None, 10)
            wave = loop((0, 0, 0.052), 1, 0.032, water, None)
            self.drops.append((droplet, trail, wave))

    def pose(self, f):
        a = tilt(f)
        self.arm.location = (0, 0, PIVOT)
        self.arm.rotation_euler.y = a
        shadows = [(0, 0, 0.08, 0.91, 0.51)]
        for side, part in self.pans.items():
            part.location = pan(HERO, side, a)
            shadows.append((*part.location, 1.04, 0.21))
        for i, (ob, vol) in enumerate(self.pieces):
            q = fraction(i, f)
            k = q * (1 if i < 2 else self.ratio)
            ob.scale = (max(k, 0.00001),) * 3
            x, y = ob.location.xy
            ob.location.z = -0.188 + 0.135 * (x * x + y * y) + (0.47 if i < 2 else 0.18) * k
            ob.location.z += ob.get("layer", 0) * fraction(16, f)
        area = {1: 0, -1: 0}
        for j, spec in enumerate(drops):
            side, t, _, _ = spec
            x, y, z, k = drop(spec, f)
            d, trail, wave = self.drops[j]
            impact = t + sqrt(origin(*spec, t)[2] / 0.048)
            u = f - impact
            r = (0.151 / 5 if t == 209 else 0.075) * max(0.0001, k)
            d.hide_render = z < 0.04 or k == 0
            d.location = x, y, z
            d.scale = (r, r, r * (1.19 + 0.53 * exp(-0.8 * (f - t) ** 2)))
            trail.hide_render = d.hide_render or f < t + 1
            trail.location = x, y, z + 1.84 * r
            trail.scale = (r * 0.31, r * 0.31, r * 0.45)
            if t == 209 and f <= t and k > 0:
                # A thin neck under the forward wire, hidden once it breaks.
                trail.hide_render = False
                trail.location = x, y, z + 0.059
                trail.scale = (0.39 * r, 0.39 * r, 0.059)
            wave.hide_render = u < 0 or u >= 9
            wave.location = (x, y, 0.061)
            w = (0.08 + 0.084 * max(u, 0)) * (0.6 if t == 209 else 1)
            wave.scale = (w, w, max(0.001, 0.48 - u / 18))
            area[side] += 0.18 * ease((u + 1) / 4)
        for side, ob in self.pools.items():
            k = sqrt(area[side])
            ob.hide_render = k == 0
            ob.scale = (k, k, 1)
        return shadows

    def finish(self, page, f):
        import numpy as np
        from PIL import Image

        a = np.asarray(page, dtype=np.float32)
        strength = ease((f - 52) / 54)
        tint = 255 - 255 * ((255 - a) / 255) ** np.array(
            [1.13 + 0.12 * strength, 1.15 + 0.032 * strength, 1.10 - 0.042 * strength]
        )
        return Image.fromarray(tint.astype("uint8"))
