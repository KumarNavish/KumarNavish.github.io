# One thread

Serve the repository over HTTP and open [the demo](demo.html). Add `?clean` to hide the prose without changing the camera framing. The demo works when the whole directory is copied to a different static host. It uses the bundled OFL font files. The research page supplies its own fonts and theme.

## Mounting

Load `hero.css` and pass a section containing six direct `p[data-beat]` children to `mountHero` from `hero.mjs`. The host owns the title and copy. The component keeps the original paragraphs in order, creates one sticky stage, and sets the section height during the call. The host can set `section.dataset.heroState = 'live'` immediately. Use the returned object's `dispose()` before removing the section. The `ready` promise resolves after setup.

The first word writes itself on arrival without moving the document. A single scroll cue appears when the greeting settles. The controls support continuous playback, pause, skip to the closing sentence and replay. Scroll both ways, or drag any of the three retained samples on the overhead drawing. Focus a pin and use the arrow keys for the same operation. A reduced-motion preference or missing WebGL2 selects six discrete, responsive drawings. All glass starts blue. The retained samples turn vermilion only after the last displaced pin clears the page. The fifth still shows the result of keeping a different point.

## Model

`solve(pins, tau = 1, beta = 625)` in `model.mjs` takes ordered objects with finite `t, x, y` and returns a function of material coordinate `t`. The two coordinates solve independent copies of the same variational problem. On each unconstrained interval the second derivative is a linear combination of hyperbolic sines. Continuity of the first derivative gives a tridiagonal solve for the second derivatives. They vanish at the two outer pins. The zero-tension limit uses the natural cubic basis.

`relax(active, releases, time)` combines consecutive equilibria with decaying weights. This is overdamped relaxation in the energy metric, with a short smooth-out of the negligible tail. Each difference vanishes at every still-active knot. A moving pen supplies the boundary while a word is being laid down. The return to the original constraints uses an eased interpolation of the two solutions. A drag projects to the original stroke and preserves material order. The material coordinate follows a critically damped spring updated analytically with elapsed time. Each step re-solves the spline with the new constraints, so the thread remains attached to the moving sample. Run `node --test hero/verify.mjs` from the repository root.

## Rendering

The scene samples at 24 fps. The scroll and playback clock follow the browser's animation frames. Perspective projection, yarn shading, glass sphere impostors and a mipmapped focus pass run in WebGL2. The shadow receivers and hatching share the paper coordinates. The hatching pairs intersections with a closed path made from the original and current curves. The only texture is deterministic paper grain. From this directory, rebuild it with a C++17 compiler and ImageMagick.

```sh
c++ -std=c++17 -O3 tools/paper.cpp -o paper-generator
./paper-generator | convert -size 1024x1024 -depth 8 gray:- -quality 72 pulp.webp
```

For a deterministic review, open `demo.html?proof`, await `window.proof.ready`, and call `window.proof.seek(seconds)`. The standalone demo alone exposes that handle in proof mode.
