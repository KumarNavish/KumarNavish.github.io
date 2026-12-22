"""Shared tabletop, camera and small workshop tools. All distances in set units."""

import random
from math import cos, pi, radians, sin

import bpy
from mathutils import Vector

B = bpy
V = Vector
Z = (0, 0, 1)
Y = (0, 1, 0)
tau = 2 * pi


def rgb(s):
    def channel(x):
        x = int(x, 16) / 255
        return x / 12.92 if x < 0.04045 else ((x + 0.055) / 1.055) ** 2.4

    return tuple(channel(s[i : i + 2]) for i in (0, 2, 4)) + (1,)


def material(name, color, rough=0.35, metal=0, trans=0, ior=1.46, bump=None, coat=0, through=0.84):
    m = B.data.materials.new(name)
    m.use_nodes = True
    m.cycles.emission_sampling = "NONE"
    t = m.node_tree
    n = t.nodes
    l = t.links.new
    b = n.get("Principled BSDF")
    for k, v in [
        ("Base Color", rgb(color)),
        ("Roughness", rough),
        ("Metallic", metal),
        ("Transmission Weight", trans),
        ("IOR", ior),
        ("Coat Weight", coat),
        ("Coat Roughness", 0.075),
    ]:
        b.inputs[k].default_value = v
    if bump:
        tex = n.new("ShaderNodeTexCoord")
        f = n.new("ShaderNodeTexNoise")
        f.inputs["Scale"].default_value = bump[0]
        f.inputs["Detail"].default_value = 3.4
        l(tex.outputs["Object"], f.inputs[0])
        bn = n.new("ShaderNodeBump")
        bn.inputs["Strength"].default_value = 0.26
        bn.inputs["Distance"].default_value = bump[1]
        l(f.outputs["Fac"], bn.inputs["Height"])
        l(bn.outputs[0], b.inputs["Normal"])
        curve = n.new("ShaderNodeMapRange")
        for i, v in enumerate((0.23, 0.77, rough * 0.57, rough * 1.53), 1):
            curve.inputs[i].default_value = v
        l(f.outputs["Fac"], curve.inputs[0])
        l(curve.outputs[0], b.inputs["Roughness"])
    if trans:
        # Approximate the light transmitted to the paper on shadow paths.
        path = n.new("ShaderNodeLightPath")
        mix = n.new("ShaderNodeMixShader")
        tint = n.new("ShaderNodeBsdfTransparent")
        tint.inputs[0].default_value = tuple(c * through for c in rgb(color)[:3]) + (1,)
        l(path.outputs["Is Shadow Ray"], mix.inputs[0])
        l(b.outputs[0], mix.inputs[1])
        l(tint.outputs[0], mix.inputs[2])
        l(mix.outputs[0], n.get("Material Output").inputs[0])
    return m


def place(obj, pos, parent=None, mat=None):
    B.context.collection.objects.link(obj)
    obj.parent = parent
    obj.location = pos
    if mat:
        obj.data.materials.append(mat)
    return obj


def group(pos=(0, 0, 0), parent=None, angle=0, scale=1):
    g = place(B.data.objects.new("Assembly", None), pos, parent)
    g.rotation_euler.z = angle
    g.scale = (scale,) * 3
    return g


def mesh(name, verts, faces, m, g=None, pos=(0, 0, 0), smooth=False, bevel=0):
    d = B.data.meshes.new(name)
    d.from_pydata(verts, [], faces)
    d.update()
    ob = place(B.data.objects.new(name, d), pos, g, m)
    if smooth:
        d.polygons.foreach_set("use_smooth", [True] * len(d.polygons))
    if bevel:
        roundover(ob, bevel)
    return ob


def roundover(ob, r, n=4):
    mod = ob.modifiers.new("Edge", "BEVEL")
    mod.width = r
    mod.segments = n
    mod.harden_normals = True
    ob.modifiers.new("Normals", "WEIGHTED_NORMAL")
    return ob


def rings(name, rows, m, g=None, pos=(0, 0, 0), caps=True, smooth=True):
    n = len(rows[0])
    k = len(rows)
    v = sum(rows, [])
    f = []
    for j in range(k - 1):
        for i in range(n):
            a = j * n + i
            b = j * n + (i + 1) % n
            f.append((a, b, b + n, a + n))
    if caps:
        f.extend([tuple(reversed(range(n))), tuple(range(n * (k - 1), n * k))])
    return mesh(name, v, f, m, g, pos, smooth)


def lathe(profile, m, g, pos=(0, 0, 0), n=100):
    return rings(
        "Turned",
        [[(r * cos(tau * i / n), r * sin(tau * i / n), h) for i in range(n)] for r, h in profile],
        m,
        g,
        pos,
    )


def tube(paths, r, m, g, closed=False, res=2):
    cu = B.data.curves.new("Wire", "CURVE")
    cu.dimensions = "3D"
    cu.bevel_depth = r
    cu.bevel_resolution = res
    cu.use_fill_caps = True
    for pts in paths:
        s = cu.splines.new("POLY")
        s.points.add(len(pts) - 1)
        s.points.foreach_set("co", [x for p in pts for x in (*p, 1)])
        s.use_cyclic_u = closed
    return place(B.data.objects.new("Wire", cu), (0, 0, 0), g, m)


def loop(pos, r, w, m, g, normal=Z, n=80):
    q = V(Z).rotation_difference(V(normal))
    return tube(
        [[V(pos) + q @ V((r * cos(tau * i / n), r * sin(tau * i / n), 0)) for i in range(n)]],
        w,
        m,
        g,
        True,
    )


def bar(a, b, r, m, g, n=36):
    v = V(b) - V(a)
    h = v.length
    d = min(0.009, r * 0.18, h * 0.12)
    ob = lathe([(r - d, 0), (r, 0.6 * d), (r, h - d), (r - d, h)], m, g, a, n)
    ob.rotation_euler = V(Z).rotation_difference(v).to_euler()
    return ob


def ball(pos, r, m, g, n=36):
    ob = lathe(
        [(cos(t * pi / n) * 1.0, sin(t * pi / n)) for t in range(-n // 2, n // 2 + 1)],
        m,
        g,
        pos,
        n * 2,
    )
    ob.scale = (r,) * 3 if isinstance(r, (int, float)) else r
    return ob


def box(pos, dims, m, g=None, b=0):
    v = [
        (dims[0] * a / 2, dims[1] * b / 2, dims[2] * c / 2)
        for c in (-1, 1)
        for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))
    ]
    return mesh(
        "Stock",
        v,
        [(3, 2, 1, 0), (4, 5, 6, 7)] + [(i, (i + 1) % 4, 4 + (i + 1) % 4, 4 + i) for i in range(4)],
        m,
        g,
        pos,
        False,
        b,
    )


def paper():
    m = material("Cotton paper", "ffffff", 0.78)
    n = m.node_tree.nodes
    l = m.node_tree.links.new
    coord = n.new("ShaderNodeTexCoord")

    def vec(src, op, value):
        v = n.new("ShaderNodeVectorMath")
        v.operation = op
        l(src, v.inputs[0])
        v.inputs[1].default_value = value
        return v.outputs[1 if op == "LENGTH" else 0]

    v = vec(coord.outputs["Object"], "MULTIPLY", (3.55, 3.55, 0))
    v = vec(v, "FRACTION", (0, 0, 0))
    v = vec(v, "SUBTRACT", (0.5, 0.5, 0))
    v = vec(v, "LENGTH", (0, 0, 0))
    ramp = n.new("ShaderNodeValToRGB")
    l(v, ramp.inputs[0])
    a, b = ramp.color_ramp.elements
    a.position = 0.043
    b.position = 0.06
    a.color = rgb("cdd3ea")
    b.color = rgb("ffffff")
    bsdf = n.new("ShaderNodeBsdfDiffuse")
    l(ramp.outputs[0], bsdf.inputs[0])
    # Fade only the paper into the page. Keep the lighting of the
    # objects independent of the edge of the frame.
    screen = vec(coord.outputs["Window"], "SUBTRACT", (0.5, 0.5, 0))
    screen = vec(screen, "ABSOLUTE", (0, 0, 0))
    xy = n.new("ShaderNodeSeparateXYZ")
    l(screen, xy.inputs[0])

    def mathnode(a, op, b):
        t = n.new("ShaderNodeMath")
        t.operation = op
        l(a, t.inputs[0])
        l(b, t.inputs[1])
        return t.outputs[0]

    edge = mathnode(xy.outputs[0], "MAXIMUM", xy.outputs[1])
    fade = n.new("ShaderNodeMapRange")
    fade.interpolation_type = "SMOOTHSTEP"
    l(edge, fade.inputs[0])
    fade.inputs[1].default_value = 0.38
    fade.inputs[2].default_value = 0.485
    path = n.new("ShaderNodeLightPath")
    white = n.new("ShaderNodeEmission")
    mix = n.new("ShaderNodeMixShader")
    l(mathnode(fade.outputs[0], "MULTIPLY", path.outputs[0]), mix.inputs[0])
    l(bsdf.outputs[0], mix.inputs[1])
    l(white.outputs[0], mix.inputs[2])
    l(mix.outputs[0], n.get("Material Output").inputs[0])
    mesh("Page", [(-90, -90, 0), (90, -90, 0), (90, 90, 0), (-90, 90, 0)], [(0, 1, 2, 3)], m)


def aim(ob, target):
    ob.rotation_euler = (V(target) - ob.location).to_track_quat("-Z", "Y").to_euler()


def window(pos, size, power, tint=(1, 0.95, 0.88)):
    lamp = B.data.lights.new("Window", "AREA")
    lamp.shape = "RECTANGLE"
    lamp.size, lamp.size_y = size
    lamp.energy = power
    lamp.color = tint
    ob = place(B.data.objects.new("Window", lamp), pos)
    aim(ob, (0, 0, 1.5))
    ob.visible_diffuse = False


def setup(width, target, elevation=28, aperture=5.6):
    B.ops.wm.read_factory_settings(use_empty=True)
    random.seed(25)
    s = B.context.scene
    s.render.engine = "CYCLES"
    s.world = B.data.worlds.new("Skylight")
    s.world.use_nodes = True
    bg = s.world.node_tree.nodes.get("Background")
    bg.inputs[0].default_value = (0.774, 0.857, 1, 1)
    bg.inputs[1].default_value = 0.64
    s.view_settings.view_transform = "Standard"
    s.view_settings.look = "None"
    s.render.resolution_x = 1600
    s.render.resolution_y = 900
    s.render.threads_mode = "FIXED"
    s.render.threads = 4
    c = s.cycles
    c.use_denoising = True
    c.denoiser = "OPENIMAGEDENOISE"
    c.max_bounces = 8
    c.transmission_bounces = 7
    c.glossy_bounces = 4
    c.diffuse_bounces = 1
    c.sample_clamp_indirect = 3
    c.blur_glossy = 0.5
    c.adaptive_threshold = 0.13
    c.adaptive_min_samples = 2
    c.caustics_reflective = False
    c.caustics_refractive = False
    s.render.image_settings.file_format = "PNG"
    s.render.image_settings.color_mode = "RGB"
    s.render.dither_intensity = 0
    cam = B.data.cameras.new("Seventy")
    elev = radians(elevation)
    cam.lens = 70
    D = width * cam.lens / 36
    s.camera = place(
        B.data.objects.new("Observer", cam), V(target) + V((0, -D * cos(elev), D * sin(elev)))
    )
    aim(s.camera, target)
    cam.dof.use_dof = True
    cam.dof.focus_distance = D
    cam.dof.aperture_fstop = aperture * 0.06
    paper()
    sun = B.data.lights.new("Day", "SUN")
    sun.angle = 0.84
    sun.energy = 2.02
    sun.color = (1, 0.942, 0.84)
    light = place(B.data.objects.new("Day", sun), (-6, 2, 9))
    aim(light, (0, 0, 0))
    light.visible_glossy = False
    light.visible_transmission = False
    window((-8, 0, 12), (6.5, 8.4), 1390)
    window((5, 7, 10), (4, 6), 450, (1, 0.96, 0.91))
    # The window mullions, dark side jambs and oak sill are seen
    # only in polished surfaces.
    for x, y, z, w, h, col in [
        (-8, 1, 4, 2, 8, "2c2330"),
        (8, 1, 3, 3, 8, "262739"),
        (1, 8, 3, 14, 5, "493322"),
        (1, -9, 2, 13, 4, "352822"),
        (-4, -9, 5, 2, 9, "f5ecdb"),
    ]:
        flag = box((x, y, z), (w, 0.03, h), material("Room", col))
        flag.visible_camera = False
        flag.visible_shadow = False
        flag.visible_diffuse = False
    return s


def skylight():
    # Daylight reflected in horizontal wet surfaces, above the back sill.
    window((-3, 9, 6.5), (5, 4.8), 890, (0.94, 0.98, 1))


def clear(m, amount):
    # Straight-through component for very thin films of water.
    t = m.node_tree
    mix = t.nodes.new("ShaderNodeMixShader")
    out = t.nodes.get("Material Output").inputs[0]
    mix.inputs[0].default_value = amount
    t.links.new(out.links[0].from_socket, mix.inputs[1])
    t.links.new(t.nodes.new("ShaderNodeBsdfTransparent").outputs[0], mix.inputs[2])
    t.links.new(mix.outputs[0], out)
    return m
