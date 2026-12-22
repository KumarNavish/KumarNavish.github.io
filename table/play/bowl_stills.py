"""Fixed crystal plate, movable maple dipper, and step pictures."""
from paper_stills import ROOT, quick, camera, B, bake, studio
from pathlib import Path
import sys
from PIL import Image
import honey

def setup():
    s=camera(9.6,46,1.25)
    scene=honey.Scene(quick)
    s.camera.data.dof.use_dof=False
    scene.stick.location=(-1.47,1.82,2.61)
    scene.stick.rotation_euler.z=-.18
    for drop in scene.drops: drop.obj.hide_render=True
    if quick:
        s.render.resolution_percentage=50
        s.cycles.samples=3
    return s,scene

def expose(s,output,square=False):
    s.render.filepath=str(output.with_suffix('.png'))
    B.ops.render.render(write_still=True)
    with Image.open(s.render.filepath) as im:
        if not square:
            im=im.resize((1600,900),Image.Resampling.LANCZOS)
        im.save(output,quality=95)
        if output.name.endswith('-1.webp'):
            (ROOT/'natural-gradient.webp').write_bytes(output.read_bytes())
            im.crop((700,0,1600,900)).save(ROOT/'natural-gradient-phone.webp',quality=95)
    Path(s.render.filepath).unlink()

def prop():
    original=honey.lathe
    honey.lathe=lambda p,m,g,n:original(p,m,g,n=min(n,40))
    _,scene=setup()
    honey.lathe=original
    bake.pack({'dipper':scene.stick},'maple.glb')

if __name__=='__main__':
    if '--props' in sys.argv: prop()
    if '--plate' in sys.argv:
        s,scene=setup()
        for ob in scene.stick.children_recursive: ob.hide_render=True
        s.camera.data.shift_x=0
        s.camera.data.lens=70*16/9
        s.render.resolution_y=1600
        expose(s,ROOT/'play'/'bowl.webp',True)
    if '--steps' in sys.argv:
        s,scene=setup()
        # Initial state, one long pull, then short pulls on the same bowl.
        x,c,h=-1.54,1,.84
        for i in range(1,4):
            if i==2:
                x,c=x*(1-2.95*h*c*c),c*(1-2.95*.5*(h*c*c-1))
            if i==3:
                for j in range(8):
                    x,c=x*(1-.44*h*c*c),c*(1-.44*.5*(h*c*c-1))
            a=.78*c
            scene.drops[0].pose(.29,x,a,a,.244)
            expose(s,ROOT/f'natural-gradient-{i}.webp')
