# Chapter figures

Load `chapters/kit/kit.css` once, then import the chapter module. The host provides a paper background, Fraunces and DM Sans at weight 400. Each chapter owns just the subtree it adds.

```js
import {mountChapter} from '../silent-memory/chapter.mjs'
const chapter = mountChapter(section)
// Before discarding the section
chapter.dispose()
```

An example lives in [the standalone page](../silent-memory/demo.html). Serve it over HTTP from the project root. Its only assets outside `chapters/` are the two local fonts in `hero/`.

## Building another chapter

- Keep calculations in a DOM-free module. Give both views the same state on every input. Identify constructed inputs, derived quantities and schematic choices in the caption or derivation.
- Call `stage(host, markup)` with authored markup. Give each section a `data-figure` and place its `.sk-space` and `.sk-panel` inside `.sk-stage`. The panel moves below the relief on narrow screens. Use `plot(name, accessibleName)` and then `stage.surface(selector, width, height)` for each SVG. Names are unique within a mount. Supply only trusted rendering strings.
- Use `camera({origin, scale, yaw, elevation})` in degrees. Project with `P(x, y, z)`. The desk is z = 0. Axis scaling is explicit. `desk`, `pin` and `arrow` take world coordinates. The last length before the radius in `arrow` is a world-space magnitude along +z. For a signed or multidimensional residual, specify the projection in the caption. `thread`, `hatch`, `label`, `lead` and `bead` take projected coordinates. Use the surface ID for paint definitions.
- Keep the persistent object in ink. Reserve vermilion for stored information, cool tones for context and hatched area for a quantitative discrepancy. Name the axes. `flat` returns the data-to-panel maps `X`, `Y`, `point` and an axis renderer. Use a shared mark on both views and round only for display.
- Link MathML with `equation(term(key, mathMarkup, description))` and SVG with `group('key otherKey', markup)`. A matching HTML readout takes `data-part="key"`. Focus or hover isolates those parts of the current figure. When the plot is off screen, a vector copy of its current geometry appears by the term.
- Pair `stage.drag(surface, hitTest, move)` with native `input(key, title, rangeAttributes)` and `stage.setRange`. Both handlers should call the same state update. Ranges retain arrow, Home and End handling. Use native buttons for switches. Update accessible values when the state changes.
- Draw the initial still synchronously. Use `stage.transition(milliseconds, draw)` for an optional interpolation. It resolves immediately to the same final state under reduced motion. Direct controls work in either mode. Call `stage.stop()` when direct input interrupts interpolation. Register listeners through `stage.on` and return `{dispose: stage.dispose}` to cancel frames, abort listeners and remove the article.

Run the example checks from the repository root with `node --test chapters/silent-memory/verify.mjs`.
