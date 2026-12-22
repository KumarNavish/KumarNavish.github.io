"""A single tray with nine identifiable hulls. Positions are in desk space."""

from math import cos, exp, pi, radians, sin

from votes import bounded, ease

STEPS = (0, 48, 96, 168, 276)
FLEET = [
    (0, -0.38, 0, 30),
    (-1.62, -0.15, 1, -18),
    (-3.12, -0.91, 2, 62),
    (2.72, 1.91, 1, -7),
    (-2.87, 1.58, 0, 36),
    (3.13, -2.40, 1, -34),
    (-1.46, -2.24, 0, 6),
    (0.16, 2.56, 2, 39),
    (3.27, 0.59, 2, 54),
]
COLOURS = ("e0452b", "204fc0", "f09c13")
ANGLES = (radians(22), radians(158), radians(-116))
REACH = 1.28
SURFACE = 0.697


def hull_scale(i):
    return 1.35 * (0.735 if i == 0 else 0.68)


def stationary(f):
    for a, b in [(0, 4), (40, 51), (83, 99), (157, 172), (198, 205), (263, 275)]:
        if a <= f <= b:
            return a
    return f


def camera(f):
    return (18.9, 0, 0.85, 35)


def displacement(i, f):
    _, _, c, _ = FLEET[i]
    if i == 0:
        return ease((f - 172) / 26), ANGLES[1] + (ANGLES[0] - ANGLES[1]) * ease((f - 205) / 25)
    return ease((f - 99 - (i % 3) * 3) / 42), ANGLES[c]


def bob(i, f):
    q = (f - 4) / 36
    return sin(pi * bounded(q)) ** 2 * sin(q * 3 * pi + i * 1.26)


def location(i, f):
    x, y, _, _ = FLEET[i]
    u, a = displacement(i, f)
    return x + u * REACH * cos(a), y + u * REACH * sin(a)


def pose(i, f):
    x, y = location(i, f)
    _, _, c, heading = FLEET[i]
    drift = ease((f - 99 - (i % 3) * 3) / 42)
    lift = 0
    if i == 0:
        lift = 7.85 * (ease((f - 51) / 30) - ease((f - 231) / 18))
        drift = ease((f - 205) / 25)
    pulse = bob(i, f)
    wake = sin(bounded((f - 99) / 58) * pi) ** 2
    rock = wake * sin(0.48 * f + i)
    if i == 0:
        t = max(0, f - 249)
        rock -= 1.38 * exp(-0.23 * t) * sin(0.72 * t) * (1 - ease((t - 8) / 6))
    z = SURFACE - 0.148 * hull_scale(i) + lift + 0.028 * pulse + 0.032 * rock
    target = ANGLES[c] + (pi if c == 2 else -pi if c == 1 else 0)
    yaw = radians(heading) * (1 - drift) + target * drift + 0.07 * pulse + 0.06 * rock
    return (x, y, z), (
        0.11 * pulse + 0.095 * rock,
        0.093 * pulse + 0.078 * rock + 0.15 * sin(lift * 0.8),
        yaw,
    )


def cord(i, f):
    x, y, _, _ = FLEET[i]
    q, a = displacement(i, f)
    # Curl the slack around the pin. The ends meet as a loop on the
    # surface and the arc uncoils into a line of the same length.
    start = 0
    end = pi
    for _ in range(25):
        k = 0.5 * (end + start)
        if sin(k) > k * q:
            start = k
        else:
            end = k
    half = 0.5 * (start + end)
    angle = a
    points = []
    for j in range(41):
        t = j / 40
        b = half * (2 * t - 1)
        scale = REACH / (2 * half)
        dx = scale * (sin(b) + sin(half))
        dy = scale * (cos(half) - cos(b))
        points.append(
            (
                x + dx * cos(angle) - dy * sin(angle),
                y + dy * cos(angle) + dx * sin(angle),
                SURFACE
                + 0.016
                + 0.007 * sin(2 * pi * t + 0.31 * f) * sin(pi * t) * (1 - q) * abs(bob(i, f)),
            )
        )
    return points


class BoatSet:
    def __init__(self, preview, morning=True):
        import numpy as np

        from studio import B, ball, bar, group, loop, material, rings, tube
        from water import boat, rectangle, tray

        if morning:
            # Take the flags and sill out of the room. Leave only sky,
            # the two windows and the paper in the reflected hemisphere.
            for ob in B.context.scene.objects:
                if ob.name.startswith("Stock") and not ob.visible_camera:
                    ob.hide_render = True
            world = B.context.scene.world.node_tree.nodes.get("Background")
            world.inputs[0].default_value = (0.83, 0.99, 1, 1)
            world.inputs[1].default_value = 0.96
            # Cool skylight on the paper keeps the transmitted shadow light.
            B.data.lights["Day"].color = (0.95, 0.99, 1.0)
            # The paper has to read through both the water and the thick base.
            from studio import rgb

            tree = B.data.objects["Page"].active_material.node_tree
            dot = next(n for n in tree.nodes if n.type == "VALTORGB")
            dot.color_ramp.elements[0].color = rgb("aabde3")
            dot.color_ramp.elements[0].position = 0.052
            dot.color_ramp.elements[1].position = 0.071
        cycles = B.context.scene.cycles
        cycles.max_bounces = 16
        cycles.transmission_bounces = 15
        cycles.glossy_bounces = 9
        glass = group()
        glass.scale = (1.22, 1.42, 1)
        tray(glass, empty=True)
        if morning:
            # A broad low-intensity window falls across the shallow water.
            from studio import aim

            # The thicker rolled lip scatters light. Allow the internally
            # reflected paths to reach the sky even at a grazing angle.
            cycles.max_bounces = 24
            cycles.transmission_bounces = 22
            cycles.glossy_bounces = 16
            rim = glass.children[0].active_material.node_tree.nodes["Principled BSDF"]
            rim.inputs["Base Color"].default_value = rgb("e5fffd")
            rim.inputs["Roughness"].default_value = 0.068
            rim.inputs["Transmission Weight"].default_value = 0.957
            rim.inputs["IOR"].default_value = 1.46
            high = B.data.objects["Window.002"]
            high.location = (-1.83, 9.1, 6.6)
            high.data.energy = 340
            high.data.size = 4.55
            high.data.size_y = 3.45
            aim(high, (0, 0, 0))
        water = material(
            "Water", "f5ffff" if morning else "fdffff", 0.050, trans=0.999, ior=1.333, through=0.999
        )

        # Make the meniscus and the free surface part of one closed volume.
        # The field inside the rim is evaluated afresh at each absolute time.
        def outline(x, y, r, z):
            return rectangle(x, y, r, z, 12, 48)

        rows = [
            outline(4.16, 3.02, 0.54, 0.185),
            outline(4.24, 3.18, 0.61, 0.31),
            outline(4.33, 3.27, 0.68, 0.718),
            outline(4.30, 3.24, 0.67, 0.724),
        ]
        edge = np.array(outline(4.27, 3.21, 0.65, SURFACE))
        self.start = len(rows) * len(edge)
        self.depth = 164
        for j in range(self.depth, 0, -1):
            row = edge.copy()
            row[:, :2] *= j / self.depth
            rows.append(row.tolist())
        self.surface = rings("Surface", rows, water).data
        # The base is ground flat. Interpolating the curved rim normals
        # across either broad face would make the whole tray act as a lens.
        for mesh in (glass.children[0].data, self.surface):
            for face in mesh.polygons[-2:]:
                face.use_smooth = False
        self.vertices = np.asarray(rows, dtype=np.float32).reshape(-1, 3)
        self.rest = np.full(len(self.vertices) - self.start, SURFACE, dtype=np.float32)
        self.weight = np.minimum(np.arange(len(self.rest)) / (len(edge) * 5), 1.0)
        paper = [material("Dyed paper", k, 0.77, bump=(106, 0.002)) for k in COLOURS]
        threads = [
            material("Cotton thread", k, 0.67, bump=(140, 0.0006))
            for k in ("cd2d16", "133bab", "da7906")
        ]
        white = material("Paper inside", "fffdf8", 0.81, bump=(114, 0.0017))
        edge = material("Cut fibre", "f1dfbc", 0.86, bump=(96, 0.002))
        brass = material("Tack", "ebb764", 0.24, 0.91)
        self.hulls = []
        self.strings = []
        for i, (x, y, c, _) in enumerate(FLEET):
            ob = group(scale=hull_scale(i))
            boat(ob, paper[c], edge, False, white)
            self.hulls.append(ob)
            bar((x, y, 0.17), (x, y, 0.725), 0.019, brass, None, 16)
            ball((x, y, 0.727), 0.067, threads[c], None, 18)
            loop((x, y, 0.716), 0.078, 0.011, brass, None, n=26)
            rope = tube([cord(i, 0)], (0.026 if i == 0 else 0.022) * 4 / 3, threads[c], None, res=2)
            self.strings.append(rope.data.splines[0].points)
        self.end = ball((0, 0, 0), 0.056, threads[0], None, 18)

    def pose(self, f):
        import numpy as np

        x, y = self.vertices[self.start :, :2].T
        level = self.rest.copy()
        for i, hull in enumerate(self.hulls):
            pos, turn = pose(i, f)
            hull.location = pos
            hull.rotation_euler = turn
            dx, dy = x - pos[0], y - pos[1]
            a = turn[2]
            k = hull_scale(i)
            u = np.abs(dx * cos(a) + dy * sin(a)) / (0.752 * k)
            v = np.abs(dy * cos(a) - dx * sin(a)) / (0.348 * k)
            d = (u**3 + v**3) ** (1 / 3) - 1
            wet = 1 - ease((pos[2] + 0.148 * k - SURFACE - 0.03) / 0.16)
            level += wet * (0.022 * np.exp(-27 * d * d) - 0.004 * np.exp(-19 * (d - 0.29) ** 2))
            # The disturbance starts at the hull and propagates outwards.
            events = (
                [(4, 28, 0.009), (101 + 5 * (i % 3), 48, 0.024)]
                if i
                else [(4, 28, 0.01), (55, 24, 0.034), (245, 18, 0.044)]
            )
            for start, duration, height in events:
                t = f - start
                if 0 < t < duration:
                    cx, cy = location(i, f - 4)
                    r = np.hypot(x - cx, y - cy)
                    wave = r - 0.25 - 0.023 * t
                    level += (
                        0.26
                        * height
                        * sin(pi * t / duration) ** 2
                        * np.cos(19 * wave)
                        * np.exp(-5 * wave**2)
                    )
        self.vertices[self.start :, 2] = SURFACE + (level - SURFACE) * self.weight
        self.surface.vertices.foreach_set("co", self.vertices.ravel())
        self.surface.update()
        for i, points in enumerate(self.strings):
            rope = cord(i, f)
            points.foreach_set("co", [a for p in rope for a in (*p, 1)])
            if not i:
                self.end.location = rope[-1]
                self.end.hide_render = not 53 <= f < 249
        return camera(f)
