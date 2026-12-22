"""Bake the room lighting on polished spheres for low sample motion proofs."""

from studio import B, ball, material, setup
from votes import COLOURS


def bake(path):
    s = setup(9, (0, 0, 2), 30)
    B.data.objects["Page"].visible_camera = False
    cam = s.camera
    cam.data.type = "ORTHO"
    cam.data.ortho_scale = 6.4
    cam.data.dof.use_dof = False
    r = s.render
    r.resolution_x = 448
    r.resolution_y = 224
    r.film_transparent = True
    r.image_settings.color_mode = "RGBA"
    r.image_settings.file_format = "OPEN_EXR"
    r.filepath = str(path.resolve())
    s.cycles.samples = 16
    s.cycles.max_bounces = 6
    s.cycles.use_denoising = True
    finishes = [material("Marble", h, 0.082, trans=0.86, ior=1.51, coat=0.42) for h in COLOURS]
    finishes.extend(
        [
            material("Brass", "daa45b", 0.26, 0.93),
            material("Edge", "efbb71", 0.155, 0.97),
            material("Patina", "6e4823", 0.34, 0.89),
            material("Pan", "dfae69", 0.30, 0.90),
            material("Black", "342319", 0.58, 0.42),
        ]
    )
    for i, m in enumerate(finishes):
        h = 0.8 if i >= 4 else -0.8
        ball(((i % 4 - 1.5) * 1.6, 0.5 * h, 2 + 0.866025 * h), 0.77, m, None, 64)
    B.ops.render.render(write_still=True)


def apply(path):
    atlas = B.data.images.load(str(path))
    names = [
        "Marble",
        "Marble.001",
        "Marble.002",
        "Brushed brass",
        "Burnished edge",
        "Recess",
        "Pan",
        "Oxide",
    ]
    for i, name in enumerate(names):
        m = B.data.materials[name]
        n = m.node_tree.nodes
        n.clear()
        link = m.node_tree.links.new
        geom = n.new("ShaderNodeNewGeometry")
        transform = n.new("ShaderNodeVectorTransform")
        transform.vector_type = "NORMAL"
        transform.convert_from = "WORLD"
        transform.convert_to = "CAMERA"
        link(geom.outputs["Normal"], transform.inputs[0])
        uv = n.new("ShaderNodeVectorMath")
        uv.operation = "MULTIPLY_ADD"
        link(transform.outputs[0], uv.inputs[0])
        uv.inputs[1].default_value = (0.117, 0.234, 0)
        uv.inputs[2].default_value = ((i % 4 + 0.5) * 0.25, (i // 4 + 0.5) * 0.5, 0)
        tex = n.new("ShaderNodeTexImage")
        tex.image = atlas
        link(uv.outputs[0], tex.inputs[0])
        emission = n.new("ShaderNodeEmission")
        ao = n.new("ShaderNodeAmbientOcclusion")
        ao.samples = 3
        ao.inputs["Distance"].default_value = 0.62
        link(tex.outputs[0], ao.inputs["Color"])
        mix = n.new("ShaderNodeMixRGB")
        mix.inputs[0].default_value = 0.61
        link(tex.outputs[0], mix.inputs[1])
        link(ao.outputs[0], mix.inputs[2])
        if i == 2:
            hue = n.new("ShaderNodeHueSaturation")
            hue.inputs["Saturation"].default_value = 1.25
            hue.inputs["Hue"].default_value = 0.468
            link(mix.outputs[0], hue.inputs["Color"])
            link(hue.outputs[0], emission.inputs[0])
        else:
            link(mix.outputs[0], emission.inputs[0])
        link(emission.outputs[0], n.new("ShaderNodeOutputMaterial").inputs[0])
