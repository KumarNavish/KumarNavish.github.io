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

Lift the red boat with the loop. When the other boats stop, drag it from
the foreground, or tap its new position. The ring marks the guess. The
red thread leads to the real landing and the white boat marks the estimate.
Use `python -B table/play/bake.py --boats` to export `water.glb`.

The wind draws independent Gaussian pairs for each colour and each
individual gust, with standard deviations 0.51 and 0.51 times the square
root of two. The first two rounds select whole examples for the indicated
neighbour and witness stories. Layout also rejects collisions and escapes.
The white boat always uses the sum of the observed red displacements
divided by their count plus two. Its average advantage is a property of
the unconditioned distribution. It need not win a particular tray.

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

The public files are the bundle, `table/portrait.gray`, and
`objects.glb`, `window.webp` and `paper.webp` under `table/play/`.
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
