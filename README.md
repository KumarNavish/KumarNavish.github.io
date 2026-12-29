# Navish Kumar

The source of [kumarnavish.github.io](https://kumarnavish.github.io/): four questions, the published papers, background and contact.

The first page asks the four questions, each beside a small moving picture. A click opens the page of that question: the same picture, why it is asked, and then one set of papers that rearranges itself in six steps, Known, Found, Why, Predicted, Tested, Now.

- `scripts/words.mjs` holds the words. `npm run build` writes them into `index.html`, which is committed, so everything can be read without JavaScript.
- `modules/page.mjs` runs the page: which question is open, the scroll, the camera, the film of the words. `four.mjs` draws the four moving pictures. `table.mjs` says where the sheets lie and how the camera moves between them.
- `gaps.mjs`, `vote.mjs`, `stored.mjs` and `trust.mjs` are the four works. Each says where its papers lie in every step, what the equation beside them reads off, and which sliders and grips there are. `flock.mjs` moves the papers with springs, `life.mjs` is the clock of a step, `read.mjs` writes the equations and sliders.
- `light.mjs` draws everything as paper in sunlight (WebGL 2): heights first, then every point looks for the sun. `shape.mjs`, `kit.mjs`, `print.mjs` and `prints.mjs` make books, sheets and what is printed on them. Without WebGL 2 the page is text.
- `lock.mjs` keeps the e-mail address. It is encrypted; the key comes from the photos a visitor touches, and which ones is not written down in this repository.
- `data/` holds the words and chances of one sentence, the points of the tests and the photos.

```bash
npm test        # the numbers of the page, its files, the lock
npm run build   # writes index.html
npm run serve   # http://127.0.0.1:8765
```

There are no dependencies. Sources and licences: [CREDITS.md](CREDITS.md).
