# The night sky

Serve this repository over HTTP and open [the opening and research column](demo.html) or [the cut without prose](demo.html?clean). The clean cut hides the opening prose and keeps its playback controls. Research jumps straight to the four questions. Papers and About link to the author’s site. The host owns the actual destination IDs.

## Profile on one line

[The profile proof](profile.html) contains the full host markup. The host supplies the name, navigation, role, h1, paragraph, and both ordered lists. Keep work links in the order of `sequence` in `burin.mjs`. The last four labels use the field in `small`. Only the two places in `line-layout.mjs` are knots. The demo uses short descriptions for the two applied projects. The host supplies their final destinations.

Load `line.css` after the page stylesheet. Keep the three `picture` sources and the `ln-plate` wrapper. Asset URLs in the proof are relative to `hero/`. The CSS positions links using the generated `line-positions.css`. No coordinates, role or statement are inserted at runtime. The section and its stills work without scripting.

```js
import {mountLine} from './hero/line.mjs'
const line = mountLine(document.querySelector('[data-line]'))
await line.ready
line.light(['spectral-bounds','gain-graphs'])
line.light(null)
line.dispose() // before removing this page
```

Paragraph links may carry `data-light` with one or several space-separated work or place IDs. The first visit is recorded locally. Any input completes the trace. Reduced motion and missing WebGL2 retain the still. No page scroll is driven by this module.

Every passage is a quadratic arc tangent at both ends. The same construction runs as a coil opens. The two arms meet in the centre. At the rim the first two revolutions adjust the phase to meet the two tangent points. A day print always has the two opposite ports at 12 and 6 o’clock. The 8-bit single-channel paintings live in `tones/`, the projected solids in `train/solids.mjs`. The other four images use the same answers and fits as the films.

To regenerate after a change to the layout or art, serve the repository root at 127.0.0.1 on port 3469. The export scripts use Playwright, Chromium and sharp. Override `PORT` and `CHROME` if needed. Run from the repository root.

```sh
node hero/train/coils.cjs
node hero/train/plates.cjs
node hero/train/profile.mjs --live
npm test
```

## Opening contract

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
npm test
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
- The stored plate is projected by inverting the fitted motion. The current plate moves first, then the camera follows it. The log control increases the relative weight of her arrows, gradually broadens the neighbourhood and ends at the global fit on her arrows alone. The print starts with the same local fit as the second beat, with the cream plate above the displaced vermilion plate. It follows the same path to the global fit. The residual remains in the coordinates. A registration tolerance of about half a turn’s spacing hides the last sliver of overprint. The marks at the two ends of the control describe whose movements enter the fit.
- For tone `p`, store the best guess with mass `1 − m` and the remainder `m = (2/3)p`. Split the remainder equally over two words on the left and 100,000 on the right. Even on the left each word gets at most `m/2 ≤ 1 − m`. At power `a` the new remainder is `F / ((1 − m)^a + F)`, with `F = d^(1 − a) m^a` for `d` words. Display 1.5 times that share, clipped at one. Power one restores the original plane byte for byte. The print starts at the cold end, power 1.45, and returns to one.

### One sky across the row

Keep the existing `ol.works > li > a` grid. Place the print first inside the link, followed by the host’s h3 and paragraph. The same print markup works inside the Next link. The background lives in `hero.css` and works before JavaScript loads. No new mount or grid changes are needed.

- Above 1000 CSS pixels, the 2000 × 690 sky spans 110% of the list width, centred on it. The face boxes are 21.636% of the sky width by 71.67% of its height. Their centres are at 16%, 38⅔%, 61⅓% and 84% across, all halfway down. Titles begin 6 px below the asset, including its paper fringe. At 1440 px this leaves roughly 40 px from the last hatching to the letters.
- At 1000 px and below and in every Next link, the 760 × 836 sky is centred in the existing 7:8 print box and fills its width. The face takes 80% of the sky width and 83.12% of its height. The four skies use the original, horizontal reflection, half turn and vertical reflection. Only the ground turns. Titles begin 12 px after the box, about 19 px after the asset at 390 px.

Substitute the matching slug and description in each link.

```html
<div class="ns-print" data-print="majority">
  <img src="hero/figures/print-majority.webp" alt="Three witnesses can recover a face from noise." width="840" height="960">
</div>
```

Call `const print = mountPrint(element, element.dataset.print)`. The host calls `print.resolve(true)` on approach or keyboard focus, `print.resolve(false)` on departure, and supplies its own one-time crossing signal for touch devices. Call `print.dispose()` before removal. The original image stays in place until the canvas is drawn. The eight static engravings include optional `-resolved.webp` companions. The live code does not request the companions. The opening and prints share the same face and cached training responses. `answers.pack` is a lossless deflate stream of `answers.bin`, which remains available for older browsers.

The first print starts at the torn frame with all the kept points. The last starts at a nominal 56% of groups apart, rounded to a whole group, and resolves to all groups apart. The films and prints share one WebGL2 drawing buffer. Each canvas keeps its last impression. Offscreen prints suspend playback. Reduced motion and the 2D fallback go directly to the requested end. The stills have a transparent background and use the same spiral at a representative row width.

For the arrows run `python3 -B hero/train/states.py --arrows`. For the transparent stills run `node hero/train/prints.mjs` with sharp and @napi-rs/canvas available. Check the new code with `node --test hero/states.test.mjs`.
