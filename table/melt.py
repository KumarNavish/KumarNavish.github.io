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
        from kinetic import freeze
        from studio import (
            B,
            ball,
            clear,
            group,
            material,
            rings,
            skylight,
            tube,
            window,
        )

        rng = Random(23)
        base = group()
        beam, pans = balance(base, ice=True, small=preview, loaded=False)
        self.base, self.arm, left, right = freeze([base, beam, pans[-1], pans[1]])
        self.pans = {-1: left, 1: right}
        skylight()
        window((6.12, 7.1, 5.6), (2.5, 3.8), 320, (0.9, 0.97, 1))
        # A second broad window behind the sieve. Keep the room bright
        # through the ice, including along internally reflected paths.
        window((2.5, 4.5, 2.1), (4.6, 2.8), 170, (0.94, 0.98, 1))
        self.day = B.data.lights["Day"]
        self.day.energy = 2.14
        self.room = B.context.scene.world.node_tree.nodes.get("Background")
        self.room.inputs[1].default_value = 0.78
        for ob in B.context.scene.objects:
            if ob.name.startswith("Stock") and not ob.visible_camera:
                ob.visible_transmission = False
        cycles = B.context.scene.cycles
        cycles.max_bounces = 15
        cycles.transmission_bounces = 14
        cycles.transparent_max_bounces = 20
        ice = material("Ice", "d6f2ff", 0.094, trans=0.96, ior=1.31, bump=(8, 0.013), coat=0.41)
        air = material("Trapped air", "fafcff", 0.08, trans=1, ior=0.76)
        # A wet film optically couples the touching chips. The unscattered
        # part sees the next interface. The rest refracts and scatters.
        chips = clear(
            material(
                "Crushed ice",
                "e1f6ff",
                0.115,
                trans=0.91,
                ior=1.22,
                bump=(11, 0.007),
                coat=0.26,
                through=0.987,
            ),
            0.32,
        )
        fracture = material("Hairline", "fcffff", 0.16, trans=0.93, ior=0.81)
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
        from frost import melt

        water = melt()
        film = clear(melt(), 0.82)
        import numpy as np

        self.pools = {}
        self.crests = {}
        self.spray = {}
        self.dew = []
        for pan_root in self.pans.values():
            for _ in range(27):
                a = rng.uniform(0, 2 * pi)
                radius = rng.uniform(0.45, 1.15)
                pos = (radius * cos(a), radius * sin(a), -0.23 + 0.136 * radius**2)
                self.dew.append((ball(pos, 1, water, pan_root, 9), rng.uniform(0.012, 0.046)))
        for side in (-1, 1):

            def row(d, h, side=side):
                def rim(t):
                    r = d * (
                        1 + 0.08 * sin(3 * t + side) + 0.049 * sin(7 * t) + 0.033 * sin(t * 12)
                    )
                    z = h + (0.0011 * sin(6 * r * sin(t) + 3 * r * cos(t)) if h > 0.025 else 0)
                    return r * cos(t), r * sin(t) * 0.78, z

                return [rim(2 * pi * j / 120) for j in range(120)]

            pool = rings(
                "Pool",
                [
                    row(d, h)
                    for d, h in [
                        (0.32, 0.001),
                        (0.96, 0.001),
                        (1, 0.006),
                        (0.993, 0.021),
                        (0.97, 0.032),
                    ]
                    + [(0.94 - j * 0.018, 0.038) for j in range(52)]
                ],
                film,
            )
            pool.location = (side * 2.41, -0.38, 0)
            self.pools[side] = pool
            self.crests[side] = np.array([v.co[:] for v in pool.data.vertices], dtype=np.float32)
            self.spray[side] = []
            for _ in range(17):
                a = rng.uniform(0, 2 * pi)
                d = rng.uniform(1.15, 1.39)
                r = rng.uniform(0.018, 0.063)
                self.spray[side].append(
                    (ball((0, 0, 0), 1, water, None, 10), d * cos(a), d * sin(a) * 0.78, r)
                )
        self.drops = []
        for k, spec in enumerate(drops):
            droplet = ball((0, 0, 0), 1, water, None, 18)
            trail = ball((0, 0, 0), 1, water, None, 10)
            self.drops.append((droplet, trail))

    def pose(self, f):
        a = tilt(f)
        self.arm.location = (0, 0, PIVOT)
        self.arm.rotation_euler.y = a
        warm = ease((f - 52) / 54)
        self.day.color = (1, 0.942 - 0.025 * warm, 0.84 - 0.077 * warm)
        self.day.energy = 2.14 + 0.17 * warm
        self.room.inputs[1].default_value = 0.78 + 0.018 * warm
        for side, part in self.pans.items():
            part.location = pan(HERO, side, a)
        for i, (ob, vol) in enumerate(self.pieces):
            q = fraction(i, f)
            k = q * (1 if i < 2 else self.ratio)
            ob.scale = (max(k, 0.00001),) * 3
            x, y = ob.location.xy
            ob.location.z = -0.188 + 0.135 * (x * x + y * y) + (0.47 if i < 2 else 0.18) * k
            ob.location.z += ob.get("layer", 0) * fraction(16, f)
        import numpy as np

        for bead, r in self.dew:
            bead.hide_render = not warm
            r *= warm
            bead.scale = (r, r, 1.28 * r)
        area = {1: 0, -1: 0}
        waves = {1: [], -1: []}
        for j, spec in enumerate(drops):
            side, t, _, _ = spec
            x, y, z, k = drop(spec, f)
            d, trail = self.drops[j]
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
            if 0 < u < 9:
                waves[side].append((x, y, u))
            area[side] += (0.025 if t == 209 else 0.18) * ease((u + 1) / 4)
        for side, ob in self.pools.items():
            k = sqrt(area[side])
            ob.hide_render = k == 0
            ob.scale = (max(k, 0.0001), max(k, 0.0001), 1)
            points = self.crests[side].copy()
            top = points[600:]
            for x, y, t in waves[side]:
                radius = np.hypot(
                    ob.location.x + k * top[:, 0] - x, ob.location.y + k * top[:, 1] - y
                )
                d = radius - 0.086 * t
                top[:, 2] += 0.016 * sin(pi * t / 9) * np.cos(26 * d) * np.exp(-55 * d * d)
            ob.data.vertices.foreach_set("co", points.ravel())
            ob.data.update()
            for bead, x, y, r in self.spray[side]:
                bead.hide_render = k < 0.2
                bead.location = (ob.location.x + x * k, ob.location.y + y * k, 0.001)
                bead.scale = (r * k, r * k, 0.56 * r * k)
        return camera(f)
