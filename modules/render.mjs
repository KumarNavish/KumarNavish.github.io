/** Turns the words of content.mjs into the markup of index.html. */
import * as c from './content.mjs';

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const links = (list) => `<p class="links">${list.map(([text, url]) => `<a href="${esc(url)}">${text}</a>`).join('')}</p>`;
export const mail = (question) => `mailto:${c.email}?subject=${encodeURIComponent(question)}`;
const SLOT = { distillation: '', majority: '2' };
const BACK = { distillation: 'back', majority: 'm-back' };

const current = (p, i) =>
  p.data
    ? `
   <li data-project="${p.id}"${i ? '' : ' class="on"'}><a class="ask" href="#${p.id}" aria-expanded="${!i}">${p.question}</a>
    <div class="show live"><p class="sent" id="homecap${SLOT[p.id]}">${p.caption}</p><div class="slot" id="slot${SLOT[p.id]}"></div><p class="p">Manuscript in preparation</p></div></li>`
    : `
   <li><p class="ask only">${p.question}</p></li>`;

const paper = (p, i) => `
  <li id="${p.id}"${i ? '' : ' class="on"'}><button type="button" class="ask" aria-expanded="${!i}">${p.ask}</button>
   <div class="record"><p class="t">${esc(p.title)}</p><p>${p.authors.join(', ')}. ${p.venue}</p>${links(p.links)}</div>
   <div class="show live"><p class="sent"></p><div class="slot"></div><p class="p">${p.shows}</p></div></li>`;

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
 <section id="built"><h2>Built</h2><ol class="quiet">${c.built
   .map(
     (b) => `
  <li><h3>${b.title}</h3><div><p>${b.text}</p>${links(b.links)}</div></li>`,
   )
   .join('')}</ol></section>
 <section id="background"><h2>Background</h2><ol class="quiet">${c.background
   .map(
     ([when, where, what]) => `
  <li><p class="when">${when}</p><div><h3>${where}</h3><p>${what}</p></div></li>`,
   )
   .join('')}</ol></section>
 </main>
 <footer id="contact"><h2>Contact</h2><p class="mail"><a href="mailto:${c.email}">${c.email}</a></p>${links(c.profiles)}<p class="credits"><a href="https://github.com/KumarNavish/KumarNavish.github.io/blob/master/CREDITS.md">Credits</a></p></footer>
</div>`;

const frame = (p, inner) => `
<div id="${p.id}-page" class="project" hidden>
 <header class="top"><a href="#" id="${BACK[p.id]}">${c.name}</a><a class="paper" href="${mail(p.question)}">Ask me for the paper</a></header>
 <main>
  <h1 tabindex="-1">${p.question}</h1>
  <p class="cite">Navish Kumar et al., manuscript in preparation, 2026</p>
${inner(
  `<nav id="${{ distillation: '', majority: 'm-' }[p.id]}steps" class="steps" aria-label="Steps">${p.steps.map((s, i) => `<button type="button"${i ? '' : ' aria-current="step"'}>${s}</button>`).join('')}</nav>`,
  `<a class="paper end" href="${mail(p.question)}" hidden>Ask me for the paper</a>`,
)}
 </main>
</div>`;

const inside = {
  distillation: (
    steps,
    end,
  ) => `  <div class="sentences"><p id="s0">${c.sentences.mathematics} <span class="gap">&nbsp;</span></p><p id="s1"></p><p id="s2"></p><p id="say" aria-live="polite"></p></div>
  <div id="box" class="box" tabindex="0" role="img"></div>
  <div class="bar">${steps}<p class="more"><button id="other" type="button">Another sentence</button><button id="whole" type="button" hidden>Whole wall</button></p></div>
  <div class="under"><p id="text" class="text"></p><div class="tools">
   <form id="ask"><label for="word">What would you say?</label><input id="word" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="type a word"></form>
   <p id="bytes"></p>
   <p id="acts"><button id="lift" type="button">Lift the blank</button><span id="two" role="group" aria-label="What is saved"><button type="button" data-two="0">one number</button><button type="button" data-two="1">two numbers</button></span></p>
   <div id="heat"><label for="T">temperature <output id="Tv"></output></label><input id="T" class="range" type="range" min="0.6" max="2" step="0.005"><span id="ticks" aria-hidden="true"><i style="--at:.2857">1, used</i><i style="--at:1" class="end">2, saved</i></span></div>
  </div>${end}</div>`,
  majority: (steps, end) => `  <div class="sentences"><p id="m-num"></p><p id="m-hint"></p></div>
  <div id="m-box" class="box" tabindex="0"><div id="m-q"><p id="m-ask"></p><ol id="m-opts"></ol></div></div>
  <div class="bar">${steps}<p class="more"><button id="m-other" type="button">Another question</button></p></div>
  <div class="under"><p id="m-text" class="text" aria-live="polite"></p><div class="tools">
   <p class="acts"><button id="m-again" type="button">Ask again</button><button id="m-see" type="button">Show their answers</button><span id="m-order"><button id="m-shuffle" type="button">Shuffle</button><button id="m-best" type="button">Best order</button></span><button id="m-team" type="button" hidden>A question where teamwork is enough</button></p>
   <div id="m-limits"><div><label for="m-c">answers at least <output id="m-cv"></output></label><input id="m-c" class="range" type="range" min="0" step="1"></div><div><label for="m-a">wrong at most <output id="m-av"></output></label><input id="m-a" class="range" type="range" min="0" step="1"></div></div>
  </div>${end}</div><p id="m-live" class="unseen" aria-live="polite"></p>`,
};
export const pages = () =>
  c.projects
    .filter((p) => p.data)
    .map(
      (p) =>
        frame(p, inside[p.id]) +
        `<div id="stage${SLOT[p.id]}" class="stage${p.id === 'distillation' ? '' : ' away'}" aria-hidden="true"></div>`,
    )
    .join('');
