# Navish Kumar · Machine learning

[Research](https://kumarnavish.github.io/#research) · [Papers](https://kumarnavish.github.io/#papers) · [Applied](https://kumarnavish.github.io/#applied)

The personal research site of Navish Kumar, PhD researcher at the University of Basel.

## Structure

- **Home** opens on his name beside empty paper, on which the four experiments arrive in a film of a few seconds; at rest each is a link to its scene. Late, unwanted or on a return, the film gives way to its poster. The four current works follow as scenes, each a screen high, with the first frame of its film as the ground; then the papers as rows, on white paper with a dot every 24 px. The build writes the page as HTML, so it reads without JavaScript.
- **An experiment**, `#work/<slug>`, is the scene's film on the whole screen, step by step ([modules/player.mjs](modules/player.mjs)): it plays to the end of a step and rests until the reader goes on. A work without a film gives its text.
- **A text**, `#read/<slug>`: the record, the film's steps, a few short blocks, limits, and for three papers a figure that computes an exact example ([modules/figures.mjs](modules/figures.mjs), [modules/mechanisms.mjs](modules/mechanisms.mjs)).
- The words live in [modules/fieldnotes.mjs](modules/fieldnotes.mjs) (the opening, Background, Contact), [modules/four-works.mjs](modules/four-works.mjs) (the current works, formulas in MathML from [modules/math.mjs](modules/math.mjs)) and [modules/content.mjs](modules/content.mjs) (the papers and the applied work, and `moved`: earlier addresses and the place that answers for each). [modules/render.mjs](modules/render.mjs) turns them into markup, [modules/app.mjs](modules/app.mjs) follows the address.
- `table/` holds the films, named in `table/films.mjs`: `films = {<slug>: {src, phone, poster, phonePoster, steps: [{until, title, line}]}, opening: {…, steps: []}}`. Films are 16:9 with the object between 47% and 98% of the width, square for phones, white at every edge, and begin with their poster; the opening's ends with it. Where the objects lie in that picture stands in `modules/render.mjs`. `until` is the second at which a step rests. Run the build after changing it: the posters and steps are part of the page.
- `table/play.mjs`, when it is there, holds the games that take a film's place; `modules/game.mjs` says what the page asks of it.

## Development

```bash
npm run build   # writes index.html; commit it
npm test        # the page, every number and formula in the texts, the reference mathematics
npm run serve   # http://127.0.0.1:8765
node scripts/page_e2e.mjs --shots /tmp/review   # browser checks against npm run serve, about a minute and a half
```

The site is static, with no dependencies. [Reference mathematics](tests/reference) for the four current works are small modules with seeded property tests. The browser checks run in Chromium (Playwright) at 1440, 820 and 390 px; `--table <folder>` checks the page with other films than those in `table/`.
