# Experiments on paper

Serve the repository root over HTTP. The standalone checks are
[The vote](demo.html?game=majority&seed=7),
[Save the face](demo.html?game=silent-memory&seed=7),
[Which lasts longer?](demo.html?game=sparse-cache&seed=7) and
[Where is it now?](demo.html?game=signed-drift&seed=7).
Omit the seed to draw fresh arrangements and folds. The demo uses the same
bundle, fonts and breakpoints as the page. On the page open
`#work/majority`, `#work/silent-memory`, `#work/sparse-cache` or `#work/signed-drift`.

## Play

Place the red pin in one of the ten holes. After the count the marbles
move into a fresh arrangement. Drag one across its balance. The matching
colour on the opposite side of other balances will move. Cross one of
those or let a partner jump. Tapping a marble also crosses it.
The last round starts with the exact arrangement left by the player.
The heavier end falls. The tickets follow the front pans and each
correct landing rings the bead forward during the opening count.

Press the silk to place pins, or lift them from the dish. After the
sheet swells, each press recalls the longest resting pin. Flick across
the silk when chance takes over. Under reduced motion, each press in
the middle round advances the sheet by a second.

Bet with the red pin. Move the lamp close and take it away to reverse
the melt. Leave it at full warmth to continue. A heap and a uniform load
trade places in the second round. Only draws with a crossing between
exponents 1.35 and 1.9 are kept. At the covered pans, use the lamp before
placing the pin. Each edge follows the cube root of the current mass.
A separate render of the metal behind the ice supplies the refraction.

Use `python -B table/play/bake.py --ice` for the sieve, ice and lamp.
Render the fixed stand and warm pool of light with
`python -B table/play/plates.py --stand --glow`. Add `--quick` for proofs.
For the games without a film the fallback player steps through stills.
Each picture occupies three seconds.

One red boat leaves the tray before the wind blows. Drag it back from
the sheet or tap its predicted landing. With a keyboard, pick it up,
move it with arrows and drop it. The title names the closest of four
guesses using Euclidean distance from the release point. The boat then
moves to the true position. Only the last round shows a white estimate.

Each colour shares a Gaussian drift with standard deviation 1.22 in
each axis. Independent gusts have variance `q` times the shared variance.
The three rounds use `q = 0.08, 0.6, 1`. The estimate is the sum of
the other red displacements divided by the witness count plus `q`.
The generator selects complete draws for each story and rejects
obstructions. The mean squared error comparison in the tests uses
unselected draws. A particular landing can always favour another guess.

Bake the boat texture and glass plate with the following commands.
The same camera, water height and tray geometry must be used for both
the full bake and the proof. Add `--quick` to either command for proofs.

```sh
python -B table/play/bake.py --boats
python -B table/play/plates.py --water
```

The scripts write `water.glb`, `fold.webp` and `morning.webp`.
The moving surface samples the plate through a changing normal field.
A separate small reflection texture keeps the hull reflections soft.

Tab focuses objects. Space or Enter picks up and drops. Arrows move a
pin or select the pan. Space also flicks the cloth in the last round.
The page owns Escape, sound, replay and the film fallback.

## Integration

`table/play.mjs` exports `games` and `openGame(slug,stage,host)`.
Each source module exports `play(stage,host)`. Both return
`{ready,dispose}` immediately. Await `ready` for the first draw. Call
`dispose()` even when closing during load. Each host provides
`say(title,line)`, `done(line)`, `reduced`, optional `random()` in
[0,1), and optional `sound` with `on` and `onchange`. See
`modules/game.mjs` for the film fallback and the stage dimensions.

The public files are the bundle, `table/portrait.gray`, and the WebP and GLB files under `table/play/`.
Keep these relative paths. Only an opened game requests its artwork.
The included glTF reader is specific to the packed, unskinned assets
from `bake.py`. The drawing uses the phone square of the shifted film
camera. The ten fixed stands and their contact shadows share a plate
once the camera settles. Moving beams and suspended pans are instanced.
Two refractions through a sphere and the chord length determine the
window light and absorption in each marble. Colour on the paper uses
small moving pools of light.

The silk uses a live grid of masses with warp, weft, bias and bending
constraints. Pins fix individual nodes. Pressing removes local slack.
The final round uses the same cloth step and pin operation, driven by
random landings. It rests once the computed displacement and local
inclination stay small.

## Rebuild

From the repository root, with Node and npm installed, run

```sh
npm ci --prefix table/play
npm test --prefix table/play
npm run build --prefix table/play
npm run build
npm test
```

The last build writes the list of available games into the page.
To regenerate the props and light, use the Blender Python environment
described in `table/README.md` and run `python -B table/play/bake.py`.
The committed bundle uses Three.js r188, distributed under the MIT
license in `THREE-LICENSE.txt`.

## Ribbons

[Take out every twist](demo.html?game=gain-graphs&seed=7) uses the same
turned post as the Blender scene. Tap a post, or focus it and use Enter.
Each switch changes the signs of both incident edges. Their product
around the loop is unchanged. The third board has one odd loop and one
even loop. Place the pin inside one of them. The reveal uses actual
switches to move the remaining half turn off the shared edge.

To render the first picture as both posters and all three steps from
the repository root, run the following with Blender Python.

```sh
python -B table/play/paper_stills.py gain-graphs
```

Use `--quick` for fewer samples. Use `--props` to regenerate the post mesh.

## Scissors

[Make it lie flat](demo.html?game=spectral-bounds&seed=7) draws a new
six- or seven-post net. Drag the scissors onto a ribbon or tap it.
Enter picks up the scissors, arrows move to another ribbon, and Enter
cuts it. Each trial retains its layout until the fewest cuts are found.

The two short cycles have negative products. The outer perimeter has a
positive product. Every cut subset is checked for a consistent vertex
orientation, including disconnected remainders. On this family the
rounded-up lower bound from the smallest eigenvalue is tight. For general
nets it need not be. The exact minimum determines the retry.

```sh
python -B table/play/net_stills.py --props
```
