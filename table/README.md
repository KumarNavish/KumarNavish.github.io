# Table studies

The files in `stills/` are posed frames. The beam angles, water surfaces,
folds and ice shapes are authored for these views. There is no animation
or physics bake in this checkpoint.

## Render

Use Python 3.13 with the Blender Python wheel, ImageMagick 6 (`convert`)
and Liberation Serif Bold. The pan lettering uses the Debian
`fonts-liberation` path, with Blender's built-in face as fallback.

From the repository root, in a virtual environment, run

```sh
python -m pip install bpy==5.3.1
for scene in majority sparse-cache signed-drift opening
do
    python -B table/render.py "$scene"
done
```

For a quick proof, use
`python -B table/render.py opening --scale 40 --samples 4 --out /tmp/proofs`.
Scale is a percentage. The default sample caps in `render.py` reproduce
the full-size studies. Each process reports wall time through the PNG save.

## Construction

- `studio.py` sets up Cycles CPU, the 70 mm lens, Standard view transform,
  window reflections, paper shader, shared materials and geometry helpers.
  The paper dissolves to white in camera space. A four-pixel white margin
  removes denoiser specks at the boundary without changing the frame size.
- `balance.py` builds the same suspended pans and beam for both balances.
  `frost.py` supplies the wire weave, ice, trapped air and meltwater.
- `water.py` builds the glass dish, rippled surface and folded paper.
- `arrangement.py` places the props together and adds the pinned swatch
  for the wide shot.
