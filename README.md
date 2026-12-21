# Navish Kumar · Continual learning

[Research](https://kumarnavish.github.io/#research) · [Publications](https://kumarnavish.github.io/#papers) · [All work](https://kumarnavish.github.io/#timeline)

The personal research site of Navish Kumar, PhD researcher at the University of Basel.

## Structure

- **Home** opens on *the night sky* (`hero/`, [its contract](hero/README.md)), then **Research**: one paragraph on what he works on and the four lines of current work ([modules/chapters.mjs](modules/chapters.mjs)), each with a working title, its question, the problem and finding stated as mechanism, its status and a figure slot. Then **Selected earlier work**, the complete **Publications** list and **About**. The page is written as HTML by the build, so it reads without JavaScript.
- **Every other route** is one page template ([modules/render.mjs](modules/render.mjs)): title, authors, venue, links, *In brief*, at most one figure that computes an exact example of the paper ([modules/figures.mjs](modules/figures.mjs), [modules/mechanisms.mjs](modules/mechanisms.mjs)), *Limits*, and the neighbouring work. `#work/<id>` and `#project/<id>` resolve through each record's `routes` ([modules/content.mjs](modules/content.mjs)); `#timeline` (and `#now`, `#past`, `#frontier`) is the index of all work by year; `#chapter/<slug>` lands on a current entry.
- One accent, vermilion (`--pin`), with one meaning: what to look at (the opening's kept stars, a figure's result).

## Figures for the current work

Each current entry has `<figure class="slot" data-figure="<slug>" hidden>`: `memory` (silent-memory), `pointers` (signed-drift), `light` (sparse-cache), `majority`. A slot stays hidden, with no box, until its file loads; [modules/figures.mjs](modules/figures.mjs) probes for the files on every home visit, so they appear as soon as they are in place. Until then the browser logs a 404 for each missing file; the end-to-end check lists these as expected.

- `memory`: `hero/figure.mjs` exports `mountFigure(el)`, which fills the `<figure>` element (including any `<figcaption>`) and returns `{ready, dispose}`. `ready` is a promise; `dispose()` is called once when the reader leaves home and must stop all work. The figure should be still at rest and honour reduced motion.
- `pointers`, `light`, `majority`: `hero/figures/<slug>.webp` (desktop, shown beside the text, about 560 px wide at 1x) and `hero/figures/<slug>-phone.webp` (below 780 px, shown above the text at full width). The host writes `alt="Figure: <working title>"`; send one sentence of alt text per image to replace it.

## Development

```bash
npm run build   # writes index.html; commit it
npm test        # unit tests, the reference mathematics and the opening's own checks
npm run serve   # http://127.0.0.1:8765
node scripts/page_e2e.mjs --shots /tmp/review   # browser checks at 1440 and 390 against npm run serve
```

The site is static, with no dependencies. [Reference mathematics](tests/reference) for the four current lines are small modules with seeded property tests. [tests/site.test.mjs](tests/site.test.mjs) checks the page, the publication list against the data and every published address; [scripts/page_e2e.mjs](scripts/page_e2e.mjs) checks the opening, every route, the figure slots (missing and present, with a stub), navigation, focus, reduced motion, no WebGL and no JavaScript in Chromium (Playwright).
