# One idea per chapter

Serve over HTTP from the repository root. Each demo supplies the heading and publication note. The application owns those elements in production. A module adds one scoped subtree to its host and returns a readiness promise and an idempotent disposer. The shared stylesheet is loaded once if the host has not already linked it.

- Define the state and its mathematics in a DOM-free model. Check it against the corresponding module in `tests/reference/`. Run `node --test chapters/*/verify.mjs`.
- Call `stage(section, options)` with an accessible description, controls, one linked formula and an array of short disclosure paragraphs. Use authored markup only. Return `ui.start(draw)`. The callback returns SVG markup in a 730-unit-wide view and sets the current sentence with `ui.say` and formula values with `ui.write`.
- Use the orthographic `camera` with yaw and elevation in degrees. Project points with `P(x, y, z)`. One world unit has the same length along each axis. The desk lies at z = 0. Name objects with `lead` or `label`. Keep stored quantities vermilion, context cool and the persistent object in ink.
- Match `term(key, html)` in the formula to SVG `group(key, html)` for pointer and keyboard highlighting. Use `ui.id` for paint definitions. Visible controls share the same model state as direct manipulation via `ui.drag` and native ranges via `ui.connect`.
- Register listeners with `ui.on`. Use `ui.redraw()` to invalidate the drawing and `ui.transition` for optional interpolation. While hidden, changes resolve to the final state without painting. Reduced motion also resolves immediately. Call `dispose()` before removing the host.

[Combined demo](../demo.html) loads each module when it comes within 55% of a viewport. The host provides the questions and publication lines. The stage defers its first drawing until it enters the viewport. Test any chapter independently by opening its own `demo.html`.

In the majority figure, each row always contains sixty correct cases. The first two bands are continuous on a circular track. The third band splits into two runs with a fixed total length. Three single arcs could never attain 90% together. Cutting at a case all three miss would give three intervals, each intersecting both others, so they would have a common point. The 90% endpoint requires exactly two voters correct everywhere the majority is correct.
