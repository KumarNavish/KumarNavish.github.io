# Navish Kumar · Machine learning

[Research](https://kumarnavish.github.io/#research) · [Papers](https://kumarnavish.github.io/#papers) · [Applied](https://kumarnavish.github.io/#applied)

The personal research site of Navish Kumar, PhD researcher at the University of Basel.

## Structure

- **Home** stands on a white canvas with a dot every 24 px. The opening asks the question; below it every work is a row, its animated sketch beside its title, citation and one sentence: the current research largest, then the papers. The page is written as HTML by the build, so it reads without JavaScript.
- **A story**, `#work/<slug>`, opens over home from the row's sketch and closes back to it. The page under it is inert and keeps its place. If the story is missing, the address gives the text.
- **A text**, `#read/<slug>`: the record, the story's sentences, a few short blocks, limits, and for three papers a figure that computes an exact example ([modules/figures.mjs](modules/figures.mjs), [modules/mechanisms.mjs](modules/mechanisms.mjs)).
- The words live in [modules/fieldnotes.mjs](modules/fieldnotes.mjs) (the opening, Background, Contact), [modules/four-works.mjs](modules/four-works.mjs) (the current works, formulas in MathML from [modules/math.mjs](modules/math.mjs)) and [modules/content.mjs](modules/content.mjs) (the papers and the applied work, and `moved`: earlier addresses and the place that answers for each). [modules/render.mjs](modules/render.mjs) turns them into markup, [modules/app.mjs](modules/app.mjs) follows the address.
- `canvas/` draws: the dots, the opening, the sketches with their stills, and the stories. The page asks for `mountOpening(section)`, `mountSketch(element, slug)`, `openStory(slug, {from, onClose})` and `stories[slug].steps`, and stands without them.

Text blocks, sketches and gaps are whole cells of the dots' grid, so a sketch's own dots continue the page's.

## Development

```bash
npm run build   # writes index.html; commit it
npm test        # the page, every number and formula in the texts, the reference mathematics
npm run serve   # http://127.0.0.1:8765
node scripts/page_e2e.mjs --shots /tmp/review   # browser checks against npm run serve, about a minute
```

The site is static, with no dependencies. [Reference mathematics](tests/reference) for the four current works are small modules with seeded property tests. The browser checks run in Chromium (Playwright) at 1440, 820 and 390 px, against a stand-in for `canvas/` and then the real one.
