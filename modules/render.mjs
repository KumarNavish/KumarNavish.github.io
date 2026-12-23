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
  <li class="year" style="--n:${column(y)}"><h3>${y}</h3><ul>${'<li class="free" aria-hidden="true"></li>'.repeat(free)}${own.map(work).join('')}</ul></li>`;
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
 <section id="background"><h2>Background</h2>${life()}</section>
 </main>
 <footer id="contact"><h2>Contact</h2><p class="mail"><a href="mailto:${c.email}">${c.email}</a></p>${links(c.profiles)}<p class="credits"><a href="https://github.com/KumarNavish/KumarNavish.github.io/blob/master/CREDITS.md">Credits</a></p></footer>
</div>`;

const all = [...c.projects, ...c.papers],
  /** The film after this one. */
  next = (p) => all[(all.indexOf(p) + 1) % all.length];
/** Words with a hyphen stay on one line. */
const whole = (s) => esc(s).replace(/\S+-\S+/g, '<span>$&</span>');
/** Who made it, how, and where to read on: what a card says when it is asked. Set like the last page of a book. */
const colophon = (p) => {
  const lines = (list) => list.flat().filter(Boolean).map((s) => `<p>${s}</p>`).join('');
  /** What was not known before, and what it lets us do. */
  const own = (p.fresh ? `<h3>What is new</h3><p class="plain">${p.fresh}</p>` : '') + (p.now ? `<h3>What it lets us do</h3><p class="plain">${p.now}</p>` : '');
  return `<dialog id="${p.key}-about" aria-label="About this work">${
    p.paper
      ? `<p class="plain">${p.about}</p>${own}<h2>${whole(p.title)}</h2><p class="by">${p.authors.join(', ')}</p><p class="in">${p.venue}</p><p class="says">In technical terms: ${p.paper}</p>${links(p.links)}`
      : `<h2>${whole(p.research)}</h2><p class="plain">${p.about}</p>${own}${p.says ? `<p class="says">In technical terms: ${p.says}</p>` : ''}<p class="in">I am working on this paper now.</p>${links([['Ask me for the paper', mail(p.question)]])}`
  }<details class="made"><summary>How this page was made</summary>${lines([p.measured, p.line])}</details><form method="dialog"><button>Close</button></form></dialog>`;
};
/** The page of a film: the name, the sentence to keep, the paper; one line of words; about this work, and the next question; the line of time. */
const filmed = (p) => `
<div id="${p.id}-page" class="project film-page" hidden>
 <header class="top"><a href="#" id="${p.key}-back">${c.name}</a><h1 tabindex="-1">${p.question ?? p.ask}</h1><p class="keep">${p.keep}</p>${p.paper ? `<a class="paper" href="${esc(p.links[0][1])}">Read the paper</a>` : `<a class="paper" href="${mail(p.question)}">Ask me for the paper</a>`}</header>
 <main>
  <div class="foot"><p id="${p.key}-say" class="say text"></p><button type="button" class="on" id="${p.key}-on">Go on</button><button type="button" class="open" id="${p.key}-open" aria-haspopup="dialog">About this work</button>
  <a class="next" href="#${next(p).id}/1"><small>Next</small> ${next(p).question ?? next(p).ask}</a></div>${p.turn ?? ''}
  <div id="${p.key}-bar" class="bar" role="group" aria-label="The film"></div><p id="${p.key}-live" class="unseen" aria-live="polite"></p>
  ${colophon(p)}
 </main>
</div>`;
export const pages = () => '<div id="room" class="stage" aria-hidden="true"></div><p id="title" aria-hidden="true"></p>' + all.map(filmed).join('');
