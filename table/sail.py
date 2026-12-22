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
    z = SURFACE + lift + 0.041 * pulse + 0.052 * rock
    target = ANGLES[c] + (pi if c == 2 else -pi if c == 1 else 0)
    yaw = radians(heading) * (1 - drift) + target * drift + 0.07 * pulse + 0.06 * rock
    return (x, y, z), (
        0.11 * pulse + 0.095 * rock,
        0.093 * pulse + 0.078 * rock + 0.15 * sin(lift * 0.8),
        yaw,
    )


def cotton(name, colour, grain=False):
    from studio import material, rgb

    m = material(name, colour, 0.81)
    n = m.node_tree.nodes
    n.clear()
    link = m.node_tree.links.new
    vec = n.new("ShaderNodeNewGeometry")
    dot = n.new("ShaderNodeVectorMath")
    dot.operation = "DOT_PRODUCT"
    link(vec.outputs["Normal"], dot.inputs[0])
    dot.inputs[1].default_value = (-0.68, -0.29, 0.67)
    level = n.new("ShaderNodeMapRange")
    link(dot.outputs["Value"], level.inputs[0])
    level.inputs[1].default_value = -1
    level.inputs[2].default_value = 1
    level.inputs[3].default_value = 0.81 if colour == "fffdf6" else (0.34 if grain else 0.68)
    level.inputs[4].default_value = 1.28
    base = n.new("ShaderNodeRGB")
    base.outputs[0].default_value = rgb(colour)
    tint = base.outputs[0]
    if grain:
        coordinates = n.new("ShaderNodeTexCoord")
        fibers = n.new("ShaderNodeVectorMath")
        fibers.operation = "MULTIPLY"
        fibers.inputs[1].default_value = (12, 42, 48)
        link(coordinates.outputs["Object"], fibers.inputs[0])
        tex = n.new("ShaderNodeTexNoise")
        link(fibers.outputs[0], tex.inputs[0])
        tex.inputs["Scale"].default_value = 1
        texture = n.new("ShaderNodeMapRange")
        link(tex.outputs["Fac"], texture.inputs[0])
        texture.inputs[1].default_value = 0.28
        texture.inputs[2].default_value = 0.72
        texture.inputs[3].default_value = 0.72
        texture.inputs[4].default_value = 1.28
        mul = n.new("ShaderNodeVectorMath")
        mul.operation = "SCALE"
        link(tint, mul.inputs[0])
        link(texture.outputs[0], mul.inputs["Scale"])
        tint = mul.outputs[0]
        contact = n.new("ShaderNodeAmbientOcclusion")
        contact.samples = 2
        contact.inputs["Distance"].default_value = 0.18
        link(tint, contact.inputs[0])
        tint = contact.outputs[0]
    emission = n.new("ShaderNodeEmission")
    link(tint, emission.inputs[0])
    link(level.outputs[0], emission.inputs[1])
    link(emission.outputs[0], n.new("ShaderNodeOutputMaterial").inputs[0])
    return m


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
    def __init__(self, preview):
        from studio import B

        old = set(B.data.objects)
        from glazes import wet
        from studio import ball, bar, group, loop, rings, tube
        from water import boat, rectangle, tray

        g = group()
        g.scale = (1.22, 1.42, 1)
        tray(g, empty=True)
        glass = wet("Water", 0.127)
        rings(
            "Surface",
            [
                rectangle(4.29, 3.24, 0.61, 0.24),
                rectangle(4.31, 3.26, 0.62, 0.681),
                rectangle(4.28, 3.23, 0.60, 0.702),
                rectangle(4.17, 3.12, 0.58, 0.69),
            ],
            glass,
        )
        self.fixed = set(B.data.objects) - old
        paper = [cotton("Matte paper", k, True) for k in COLOURS]
        threads = [cotton("Thread", k) for k in ("cc3018", "1743bc", "df8002")]
        white = cotton("Lining", "fffdf6", True)
        edge = cotton("Cut edge", "fff6e1")
        brass = cotton("Pins", "dba34d")
        self.hulls = []
        self.strings = []
        self.wakes = []
        for i, (x, y, c, _) in enumerate(FLEET):
            ob = group(scale=hull_scale(i))
            boat(ob, paper[c], edge, False, white)
            self.hulls.append(ob)
            bar((x, y, 0.597), (x, y, 0.725), 0.025, brass, None, 12)
            ball((x, y, 0.728), 0.068, threads[c], None, 12)
            loop((x, y, 0.71), 0.083, 0.012, brass, None, n=22)
            rope = tube([cord(i, 0)], 0.026 if i == 0 else 0.021, threads[c], None, res=1)
            self.strings.append(rope.data.splines[0].points)
            self.wakes.append(
                [loop((x, y, 0.708), 1, 0.017, wet("Wake", 0.42), None, n=42) for j in range(2)]
            )
        self.end = ball((0, 0, 0), 0.066, threads[0], None, 14)

        self.moving = set(B.data.objects) - old - self.fixed

    def back(self, scene, path):
        from PIL import Image

        from studio import B

        saved = scene.cycles.samples
        for ob in self.moving:
            ob.hide_render = True
        scene.cycles.samples = 32
        scene.cycles.use_denoising = True
        scene.render.filepath = str(path.resolve())
        B.ops.render.render(write_still=True)
        with Image.open(path) as image:
            self.fixed_image = image.copy()
        path.unlink()
        scene.cycles.use_denoising = False
        scene.cycles.samples = saved
        for ob in self.moving:
            ob.hide_render = False
        for ob in self.fixed:
            ob.hide_render = True

    def pose(self, f):
        shadows = [(x, y, 0.02, 1.2, 0.07) for x in range(-4, 5, 2) for y in (-3, 0, 3)]
        self.end.location = cord(0, f)[-1]
        self.end.hide_render = not 53 <= f < 249
        for i, ob in enumerate(self.hulls):
            pos, turn = pose(i, f)
            ob.location = pos
            ob.rotation_euler = turn
            ob.hide_render = False
            self.strings[i].foreach_set("co", [a for p in cord(i, f) for a in (*p, 1)])
            x, y, z = pos
            if z < 2:
                shadows.append((x, y, 0.02, 0.62, 0.37 * min(1, 2 - z)))
            for j, wake in enumerate(self.wakes[i]):
                start = (55 if f < 100 else 245) if not i else 101 + i % 3 * 3
                k = bounded((f - start - 5 * j) / (13 if i == 0 else 44))
                wake.hide_render = not 0 < k < 1
                r = 0.29 + 0.69 * k
                wake.scale = (r, r * 0.85, 0.018)
                wake.location = (*location(i, max(0, f - 5)), 0.702)
        return shadows
