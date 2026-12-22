# Table studies

The files in `stills/` are posed frames. The beam angles, water surfaces,
folds and ice shapes are authored for these views. The motion proofs in `tests/` are separate from these frames.

## Motion proof

Install FFmpeg with libx264, the dependencies below and Pillow. From the
repository root, render a contiguous range or comma-separated list of frames.
Frame numbering starts at zero. The output directory should be outside Git.

```sh
python -m pip install bpy==5.3.1 Pillow
python -B table/render.py majority --frames 0-311 --scale 40 --samples 8 --out /tmp/vote
python -B table/encode.py /tmp/vote table/tests/majority.mp4
python -B table/test_votes.py
```

For a split job, pass e.g. `--frames 40-80,109,125`. Each time is evaluated
directly. A still hold reuses a single render. The camera shift leaves the
left side clear. The phone view is the rightmost square of the same frames.

The shot uses linked rigid assemblies. `votes.py` evaluates the lift paths,
free fall, rebounds and damped beam response. It uses authored release times
and contact positions, with a temporary level hold before the first group
tips. This is a motion study, without a general rigid-body collision solver.
The light and dot grid are separate from the moving geometry. At proof
size, `glazes.py` caches a Cycles lighting study in `.window.exr` beside
the output folder and maps it by surface normal. Larger renders use the
scene materials and denoiser. The large render budget still needs validation.

## Render stills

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
