# Navish Kumar · Continual learning

[Research](https://kumarnavish.github.io/#research) · [Publications](https://kumarnavish.github.io/#papers) · [All work](https://kumarnavish.github.io/#timeline)

The personal research site of Navish Kumar, PhD researcher at the University of Basel.

## Structure

- **Home** opens on *the night sky* (`hero/`, [its contract](hero/README.md)), then **Research**: one paragraph and four propositions, each a single link to its argument, then the earlier papers and what he built as plain entries, and a line to write to him. Then the complete **Publications** list and **About**. The page is written as HTML by the build, so it reads without JavaScript.
- **An argument**, `#work/<slug>`, is a short essay in numbered moves: the belief, the exact law that overturns it, and where the proof stops. The four live in [modules/arguments.mjs](modules/arguments.mjs); formulas are MathML ([modules/math.mjs](modules/math.mjs)) and break between their pieces on a narrow screen. `#chapter/<slug>` opens the same page.
- **Every other route** is one page template ([modules/render.mjs](modules/render.mjs)): title, authors, venue, links, *Why it holds* where the paper has it, *In brief*, at most one figure that computes an exact example of the paper ([modules/figures.mjs](modules/figures.mjs), [modules/mechanisms.mjs](modules/mechanisms.mjs)), *Limits*, and the neighbouring work. `#work/<id>` and `#project/<id>` resolve through each record's `routes` ([modules/content.mjs](modules/content.mjs)); `#timeline` (and `#now`, `#past`, `#frontier`) is the index of all work by year.
- One accent, vermilion (`--pin`), with one meaning: kept (the opening's kept stars, a figure's kept summary).

## Figures in the arguments

A move may hold a slot, `<figure data-figure="KIND">` with its caption. `hero/figure.mjs` draws it: the kinds it exports in `figureKinds` are shown and mounted, and disposed on every route change; a slot of any other kind is removed, so the page never shows an empty frame.

## Development

```bash
npm run build   # writes index.html; commit it
npm test        # unit tests, the reference mathematics and the opening's own checks
npm run serve   # http://127.0.0.1:8765
node scripts/page_e2e.mjs --shots /tmp/review   # browser checks at 1440 and 390 against npm run serve
```

The site is static, with no dependencies. [Reference mathematics](tests/reference) for the four current works are small modules with seeded property tests. [tests/site.test.mjs](tests/site.test.mjs) checks the page, the publication list against the data and every published address; [tests/arguments.test.mjs](tests/arguments.test.mjs) pins every worked number in the arguments; [scripts/page_e2e.mjs](scripts/page_e2e.mjs) checks the opening, the propositions, the arguments and their figure slots, every route, navigation, focus, reduced motion, no WebGL and no JavaScript in Chromium (Playwright).
