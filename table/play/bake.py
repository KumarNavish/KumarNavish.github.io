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
                    card = studio.box((0, 0, 0), (light.size * 0.47, light.size_y * 0.47, 0.01), m)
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
    balance.ball = lambda pos, r, m, g, n=36: original_ball(pos, r, m, g, 18 if n > 40 else 7)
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
    turn(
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
    )
    roots = {
        "stand": stand,
        "beam": beam,
        "pan": pans[1],
        "marble": sphere,
        "pin": pin,
        "dish": dish,
    }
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
                    np.round(np.column_stack((colours, np.ones(len(points)))) * 255), "VEC4", 5121
                ),
            },
            "indices": attr(indices, "SCALAR", 5123),
        }
        doc["scenes"][0]["nodes"].append(len(doc["nodes"]))
        doc["nodes"].append({"name": name, "mesh": len(doc["meshes"])})
        doc["meshes"].append({"primitives": [prim]})
        print(name, len(points), len(indices) // 3)
    doc["buffers"] = [{"byteLength": len(blob)}]
    meta = json.dumps(doc, separators=(",", ":")).encode()
    meta += b" " * (-len(meta) % 4)
    (HERE / "objects.glb").write_bytes(
        struct.pack("<4sIII4s", b"glTF", 2, 28 + len(meta) + len(blob), len(meta), b"JSON")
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
    if "--plate" not in sys.argv:
        props()
        window()
    plate()
