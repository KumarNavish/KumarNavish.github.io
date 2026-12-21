# The night sky

Serve this repository over HTTP and open [the opening and research column](demo.html) or [the cut without prose](demo.html?clean). The clean cut hides the opening prose and keeps its playback controls. Research jumps straight to the four questions. Papers and About link to the author’s site. The host owns the actual destination IDs.

## Host contract

Load `./hero/hero.css` after the host stylesheet. Keep the page's Fraunces and DM Sans, both at weight 400, and the paper, ink and pin tokens. Use this opening instead of the previous home masthead and opening together, so there is only one name and one navigation. Keep the masthead on other routes. Remove the former chapter mounts and the corresponding imports on the host side.

The picture is in the initial HTML so the browser can request the correct plate before the module runs. These asset URLs are relative to the site root document. Keep the seven sentences in order. The same h1 supplies both the landing and the last stop.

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

The scroll height is set during the call. The promise resolves after image decoding, fonts and initial layout. Disposal is idempotent. The module handles a repeated click on the current #opening anchor. It leaves wheel events to the browser and has no render loop at rest. Forward input settles after 240 ms of quiet. Backward input can stop anywhere. For reduced motion or unavailable WebGL2, each sentence has a discrete still and all three choices still work. The sky uses a single WebGL2 context, with an SVG fallback. Text is HTML. The two foreground plates are independent mobile and desktop engravings. Only one downloads on arrival.

## Score

`hero/score.mjs` exports numeric seconds `rest` (landing), `end`, an ordered array `stops` (one hold per sentence, including the statement) and `portraits` (twelve review frames, including the landing, the drawing in progress and two mid-release frames). To position the film, scroll to the document offset of the section plus `(section.offsetHeight - stage.offsetHeight) * (seconds - rest) / (end - rest)`. The stage is `.ns-stage`. The section spans 804 small viewport heights. Do not apply a scroll smoother over native scroll.

The stag is one continuous walk through 56 distinct stars. The pen doubles back over some branches. The choice is a star's first visit on that walk. At each release we use the unchanged solver in `model.mjs` with tension 1 and bending weight 14 in engraving units. A critically damped response blends the differences of successive equilibrium curves in material coordinates. Evaluating those differences directly allows the free ends to retract. Every remaining constraint is shared by the consecutive solutions, so the line continues through it. No line opacity drives the release. After settling the line is exactly the minimum for the three surviving knots. A new choice immediately solves the same three-point problem, in material order. The boat is an independent trace. This is an illustration of forgetting, not a claim that training a classifier literally solves a spline.

The progress dashes share one Tab stop. Use Left and Right there to move between sentences. At the question, drag one outlined star to another star in the old pattern, or tab to a handle. Right and Up advance along the original drawing. Left and Down go back. Home and End go to the first and last available stars. Start replay to restore the first choice.

Run `node --test hero/verify.mjs tests/thread.test.mjs` at the repository root. This includes the original mathematical tests, continuous release checks and all 27,720 choices.

## Memory in a text column

Place the figure directly among the paragraphs it illustrates. It inherits the available width. The demo column is 720 CSS pixels wide. The picture takes an 8:5 rectangle, or 4:5 up to a viewport width of 560 pixels. Load the same `hero.css` as the opening. Keep the four captions in order so they remain ordinary text for assistive technology and for readers without JavaScript.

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

Both mounts share the same WebGL2 surface. Reduced motion or unavailable WebGL2 opens directly on the final SVG drawing, with the same keyboard and drag controls and discrete caption steps. Dispose both mounts on route changes. The illustration starts from the opening’s original three points, independent of changes the reader made there.

The faint stag is the original stroke. The bright stroke uses the same solver with only the active constraints. The lengths of the dotted pulls are the actual projected errors at the knots. A zero error produces no pull. The two nonzero errors have a two-to-one ratio and shrink by the same fraction. The three companion samples come from the former stroke. They join the original three as constraints, and dragging one recomputes the solution.

## Static illustrations

Use ordinary HTML for the other three. No script or mount is required. Set the slug in both filenames, provide alt text for the visual comparison and keep the caption outside the image. These URLs assume a root document.

```html
<figure data-figure="pointers">
  <picture>
    <source media="(max-width:560px)" srcset="./hero/figures/pointers-phone.webp">
    <img loading="lazy" src="./hero/figures/pointers.webp"
         alt="A line through two stars extends to a ring. The dotted line shows their old positions.">
  </picture>
  <figcaption>Lift the left star and the prediction beyond the other star falls.</figcaption>
</figure>
```

| Slug | Caption |
| --- | --- |
| `pointers` | Lift the left star and the prediction beyond the other star falls. |
| `light` | Same total light. Raising the contrast hides the dust but leaves six stars visible. |
| `majority` | Each sees six of ten, yet a majority sees four on the left and nine on the right. |

See `demo.html` for the complete responsive markup. Light reads across on desktop and down on phones. Majority pairs the same ten stars side by side. The dots above each star are individual sightings. A ring means at least two observers agree.
