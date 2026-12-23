/** Turns the words of content.mjs into the markup of index.html. */
import * as c from './content.mjs';

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const links = (list) => `<p class="links">${list.map(([text, url]) => `<a href="${esc(url)}">${text}</a>`).join('')}</p>`;
export const mail = (question) => `mailto:${c.email}?subject=${encodeURIComponent(question)}`;

const current = (p, i) => `
   <li data-project="${p.id}"${i ? '' : ' class="on"'}><a class="ask" href="#${p.id}" aria-expanded="${!i}">${p.question}</a>
    <div class="show live"><p class="sent" id="homecap${p.slot}">${p.caption}</p><div class="slot" id="slot${p.slot}"></div><p class="p">Manuscript in preparation${p.line ? `. ${p.line}` : ''}</p></div></li>`;

const paper = (p, i) => `
  <li id="${p.id}"${i ? '' : ' class="on"'}><button type="button" class="ask" aria-expanded="${!i}">${p.ask}</button>
   <div class="record"><p class="t">${esc(p.title)}</p><p>${p.authors.join(', ')}. ${p.venue}</p>${links(p.links)}</div>
   <div class="show live"><p class="sent"></p><div class="slot"></div><p class="p">${p.shows}<br>In the paper: ${p.paper}</p></div></li>`;

/** The works in the columns of their years, each a piece of its own picture, and under them the places. The last year is two columns wide. */
const ROWS = 2;
const life = () => {
  const [first, last] = c.years,
    column = (year) => year - first + 1;
  const work = ([, id, name, field]) => {
    const p = c.projects.find((p) => p.id === id);
    return `<li><a href="#${id}${p ? '/1' : ''}"><i class="tile"><img src="${p ? p.tile : `assets/works/${id}.webp`}" width="240" height="240" loading="lazy" alt=""></i><b>${name}</b><small>${field}</small></a></li>`;
  };
  const year = (y) => {
    const own = c.works.filter(([w]) => w === y),
      free = ROWS * (y === last ? 2 : 1) - own.length;
    return `
  <li class="year" style="--n:${column(y)}"><h3>${y}</h3><ul>${'<li class="free" aria-hidden="true"><i class="tile none"></i></li>'.repeat(free)}${own.map(work).join('')}</ul></li>`;
  };
  return `<div class="life"><ol>${Array.from({ length: last - first + 1 }, (_, k) => year(first + k)).join('')}</ol>${c.places
    .map(
      (p, k) => `
  <div class="place p${k}" style="--from:${column(p.from)};--to:${p.to ? column(p.to) + 1 : -1}"><i></i><p><b>${p.name}</b>${p.what}</p></div>`,
    )
    .join('')}</div>`;
};

export const home = () => `<div id="home">
 <header class="top"><nav aria-label="Primary"><a href="#current">Current work</a><a href="#published">Published</a><a href="#background">Background</a><a href="#contact">Contact</a></nav></header>
 <main>
 <section id="first">
  <h1>${c.name}</h1>
  <p class="role">${c.role}</p>
  <p class="small">${c.group}</p>
  <p class="question">${c.question}</p>
  <h2 id="current">Current work</h2>
  <ol id="work">${c.projects.map(current).join('')}
  </ol>
 </section>
 <section id="published"><h2>Published</h2><ol id="papers">${c.papers.map(paper).join('')}</ol></section>
 <section id="background"><div class="title"><h2>Background</h2><p class="sent"><b>${c.years[1] - c.years[0] + 1}</b> years, <b>${c.works.length}</b> works</p></div>${life()}</section>
 </main>
 <footer id="contact"><h2>Contact</h2><p class="mail"><a href="mailto:${c.email}">${c.email}</a></p>${links(c.profiles)}<p class="credits"><a href="https://github.com/KumarNavish/KumarNavish.github.io/blob/master/CREDITS.md">Credits</a></p></footer>
</div>`;

const nav = (p) =>
  `<nav id="${p.key}-steps" class="steps" aria-label="Steps">${p.steps.map((s, i) => `<button type="button"${i ? '' : ' aria-current="step"'}>${s}</button>`).join('')}</nav>`;
const end = (p) => `<a class="paper end" href="${mail(p.question)}" hidden>Ask me for the paper</a>`;
const frame = (p) => `
<div id="${p.id}-page" class="project" data-step="1" hidden>
 <header class="top"><a href="#" id="${p.key}-back">${c.name}</a><a class="paper" href="${mail(p.question)}">Ask me for the paper</a></header>
 <main>
  <h1 tabindex="-1">${p.question}</h1>
  <p class="cite">Navish Kumar et al., manuscript in preparation, 2026${p.line ? `<span>${p.line}</span>` : ''}</p>
${p.main ? p.main(nav(p), end(p)) : own(p)}
 </main>
</div>`;
const own = ({ key: k, search = '', side, tools, ...p }) => `  <div class="head">${search}<p id="${k}-num" class="num"></p><p id="${k}-note" class="note"></p></div>
  <div id="${k}-box" class="box" tabindex="0" role="application"><div id="${k}-sheet" class="sheet"></div>${side}</div>
  <div class="bar">${nav({ ...p, key: k })}<p id="${k}-say" class="say"></p></div>
  <div class="under"><p id="${k}-text" class="text" aria-live="polite"></p><div class="tools">${tools}<p class="acts"><button id="${k}-act" type="button"></button></p></div>${end(p)}${p.research ? `<p class="research">As a research question: ${p.research}</p>` : ''}</div><p id="${k}-live" class="unseen" aria-live="polite"></p>`;

const inside = {
  distillation: {
    side: `<div class="side"><div id="d-big0" class="big"></div><div id="d-cap0" class="cap"></div><div id="d-big1" class="big"></div><div id="d-cap1" class="cap"></div></div>
   <div class="solo"><div class="tell"><p id="d-line" class="line"></p><dl id="d-list"></dl></div><div id="d-alone" class="alone"></div></div>`,
    tools: `<div id="d-heat"><label for="d-T">The AI answers</label><input id="d-T" class="range" type="range" min="1" max="2" step="0.05"><span class="ticks" aria-hidden="true"><i class="start">strictly</i><i class="end">freely</i></span></div>`,
  },
  majority: {
    side: `<div class="side"><div id="m-cap0" class="cap"></div><div id="m-big0" class="big"></div><div id="m-cap1" class="cap"></div></div>
   <div id="m-one"><div id="m-cap2" class="cap"></div><div id="m-a32"></div><div id="m-cap3" class="cap"></div></div>
   <div class="solo"><div class="tell"><p id="m-line" class="line"></p><div id="m-three" class="says"></div><p id="m-so" class="so"></p></div><div id="m-alone" class="alone"></div></div>`,
    tools: `<div id="m-limits"><div><label for="m-c">Answer <output id="m-cv"></output> of 100</label><input id="m-c" class="range" type="range" min="0" step="1"></div><div><label for="m-a">Right in <output id="m-av"></output> of 100</label><input id="m-a" class="range" type="range" min="0" step="1"></div></div>`,
  },
};
export const pages = () =>
  c.projects
    .map(
      (p) =>
        frame({ ...p, ...inside[p.id] }) +
        `<div id="stage${p.slot}" class="stage${p.id === 'distillation' ? '' : ' away'}" aria-hidden="true"></div>`,
    )
    .join('');
