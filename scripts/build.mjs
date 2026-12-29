// npm run build: writes index.html from the words in words.mjs
// The body starts as `still`: a plain page with all the words. The small script takes that away, and gives it back if anything fails before the page is ready.
import fs from 'node:fs'; import { createHash } from 'node:crypto';
import { questions, film, works, steps, live, article } from './words.mjs';
// every file is asked for by its content, so a browser never mixes the files of two versions
const root = new URL('../', import.meta.url), v = (f) => `${f}?v=${createHash('sha256').update(fs.readFileSync(new URL(f, root))).digest('hex').slice(0, 8)}`, modules = fs.readdirSync(new URL('modules/', root)).sort().map((f) => `modules/${f}`);
const home = 'https://kumarnavish.github.io/', title = 'Navish Kumar · Machine learning, University of Basel', about = 'Navish Kumar, PhD student in machine learning at the University of Basel. I look for the reason behind what language models do, write it as an equation, and measure what the equation says next.';
const person = { '@context': 'https://schema.org', '@type': 'Person', name: 'Navish Kumar', url: home, jobTitle: 'PhD student', affiliation: { '@type': 'CollegeOrUniversity', name: 'University of Basel' }, alumniOf: { '@type': 'CollegeOrUniversity', name: 'IIT Kharagpur' }, sameAs: ['https://scholar.google.com/citations?user=BFCHfngAAAAJ', 'https://github.com/KumarNavish'] };
const say = (kind, at, html) => `    <section class="say ${kind}" ${at}>${html.replace(/(<p>(?:(?!<\/p>).)*class="m".*?)<\/p>/, '$1 <button class="more">more</button></p>')}</section>`, text = (h, p) => `<h2>${h}</h2><p>${p}</p>`;
const opening = ([id, question, why, answer], at) => `    <section class="say ask" id="${id}" ${at}><h2>${question}</h2><p>${why} <b>${answer}</b></p><span class="pic"></span><button class="start">Start</button></section>`;
const says = [
  opening(questions[0], 'data-at="-2 -.8"'), ...film.map(([at, kind, html]) => say(kind, `data-at="${at}"`, html)),
  ...works.flatMap((sheets, i) => [opening(questions[i + 1], `data-stop="${i * 7}"`), ...sheets.map(([h, p], c) => say('side sheet', `data-stop="${1 + i * 7 + c}"`, text(h, p) + live(i + 1, c)))]),
];
fs.writeFileSync(new URL('../index.html', import.meta.url), `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<title>${title}</title><meta name="description" content="${about}"><link rel="canonical" href="${home}"><meta name="theme-color" content="#60a6ee"><link rel="icon" href="favicon.svg" type="image/svg+xml"><link rel="stylesheet" href="${v('page.css')}">
<script type="importmap">${JSON.stringify({ imports: Object.fromEntries(modules.map((f) => [`./${f}`, `./${v(f)}`])) })}</script>
<meta property="og:type" content="website"><meta property="og:site_name" content="Navish Kumar"><meta property="og:title" content="${title}"><meta property="og:description" content="${about}"><meta property="og:url" content="${home}"><meta property="og:image" content="${home}assets/og.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta property="og:image:alt" content="Four questions on a blue table, each beside a small picture made of paper and photos"><meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">${JSON.stringify(person)}</script>
${['page', 'light', 'print', 'table', 'works', 'four', 'kit'].map((n) => `<link rel="modulepreload" href="${v(`modules/${n}.mjs`)}">`).join('')}
</head>
<body class="still">
<script>document.body.classList.remove('still');for(const e of['error','unhandledrejection'])addEventListener(e,()=>window.ready||document.body.classList.add('still'),true)</script>
<header><a href="#top" class="name"><b>Navish Kumar</b></a><a href="#top" class="back">All four questions</a><nav><a href="#papers">Papers</a><a href="#background">Background</a><a href="#contact">Contact</a></nav></header>
<main id="track">
  <div id="stage"><canvas id="sun" aria-hidden="true"></canvas>
    <div id="home"><h1>PhD student in machine learning, University of Basel. I work on four questions.</h1>
${questions.map(([id, q, , , about]) => `      <a href="#${id}"><span class="pic"></span><span class="q"><b>${q}</b><span>${about}</span><i>Open</i></span></a>`).join('\n')}
    </div>
    <form id="gap" autocomplete="off"><label for="word" class="hide">The dog ran after the</label><input id="word" type="text" maxlength="14" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="go"><i></i></form>
${says.join('\n')}
    <nav id="steps" aria-label="The six steps">${steps.map((s, i) => `<button data-c="${i}">${s}</button>`).join('')}</nav>
    <div id="grips"></div>
    <div id="veil"></div>
  </div>
</main>
<nav class="next" aria-label="The next question"><p>The next question</p>
${questions.map(([id, q], r) => `  <a href="#${id}" data-r="${r}"><b>${q}</b></a>`).join('\n')}
  <a href="#top" class="all">All four questions</a></nav>
<article>
${article}
</article>
<script type="module" src="${v('modules/page.mjs')}"></script>
</body>
</html>
`);
