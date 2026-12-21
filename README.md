# Navish Kumar · Continual learning

[Research](https://kumarnavish.github.io/#research) · [Publications](https://kumarnavish.github.io/#papers) · [All work](https://kumarnavish.github.io/#timeline)

The personal research site of Navish Kumar, PhD researcher at the University of Basel.

## Structure

- **Home** opens on *the night sky* (`hero/`, [its contract](hero/README.md)); its sentences come from `hero/recollection.mjs` at build time. Then **Research**: one line and four engravings of the same face, one link each. Then **Papers**, every publication once, and **About**. The page is written as HTML by the build, so it reads without JavaScript.
- **A work**, `#work/<slug>`, is its film (`hero/films.mjs`) and then a few short blocks and where the proof stops. The text lives in [modules/four-works.mjs](modules/four-works.mjs); formulas are MathML ([modules/math.mjs](modules/math.mjs)) and break between their pieces on a narrow screen. `#chapter/<slug>` opens the same page.
- **Every other route** is one page template ([modules/render.mjs](modules/render.mjs)): title, authors, venue, links, *Why it holds* where the paper has it, *In brief*, at most one figure that computes an exact example of the paper ([modules/figures.mjs](modules/figures.mjs), [modules/mechanisms.mjs](modules/mechanisms.mjs)), *Limits*, and the neighbouring work. `#work/<id>` and `#project/<id>` resolve through each record's `routes` ([modules/content.mjs](modules/content.mjs)); `#timeline` (and `#now`, `#past`, `#frontier`) is the index of all work by year.
- One accent, vermilion (`--pin`), with one meaning: kept.

## Films and prints

Both are drawn by `hero/` from its trained portrait. The page supplies the stage, mounts the film and disposes it on every route change; without the module the landing still stays. [modules/prints.mjs](modules/prints.mjs) mounts each print when it comes near the viewport and resolves it under a pointer, on keyboard focus, or, on a touch screen, once as it passes the middle; without the module the still stays.

## Development

```bash
npm run build   # writes index.html; commit it
npm test        # unit tests, the reference mathematics and the opening's own checks
npm run serve   # http://127.0.0.1:8765
node scripts/page_e2e.mjs --shots /tmp/review   # browser checks at 1440 and 390 against npm run serve
```

The site is static, with no dependencies. [Reference mathematics](tests/reference) for the four current works are small modules with seeded property tests. [tests/site.test.mjs](tests/site.test.mjs) checks the page, the publication list against the data and every published address; [tests/four-works.test.mjs](tests/four-works.test.mjs) pins every number and formula in the works' text; [scripts/page_e2e.mjs](scripts/page_e2e.mjs) checks the opening, the prints, the works and their films, every route, navigation, focus, reduced motion, no WebGL and no JavaScript in Chromium (Playwright).
