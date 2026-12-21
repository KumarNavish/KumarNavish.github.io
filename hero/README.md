# The night sky

Serve this repository over HTTP and open [the standalone opening and Memory](demo.html) or [the cut without prose](demo.html?clean). Both use the same score. The clean cut keeps playback, navigation through the score and the three draggable stars. On the proof page Research leads to Memory. Papers and About link to the author’s site. The host owns the actual destination IDs.

## Host contract

Load `./hero/hero.css` after the host stylesheet. Keep the page's Fraunces and DM Sans, both at weight 400, and the paper, ink and pin tokens. Use this opening instead of the previous home masthead and opening together, so there is only one name and one navigation. Keep the masthead on other routes. Remove the former chapter mounts and the corresponding imports on the host side.

The picture is in the initial HTML so the browser can request the correct plate before the module runs. These asset URLs are relative to the site root document. Keep the seven sentences in order. The same h1 supplies both the landing and the last stop.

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

## Memory

Place this section in normal flow after the opening and the host’s introductory text. The ID is optional. Use a unique ID if the host already has a Research anchor. Keep the sentences as children of the stage in reading order. They are ordinary paragraphs before mount and remain in the accessibility tree after mount. The plate uses the same assets as the opening.

```html
<section id="memory" data-scene="memory" aria-label="Why does a remembered example stop teaching?">
  <div class="ns-stage">
    <div class="ns-plate" aria-hidden="true">
      <picture>
        <source media="(max-aspect-ratio: 1/1)" srcset="./hero/hill-phone.webp">
        <img src="./hero/hill.webp" alt="">
      </picture>
    </div>
    <p data-beat>So show it the three it kept, again and again.</p>
    <p data-beat>Each one corrects it only as far as it is still wrong.</p>
    <p data-beat>It gets all three right, so repeating them changes nothing.</p>
    <p data-beat>Seen from a slightly different place, they teach again.</p>
  </div>
</section>
```

```js
import {mountScene} from './hero/scene.mjs'

const memory = mountScene(document.querySelector('[data-scene="memory"]'))
await memory.ready

// Before removing the section or changing route
memory.dispose()
```

Mount the opening and all present scenes in document order before resolving deep links. Each call sets its scroll height immediately. Memory takes 452 small viewport heights, including the sticky screen. The host can put any amount of text between the sections. No additional state attribute is needed for Memory. This release supports only `data-scene="memory"`.

Both sections use the same playback controls. Skip lands on the last frame of the current section. On the last beat of Memory, drag the ring around the middle companion vertically or focus it and use the arrow keys. Home and End reach the two limits. Replay restores its original position. Append `?clean` to the standalone demo URL for both sections without prose.

One shared WebGL2 surface supplies the star field. Each section retains its last projection, so the tail of one and the start of the next can both be visible. The foreground stroke is SVG. Reduced motion and missing WebGL2 both give discrete SVG stops with the same draggable companion. The second still holds the three unequal errors just before correction. Hidden tabs and offscreen stages do no drawing. Call both disposers when leaving the page.

### What moves

Memory begins with the opening’s default three-point solution. Choosing different stars in the opening is a local experiment. Memory uses the original three so that the companions correspond to the same three nearby parts of the old walk. A brief displacement illustrates zero, full and half misses. The dotted lengths are the actual projected residuals at the knots. Each correction takes the same proportion of its own residual. Once all three are exact, repetition adds no constraint and the line stays still.

The companions take their initial locations and material coordinates from the old stroke. At each new coordinate we first sample the relaxed line, then move that sample toward its companion with a critically damped response. The same solver minimises the energy through those moving constraints and the three unchanged originals. Dragging moves one target and recomputes the six-point solution. No other old samples constrain the result.
