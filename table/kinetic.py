"""Direct Cycles photographs. Only rigid geometry and stationary frames are shared."""

import time
from math import cos, pi, radians, sin

from PIL import Image

import votes as v
from studio import B, group, rgb, setup


def freeze(parts):
    # Collapse each rigid assembly once. All copies share the same four meshes.
    B.context.view_layer.update()
    groups = []
    for ob in B.context.scene.objects:
        if ob.type not in ("MESH", "FONT", "CURVE") or ob.parent is None:
            continue
        p = ob.parent
        while p not in parts:
            p = p.parent
        groups.append((ob, p))
    dg = B.context.evaluated_depsgraph_get()
    baked = {p: [] for p in parts}
    for ob, p in groups:
        d = B.data.meshes.new_from_object(ob.evaluated_get(dg))
        d.transform(p.matrix_world.inverted() @ ob.matrix_world)
        q = B.data.objects.new("Piece", d)
        B.context.collection.objects.link(q)
        baked[p].append(q)
    for ob, _ in groups:
        B.data.objects.remove(ob, do_unlink=True)
    for p, obs in baked.items():
        B.ops.object.select_all(action="DESELECT")
        for q in obs:
            q.select_set(True)
        B.context.view_layer.objects.active = obs[0]
        B.ops.object.join()
    return [baked[p][0] for p in parts]


def copy(ob):
    q = ob.copy()
    B.context.collection.objects.link(q)
    return q


class VoteSet:
    def __init__(self, preview):
        from balance import balance, marble

        stand = group()
        beam, pans = balance(stand, small=False, loaded=False)
        balls = [group() for _ in v.COLOURS]
        for root, hue in zip(balls, ("e0452b", "0c4dfe", "ffa51c")):
            marble((0, 0, 0), hue, root)
        # Light on the paper has crossed both surfaces of the amber marble.
        glass = max(balls[-1].children_recursive, key=lambda q: len(q.data.vertices) if q.data else 0).active_material
        shadow = next(n for n in glass.node_tree.nodes if n.type == "BSDF_TRANSPARENT")
        shadow.inputs[0].default_value = tuple(0.92 * c**0.5 for c in rgb("ffbd29")[:3]) + (1,)
        parts = freeze([stand, beam, pans[-1], pans[1], *balls])
        self.sets = [parts] + [[copy(q) for q in parts] for i in range(9)]
        self.stage = group()
        for row in self.sets:
            for q in row:
                q.parent = self.stage

    def pose(self, f):
        # Fit the pullback inside the still's room. Scale camera distance
        # and the physical set together to preserve every projected path.
        width, y, z, angle = v.camera(f)
        scale = 15.38 / width
        self.stage.scale = (scale,) * 3
        self.stage.location.y = -y * scale
        page = B.data.objects["Page"]
        page.location.y = -y * scale
        page.scale = (scale**0.25,) * 3
        for i, parts in enumerate(self.sets):
            x, y = v.stand(i)
            on = i == v.HERO or f > 87
            for q in parts:
                q.hide_render = not on
            if not on:
                continue
            base, beam, left, right, *balls = parts
            k = v.size(i)
            for part in parts[:4]:
                part.scale = (k,) * 3
            theta = v.beam(i, f)
            base.location = (x, y, 0)
            beam.location = (x, y, v.PIVOT * k)
            beam.rotation_euler.y = theta
            for s, pan in [(-1, left), (1, right)]:
                pan.location = v.pan(i, s, theta)
            for c, ob in enumerate(balls):
                p = v.marble(i, c, f)
                ob.hide_render = p is None or p[2] > 44
                if not ob.hide_render:
                    ob.location = p
                    ob.scale = (v.marble_radius(i, c, f) / 0.505,) * 3

        return (15.38, 0, z * scale, angle)


def pose_camera(s, camera):
    width, y, z, elev, *offset = camera
    a = radians(elev)
    d = width * 70 / 36
    cam = s.camera
    cam.data.shift_x = -0.22
    cam.location = (offset[0] if offset else 0, y - d * cos(a), z + d * sin(a))
    cam.rotation_euler = (pi / 2 - a, 0, 0)
    cam.data.dof.focus_distance = d


def render_frames(name, frames, out, scale, samples):
    from importlib import import_module

    from timings import PAPERS

    if name in PAPERS:
        scene = import_module(PAPERS[name])
        build = scene.Scene
    elif name == "opening":
        import arrival

        cloth = arrival.prepare(out)
        scene = arrival

        def build(preview):
            return arrival.Opening(preview, cloth)
    elif name == "majority":
        scene, build = v, VoteSet
    elif name == "sparse-cache":
        import melt

        scene, build = melt, melt.IceSet
    elif name == "signed-drift":
        import sail

        scene, build = sail, sail.BoatSet
    else:
        raise ValueError(name)
    s = setup(15.38, (0, 0, 1.57), 30)
    r = s.render
    r.use_persistent_data = True
    r.resolution_percentage = scale
    r.image_settings.compression = 12
    c = s.cycles
    c.seed = 25
    c.use_animated_seed = False
    c.use_adaptive_sampling = True
    c.samples = samples or 24
    c.adaptive_threshold = 0.10
    c.use_denoising = True
    rig = build(scale <= 40)
    out.mkdir(exist_ok=True, parents=True)
    cache = {}
    holds = {
        scene.stationary(i)
        for i in range(1, scene.STEPS[-1])
        if scene.stationary(i) == scene.stationary(i - 1)
    }
    for index in frames:
        if not 0 <= index < scene.STEPS[-1]:
            raise ValueError(f"Frame outside the scene: {index}")
        start = time.monotonic()
        f = scene.stationary(index)
        target = out / f"{index:04d}.png"
        if target.exists():
            continue
        if f in cache:
            target.write_bytes(cache[f])
        else:
            cam = rig.pose(f)
            pose_camera(s, cam)
            r.filepath = str(target.resolve())
            B.ops.render.render(write_still=True)
            # Only the outer four pixels, as for the stills.
            with Image.open(target) as image:
                w, h = image.size
                for rect in [(0, 0, w, 4), (0, h - 4, w, h), (0, 0, 4, h), (w - 4, 0, w, h)]:
                    image.paste("white", rect)
                image.save(target, compress_level=2)
            if f in holds:
                cache[f] = target.read_bytes()
        print("Frame", index, "in", round(time.monotonic() - start, 3), flush=True)
