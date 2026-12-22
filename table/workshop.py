"""Common timing, light, and wood for the paper experiments."""

from studio import B, material, rgb


def morning():
    for ob in B.context.scene.objects:
        if ob.name.startswith("Stock") and not ob.visible_camera:
            ob.hide_render = True
    scene = B.context.scene
    scene.cycles.max_bounces = 20
    scene.cycles.glossy_bounces = 12
    scene.cycles.transmission_bounces = 18
    scene.camera.data.dof.aperture_fstop = 0.67
    scene.world.node_tree.nodes["Background"].inputs[1].default_value = 0.715


def wood(pale="eec284", dark="965120", fine=1):
    m = material("End grain", pale, 0.46, bump=(73, 0.0018))
    nodes = m.node_tree.nodes
    link = m.node_tree.links.new
    v = nodes.new("ShaderNodeTexCoord")
    t = nodes.new("ShaderNodeVectorMath")
    t.operation = "MULTIPLY"
    t.inputs[1].default_value = (3.3 * fine, 3.3 * fine, 0.32 * fine)
    link(v.outputs["Object"], t.inputs[0])
    n = nodes.new("ShaderNodeTexNoise")
    n.inputs["Scale"].default_value = 5
    n.inputs["Detail"].default_value = 3.6
    link(t.outputs[0], n.inputs[0])
    r = nodes.new("ShaderNodeValToRGB")
    a, b = r.color_ramp.elements
    a.position = 0.245
    b.position = 0.595
    a.color, b.color = rgb(dark), rgb(pale)
    link(n.outputs[0], r.inputs[0])
    link(r.outputs[0], nodes.get("Principled BSDF").inputs["Base Color"])
    return m


def hold(f, intervals):
    for a, b in intervals:
        if a <= f <= b:
            return a
    return f
