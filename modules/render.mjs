import {prologue, notebook, writing} from './fieldnotes.mjs?v=7';
import {periods,works,byId} from './content.mjs?v=alpine-6.0';
export const esc = s => String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export const arrow = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
export const external = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M6 18 18 6M6 6h12v12"/></svg>';
export const back = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M19 12H5m6-6-6 6 6 6"/></svg>';
export const play = '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="m9 5 10 7-10 7V5Z"/></svg>';
export const workLink = (w,cls='')=>`<a class="${cls}" href="#work/${esc(w.id)}" data-work="${esc(w.id)}">${esc(w.title)}${arrow}</a>`;
export function contact(){return `<section class="notebook reach" id="contact"><p class="folio">Basel, Switzerland</p><h2>What would you <em>test next?</em></h2><p>If a result surprised you, or you have an example that might break an idea here, I’d love to hear about it.</p><div class="routes"><a href="mailto:navish.kumar@unibas.ch">navish.kumar@unibas.ch ${external}</a><a href="https://github.com/KumarNavish">GitHub ${external}</a></div></section>`;}
export function home(){return `${prologue()}${notebook()}${writing(works)}${contact()}`;}

// Each entry starts with something the reader can imagine observing.
const leads={
 'interaction-dynamics':'Two groups post the same number of messages. In one, everyone is speaking past each other. In the other, people reply. How much can you learn from the total alone?',
 'spectral-bounds':'Imagine trying to set a collection of clocks from notes that tell you how far ahead each neighbour should be. The notes disagree. How close can you come to satisfying all of them?',
 'gain-graphs':'Set one clock, then set its neighbours in turn. When you come back to the first clock, one instruction asks you to move it again. The contradiction only appears when you complete the loop.',
 'urban-microregions':'The van has reached the right street. Finding somewhere to stop and carrying a parcel to the door can still take longer than the drive itself.',
 'natural-gradient':'A model has a best guess and a measure of how uncertain it is. A new observation can change both. Our paper studies when a particular way of updating them converges.',
 'experience-replay':'A student can answer every question on a familiar worksheet. Try changing the numbers. If the skill disappears, a perfect score has been protecting the wrong thing.',
 'rank-feasibility':'Imagine a pen that can only move along one line. You can adjust the size of each stroke forever and still miss a point just above it. A small model update can face a similar constraint.',
 'tic-lm':'Yesterday’s train timetable is a useful guide to the stations on the line. It can also make you miss today’s train. What should a language model keep when the world changes?',
 casepath:'The original message says May. A later repair report says June. The policy expired between those dates. Follow the disagreement through a fictional insurance claim.',
 'spatial-world':'Imagine putting a microscope next to a window, then asking for a chair on the other side of the room. Having to check the microscope after every edit would soon get tiring.'
};
const headings={
 'casepath':'What has to wait when two records disagree?',
 'urban-microregions':'Why does delivery time change from one street to the next?',
 'natural-gradient':'When does a faster learning rule converge?',
 'tic-lm':'When does remembering yesterday get in the way?'
};
const question=w=>headings[w.id]||w.question;
const themes={past:'From networks to learning',now:'What an update can change',frontier:'A place you can return to'};
const count=w=>String(works.indexOf(w)+1).padStart(2,'0');
function entry(w){
 return `<li><a class="work-row journey-row" href="#work/${w.id}" data-work="${w.id}">
 <span class="work-year">${count(w)} &nbsp; / &nbsp; ${esc(w.title)}</span>
 <h4>${esc(question(w))}</h4><span class="work-cta">Explore the example ${arrow}</span></a></li>`;
}
export function archive(){
 return `<section class="timeline journey" id="timeline" aria-labelledby="timeline-title">
 <div class="volume"><p class="folio">Interactive archive</p><h1 id="timeline-title">A question you can <em>change.</em></h1>
 <p>Turn a clock, move a point, or follow a date through a claim. Each example lets you change an assumption and see which part of the argument depends on it.</p></div>
 <nav class="journey-period-nav" aria-label="Chapters">${periods.map(p=>`<a href="#${p.id}">${p.subtitle}</a>`).join('')}</nav>
 <div class="journey-layout"><div class="journey-field world-exhibit"><div class="journey-render"></div>
 <div class="journey-reading"><p data-preview-cue></p><span data-preview-status></span><p data-preview-contribution></p><a class="text-link" data-preview-link href="#work/${works[0].id}">Try it ${arrow}</a></div></div>
 <div class="journey-records">${periods.map(p=>`<section class="journey-period" id="${p.id}" aria-labelledby="heading-${p.id}"><header><span>${p.time}</span><h3 id="heading-${p.id}">${themes[p.id]}</h3></header><ol>${works.filter(w=>w.period===p.id).map(entry).join('')}</ol></section>`).join('')}</div></div>
 <div class="page-end"><a href="#research">Current projects ${arrow}</a><a href="#papers">Publications ${arrow}</a></div></section>`;
}
function sources(w){
 const refs=w.sources.map(s=>`<a href="${esc(s.url)}">${esc(s.label)} ${external}</a>`);
 refs.push(`<a href="https://github.com/KumarNavish/KumarNavish.github.io/tree/master/modules/narrative">Example code ${external}</a>`);
 return refs.join('');
}
export function detail(w){
 const next=byId[w.successors[0]]||works[0];
 return `<article class="work-page" data-work-page="${w.id}">
 <div class="work-location"><a href="#timeline" data-back class="back-link">${back} All essays</a><span>${count(w)} / ${works.length}</span></div>
 <header class="work-hero"><p class="folio">${esc(w.title)} &nbsp; · &nbsp; ${esc(w.status)}</p>
 <h1 tabindex="-1">${esc(question(w))}</h1><p class="lead">${esc(leads[w.id])}</p></header>
 <section class="experience scroll-experience" aria-label="Interactive explanation of ${esc(w.title)}"><div id="demo-root"></div></section>
 <section class="colophon"><p class="folio">Behind the example</p><div><h2>${esc(w.fullTitle)}</h2><p>${esc(w.role)}</p><p>${esc(w.contribution)}</p>
 <div class="routes">${sources(w)}</div>
 <details><summary>Evidence and limits</summary><p>${esc(w.demonstrated)}</p><p>${esc(w.limitation)}</p>${w.currentExperiment?`<p>${esc(w.currentExperiment)}</p>`:''}</details></div></section>
 <a class="next-essay" href="#work/${next.id}"><span class="folio">Read next &nbsp; / &nbsp; ${esc(next.title)}</span><strong>${esc(question(next))} ${arrow}</strong></a>
 <div class="page-end"><a href="#timeline" data-back>${back} All essays</a><a href="mailto:navish.kumar@unibas.ch">Discuss this work ${external}</a></div>
 </article>`;
}
export function notFound(){return `<section class="not-found"><h1>I couldn’t find that essay.</h1><a href="#timeline">Explore the archive ${arrow}</a></section>`;}
