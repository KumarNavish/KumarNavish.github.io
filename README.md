# Navish Kumar · Continual learning

[Current research](https://kumarnavish.github.io/) · [Publications](https://kumarnavish.github.io/#papers) · [Interactive archive](https://kumarnavish.github.io/#timeline)

I study how to update a model without losing skills it already has. The opening example shows why a model that still gets every stored example right can fail on new examples of the same skill.

The [example](modules/fieldnotes.mjs) compares two rules for naming shapes. One reads shape, the other reads colour. Both rules agree on the stored images. Swapping colours separates them. The illustration is deterministic and uses no model calls or experimental results.

[Five research questions](https://kumarnavish.github.io/#research) cover experience replay, post-training forgetting, example influence, distillation with low-rank adapters and continual pretraining. Each has a short comparison with a shareable URL. The [TMLR paper](https://arxiv.org/abs/2507.07853) and earlier publications are listed separately.

## Development

```bash
npm run build
npm test
npm run serve
```

Open http://127.0.0.1:8765. The site is static. Rebuild and commit `index.html` after changing the page generator or the research notes. No API keys or third-party services are required.

## Research examples

- [Projects and publications](modules/fieldnotes.mjs) and [the comparison controls](modules/reading.mjs) power the main page. Project links use `#project/<id>`.
- [Author roles and sources](modules/content.mjs) describe the work behind the longer interactive explanations. These retain their `#work/<id>` links. [Calculations](modules/worlds/math.mjs) are separate from the [narrative](modules/narrative/). A reader without WebGL can follow the same examples through SVG diagrams.
- [Tests](tests) check the examples, scientific invariants, links and generated content. The browser checks in [scripts](scripts) cover the published explanations, navigation and accessibility settings.
