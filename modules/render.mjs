/** Turns the words of content.mjs into the markup of index.html. */
import * as c from './content.mjs';
import { PIECES, THINGS } from './pieces.mjs';

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const links = (list) => `<p class="links">${list.map(([text, url]) => `<a href="${esc(url)}">${text}</a>`).join('')}</p>`;
export const mail = (question) => `mailto:${c.email}?subject=${encodeURIComponent(question)}`;

/** The moving picture of a work. While it rests one sees the still; the question beside it says it all. */
const pic = (id, w, h) =>
  `<div class="pic" aria-hidden="true"><img src="data/loops/${id}.webp" width="${w}" height="${h}" loading="lazy" alt=""><video src="data/loops/${id}.mp4" width="${w}" height="${h}" muted loop playsinline disablepictureinpicture preload="none" tabindex="-1"></video></div>`;
/** The question is the one link of a room; it reaches over all of it. Under it the hook, or what was found, once the film has been seen. */
const ask = (p) =>
  `<h3><a class="ask" href="#${p.id}">${p.question ?? p.ask}</a></h3><div class="under"><p class="hook">${p.hook}</p><p class="keep">${p.keep}</p></div><p class="go" aria-hidden="true">Open</p>`;
const current = (p) => `
   <li class="room" data-id="${p.id}"><div class="words">${ask(p)}</div>${pic(p.id, 1440, 960)}</li>`;
const paper = (p) => `
   <li class="room" data-id="${p.id}">${pic(p.id, 1200, 800)}<div class="words">${ask(p)}<div class="what"><p>${esc(p.title)}</p><p class="in">${p.venue}</p>${links(p.links)}</div></div></li>`;
/** One of the four things on the photograph: its place in it, the light on it, its short film, its question. */
const thing = (p) => {
  const { wide, tall, light, says } = THINGS[p.id],
    corners = (s) => s.replace(/(\S+) (\S+) ?/g, '$1% $2%,').slice(0, -1),
    [x, y, w, h] = PIECES[p.id];
  return `
   <a class="thing" href="#${p.id}" data-id="${p.id}" style="--wide:polygon(${corners(wide)});--tall:polygon(${corners(tall)});--light:${light[2]}% ${light[3]}% at ${light[0]}% ${light[1]}%"><i class="hold"></i><i class="light"></i><span class="piece" style="left:${x}%;top:${y}%;width:${w}%;height:${h}%"><video src="data/home/${p.id}.mp4" muted playsinline disablepictureinpicture preload="none" tabindex="-1"></video></span><span class="asks" style="left:${says[0]}%;top:${says[1]}%">${p.question}</span></a>`;
};

/** Where, from when to when: rows on the same lines as the papers. */
const place = (p) => `
   <li><p class="when">${p.from} to ${p.to ?? 'now'}</p><h3>${p.name}</h3><p>${p.what}</p></li>`;

export const home = () => `<div id="home">
 <header class="top"><nav aria-label="Primary"><a href="#current">Current work</a><a href="#published">Published</a><a href="#background">Background</a><a href="#contact">Contact</a></nav></header>
 <main>
 <section id="first">
  <h1>${c.name}</h1>
  <p class="role">${c.role}</p>
  <p class="question">${c.question}</p>
  <div id="table"><picture><source media="(max-width: 899px), (max-aspect-ratio: 4/5)" srcset="data/home/phone.webp" width="1200" height="1540"><img src="data/home/table.webp" width="2400" height="1500" fetchpriority="high" alt="A white table with four small models: photos of birds on blocks of wood, wooden words, trays with glass marbles, and a town of food photos with a red pin"></picture>${c.projects.map(thing).join('')}
  </div>
 </section>
 <section id="current"><h2>Current work</h2><p class="lead">Four questions I am working on now. The papers are in preparation. Each one is a small model that you can move.</p>
  <ol id="work">${c.projects.map(current).join('')}
  </ol>
 </section>
 <section id="published"><h2>Published</h2><p class="lead">Five papers, from 2020 to 2025.</p>
  <ol id="papers">${c.papers.map(paper).join('')}
  </ol>
 </section>
 <section id="background"><h2>Background</h2>
  <ol id="places">${c.places.map(place).join('')}
  </ol>
 </section>
 </main>
 <footer id="contact"><h2>Contact</h2><p class="mail"><a href="mailto:${c.email}">${c.email}</a></p>${links(c.profiles)}<p class="credits">Photos: iNaturalist and Open Images. Map: © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>. <a href="https://github.com/KumarNavish/KumarNavish.github.io/blob/master/CREDITS.md">All credits</a></p></footer>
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
  <a class="next" href="#${next(p).id}"><small>Next</small> ${next(p).question ?? next(p).ask}</a></div>${p.turn ?? ''}
  <div id="${p.key}-bar" class="bar" role="group" aria-label="The film"></div><p id="${p.key}-live" class="unseen" aria-live="polite"></p>
  ${colophon(p)}
 </main>
</div>`;
export const pages = () => '<div id="room" class="stage" aria-hidden="true"></div><p id="title" aria-hidden="true"></p>' + all.map(filmed).join('');
