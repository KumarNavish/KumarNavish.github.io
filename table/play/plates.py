"""Fixed 70 mm stage negatives. Use --quick to check framing and contact."""

import sys
from pathlib import Path
from PIL import Image

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE.parent))
import studio
from studio import B, group

quick = "--quick" in sys.argv


def setup(width, center, angle):
    s = studio.setup(width * 16 / 9, (0, 0, center), angle)
    s.render.resolution_x = s.render.resolution_y = 1080 if quick else 1600
    s.camera.data.lens = 70 * 16 / 9
    s.camera.data.dof.use_dof = False
    s.cycles.samples = 5 if quick else 24
    s.cycles.seed = 25
    s.cycles.adaptive_threshold = 0.115 if quick else 0.055
    return s


def save(s, name):
    s.render.filepath = str(HERE / (name + ".png"))
    B.ops.render.render(write_still=True)
    with Image.open(s.render.filepath) as im:
        im.save(HERE / (name + ".webp"), quality=95)
    Path(s.render.filepath).unlink()


def stand():
    from balance import balance

    s = setup(9.02, 1.28, 30)
    beam, _ = balance(group(), small=False, loaded=False)
    for ob in beam.children_recursive:
        ob.hide_render = True
    save(s, "pivot")


def water():
    from sail import BoatSet

    s = setup(11.55, 0.53, 39)
    from mathutils import Matrix

    s.camera.location = Matrix.Rotation(0.155, 3, "Z") @ s.camera.location
    studio.aim(s.camera, (0, 0, 0.53))
    BoatSet(True)
    if quick:
        s.cycles.samples = 3
    # More separation between the inside and outside of the rolled lip.
    rim = next(ob for ob in s.objects if ob.name.startswith("Glass"))
    bsdf = rim.active_material.node_tree.nodes["Principled BSDF"]
    bsdf.inputs["Base Color"].default_value = studio.rgb("d9f5f7")
    bsdf.inputs["Roughness"].default_value = 0.055
    for ob in s.objects:
        if ob.type in {"MESH", "CURVE"} and not ob.name.startswith(
            ("Glass", "Surface", "Page")
        ):
            ob.hide_render = True
    save(s, "morning")


if __name__ == "__main__":
    if "--stand" in sys.argv:
        stand()
    if "--water" in sys.argv:
        water()


def glow():
    from studio import place, material, lathe

    s = setup(5, 0, 90)
    for ob in list(s.objects):
        if ob != s.camera:
            ob.hide_render = True
    s.camera.data.type = "ORTHO"
    s.camera.data.ortho_scale = 5
    s.camera.rotation_euler = (0, 0, 0)
    s.world.node_tree.nodes["Background"].inputs[1].default_value = 0
    light = B.data.lights.new("Burner", "POINT")
    light.energy = 52
    light.shadow_soft_size = 0.21
    light.color = (1, 0.75, 0.41)
    place(B.data.objects.new("Warmth", light), (0, 0, 0.95))
    lathe(
        [
            (0.001, 0.001),
            (0.50, 0.001),
            (0.50, 0.1),
            (0.37, 0.32),
            (0.20, 0.52),
            (0.001, 0.55),
        ],
        material("Base", "805323", 0.35, 0.79),
        group(),
        n=60,
    )
    studio.box((0, 0, -0.051), (5.5, 5.5, 0.1), material("Paper", "ffffff"))
    s.render.resolution_x = s.render.resolution_y = 256
    save(s, "glow")


if __name__ == "__main__" and "--glow" in sys.argv:
    glow()
