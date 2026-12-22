# A canvas of dots

Open `canvas/index.html` over HTTP to see the standalone proof. The host provides the text and loads Fraunces and DM Sans at weight 400. Load `canvas/canvas.css` for the shared ground, walker, sketches and stage. The proof stylesheet is only for the standalone page.

```js
import {mountOpening} from './canvas/opening.mjs'
import {mountSketch} from './canvas/sketch.mjs'
import {openStory,stories} from './canvas/story.mjs'

const opening = mountOpening(document.querySelector('[data-opening]'))
const sketch = mountSketch(element, slug)
const story = openStory(slug, {from: element, onClose})
await story.ready
// On navigation away
story.close()
sketch.dispose()
opening.dispose()
```

Keep the host's `header`, `h1`, `p[data-count]` and paragraph inside `section[data-opening]`. The walker follows them in the DOM. Click a dot or press Enter on a focused dot to take it away. Hold the figure to pause it or toggle with Space while a dot has focus. The camera looks 25 degrees into a side view. One stride takes 1.135 seconds. The knots in `gait.mjs` approximate normal walking ranges. A two-link leg solve maintains contact while the heel rolls down and the toe lifts off.

The sketch element is a `div.sketch[data-sketch]` containing an image with dimensions 1120 × 700 and URL `canvas/stills/<slug>.webp`. Wrap it in a real link. The host manages the address and restores focus on close. The dialog handles arrows, Space, Escape, taps, swipe and its own controls. Native inputs keep their arrow keys. Render `stories[slug].steps` and the final `last` as ordinary text when scripting is unavailable. The proof generator removes a duplicate final sentence.

Both sketches and scenes use the same drawing functions. A scene supplies individually keyed marks for the engine to move between steps. Each row of the vote changes by swapping a single wrong answer with a right one. The two teachers share the four largest probabilities. Their remaining mass is divided equally over two or thirty other words. Each dot is one percentage point. The area of a partial dot is the fractional part. The displayed totals come from all the shares raised to the reciprocal temperature and normalized.

Run `node --test canvas/canvas.test.mjs` from the repository root. Run `node canvas/generate.mjs` to refresh the standalone project links and fallback text.
