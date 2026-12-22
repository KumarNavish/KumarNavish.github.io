"""Session for rendering a frame at a time, with a stationary paper plate."""

import time
from math import cos, pi, radians, sin

import numpy as np
from PIL import Image

import votes as v
from studio import B, ball, group, material, setup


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
        from balance import balance

        stand = group()
        beam, pans = balance(stand, small=preview, loaded=False)
        parts = freeze([stand, beam, pans[-1], pans[1]])
        balls = [
            ball(
                (0, 0, 0),
                0.505,
                material("Marble", h, 0.08, trans=0.86, ior=1.51, coat=0.42),
                None,
                22 if preview else 48,
            )
            for h in v.COLOURS
        ]
        self.sets = [parts + balls] + [[copy(q) for q in parts + balls] for i in range(9)]

    def pose(self, f):
        shadows = []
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
            shadows.extend([(x, y, 0.1, 0.89, 0.41), (x, y, 0.05, 0.93, 0.21)])
            for s, pan in [(-1, left), (1, right)]:
                pan.location = v.pan(i, s, theta)
                shadows.append((*pan.location, 1.07, 0.22))
            for c, ob in enumerate(balls):
                p = v.marble(i, c, f)
                ob.hide_render = p is None or p[2] > 44
                if not ob.hide_render:
                    ob.location = p
                    ob.scale = (v.marble_radius(i, c, f),) * 3
                    shadows.append((*p, 0.47, 0.25))
                    if p[2] < 1:
                        shadows.append(
                            (p[0], p[1], 0.05, 0.24, 0.53 * (1 - v.ease((p[2] - 0.505) / 0.42)))
                        )
        return shadows


class Plate:
    def __init__(self, w, h):
        self.w, self.h = w, h
        self.xx = np.arange(w, dtype=np.float32)[None, :] + 0.5
        self.yy = np.arange(h, dtype=np.float32)[:, None] + 0.5
        self.reveal = np.clip(
            (np.minimum(self.xx - 0.441 * w, 0.999 * w - self.xx)) / (0.025 * w), 0.0, 1.0
        )
        self.reveal *= self.reveal * (3 - 2 * self.reveal)
        border = np.minimum(np.minimum(self.xx, w - self.xx), np.minimum(self.yy, h - self.yy))
        self.edge = np.clip((border - 4) / (0.063 * w), 0.0, 1.0)
        self.edge *= self.edge * (3 - 2 * self.edge)
        self.key = None

    def paint(self, camera, shadows):
        width, y, z, elev, *offset = camera
        W, H = self.w, self.h
        if self.key != camera:
            self.key = camera
            a = radians(elev)
            d = width * 70 / 36
            b = (H / 2 - self.yy) * width / W
            # Invert the camera on the desk plane for the dots and contact shadows.
            self.Y = y + (b + z * (cos(a) + b * sin(a) / d)) / (sin(a) - b * cos(a) / d)
            self.scale = (d + cos(a) * (self.Y - y) + z * sin(a)) * 36 / (W * 70)
            self.X = (self.xx - W * 0.72) * self.scale + (offset[0] if offset else 0)
            freq = 3.0 * (15.38 / width) ** 0.75
            r = np.hypot((self.X * freq) % 1 - 0.5, (self.Y * freq) % 1 - 0.5)
            blur = self.scale * freq
            self.dots = np.clip((0.05 + 0.76 * blur - r) / (blur * 1.5), 0, 1) * np.minimum(
                1, 0.075 / blur
            )
        shade = np.zeros_like(self.X)
        for x, y, z, r, alpha in shadows:
            size = r * 0.71 + z * 0.32
            a = alpha / (1 + z * 0.41)
            if a < 0.04:
                continue
            dy = (self.Y[:, 0] - y + z * 0.14) / size
            rows = np.flatnonzero(abs(dy) < 3)
            if rows.size == 0:
                continue
            sl = slice(rows[0], rows[-1] + 1)
            dx = (self.X[sl] - x - z * 0.32) / size
            shade[sl] += a * np.exp(-0.5 * (dx * dx + dy[sl, None] ** 2))
        tint = np.minimum(0.65, shade) * self.reveal
        paper = 255 - self.edge[:, :, None] * (
            self.dots[:, :, None] * np.array([50, 44, 21], np.float32)
            + tint[:, :, None] * np.array([197, 170, 126], np.float32)
        )
        return Image.fromarray(np.maximum(0, paper).astype("uint8"))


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
    if name == "majority":
        scene, build = v, VoteSet
    elif name == "sparse-cache":
        import melt

        scene, build = melt, melt.IceSet
    elif name == "signed-drift":
        import sail

        scene, build = sail, sail.BoatSet
    else:
        raise ValueError(name)
    preview = scale <= 40
    if name != "signed-drift":
        from glazes import apply, bake

        room = out / (".window.exr" if preview else ".studio.exr")
        if not room.exists():
            room.parent.mkdir(exist_ok=True, parents=True)
            from os import getpid

            # A second worker may start on the same output directory.
            temp = out / f".bake-{getpid()}.exr"
            bake(temp, not preview)
            temp.replace(room)
    s = setup(15.38, (0, 0, 1.57), 30)
    r = s.render
    r.use_persistent_data = True
    r.resolution_percentage = scale
    r.film_transparent = True
    r.image_settings.color_mode = "RGBA"
    r.image_settings.compression = 8
    B.data.objects["Page"].visible_camera = False
    s.camera.data.dof.use_dof = False
    c = s.cycles
    c.use_animated_seed = False
    c.samples = samples or (6 if preview else 40)
    c.adaptive_threshold = 0.04
    c.glossy_bounces = 2
    c.transmission_bounces = 4
    c.diffuse_bounces = 0
    c.max_bounces = 4
    # Denoise the Cycles lighting bake once. A denoiser run over each
    # individual transparent frame would erase thin, moving links.
    c.use_denoising = False
    r.use_border = r.use_crop_to_border = True
    r.border_min_x = 0.4375
    r.border_max_x = 1
    w, h = 16 * scale, 9 * scale
    plate = Plate(w, h)
    rig = build(preview)
    if name != "signed-drift":
        apply(room)
    out.mkdir(exist_ok=True, parents=True)
    if hasattr(rig, "back"):
        pose_camera(s, scene.camera(0))
        r.border_min_y = 0.025
        rig.back(s, out / f".plate-{name}.png")
    cache = {}
    holds = {
        scene.stationary(i)
        for i in range(1, scene.STEPS[-1])
        if scene.stationary(i) == scene.stationary(i - 1)
    }
    for index in frames:
        t = time.monotonic()
        f = scene.stationary(index)
        if f not in cache:
            cam = scene.camera(f)
            pose_camera(s, cam)
            shadows = rig.pose(f)
            page = plate.paint(cam, shadows)
            if hasattr(rig, "fixed_image"):
                image = rig.fixed_image
                page.paste(image, (w - image.width, 0), image.getchannel("A"))
            r.border_min_y = 0.025
            r.border_max_y = 0.875 if name == "majority" and f < 88 else 1
            raw = out / f".layer-{index}.png"
            r.filepath = str(raw.resolve())
            B.ops.render.render(write_still=True)
            with Image.open(raw) as fg:
                mask = np.asarray(fg)[:, :, 3] * plate.reveal[:, -fg.width :]
                y = h - round(r.border_max_y * h)
                mask *= np.clip((plate.yy[y : y + fg.height] - 4) / (0.04 * w), 0, 1)
                page.paste(fg, (w - fg.width, y), Image.fromarray(mask.astype("uint8")))
            raw.unlink()
            if hasattr(rig, "finish"):
                page = rig.finish(page, f)
            if f in holds:
                cache[f] = page
        else:
            page = cache[f]
        page.save(out / f"{index:04d}.png", compress_level=2)
        print("Frame", index, "in", round(time.monotonic() - t, 3), flush=True)
