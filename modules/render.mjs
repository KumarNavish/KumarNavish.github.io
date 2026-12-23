/** Turns the words of content.mjs into the markup of index.html. */
import * as c from './content.mjs';

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const links = (list) => `<p class="links">${list.map(([text, url]) => `<a href="${esc(url)}">${text}</a>`).join('')}</p>`;
export const mail = (question) => `mailto:${c.email}?subject=${encodeURIComponent(question)}`;

/** What stands beside the sheet of cards while it shows this work: a sentence above it, a line below it. */
const about = (caption, line) => `<div class="about"><p>${caption}</p><div>${line}</div></div>`;
const current = (p) => `
   <li data-project="${p.id}"><a class="ask" href="#${p.id}">${p.question}</a><p class="keep">${p.keep}</p>${about(p.caption, [p.small, p.line].filter(Boolean).join(' '))}</li>`;

const paper = (p) => `
  <li id="${p.id}"><a class="ask" href="#${p.id}">${p.ask}</a><p class="keep">${p.keep}</p>${about(p.caption, `<p class="t">${esc(p.title)}</p><p>${p.authors.join(', ')}. ${p.venue}</p>${links(p.links)}`)}</li>`;
/** Where the sheet of cards lies: the words are those of the work that is up. */
const sheet = (n) => `<div class="panel" id="sheet${n}"><p class="sent"></p><div class="p"></div><div class="slot"></div></div>`;

/** The works in the columns of their years, each a piece of its own picture, and under them the places. The last year is two columns wide. */
const ROWS = 2;
const life = () => {
  const [first, last] = c.years,
    column = (year) => year - first + 1;
  const work = ([, id, name, field]) => {
    const p = c.projects.find((p) => p.id === id);
    return `<li><a href="#${id}${p ? '/1' : ''}"><i class="tile" style="--k:${c.works.findIndex((w) => w[1] === id)}"><img src="${p ? p.tile : `assets/works/${id}.webp`}" width="240" height="240" loading="lazy" alt=""></i><b>${name}</b><small>${field}</small></a></li>`;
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
  <p class="before">${c.before}</p>
  ${sheet(1)}
  <h2 id="current">Current work, papers in preparation</h2>
  <ol id="work">${c.projects.map(current).join('')}
  </ol>
 </section>
 <section id="published"><h2>Published</h2>${sheet(2)}<ol id="papers">${c.papers.map(paper).join('')}</ol></section>
 <section id="background"><div class="title"><h2>Background</h2><p class="sent"><b>${c.years[1] - c.years[0] + 1}</b> years, <b>${c.works.length}</b> works</p></div>${life()}</section>
 </main>
 <footer id="contact"><h2>Contact</h2><p class="mail"><a href="mailto:${c.email}">${c.email}</a></p>${links(c.profiles)}<p class="credits"><a href="https://github.com/KumarNavish/KumarNavish.github.io/blob/master/CREDITS.md">Credits</a></p></footer>
</div>`;

const all = [...c.projects, ...c.papers],
  /** The film after this one. */
  next = (p) => all[(all.indexOf(p) + 1) % all.length];
/** The page of a film: one line of words, one line of time, and what there is to say after it. */
const filmed = (p) => {
  const about = `<button type="button" class="open" id="${p.key}-open" aria-haspopup="dialog">About this picture</button>`,
    urls = p.links?.map(([text, url]) => `<a href="${esc(url)}">${text}</a>`).join(' ');
  return `
<div id="${p.id}-page" class="project film-page" hidden>
 <header class="top"><a href="#" id="${p.key}-back">${c.name}</a><h1 tabindex="-1">${p.question ?? p.ask}</h1><p class="keep">${p.keep}</p>${p.paper ? `<a class="paper" href="${esc(p.links[0][1])}">Read the paper</a>` : `<a class="paper" href="${mail(p.question)}">Ask me for the paper</a>`}</header>
 <main>
  <div class="foot"><div class="work">${
    p.paper
      ? `<p class="t">${esc(p.title)}</p><p><span class="by">${p.authors.join(', ')}.</span> <span class="in">${p.venue}</span> <span class="go">${urls} ${about}`
      : `<p>For researchers: ${p.research}</p><p><span class="go"><a href="${mail(p.question)}">Ask me for the paper</a> ${about}`
  }${p.line ? ` <span>${p.line}</span>` : ''}</span></p></div>
  <p id="${p.key}-say" class="say text"></p>
  <a class="next" href="#${next(p).id}/1"><small>Next</small> ${next(p).question ?? next(p).ask}</a></div>${p.turn ?? ''}
  <div id="${p.key}-bar" class="bar" role="group" aria-label="The film"></div><p id="${p.key}-live" class="unseen" aria-live="polite"></p>
  <dialog id="${p.key}-about" aria-labelledby="${p.key}-about-h"><h2 id="${p.key}-about-h">About this picture</h2>${[p.measured, p.paper && `In the paper: ${p.paper}`, p.line].flat().filter(Boolean).map((s) => `<p>${s}</p>`).join('')}<form method="dialog"><button>Close</button></form></dialog>
 </main>
</div>`;
};
export const pages = () => '<div id="room" class="stage" aria-hidden="true"></div><p id="title" aria-hidden="true"></p>' + all.map(filmed).join('');
