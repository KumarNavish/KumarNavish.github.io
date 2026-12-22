"""One stationary camera. The set fills from the back left, one object at a time."""

from math import cos, exp, pi, radians, sin

from votes import bounded, ease

STEPS = (0, 120)


def stationary(f):
    return 0 if f <= 2 else min(f, 114)


def prepare(out):
    import silk
    from studio import B, V

    # silk.py binds Blender only when invoked from its CLI.
    silk.bpy, silk.Vector = B, V
    out.mkdir(parents=True, exist_ok=True)
    path = out / "cloth.npy"
    if not path.is_file():
        silk.simulate(out, 20)
    return path


def put_down(f, contact):
    # A hand lowers the last little distance and lets go.
    t = f - contact
    return (
        9 * (1 - ease((t + 18) / 19))
        if t < 0
        else 0.042 * exp(-0.78 * t) * abs(sin(1.18 * t)) * (1 - ease(t / 6))
    )


class Prop:
    """Move the whole new assembly on the desk without moving its lights."""

    def __init__(self, create, scale, angle):
        from studio import B, group

        old = set(B.context.scene.objects)
        self.rig = create()
        pieces = [q for q in B.context.scene.objects if q not in old and q.type != "LIGHT"]
        self.root = group(scale=scale, angle=radians(angle))
        for q in pieces:
            if q.parent is None:
                q.parent = self.root
        self.parts = [q for q in pieces if q.type != "EMPTY" and not q.hide_render]

    def place(self, pos, visible):
        self.root.location = pos
        for ob in self.parts:
            ob.hide_render = not visible


class Scarf:
    def __init__(self, path):
        import numpy as np

        import silk
        from studio import V, ball, bar, group

        self.shapes = np.load(path)
        self.cloth, points, pins = silk.cloth()
        self.cloth.data.polygons.foreach_set("use_smooth", [True] * len(self.cloth.data.polygons))
        smoothing = self.cloth.modifiers.new("Soft folds", "SUBSURF")
        smoothing.levels = smoothing.render_levels = 1
        self.cloth.modifiers.new("Selvedge", "SOLIDIFY").thickness = 0.0013
        fabric, tree, shader = silk.material(
            "Silk", Roughness=0.38, Sheen_Weight=0.23, Sheen_Roughness=0.3, Specular_IOR_Level=0.31
        )
        # Match the navy density under the extra light for the glass.
        print_rgb = silk.halftone()
        ink = (0.97 - print_rgb[..., :1]) / 0.87
        print_rgb = (1 - ink) * (0.97, 0.955, 0.93) + ink * (0.026, 0.058, 0.226)
        tree.links.new(silk.picture(tree, print_rgb).outputs[0], shader.inputs["Base Color"])
        self.cloth.data.materials.append(fabric)
        red = silk.material("Red", (0.7454, 0.0595, 0.0242), Roughness=0.18, Coat_Weight=0.6)[0]
        metal = silk.material("Steel", (0.75, 0.77, 0.82), Metallic=1, Roughness=0.2)[0]
        self.pins = []
        for track in silk.pin_plan(points, pins):
            t, index = track[0]
            root = group()
            bar((0, 0, 0), V(silk.PIN), 0.0018, metal, root, 15)
            ball(silk.PIN, 0.0125, red, root, 18)
            self.pins.append((root, index, 48 + 0.56 * t))

    def pose(self, f):
        import numpy as np

        from studio import V

        shape = self.shapes[min(10, max(0, f - 47))].copy()
        # The far edge lands first. An unwinding fold travels towards us.
        x, y, z = shape.T
        release = np.clip((f - 26 - 6 * (0.6 - y) + 1.1 * x) / 17, 0, 1)
        lift = 1 - release**2 * (3 - 2 * release)
        z += 2.85 * lift + np.sin(release * pi) ** 2 * (0.09 + 0.046 * np.sin(x * 9 + y * 6))
        y += 0.31 * np.sin(pi * release) ** 2
        self.cloth.data.vertices.foreach_set("co", shape.ravel())
        self.cloth.data.update()
        for root, index, stop in self.pins:
            h = 2.75 * bounded((stop - f) / 9) ** 1.45
            root.location = V(shape[index]) + V((h * 0.042, -0.024 * h, h + 0.006))


class Opening:
    def __init__(self, preview, cloth):
        from balance import balance, marble
        from melt import IceSet
        from sail import BoatSet
        from studio import B, group

        def ice():
            rig = IceSet(False)
            rig.pose(0)
            return rig

        self.ice = Prop(ice, 0.733, 8)
        self.scale = Prop(lambda: balance(group(), loaded=False), 0.775, -6)
        self.balls = []
        for colour in ("e0452b", "0c4dfe", "ffa51c"):

            def sphere(colour=colour):
                marble((0, 0, 0), colour, group())

            self.balls.append(Prop(sphere, 0.844, 0))
        # Light on the paper has crossed both surfaces of the marble.
        # Match their combined transmission to the amber of the glass.
        from studio import rgb

        glass = max(self.balls[-1].parts, key=lambda q: len(q.data.vertices)).active_material
        shadow = next(n for n in glass.node_tree.nodes if n.type == "BSDF_TRANSPARENT")
        shadow.inputs[0].default_value = tuple(0.92 * v**0.5 for v in rgb("ffbd29")[:3]) + (1,)
        self.scarf = Prop(lambda: Scarf(cloth), 3.86, -4)
        self.tray = Prop(lambda: BoatSet(preview, morning=False), 0.54, -5)
        s = B.context.scene
        s.camera.data.dof.aperture_fstop = 0.78
        self.ice.rig.day.energy = 2.02
        self.ice.rig.room.inputs[1].default_value = 0.66
        # Each prop was made with its own fill. The assembled room needs only one.
        for lamp in B.data.lights:
            if lamp.name in ("Window.003", "Window.004", "Window.005"):
                lamp.energy = 0
        # Keep the narrow flags that give the brass its stripes, out of
        # the glass at the front of the table.
        for q in s.objects:
            if q.name.startswith("Stock") and not q.visible_camera and abs(q.location.y) > 6:
                q.hide_render = True

    def pose(self, f):
        from mathutils import Quaternion

        from studio import V, Y
        from votes import HERO, pan

        self.scale.place((-2.76, 4.57, put_down(f, 19)), f >= 3)
        beam, pans = self.scale.rig
        t = max(0, f - 19)
        a = radians(-5.6) * exp(-0.135 * t) * cos(0.43 * t) * (1 - ease((t - 17) / 7))
        beam.rotation_euler.y = a
        for side, dish in pans.items():
            dish.rotation_euler.y = -a
            dish.location = V((side * 2.44, 0, 0)) + Quaternion(Y, -a) @ V((0, 0, -2.54))
        for i, ball in enumerate(self.balls):
            u = bounded((f - 11 - 3 * i) / 20)
            distance = 10.5 * (1 - u) ** 2
            ball.place(
                (
                    -3.70 + i * 1.11 + distance,
                    2.11 + 0.26 * cos(i * 2.7) - 0.053 * distance,
                    0.505 * 0.844,
                ),
                u > 0,
            )
            ball.root.rotation_euler.y = distance / (0.505 * 0.844)
        self.scarf.place((-2.60, -1.73, 0), f >= 26)
        self.scarf.rig.pose(f)
        self.ice.place((2.49, 1.93, put_down(f, 74)), f >= 56)
        t = max(0, f - 74)
        a = radians(-11) * exp(-0.089 * t) * cos(0.385 * t) * (1 - ease((t - 26) / 11))
        self.ice.rig.arm.rotation_euler.y = a
        for side, dish in self.ice.rig.pans.items():
            dish.location = pan(HERO, side, a)
        u = bounded((f - 82) / 24)
        self.tray.place((2.25 + 6.6 * (1 - u) ** 2, -2.91 - 0.45 * (1 - u), 0), f >= 82)
        self.tray.root.rotation_euler.z = radians(-7 + 7 * (1 - u) ** 2)
        self.tray.rig.pose(4 + 36 * bounded((f - 82) / 32))
        return (20.0, 0, 1.14, 35)
