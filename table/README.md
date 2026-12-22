# Table studies

The shots use a 70 mm lens, a shifted camera and a dot-grid paper plate.
The visitor sees the rightmost square on phones. The host supplies the
words and holds playback at the times in `films.mjs`.

## Render motion

From the repository root, use Python 3.13 with the Blender wheel and
Pillow, and install FFmpeg with libx264. The engraved letters use Liberation
Serif Bold from Debian's `fonts-liberation` package.

```sh
python -m pip install bpy==5.3.1 Pillow
python -B table/render.py majority --frames 0-311 --out /tmp/vote
python -B table/encode.py /tmp/vote table/majority.mp4 --release
python -B table/test_votes.py
```

Frames are zero-based and ranges include both ends. For a split job use
`--frames 40-80,109,125` on either machine. Each frame is evaluated at
its absolute time, independent of render order. Copy the numbered PNGs
together before encoding. Keep those frames and the EXR lighting cache
out of Git. Each worker can generate the cache or copy it from the other
worker. Use a separate folder for each shot and resolution.

The release command writes the master, its right-hand square crop and
both first-frame posters. Neither file has audio. Step starts are closed
GOP keyframes at 24 fps. The player holds occur within still intervals.
For a smaller motion proof, omit `--release` and render at 40 percent.

```sh
python -B table/render.py sparse-cache --scale 40 --samples 4 --frames 0-239 --out /tmp/thaw
python -B table/encode.py /tmp/thaw table/tests/sparse-cache.mp4
python -B table/render.py signed-drift --scale 40 --samples 6 --frames 0-275 --out /tmp/fleet
python -B table/encode.py /tmp/fleet table/tests/signed-drift.mp4
```

## Motion and lighting

- `votes.py` evaluates the lift paths, free fall, rebounds and damped
  beam response. The pan supports remain vertical. Release times and
  contact positions are authored. A temporary level hold allows a count
  before the first group tips. The tests check the actual landing positions,
  clearances, final inclinations and holds.
- `kinetic.py` instances the rigid parts and renders the moving geometry
  over paper. Static holds reuse one image. `glazes.py` renders a denoised
  Cycles lighting study of the materials once and samples it by surface
  normal. This approximates moving reflections. The master uses a 48-sample
  lighting bake and a 40-sample adaptive cap per frame. Denoising the bake
  keeps the fine moving chains sharp.
- `melt.py` matches the measured mesh volumes at the start and drives the
  beam from the remaining volumes. Each falling drop has a release point,
  flight and impact. The melt rates are staged for the shot.
- `sail.py` sets the pin and thread for each folded hull. Loose threads curl
  up and unroll to their common reach. The breeze and the placement of
  the returning boat are choreographed. The glass tray is a separate plate.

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
