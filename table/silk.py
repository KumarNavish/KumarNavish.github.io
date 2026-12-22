"""The film of silent-memory: a face printed on silk, pinned to dotted paper.

The silk holds still, shrinks between its pins until the face is lost, then
relaxes while the pins keep moving. Blender's cloth does the folding.

    pip install bpy numpy pillow          # and ffmpeg
    python table/silk.py sim              # the cloth, once: about a minute
    python table/silk.py frames 0-190     # the pictures, about 30 s each; those that exist are kept
    python table/silk.py cut              # evens the light, writes the films and posters into table/

Everything in between goes to --work (/tmp/silk). Several `frames` may run side
by side on different ranges. For a quick look: `--work /tmp/try sim --until 5`, then
`--work /tmp/try frames 4 --scale 20 --samples 4`. portrait.gray is the face, 140 x 160 bytes.
"""

import argparse
import math
import random
import subprocess
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

HERE = Path(__file__).resolve().parent
SIZE = (1600, 900)
LEFT = 0.42  # the silk's part of the picture begins here; left of it is bare paper
WIDTH, HEIGHT = 1.05, 1.2  # of the silk
SHRINK, BENDING, SEED = 0.62, 4, 56
PIN = (0.006, -0.002, 0.05)  # from a pin's point to its head
# The steps of the film as first and last frame, at 20 frames a second.
FPS, STEPS, REST = 20, [(0, 36), (36, 72), (72, 111), (111, 190)], 5


# The set: a window of four panes over white paper with printed dots.


def material(name, color=(1, 1, 1), **inputs):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    shader = m.node_tree.nodes["Principled BSDF"]
    shader.inputs["Base Color"].default_value = (*color, 1)
    for key, value in inputs.items():
        shader.inputs[key.replace("_", " ")].default_value = value
    return m, m.node_tree, shader


def picture(tree, pixels):
    h, w = pixels.shape[:2]
    image = bpy.data.images.new("print", w, h)
    rgba = np.ones((h, w, 4), np.float32)
    rgba[..., :3] = pixels
    image.pixels.foreach_set(rgba[::-1].ravel())
    image.pack()
    node = tree.nodes.new("ShaderNodeTexImage")
    node.image = image
    return node


def table(scale=100, samples=40):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    s = bpy.context.scene
    s.render.engine = "CYCLES"
    for key, value in dict(
        samples=samples, use_adaptive_sampling=True, adaptive_threshold=0.04, adaptive_min_samples=8,
        diffuse_bounces=3, max_bounces=6, use_denoising=True, denoising_use_gpu=False,
    ).items():
        setattr(s.cycles, key, value)
    s.render.resolution_x, s.render.resolution_y = SIZE
    s.render.resolution_percentage = scale
    s.view_settings.view_transform = "Standard"
    s.world = bpy.data.worlds.new("sky")
    s.world.use_nodes = True
    sky = s.world.node_tree.nodes["Background"]
    sky.inputs[0].default_value, sky.inputs[1].default_value = (0.80, 0.87, 1, 1), 0.55

    middle = Vector((-3.2, 1.9, 3.0))
    ahead = (-middle).normalized()
    right = ahead.cross(Vector((0, 0, 1))).normalized()
    for x in (-0.62, 0.62):
        for y in (-0.62, 0.62):
            light = bpy.data.lights.new("pane", "AREA")
            light.shape, light.size, light.energy, light.color = "SQUARE", 1.05, 62, (1, 0.965, 0.9)
            pane = bpy.data.objects.new("pane", light)
            s.collection.objects.link(pane)
            pane.location = middle + right * x + right.cross(ahead) * y
            pane.rotation_euler = ahead.to_track_quat("-Z", "Y").to_euler()

    lens = bpy.data.cameras.new("camera")
    lens.lens, lens.shift_x = 70, -0.22
    s.camera = bpy.data.objects.new("camera", lens)
    s.collection.objects.link(s.camera)
    tilt = math.radians(52)
    s.camera.location = 5 * Vector((0, -math.cos(tilt), math.sin(tilt)))
    s.camera.rotation_euler = (-s.camera.location).to_track_quat("-Z", "Y").to_euler()

    # One dot, repeated every 0.075, on paper with a little tooth.
    y, x = np.mgrid[:96, :96]
    dot = np.clip(4.2 - np.hypot(x - 47.5, y - 47.5), 0, 1)[..., None]
    bpy.ops.mesh.primitive_plane_add(size=24)
    sheet = bpy.context.object
    m, tree, shader = material("paper", Roughness=0.92)
    link, new = tree.links.new, tree.nodes.new
    tile = picture(tree, (1 - dot) * 0.93 + dot * np.array([0xB9, 0xC3, 0xE6]) / 255)
    place, repeat = new("ShaderNodeTexCoord"), new("ShaderNodeMapping")
    repeat.inputs["Scale"].default_value = (1 / 0.075, 1 / 0.075, 1)
    link(place.outputs["Object"], repeat.inputs[0])
    link(repeat.outputs[0], tile.inputs[0])
    link(tile.outputs[0], shader.inputs["Base Color"])
    noise, bump = new("ShaderNodeTexNoise"), new("ShaderNodeBump")
    noise.inputs["Scale"].default_value = 260
    bump.inputs["Strength"].default_value, bump.inputs["Distance"].default_value = 0.08, 0.002
    link(place.outputs["Object"], noise.inputs["Vector"])
    link(noise.outputs[0], bump.inputs["Height"])
    link(bump.outputs[0], shader.inputs["Normal"])
    sheet.data.materials.append(m)
    return s, sheet


# The silk and its 26 pins: one in each corner, the others apart from each other.


def cloth():
    bpy.ops.mesh.primitive_grid_add(x_subdivisions=90, y_subdivisions=103, size=1)
    silk = bpy.context.object
    silk.scale, silk.location = (WIDTH, HEIGHT, 1), (0, 0, 0.006)
    bpy.ops.object.transform_apply(location=False, scale=True)
    points = [v.co.copy() for v in silk.data.vertices]
    x, y, draw = WIDTH / 2, HEIGHT / 2, random.Random(4)
    at = [(-x + 0.02, y - 0.02), (x - 0.02, y - 0.02), (-x + 0.02, -y + 0.02), (x - 0.02, -y + 0.02)]
    while len(at) < 26:
        p = (draw.uniform(-x + 0.05, x - 0.05), draw.uniform(-y + 0.05, y - 0.05))
        if all(math.dist(p, q) > 0.17 for q in at):
            at.append(p)
    pins = [min(range(len(points)), key=lambda i: (points[i] - Vector((*p, 0))).length) for p in at]
    return silk, points, pins


def simulate(work, until):
    s, sheet = table()
    sheet.modifiers.new("collision", "COLLISION")
    sheet.collision.thickness_outer = 0.004
    silk, _, pins = cloth()
    silk.vertex_groups.new(name="pin").add(pins, 1, "REPLACE")
    m = silk.modifiers.new("cloth", "CLOTH")
    for key, value in dict(
        quality=8, mass=0.05, tension_stiffness=12, compression_stiffness=12, shear_stiffness=4,
        bending_stiffness=BENDING, air_damping=1.5, vertex_group_mass="pin", use_dynamic_mesh=False,
    ).items():
        setattr(m.settings, key, value)
    # A negative shrink is growth: the silk has too much cloth between its pins, then again as much as at first.
    for value, frame in ((0, 2), (-SHRINK, 56), (-SHRINK, 80), (0, 140)):
        m.settings.shrink_min = value
        m.settings.keyframe_insert("shrink_min", frame=frame)
    m.collision_settings.use_self_collision = True
    m.collision_settings.self_distance_min = m.collision_settings.distance_min = 0.004
    m.point_cache.frame_end = until
    bpy.ops.object.effector_add(type="TURBULENCE", location=(0, 0, 0.2))
    air = bpy.context.object.field
    air.strength, air.size, air.noise, air.seed = 2.2, 0.45, 1, SEED
    bpy.ops.object.effector_add(type="WIND", location=(-1, 0, -0.2), rotation=(0, math.radians(60), 0))
    bpy.context.object.field.strength = 1.2
    shapes = []
    for frame in range(1, until + 1):
        s.frame_set(frame)
        now = silk.evaluated_get(bpy.context.evaluated_depsgraph_get()).data.vertices
        shapes.append(np.empty((len(now), 3), np.float32))
        now.foreach_get("co", shapes[-1].ravel())
    np.save(work / "cloth.npy", shapes)


# The pictures.


def halftone():
    """The portrait in ink on silk, through a screen at 45 degrees."""
    face = Image.fromarray(np.fromfile(HERE / "portrait.gray", np.uint8).reshape(160, 140))
    light = np.asarray(face.resize((140 * 16, 160 * 16), Image.BICUBIC)) / 255
    y, x = np.mgrid[: light.shape[0], : light.shape[1]]
    u, v = (x + y) / 9 / 1.414, (x - y) / 9 / 1.414
    screen = (np.cos(2 * np.pi * u) + np.cos(2 * np.pi * v)) / 4 + 0.5
    ink = np.clip((screen - (light * 0.94 + 0.05)) * 5 + 0.5, 0, 1)[..., None]
    return (1 - ink) * np.array([0.97, 0.955, 0.93]) + ink * np.array([0.10, 0.12, 0.24])


def pin_plan(points, pins):
    """For each pin the (frame, vertex) of its landings. All but the corners move three times, each time far from the rest."""
    order = sorted(range(len(pins)), key=lambda i: points[pins[i]].x - points[pins[i]].y * 0.6)
    free = [i for i, p in enumerate(points) if abs(p.x) < WIDTH / 2 - 0.05 and abs(p.y) < HEIGHT / 2 - 0.05]
    draw, taken = random.Random(8), [[], [], []]
    plan = [[(2 + order.index(i) * 0.95, v)] for i, v in enumerate(pins)]
    for landings in plan[4:]:
        for turn, others in enumerate(taken):
            gap = lambda i: min([(points[i] - points[j]).length for j in others] + [9])
            others.append(max((draw.choice(free) for _ in range(60)), key=gap))
            landings.append((116 + turn * 20 + draw.uniform(0, 16), others[-1]))
    return plan


def shape_at(frame, shapes):
    """Flat while the pins land, then the cloth as simulated, with its longest rest cut out."""
    k = 0 if frame < 37 else min(71, frame - 36) if frame < 112 else frame - 32
    return shapes[min(k, len(shapes) - 1)]


def render(work, frames, scale, samples):
    s, _ = table(scale, samples)
    silk, points, pins = cloth()
    smooth = silk.modifiers.new("smooth", "SUBSURF")
    smooth.levels = smooth.render_levels = 1
    silk.data.polygons.foreach_set("use_smooth", [True] * len(silk.data.polygons))
    m, tree, shader = material("silk", Roughness=0.38, Sheen_Weight=0.35, Sheen_Roughness=0.3, Specular_IOR_Level=0.45)
    tree.links.new(picture(tree, halftone()).outputs[0], shader.inputs["Base Color"])
    silk.data.materials.append(m)
    red = material("red", (0.7454, 0.0595, 0.0242), Roughness=0.18, Coat_Weight=0.6)[0]  # #e0452b
    steel = material("steel", (0.75, 0.77, 0.82), Metallic=1, Roughness=0.2)[0]
    up, models = Vector(PIN), []
    for _ in pins:
        bpy.ops.mesh.primitive_uv_sphere_add(radius=0.0125, segments=32, ring_count=20)
        head = bpy.context.object
        bpy.ops.object.shade_smooth()
        head.data.materials.append(red)
        bpy.ops.mesh.primitive_cylinder_add(radius=0.0018, depth=up.length)
        needle = bpy.context.object
        needle.rotation_euler = up.to_track_quat("Z", "Y").to_euler()
        needle.data.materials.append(steel)
        models.append((head, needle))
    s.render.image_settings.file_format, s.render.image_settings.quality = "JPEG", 94
    s.render.use_persistent_data = s.render.use_border = True
    s.render.border_min_x, s.render.border_max_x, s.render.border_min_y, s.render.border_max_y = LEFT, 1, 0, 1
    shapes, plan = np.load(work / "cloth.npy"), pin_plan(points, pins)
    for frame in frames:
        path = work / f"{frame:03d}.jpg"
        if path.exists():
            continue
        shape = shape_at(frame, shapes)
        silk.data.vertices.foreach_set("co", shape.ravel())
        silk.data.update()
        for (head, needle), landings in zip(models, plan):
            past = [p for p in landings if p[0] <= frame]
            head.hide_render = needle.hide_render = not past
            if not past:
                continue
            # A pin lands within 6 frames and lifts 5 frames before it leaves.
            start, vertex = past[-1]
            height = max(0, 1 - (frame - start) / 6) ** 2 * (0.9 if len(past) == 1 else 0.42)
            if len(past) < len(landings):
                height = max(height, max(0, 1 - (landings[len(past)][0] - frame) / 5) ** 2 * 0.42)
            foot = Vector(shape[vertex]) + Vector((0, 0, 0.006)) + Vector((0.1, -0.03, 1)) * height
            head.location, needle.location = foot + up, foot + up / 2
        s.render.filepath = str(path)
        bpy.ops.render.render(write_still=True)


def bare(work):
    s, _ = table(samples=64)
    s.render.image_settings.file_format = "PNG"
    s.render.filepath = str(work / "paper.png")
    bpy.ops.render.render(write_still=True)


# The film.


def cut(work, out):
    pixels = lambda path: np.asarray(Image.open(path).convert("RGB"), np.float32)
    # The light on the paper without its dots: divided by it, the paper is white and shadows and dots stay.
    paper, small = Image.open(work / "paper.png").convert("RGB"), (SIZE[0] // 4, SIZE[1] // 4)
    light = paper.resize(small, Image.BOX).filter(ImageFilter.MaxFilter(9)).filter(ImageFilter.GaussianBlur(8))
    light = np.asarray(light.resize(SIZE, Image.BICUBIC), np.float32)
    ground, seam = pixels(work / "paper.png"), int(LEFT * SIZE[0]) + 2
    blend = np.clip((np.arange(SIZE[0]) - seam) / 24, 0, 1)[None, :, None]

    # A step rests on its last frame for a moment; 1 and 2 look like 0, which opens the film twice.
    sequence, keys, until = [0, 0], [0], []
    for first, last in STEPS:
        sequence += [k for k in range(first + 1, last + 1) if k not in (1, 2)] + [last] * REST
        keys.append(len(sequence) - 3)
        until.append(keys[-1] / FPS)
    reel = work / "reel"
    reel.mkdir(exist_ok=True)
    for old in reel.iterdir():
        old.unlink()
    for k in set(sequence):
        frame = pixels(work / f"{k:03d}.jpg") * blend + ground * (1 - blend)
        white = np.clip(frame * (258.5 / light), 0, 255).astype(np.uint8)
        Image.fromarray(white).save(reel / f"at{k:03d}.jpg", quality=95, subsampling=0)
    for n, k in enumerate(sequence):
        (reel / f"{n:04d}.jpg").symlink_to(f"at{k:03d}.jpg")

    color = (
        "format=rgb24,scale=out_color_matrix=bt709:out_range=tv:flags=accurate_rnd+full_chroma_int,format=yuv420p,"
        "setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709"
    )
    starts = "expr:" + "+".join(f"eq(n,{k})" for k in keys[:-1])
    poster = Image.open(reel / "at000.jpg")
    for name, box, crf, quality in (("", (0, 0, 1600, 900), 25, 90), ("-phone", (700, 0, 1600, 900), 27, 88)):
        x, y, right, bottom = box
        subprocess.run(
            ["ffmpeg", "-loglevel", "error", "-y", "-framerate", str(FPS), "-i", str(reel / "%04d.jpg")]
            + ["-vf", (f"crop={right - x}:{bottom - y}:{x}:{y}," if name else "") + color]
            + ["-c:v", "libx264", "-crf", str(crf), "-preset", "slow", "-pix_fmt", "yuv420p"]
            + ["-force_key_frames", starts, "-movflags", "+faststart", "-an", str(out / f"silent-memory{name}.mp4")],
            check=True,
        )
        poster.crop(box).save(out / f"silent-memory{name}.webp", quality=quality)
    print("until, for films.mjs:", until)


if __name__ == "__main__":
    cli = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    cli.add_argument("--work", type=Path, default=Path("/tmp/silk"))
    commands = cli.add_subparsers(dest="command", required=True)
    commands.add_parser("sim").add_argument("--until", type=int, default=165)
    pictures = commands.add_parser("frames")
    pictures.add_argument("range", metavar="A-B")
    pictures.add_argument("--scale", type=int, default=100)
    pictures.add_argument("--samples", type=int, default=40)
    commands.add_parser("cut").add_argument("--out", type=Path, default=HERE)
    args = cli.parse_args()
    args.work.mkdir(parents=True, exist_ok=True)
    if args.command != "cut" or not (args.work / "paper.png").exists():
        import bpy
        from mathutils import Vector
    if args.command == "sim":
        simulate(args.work, args.until)
    elif args.command == "frames":
        first, _, last = args.range.partition("-")
        render(args.work, range(int(first), int(last or first) + 1), args.scale, args.samples)
    else:
        if not (args.work / "paper.png").exists():
            bare(args.work)
        cut(args.work, args.out)
