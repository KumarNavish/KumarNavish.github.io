"""Bake the room lighting on polished spheres for low sample motion proofs."""

from studio import B, ball, material, setup
from votes import COLOURS


def bake(path, full=False):
    s = setup(9, (0, 0, 2), 30)
    B.data.objects["Page"].visible_camera = False
    cam = s.camera
    cam.data.type = "ORTHO"
    cam.data.ortho_scale = 6.4
    cam.data.dof.use_dof = False
    r = s.render
    r.resolution_x = 768 if full else 448
    r.resolution_y = 384 if full else 224
    r.film_transparent = True
    r.image_settings.color_mode = "RGBA"
    r.image_settings.file_format = "OPEN_EXR"
    r.filepath = str(path.resolve())
    s.cycles.samples = 48 if full else 16
    s.cycles.adaptive_threshold = 0.04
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
        if name not in B.data.materials:
            continue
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


def wet(name, alpha, ice=False):
    """Translucent proof shader, edge thickness and a reflected window."""
    from studio import rgb

    m = material(name, "e8fcff")
    n = m.node_tree.nodes
    n.clear()
    link = m.node_tree.links.new
    layer = n.new("ShaderNodeLayerWeight")
    r = n.new("ShaderNodeValToRGB")
    link(layer.outputs["Facing"], r.inputs[0])
    elements = r.color_ramp.elements
    elements[0].color = rgb("9cc4df" if ice else "91c9d3")
    elements[1].color = rgb("69a9bf" if ice else "5290a9")
    elements.new(0.23).color = rgb("d1f0ff" if ice else "c1e6ea")
    elements.new(0.50).color = rgb("fbffff")
    elements.new(0.74).color = rgb("76adc5" if ice else "5ca2af")
    geom = n.new("ShaderNodeNewGeometry")
    dot = n.new("ShaderNodeVectorMath")
    dot.operation = "DOT_PRODUCT"
    link(geom.outputs["Normal"], dot.inputs[0])
    dot.inputs[1].default_value = (-0.37, -0.438, 0.819)
    light = n.new("ShaderNodeMapRange")
    link(dot.outputs["Value"], light.inputs[0])
    light.inputs[1].default_value = 0.92
    light.inputs[2].default_value = 0.987
    mix = n.new("ShaderNodeMixRGB")
    link(light.outputs[0], mix.inputs[0])
    link(r.outputs[0], mix.inputs[1])
    mix.inputs[2].default_value = (2, 2, 2, 1)
    diffuse = n.new("ShaderNodeEmission")
    link(mix.outputs[0], diffuse.inputs[0])
    shader = n.new("ShaderNodeMixShader")
    shader.inputs[0].default_value = alpha
    link(n.new("ShaderNodeBsdfTransparent").outputs[0], shader.inputs[1])
    link(diffuse.outputs[0], shader.inputs[2])
    link(shader.outputs[0], n.new("ShaderNodeOutputMaterial").inputs[0])
    return m
