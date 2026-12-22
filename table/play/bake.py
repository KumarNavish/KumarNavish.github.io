"""Rebuild the tabletop props and window from the same scenes as the films."""

import json
import math
import struct
import sys
from pathlib import Path

import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
import studio
from silk import PIN
from studio import B, V, group, material


def window():
    s = studio.setup(15.38, (0, 0, 1.57))
    s.camera.location = (0, 0, 2.4)
    s.camera.rotation_euler = (math.pi / 2, 0, 0)
    s.camera.data.type = "PANO"
    s.camera.data.panorama_type = "EQUIRECTANGULAR"
    s.camera.data.dof.use_dof = False
    s.render.resolution_x, s.render.resolution_y = 768, 384
    s.cycles.samples = 6
    for ob in list(s.objects):
        if ob.name.startswith("Stock"):
            ob.visible_camera = True
        if ob.name.startswith("Window"):
            light = ob.data
            m = material("Window pane", "ffffff")
            shader = m.node_tree.nodes["Principled BSDF"]
            shader.inputs["Emission Color"].default_value = (*light.color, 1)
            shader.inputs["Emission Strength"].default_value = 10
            # The dark muntins between the four panes stay visible in the brass.
            for i in [-1, 1]:
                for j in [-1, 1]:
                    card = studio.box(
                        (0, 0, 0), (light.size * 0.47, light.size_y * 0.47, 0.01), m
                    )
                    card.rotation_euler = ob.rotation_euler
                    card.location = ob.location + ob.rotation_euler.to_matrix() @ V(
                        (light.size * i / 4, light.size_y * j / 4, 0)
                    )
                    card.visible_diffuse = card.visible_shadow = False
    s.render.filepath = str(HERE / "window.png")
    B.ops.render.render(write_still=True)
    with Image.open(s.render.filepath) as im:
        im.save(HERE / "window.webp", quality=93)
    (HERE / "window.png").unlink()


def props():
    import balance

    studio.setup(15.38, (0, 0, 1.57))
    # At this scale the chains become fine wires. Keep the spun profiles.
    old = studio.lathe

    def turn(profile, m, g, pos=(0, 0, 0), n=100):
        return old(profile, m, g, pos, min(n, 24))

    balance.lathe = studio.lathe = turn
    original_loop = studio.loop

    def wire(pos, r, w, m, g, normal=studio.Z, n=80):
        return original_loop(pos, r, w, m, g, normal, min(n, 32 if r > 0.4 else 12))

    balance.loop = wire
    original_ball = studio.ball
    balance.ball = lambda pos, r, m, g, n=36: original_ball(
        pos, r, m, g, 18 if n > 40 else 7
    )
    balance.mark = lambda *a: None
    stand = group()
    beam, pans = balance.balance(stand, small=True, loaded=False)
    sphere = group()
    balance.marble((0, 0, 0), "e0452b", sphere)
    pin = group()
    steel = material("Needle", "a6b3c1")
    studio.ball(PIN, 0.0125, material("Red", "e0452b"), pin, 16)
    studio.bar((0, 0, 0), PIN, 0.0018, steel, pin, 10)
    dish = group()
    old(
        [
            (0.001, 0),
            (0.7, 0),
            (0.92, 0.08),
            (1, 0.22),
            (1, 0.25),
            (0.95, 0.26),
            (0.87, 0.15),
            (0.68, 0.07),
            (0.001, 0.07),
        ],
        material("Dish", "dca45b"),
        dish,
        n=112,
    )
    roots = {
        "stand": stand,
        "beam": beam,
        "pan": pans[1],
        "marble": sphere,
        "pin": pin,
        "dish": dish,
    }
    pack(roots, "objects.glb")


def ice_props():
    import balance
    import frost

    studio.setup(15.38, (0, 0, 1.57))

    # Thin hanger wires and every second crossing of the screen at game scale.
    def screen(paths, r, m, g, *args):
        return studio.tube(
            [row[::4] for row in paths][::4] + [row[::4] for row in paths][1::4],
            r * 1.32,
            m,
            g,
            False,
            0,
        )

    frost.tube = screen
    _, pans = balance.balance(group(), ice=True, small=True, loaded=False)
    cube = frost.cube(
        group(), (0, 0, 0), (1, 1, 1), (0, 0, 0), material("Ice", "ccedff"), None, False
    )
    lamp = group()
    brass = material("Lamp", "c88d45")
    light = material("Lip", "e4b362")
    studio.lathe(
        [
            (0.001, 0.012),
            (0.50, 0.012),
            (0.525, 0.04),
            (0.52, 0.078),
            (0.48, 0.10),
            (0.46, 0.135),
            (0.32, 0.16),
            (0.28, 0.19),
            (0.38, 0.24),
            (0.44, 0.33),
            (0.435, 0.385),
            (0.386, 0.45),
            (0.265, 0.49),
            (0.24, 0.51),
            (0.24, 0.55),
            (0.16, 0.57),
            (0.15, 0.615),
            (0.07, 0.64),
            (0.056, 0.74),
            (0.001, 0.74),
        ],
        brass,
        lamp,
        n=56,
    )
    for radius, h in [(0.49, 0.091), (0.44, 0.365), (0.25, 0.535), (0.27, 1.34)]:
        studio.loop((0, 0, h), radius, 0.019, light, lamp)
    studio.loop((0.495, 0, 0.39), 0.224, 0.038, brass, lamp, studio.Y)
    studio.lathe(
        [
            (0.24, 1.305),
            (0.31, 1.328),
            (0.29, 1.38),
            (0.15, 1.42),
            (0.12, 1.49),
            (0.085, 1.51),
            (0.001, 1.51),
        ],
        brass,
        lamp,
        n=56,
    )
    for x in (-0.31, 0.31):
        studio.bar((x, 0, 0.45), (x * 0.84, 0, 1.35), 0.022, light, lamp)
    studio.loop((0, 0, 1.54), 0.098, 0.019, brass, lamp, studio.Y)
    pack({"meshPan": pans[1], "ice": cube, "lamp": lamp}, "thaw.glb")


def boat_props():
    import water

    s = studio.setup(18.9, (0, 0, 0.85), 39)
    s.cycles.samples = 4 if "--quick" in sys.argv else 20
    hull = group((0, 0, 0.15))
    water.boat(
        hull,
        material("Stock", "f8f2e8", 0.77, bump=(114, 0.002)),
        material("Cut", "fff3df"),
        False,
        material("Lining", "fff5df"),
    )
    B.ops.object.select_all(action="DESELECT")
    for ob in hull.children:
        ob.select_set(True)
    B.context.view_layer.objects.active = hull.children[0]
    B.ops.object.convert(target="MESH")
    B.ops.object.join()
    paper = B.context.object
    paper.data.uv_layers.new(name="Folds")
    B.ops.object.mode_set(mode="EDIT")
    B.ops.mesh.select_all(action="SELECT")
    B.ops.uv.smart_project(angle_limit=0.9, island_margin=0.004)
    B.ops.object.mode_set(mode="OBJECT")
    texture = B.data.images.new("Baked daylight", 768, 768)
    for m in paper.data.materials:
        target = m.node_tree.nodes.new("ShaderNodeTexImage")
        target.image = texture
        m.node_tree.nodes.active = target
    B.ops.object.bake(
        type="DIFFUSE", pass_filter={"DIRECT", "INDIRECT", "COLOR"}, margin=5
    )
    texture.filepath_raw = str(HERE / "fold.png")
    texture.file_format = "PNG"
    texture.save()
    with Image.open(texture.filepath_raw) as im:
        im.save(HERE / "fold.webp", quality=94)
    Path(texture.filepath_raw).unlink()
    pack({"hull": hull}, "water.glb")


def pack(roots, filename):
    for ob in B.context.scene.objects:
        if ob.type == "CURVE":
            ob.data.bevel_resolution = 0
    B.context.view_layer.update()
    dg = B.context.evaluated_depsgraph_get()
    # A self-contained glTF. Keep independent pivots and bake the alloys into
    # linear vertex colour, allowing one instanced draw per moving assembly.
    blob = bytearray()
    doc = {
        "asset": {"version": "2.0"},
        "scene": 0,
        "scenes": [{"nodes": []}],
        "meshes": [],
        "nodes": [],
        "bufferViews": [],
        "accessors": [],
    }

    def attr(data, kind, fmt):
        arr = np.asarray(data, dtype={5126: "<f4", 5123: "<u2", 5121: "u1"}[fmt])
        view = {"buffer": 0, "byteOffset": len(blob), "byteLength": arr.nbytes}
        blob.extend(arr.tobytes())
        blob.extend(b"\0" * (-len(blob) % 4))
        item = {
            "bufferView": len(doc["bufferViews"]),
            "componentType": fmt,
            "count": len(arr),
            "type": kind,
        }
        if fmt == 5121:
            item["normalized"] = True
        if kind == "VEC3":
            item.update(min=arr.min(axis=0).tolist(), max=arr.max(axis=0).tolist())
        doc["bufferViews"].append(view)
        doc["accessors"].append(item)
        return len(doc["accessors"]) - 1

    for name, root in roots.items():
        points = []
        normals = []
        colours = []
        indices = []
        for ob in root.children:
            if ob.type not in ("MESH", "CURVE") or ob.name.startswith("Assembly"):
                continue
            obj = ob.evaluated_get(dg)
            mesh = obj.to_mesh()
            mesh.transform(root.matrix_world.inverted() @ ob.matrix_world)
            mesh.update()
            offset = len(points)
            colour = (
                ob.active_material.node_tree.nodes["Principled BSDF"]
                .inputs["Base Color"]
                .default_value[:3]
            )
            if name == "marble" and ob.active_material.name.startswith("Seed"):
                continue
            if name == "hull":
                # Preserve seams and the cut paper edge. The vertex colour
                # distinguishes the dyed outside from the unprinted inside.
                uvs = []
                uv = mesh.uv_layers.active.data
                for tri in mesh.loop_triangles:
                    white = not mesh.materials[tri.material_index].name.startswith(
                        "Stock"
                    )
                    for j in tri.loops:
                        v = mesh.vertices[mesh.loops[j].vertex_index]
                        x, y, z = v.co
                        points.append((x, z, -y))
                        x, y, z = tri.normal
                        normals.append((x, z, -y))
                        colours.append([int(white)] * 3)
                        uvs.append(tuple(uv[j].uv))
                        indices.append(len(indices))
                obj.to_mesh_clear()
                continue
            for v in mesh.vertices:
                x, y, z = v.co
                points.append((x, z, -y))
                x, y, z = v.normal
                normals.append((x, z, -y))
                colours.append(colour if name != "marble" else [1, 1, 1])
            for tri in mesh.loop_triangles:
                indices.extend(offset + i for i in tri.vertices)
            obj.to_mesh_clear()
        prim = {
            "attributes": {
                "POSITION": attr(points, "VEC3", 5126),
                "NORMAL": attr(normals, "VEC3", 5126),
                "COLOR_0": attr(
                    np.round(np.column_stack((colours, np.ones(len(points)))) * 255),
                    "VEC4",
                    5121,
                ),
            },
            "indices": attr(indices, "SCALAR", 5123),
        }
        if name == "hull":
            prim["attributes"]["TEXCOORD_0"] = attr(uvs, "VEC2", 5126)
        doc["scenes"][0]["nodes"].append(len(doc["nodes"]))
        doc["nodes"].append({"name": name, "mesh": len(doc["meshes"])})
        doc["meshes"].append({"primitives": [prim]})
        print(name, len(points), len(indices) // 3)
    doc["buffers"] = [{"byteLength": len(blob)}]
    meta = json.dumps(doc, separators=(",", ":")).encode()
    meta += b" " * (-len(meta) % 4)
    (HERE / filename).write_bytes(
        struct.pack(
            "<4sIII4s", b"glTF", 2, 28 + len(meta) + len(blob), len(meta), b"JSON"
        )
        + meta
        + struct.pack("<I4s", len(blob), b"BIN\0")
        + blob
    )


def plate():
    import balance

    # A square cut from the 70 mm negative. Only the fixed pivots, their
    # shadows and paper are baked. Everything that moves remains geometry.
    scale = 15.38 / (35 * 16 / 9)
    s = studio.setup(15.38, (0, 0, 0.4 * scale), 31)
    s.render.resolution_x = s.render.resolution_y = 1200
    s.camera.data.lens = 70 * 16 / 9
    s.camera.data.dof.use_dof = False
    s.cycles.samples = 16
    s.cycles.seed = 25
    root = group()
    beam, _ = balance.balance(root, small=True, loaded=False)
    for ob in list(beam.children_recursive) + [beam]:
        B.data.objects.remove(ob, do_unlink=True)
    from kinetic import copy, freeze

    original = freeze([root])[0]
    for i in range(10):
        x, z, k = (
            (10.25 * (i - 1), -21, 1.25)
            if i < 3
            else (8.13 * (i - 4.5), -4, 1.04)
            if i < 7
            else ((i - 8) * 9.25, 10, 0.99)
        )
        ob = original if i == 0 else copy(original)
        ob.location = (x * scale, -z * scale, 0)
        ob.scale = (k * scale,) * 3
    B.data.objects["Page"].scale = (3.12 * scale,) * 3
    s.render.filepath = str(HERE / "paper.png")
    B.ops.render.render(write_still=True)
    with Image.open(s.render.filepath) as im:
        im.save(HERE / "paper.webp", quality=94)
    (HERE / "paper.png").unlink()


if __name__ == "__main__":
    if "--boats" in sys.argv:
        boat_props()
        sys.exit(0)
    if "--ice" in sys.argv:
        ice_props()
        sys.exit(0)
    if "--plate" not in sys.argv:
        props()
        window()
    plate()
