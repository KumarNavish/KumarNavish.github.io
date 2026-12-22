# Table studies

The shots use a 70 mm lens, a shifted camera and a physical sheet of dot-grid paper.
The visitor sees the rightmost square on phones. The host supplies the
words and holds playback at the times in `films.mjs`; a scene without a
film there has one picture for each step.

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
its absolute time, independent of render order. The order may also be reversed, for example
`--frames 311-168` to start the second part at the end. Copy the numbered
PNGs together before encoding. Keep the sequence outside Git and use a
separate folder for each shot and resolution.

The release command writes the master, its right-hand square crop and
both first-frame posters. Neither file has audio. Step starts are closed
GOP keyframes at 24 fps. The player holds occur within still intervals.
For a smaller motion proof, omit `--release` and render at 40 percent.

```sh
python -B table/render.py opening --frames 0-119 --out /tmp/arrival
python -B table/encode.py /tmp/arrival table/opening.mp4 --release
python -B table/render.py sparse-cache --frames 0-239 --out /tmp/thaw
python -B table/encode.py /tmp/thaw table/sparse-cache.mp4 --release
python -B table/render.py signed-drift --frames 0-275 --out /tmp/fleet
python -B table/encode.py /tmp/fleet table/signed-drift.mp4 --release
```

## Short experiments

The scenes listed in `timings.PAPERS` each run seven seconds. Use the
slug as the file stem when encoding. The three steps end at 2, 4 and 7
seconds, with still intervals around both internal cuts.

```sh
python -B table/render.py natural-gradient --frames 0-167 --out /tmp/honey
python -B table/encode.py /tmp/honey table/natural-gradient.mp4 --release
```

The checks in `tests/` pair one full-size frame with a small motion proof.
The proof is for timing. Use the full frame to judge the materials.

## Motion and lighting

- `honey.py` moves a closed lens along the glass. Narrowing its footprint
  raises the crown, and the other drops transfer their volume to the pool.
  These paths and contact shapes are authored.

- `arrival.py` sets down each experiment. On the first run it calls
  `silk.py` to simulate the early folds and saves the result under the
  output directory as `cloth.npy`. Use a fresh directory for this shot.
  The print and pins come from the same portrait and cloth as the longer
  silk film. The empty sheet opens the film, which rests on the full table.
- `votes.py` evaluates the lift paths, free fall, rebounds and damped
  beam response. The pan supports remain vertical. Release times and
  contact positions are authored. A temporary level hold allows a count
  before the first group tips. The tests check the actual landing positions,
  clearances, final inclinations and holds.
- `kinetic.py` renders the entire scene in Cycles for each distinct pose.
  The paper, lights and objects share one world. A single process keeps
  scene data between frames, reuses each stationary hold and renders at
  a fixed seed with adaptive sampling, a 24-sample cap and OpenImageDenoise.
  The moving parts of the balances share geometry.
- `melt.py` matches the measured mesh volumes at the start and drives the
  beam from the remaining volumes. Each falling drop has a release point,
  flight and impact. The melt rates are staged for the shot.
- `sail.py` sets the pin and thread for each folded hull. Loose threads curl
  up and unroll to their common reach. The breeze and the placement of
  the returning boat are choreographed.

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
