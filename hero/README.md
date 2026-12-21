# The night sky

Serve this repository over HTTP and open [the opening and research column](demo.html) or [the cut without prose](demo.html?clean). The clean cut hides the opening prose and keeps its playback controls. Research jumps straight to the four questions. Papers and About link to the author’s site. The host owns the actual destination IDs.

## Host contract

Load `./hero/hero.css` after the host stylesheet. Keep the page's Fraunces and DM Sans, both at weight 400, and the paper, ink and pin tokens. Use this opening instead of the previous home masthead and opening together, so there is only one name and one navigation. Keep the masthead on other routes. Remove the former chapter mounts and the corresponding imports on the host side.

The picture is in the initial HTML so the browser can request the correct plate before the module runs. These asset URLs are relative to the site root document. This is the existing host shell. The seven paragraphs are slots. Their current fallback copy remains here for compatibility with the host markup test. On mount the film fills them from `recollection.mjs`, preserving the nodes and their order. Disposal restores the host text. New pages can use the updated fallback sentences in `demo.html` directly. The h1 supplies the landing.

The line with `data-role` is optional. Put it directly in the header after the name. A header link cancels any active playback or pending forward completion immediately. The browser and host handle the destination. No wait for the plate, fonts or end of the opening is necessary to follow a link.

```html
<section id="opening" data-hero aria-labelledby="opening-title">
  <div class="ns-stage at-stage">
    <div class="ns-plate" aria-hidden="true">
      <picture>
        <source media="(max-aspect-ratio: 1/1)" srcset="./hero/hill-phone.webp">
        <img fetchpriority="high" src="./hero/hill.webp" alt="">
      </picture>
    </div>
    <header>
      <a href="#opening" data-name>Navish Kumar</a>
      <p data-role>PhD researcher · University of Basel</p>
      <nav aria-label="Primary">
        <a href="#research">Research</a>
        <a href="#papers">Papers</a>
        <a href="#about">About</a>
      </nav>
    </header>
    <h1 id="opening-title">I study how machines learn something new without losing what they already know.</h1>
    <p data-beat>A model learns from examples.</p>
    <p data-beat>With enough of them, it sees a pattern.</p>
    <p data-beat>Then it learns something new.</p>
    <p data-beat>It can keep only a few of the old examples.</p>
    <p data-beat>It still gets those three exactly right.</p>
    <p data-beat>It’s lost the pattern between them.</p>
    <p data-beat>Which three would you keep?</p>
  </div>
</section>
```

```js
import {mountHero} from './hero/hero.mjs'
const section = document.querySelector('#opening')
const opening = mountHero(section)
section.dataset.heroState = 'live'
await opening.ready
// When leaving the route, before replacing the section:
opening.dispose()
```

The section is sized synchronously to 716 small viewport heights. Do not smooth the native scroll. The promise covers the frames, hill, fonts and initial layout. Disposal is idempotent. The seven dashes share one Tab stop. Use Left and Right to change scenes. Skip goes to the distance control, and Replay resets the distance. The slider accepts the arrow keys, Home and End. Its accessible value gives the distance in picture widths. Reduced motion and unavailable WebGL2 use the same seven stops without interpolation. The latter renders static images from the same bytes in a 2D canvas.

## The face in the sky

The three-second greeting traces one continuous line. Then `recollection.mjs` maps scroll progress to 32 seconds of footage. Its `stops` array gives the landing and the seven holds. Scroll to the top of the section plus `(section.offsetHeight - stage.offsetHeight) * seconds / 32`. Forward motion settles after 240 ms of quiet. Backward motion can stop anywhere.

The pictures are original, fictional portraits. The two .gray files are the exact inputs, 140 × 160 unsigned bytes in row order. The first is a close crop, 966 × 1104 starting at (117, 107) on the 1174 × 1340 portrait. The second is the full profile. These inputs are only for training and tests. Nothing on the page samples them.

The network takes a coordinate and which picture to recall. Seed 0, 96 frequency pairs at scale 15, three hidden layers of width 96, rate 0.003, 512 new samples per update, 3,000 updates on her and 1,500 on him. Target light probability is 0.02 + 0.96 / (1 + exp(−14 × (tone − 0.36))). Each supervised answer is a sampled bit. At the end of the second phase the network uses the mean parameters from its last 500 updates. This applies even to the run with nothing kept.

1. The initial frame is her learned probability plane. The next sequence asks for him during training without practice. Asking that same final network for her yields the nearly identical profile.
2. Return to the common first checkpoint. Keep 4,480 distinct positions out of 22,400, one in five. To register the marks with the line, positions are sampled without replacement among grid centres within 0.19 turns of the spiral. Each retains its sampled label. The vermilion marks use those exact coordinates, with the same soft falloff near the rim as the line.
3. Every practice branch starts from the same weights, optimiser state and random generator state. Each update adds 768 practice examples with the same total weight as the new batch. A distance is the standard deviation on each axis in picture widths. The stored labels stay fixed. The second sequence shows the first picture during exact practice. The return holds at 1.3% of the picture width to preserve facial detail. The previous slider stop is 1.0%. Recovery and the slider use final outputs of separately trained branches at increasing distances. The last third of training is averaged in parameter space before the final query.
4. Error on kept points is mean log loss against their fixed bits. Error on her is mean log loss under her target probabilities minus the target entropy, across the full grid. Both use natural logs and unquantised answers. The claim about every kept point uses a decision threshold of 0.5.

`exposure.bin` has the first probability plane so drawing can begin independently. `answers.bin` starts with (column, row, label) byte triples, followed by 34 more planes. `exposures.mjs` specifies the step numbers, distances and errors. Each probability is rounded to the nearest byte. One quad samples two single-channel textures. The shader mixes the probabilities before computing the line width. The pin overlay only redraws on its first use and on resize. No continuous rendering at rest.

### Reproduction

Run these from the repository root. The first two checks use the committed assets and a short independent checkpoint test. The last one retrains every branch and compares the exported files byte for byte. Omit `--check` to regenerate. Exact reproduction depends on the numerical environment, including the CPU and matrix library. This run used NumPy 2.3.5 with one numerical thread per worker.

```sh
node --test hero/verify.mjs tests/thread.test.mjs tests/site.test.mjs
python3 -B -m unittest discover -s hero/train
python3 -B hero/train/export.py --check
```

## Work pages and prints

`hero/films.mjs` exports `films` and `mountFilm(section, slug)`. Use the keys `silent-memory`, `signed-drift`, `sparse-cache` and `majority`. For each work, render the same stage, header and responsive picture as on home. Use `<section class="night-sky">` around it, the work title as its h1, then exactly one `p[data-beat]` for each string in `films[slug].captions`. The module adds the question from `gesture.label` and the endpoints from `gesture.from` and `gesture.to`. Leave the question out of the paragraph list.

```js
import {films, mountFilm} from './hero/films.mjs'
import {mountPrint} from './hero/prints.mjs'

const film = mountFilm(section, slug)
// The scroll height is now final. Navigation need not wait for film.ready.
// Before the host replaces the page, call film.dispose() or film().
```

The stage uses the opening’s scroll engine. Its height is 100 small viewport heights plus 88 for each stop after the title, including the gesture. During review, `scores[slug].stops` gives the times in seconds. Divide by the last time to get the fraction of the sticky travel. Use the native range control with the keyboard or pointer. The short cut starts with her retained points and plays the last part of the opening. The other films and their controls evaluate the following changes in the browser.

- Three witnesses each miss four points in every shuffled group of ten. A change in agreement switches entire groups, keeping every individual count exact. The first reveal changes the reader of each group from a witness to the vote. The slider has 80 intervals, each moving 28 groups. The larger native portrait grid avoids the fractional counts in the reference preview.
- The stored plate is projected by inverting the fitted motion. The current plate moves first, then the camera follows it. The log control increases the relative weight of her arrows, gradually broadens the neighbourhood and ends at the global fit on her arrows alone. The print uses global fits throughout. The residual remains in the coordinates. A registration tolerance of about half a turn’s spacing hides the last sliver of overprint. The marks at the two ends of the control describe whose movements enter the fit.
- The left and right halves distribute the same remainder over 2 and 100,000 words. The midpoint restores the original plane byte for byte. On the sky the cold half darkens. On paper the print starts hot, so ink falls away on that side. Both end at the shared record.

Use this markup for each print, substituting the matching slug and description.

```html
<div class="ns-print" data-print="majority">
  <img src="hero/figures/print-majority.webp" alt="Three witnesses can recover a face from noise." width="840" height="960">
</div>
```

Call `const print = mountPrint(element, element.dataset.print)`. The host calls `print.resolve(true)` on approach or keyboard focus, `print.resolve(false)` on departure, and supplies its own one-time crossing signal for touch devices. Call `print.dispose()` before removal. The original image stays in place until the canvas is drawn. The eight static engravings include optional `-resolved.webp` companions. The live code does not request the companions. The opening and prints share the same face and cached training responses. `answers.pack` is a lossless deflate stream of `answers.bin`, which remains available for older browsers.

For the arrows run `python3 -B hero/train/states.py --arrows`. For the transparent stills run `node hero/train/prints.mjs` with sharp and @napi-rs/canvas available. Check the new code with `node --test hero/states.test.mjs`. The following sections document the older figures for hosts still using them.

## Memory in a text column

Place the figure directly among the paragraphs it illustrates. It inherits the available width. The picture takes an 8:5 rectangle, or 4:5 up to a viewport width of 560 pixels. Load the same `hero.css` as the opening. Keep the four captions in order so they remain ordinary text for assistive technology and for readers without JavaScript.

```html
<figure data-figure="memory">
  <figcaption>
    <span data-beat>So show it the three it kept, again and again.</span>
    <span data-beat>Each one corrects it only as far as it is still wrong.</span>
    <span data-beat>It gets all three right, so repeating them changes nothing.</span>
    <span data-beat>Seen from a slightly different place, they teach again.</span>
  </figcaption>
</figure>
```

```js
import {mountFigure} from './hero/figure.mjs'

const memory = mountFigure(document.querySelector('figure[data-figure="memory"]'))
// Optional for captures once fonts and the image are loaded
await memory.ready

// Before removing this figure on a route change
memory.dispose()
```

The module inserts its own responsive plate, overlay and small controls. Mount synchronously when installing the page. Do not gate navigation on `ready`. It never changes the scroll position. The first run begins when 40% of the picture comes into view. It pauses offscreen or in a hidden tab, resumes where it left off and rests after the fourth caption. Replay starts a fresh pass. The dashes jump directly to the individual illustrations. Use Left and Right on the dashes or select one directly. On the final illustration drag the ringed star vertically. Arrow keys, Home and End also work.

This earlier standalone figure uses its own sky renderer. Keep it on a separate page from the face opening. Reduced motion or unavailable WebGL2 opens directly on the final SVG drawing, with the same keyboard and drag controls and discrete caption steps. Dispose both mounts on route changes. The illustration starts from its original three points.

The faint stag is the original stroke. The bright stroke uses the same solver with only the active constraints. The lengths of the dotted pulls are the actual projected errors at the knots. A zero error produces no pull. The two nonzero errors have a two-to-one ratio and shrink by the same fraction. The three companion samples come from the former stroke. They join the original three as constraints, and dragging one recomputes the solution.

## Sky figures and their static fallback

Call the same synchronous `mountFigure(el)` once per `figure[data-figure]` after rendering the route. Pass each element individually. Dispose every returned instance before removing the route. The method installs the controls immediately. Its `ready` promise covers image decoding and fonts. Never wait for it to navigate. For example, inside the host’s route mount, after importing the module:

```js
const figures = Array.from(root.querySelectorAll('figure[data-figure]'), mountFigure)
return {
  ready: Promise.all(figures.map(f => f.ready)),
  dispose() { for (const f of figures) f.dispose() }
}
```

Use the Memory markup above. Each of the other three keeps its own responsive picture and one static caption in the source. Use these exact slugs. The module saves the original nodes and restores them on disposal. Each live caption contains a sentence and a tabular, politely announced output. Without JavaScript the illustrated comparison and its caption remain in place.

```html
<figure data-figure="pointers">
  <picture>
    <source media="(max-width:560px)" srcset="./hero/figures/pointers-phone.webp">
    <img loading="lazy" src="./hero/figures/pointers.webp"
         alt="A line through two stars extends to a ring. The dotted line shows their old positions.">
  </picture>
  <figcaption>Lift the left star and the prediction beyond the other star falls.</figcaption>
</figure>
<figure data-figure="light">
  <picture>
    <source media="(max-width:560px)" srcset="./hero/figures/light-phone.webp">
    <img loading="lazy" src="./hero/figures/light.webp"
         alt="One glow can resolve into dust that disappears or six stars that remain visible.">
  </picture>
  <figcaption>Same total light. Raising the contrast hides the dust but leaves six stars visible.</figcaption>
</figure>
<figure data-figure="majority">
  <picture>
    <source media="(max-width:560px)" srcset="./hero/figures/majority-phone.webp">
    <img loading="lazy" src="./hero/figures/majority.webp"
         alt="A dot marks one sighting. Rings mark four stars on the left and nine on the right.">
  </picture>
  <figcaption>Each sees six of ten, yet a majority sees four on the left and nine on the right.</figcaption>
</figure>
```

The integrated private demo can also run against the earlier host that only mounts Memory. Its packaging step includes `<script type="module" src="./hero/demo-mount.mjs"></script>` after the app entry in the generated page. This preview entry watches the router replace the contents of main and owns just the other three mounts. Omit it once the host mounts all four.

### What the controls compute

All three run in discrete steps with or without WebGL. They draw on a 2D canvas when visible, on entry, resize or interaction. There is no idle render loop. Reduced motion omits the first-view pulse. The additional plates are the unmarked skies from the stills. The stars, lines and readouts are generated from the same state.

- **Pointers.** Drag the ring along the line. Drag the first star vertically. When they coincide, horizontal movement selects the ring. Tab between the two controls and use the arrows, Home or End. The ring ranges from −1 to 2. The broken line is the reference at the low position of the first star. `weights(q)` returns `[1-q,q]` for both coordinates. The first weight changes sign beyond the second star. The second weight changes sign on the opposite side.
- **Light.** Drag vertically or use Up and Down. Home restores the shared glow at 1. Page Down and End reach 0.5 and 3. `restShare(a, p, d, m)` returns `{even, packed, lower, upper}` as fractions. The defaults are three kept shares [0.35, 0.30, 0.05], 600 faint stars and total remaining mass 0.30. The even tail has 600 shares of 0.0005. The packed tail has six shares of 0.05 and the other entries vanish. Each sky has its own normalisation. Dust is left or above, the six stars right or below. Relative brightness is compressed for visibility. The percentages are computed before display rounding.
- **Majority.** Move a bright dot to a star its observer does not see. Tapping a dot then its destination also works. The three slots above each star identify observers, in the order of the people on the hill. Arrows cycle through sightings. Enter or Space picks one up. Arrows then cycle through legal destinations. Confirm with Enter or Space, or cancel with Escape. `charted(sightings)` takes three arrays of six distinct star indices from 0 through 9. The initial chart has six rings. Four is the minimum because ten first sightings leave eight to fit at most two apiece on charted stars. Nine is the maximum because each ring costs at least two sightings.

Import these functions from `hero/figure-models.mjs`. Run `node --test hero/verify.mjs` to check both signs, the two tails and their crossover, a nonzero packing remainder, and both attainable chart endpoints.

## Paper figures

Import `figureKinds` and `mountFigure` from `hero/figure.mjs`. The list includes the four sky figures above and eight paper figures, `voice`, `price`, `dial`, `trigger`, `weights`, `trust`, `band` and `coupling`. Check the list before mounting each route. Keep the caption in the host. The paper figures prepend an inline SVG, controls and one live output to the figure. They need no pictures or WebGL. Load `hero/hero.css` after the page stylesheet. They inherit the same fonts and the host’s `--paper`, `--ink`, `--ink-2`, `--pin` and `--small` tokens.

```html
<figure data-figure="voice">
  <figcaption>At equal loss the shortest pull starts at the midpoint.</figcaption>
</figure>
```

```js
import {figureKinds, mountFigure} from './hero/figure.mjs'

const mounts = []
for (const el of root.querySelectorAll('figure[data-figure]')) {
  el.hidden = !figureKinds.includes(el.dataset.figure)
  if (!el.hidden) mounts.push(mountFigure(el))
}
// For a capture, await Promise.all(mounts.map(m => m.ready)).
// On route exit, before removing the elements
for (const m of mounts) m.dispose()
```

Each paper figure draws at its own width. The first drawing is synchronous and `ready` resolves after font layout. Motion pauses off screen and in a hidden tab. Reduced motion opens Voice at the corner, Dial on the shared gap and Coupling on the best arrangement. All controls remain available with immediate changes. Disposal leaves the original caption in place.

### Reading and checking the drawings

The pure functions below live in `hero/figure-models.mjs`. Labels round for display only. Curves use samples of the functions, and the marked thresholds and extrema are evaluated directly. Run `node --test hero/verify.mjs` from the repository root.

- **Voice** — Drag the red ring or tap in the triangle. Up and Down change the probability of the top label. Left and Right follow the segment of equal loss. Shift gives a finer step. Home takes the point to the middle of the base and End to the top. The probability order is top, left, right. Each arrow points toward its own label, opposite the error vector and equal to it in length. A full side represents √2. The fixed incoming prediction stays in place as the stored prediction moves once from the centre to the top. Four labelled contours remain after the walk. The stronger line follows the current prediction. Check `contour(loss)`, `lossOf(p,y)`, `pull(p,y)`, `pullBounds(loss,C)` and `sectionOf(p)`. At the base the stored loss is infinite and both bounds remain finite.
- **Price** — Change view strength with the range input or its arrow keys. The two blue brackets measure the settling level and the additional cost. The hatched interval starts at `settle(s)` and ends at `crossing(s)`. The latter is where `storedPrice(beta)` equals `viewPrice(s)`, the sum of the settling level and `cost(s)`. A null crossing means that even the full stored amount falls short. The example uses unit scale.
- **Dial** — Choose Replay count or Loss gap with the buttons or Left and Right. The count axis is logarithmic from 1 to 200. For each fitting speed, `betaAfter(n,k)` gives the fitted fraction. The three markers use `flipCount(k)`. For fixed fraction β, `dialPoint(beta,k,t)` interpolates the horizontal position from log count to normalised `gap(beta)` while holding `advantage(beta)` fixed. The axis clips the paths during the switch. The three zeros arrive at `flipGap` and coincide. Switching back mid-motion reverses from the current positions.
- **Trigger** — Drag the marker along the horizontal axis or use the arrows. Shift gives a finer step. Home and End select the two endpoints. The output evaluates `unseen(s)` and `gapOf(s)` at the same strength. The hatched height is the rise in unseen loss above its minimum beyond strength 1. At strength 4 the gap reaches zero.
- **Weights** — Drag the query ring along the axis or use Left and Right. Shift takes larger steps. Home and End select −1 and 3. The penalty slider changes λ from 0 to 1. At q = 2 and λ = ¼, `weights(q,lambda)` gives −0.25 and 1.25. A hatched bar below the axis shows opposition. The two stored arrows measure 0.25 and 0.60. The ink arrow shows `predictedMove(q,lambda)` on the same scale. A dashed shaft keeps coincident arrows visible. Omitting λ gives the original zero-penalty line.
- **Trust** — The two plots share the same integer marker and have separate vertical scales. Drag horizontally or use arrow keys to select 1 to 30. The dots show `ownWeight(h)` and `noise(h)`. The joins guide the eye between integer positions. The noise maximum is ⅛ at two arrows.
- **Band** — The strip shows stored shares of 0.25, 0.15, 0.15 and 0.15 followed by the remaining 0.30 divided into k equal slivers. When a sliver is narrower than a device pixel its neighbours merge visually. The count remains exact. The slider uses logarithmic spacing from 2 to 99,996. Arrow keys change k by one, Shift by ten, Page Up doubles it and Page Down halves it. Drag the temperature marker or use its arrows to sample `remainder(T,k)` and the permitted interval. Choose “Store a second number” to record the selected teacher’s share at T = 1. The original point at T = 2 stays fixed. The second point follows the selected teacher when k changes. `oneNumberBand(T)` and `twoNumberBand(T,k)` return ordered pairs of shares after normalisation. The latter uses the chosen curve as one boundary, clips to the original interval and closes at both stored temperatures. The test sweeps all allowed counts at every selectable temperature.
- **Coupling** — Use `data-figure="coupling"` for the ballot sheet. Filled marks mean correct answers. At least two filled marks in a column give a correct majority. On first view five exchanges take the sheet from `worst()` to `best()`. Drag the slider, use Left and Right or press Home and End to step through those arrangements. Each move transfers one answer to the neighbouring column within the same row. Every row retains six marks. `ballots(step)` returns three rows of zero-based indices for steps 0 through 5. `charted(rows)` counts the correct majority decisions.
