// npm run build: writes index.html from the words in words.mjs
// The body starts as `still`: a plain page with all the words. The small script takes that away, and gives it back if anything fails before the page is ready.
import fs from 'node:fs';
import { film, works, rows, steps, live, article } from './words.mjs';
const home = 'https://kumarnavish.github.io/', title = 'Navish Kumar · Machine learning, University of Basel', about = 'Navish Kumar, PhD student in machine learning at the University of Basel. I look for the reason behind what language models do, write it as an equation, and measure what the equation says next.';
const person = { '@context': 'https://schema.org', '@type': 'Person', name: 'Navish Kumar', url: home, jobTitle: 'PhD student', affiliation: { '@type': 'CollegeOrUniversity', name: 'University of Basel' }, alumniOf: { '@type': 'CollegeOrUniversity', name: 'IIT Kharagpur' }, sameAs: ['https://scholar.google.com/citations?user=BFCHfngAAAAJ', 'https://github.com/KumarNavish'] };
const say = (kind, at, html) => `    <section class="say ${kind}" ${at}>${html}</section>`, text = (h, p) => `<h2>${h}</h2><p>${p}</p>`;
const says = [
  say('foot', 'data-at="-1 .42"', '<h1 class="big">I look for the reason behind what language models do.</h1><p>A good reason says more than I have seen so far. It tells me what should happen in a case nobody has tried, and so it can turn out wrong. When it holds, there is something to build on. This page tells of four such reasons. The first begins with a sentence that has lost its last word: type it on the empty book, or just scroll.</p>'),
  ...film.map(([at, kind, html]) => say(kind, `data-at="${at}"`, html)),
  say('side sheet', 'id="works" data-stop="0"', text('Four works, the same six steps.', 'The novel was the first of four works, and they have one thing in common. Each begins with something small that people let stand for something large: five numbers for a book, a vote for the truth, a few stored photos for all that was learned before. I look for the place where this goes wrong, write the reason as an equation, and measure what the equation says next. <b>Touch a sheet to open it.</b>')),
  ...works.flatMap(([question, why, sheets], i) => [say('over', `data-stop="${1 + i * 7}"`, text(question, why)), ...sheets.map(([h, p], c) => say('side sheet', `data-stop="${2 + i * 7 + c}"`, text(h, p) + live(i + 1, c)))]),
];
fs.writeFileSync(new URL('../index.html', import.meta.url), `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${title}</title><meta name="description" content="${about}"><link rel="canonical" href="${home}"><meta name="theme-color" content="#60a6ee"><link rel="icon" href="favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="page.css">
<meta property="og:type" content="website"><meta property="og:site_name" content="Navish Kumar"><meta property="og:title" content="${title}"><meta property="og:description" content="${about}"><meta property="og:url" content="${home}"><meta property="og:image" content="${home}assets/og.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="Six yellow books on a blue table: The dog ran after the, and one without a word"><meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify(person)}</script>
${['page', 'light', 'print', 'table', 'works', 'kit'].map((n) => `<link rel="modulepreload" href="modules/${n}.mjs">`).join('')}
</head>
<body class="still">
<script>document.body.classList.remove('still');for(const e of['error','unhandledrejection'])addEventListener(e,()=>window.ready||document.body.classList.add('still'),true)</script>
<header><a href="#top"><b>Navish Kumar</b></a><nav><a href="#works">Four works</a><a href="#papers">Papers</a><a href="#contact">Contact</a></nav><span>PhD student in machine learning, University of Basel</span></header>
<main id="track">
  <div id="stage"><canvas id="sun" aria-hidden="true"></canvas>
    <form id="gap" autocomplete="off"><label for="word" class="hide">The dog ran after the</label><input id="word" type="text" maxlength="14" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="go"><i></i></form>
${says.join('\n')}
    <div id="names">${rows.map((t, i) => `<h3 class="row"><button data-row="${i}">${t}</button></h3>`).join('')}${steps.map((s) => `<b class="step">${s}</b>`).join('')}${rows.flatMap((t, r) => steps.map((s, c) => `<button class="open" data-r="${r}" data-c="${c}" aria-label="${t} ${s}"></button>`)).join('')}</div>
    <nav id="steps" aria-label="The six steps">${steps.map((s, i) => `<button data-c="${i}">${s}</button>`).join('')}</nav>
    <div id="grips"></div>
    <div id="veil"></div>
  </div>
</main>
<article>
${article}
</article>
<script type="module" src="modules/page.mjs"></script>
</body>
</html>
`);
