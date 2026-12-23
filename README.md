# Navish Kumar

The source of [kumarnavish.github.io](https://kumarnavish.github.io/): current work, published papers, background.

- `modules/content.mjs` holds the words. `npm run build` writes them into `index.html`, which is committed, so everything on the home page can be read without JavaScript.
- `modules/app.mjs` follows the address (`#distillation/1`, `#majority/1`, `#memory/1`, `#drift/1` and their further steps; older addresses are led on by `modules/address.mjs`) and fetches a project's module and data when they are first wanted.
- `modules/distillation.mjs`, `majority.mjs`, `memory.mjs`, `drift.mjs`, `published.mjs`: the pictures, sheets of tiles; what most of them share is in `sheet.mjs`, and the colours of all prints are in `ink.mjs`. `maths.mjs`, `gap.mjs`, `tree.mjs` and `published-maths.mjs`: the mathematics, without anything of the page. `press.mjs` sets the words of the tiles with WebGL, or without it on a plain canvas. `data/weather.json` and `data/world.json` belong to the published papers.
- `data/` holds what the pictures show. `tests/data/` holds the full scores of one sentence, packed with gzip, to check it against.
- `memory` (birds) and `drift` (pizza) also bring `modules/<id>-words.mjs`, `<id>.css` and `data/<id>/`, with the credits of their photos.
- `assets/works/` holds one tile of the picture of each work, for the sheet of years under Background.

```bash
npm test        # the mathematics, the data, the page
npm run build   # writes index.html
npm run serve   # http://127.0.0.1:8765
```

There are no dependencies. Sources and licences of data and fonts: [CREDITS.md](CREDITS.md).
