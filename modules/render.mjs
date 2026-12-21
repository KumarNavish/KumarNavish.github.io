import {opening,intro,closing,role,email,profiles,institutions,bio} from './fieldnotes.mjs';
import {me,ordered,papers,earlier,built,byId,works} from './content.mjs';
import {status} from './arguments.mjs';
import {lines} from './math.mjs';
import {bibtex} from './cite.mjs';
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const href=w=>'#'+w.routes[0];
const kinds={paper:'Paper',system:'System',note:'Note'};
// Authors in order, his name marked.
export function authors(w){
 if(!w.authors)return '';
 return w.authors.map(a=>a===me?`<span class="me">${esc(a)}</span>`:esc(a)).join(', ');
}
// A venue that already carries its years needs no other.
const venue=w=>[w.venue,/\b20\d\d\b/.test(w.venue)?'':w.year].filter(Boolean).map(esc).join(', ');
const links=(list,more='')=>list.length||more?`<div class="links">${list.map(([label,url])=>`<a href="${esc(url)}">${esc(label)}</a>`).join('')}${more}</div>`:'';

// Research on home: the four propositions, each one link to its argument, then the earlier papers and what he
// built as plain entries.
const current=()=>ordered.filter(w=>w.kind==='current');
const proposition=(w,i)=>`<li id="${w.id}"><a href="${href(w)}" data-work="${w.id}" aria-labelledby="p-${w.id}"><span class="label number">${i+1}</span>
 <h3 id="p-${w.id}">${esc(w.title)}.</h3><p class="gist">${esc(w.finding)}</p><p class="meta">${esc(w.venue)}</p></a></li>`;
const entry=w=>`<li><h4><a href="${href(w)}" data-work="${w.id}">${esc(w.title)}</a></h4>
 <p class="meta">${venue(w)}</p><p>${esc(w.finding)}</p>${links(w.links)}</li>`;
export function research(){
 return `<section id="research" class="part" aria-labelledby="research-title"><h2 id="research-title" class="label">Research</h2>
 <div><p class="intro">${intro}</p>
 <ol class="propositions" id="current">${current().map(proposition).join('')}</ol>
 <h3 class="sub" id="earlier">Earlier work</h3>
 <ol class="entries">${earlier.map(entry).join('')}</ol>
 <h3 class="sub" id="built">Built</h3>
 <ul class="entries">${built.map(entry).join('')}</ul>
 <p class="links"><a href="#timeline">All work, by year</a></p>
 <p class="closing">${closing}</p></div></section>`;
}
// "Cite": without JavaScript it shows the BibTeX entry; with it, a click copies the entry (app.mjs).
export function cite(w){
 return w.bib?`<details class="cite" data-cite="${w.id}"><summary>Cite<span class="visually-hidden">: BibTeX for ${esc(w.title)}</span></summary><pre tabindex="0" aria-label="BibTeX for ${esc(w.title)}">${esc(bibtex(w))}</pre></details>`:'';
}
function citation(w){
 return `<li class="paper"><span class="year">${esc(w.year)}</span><div>
 <a class="title" href="${esc(w.links[0][1])}">${esc(w.title)}</a>
 <p class="authors">${authors(w)}</p>${w.venue?`<p class="venue">${esc(w.venue)}</p>`:''}
 ${links(w.links.slice(1),`<a href="${href(w)}" data-work="${w.id}" aria-label="Explained: ${esc(w.title)}">Explained</a>${cite(w)}`)}</div></li>`;
}
export function publications(){
 return `<section id="papers" class="part" aria-labelledby="papers-title"><h2 id="papers-title" class="label">Publications</h2>
 <div><ol class="papers">${papers.map(citation).join('')}</ol></div></section>`;
}
export function home(){return opening()+research()+publications();}

// A current work's page: its argument in numbered moves, then what is proved and where that stops. A figure slot
// stays hidden until hero/figure.mjs draws its kind, and leaves the page if it cannot (figures.mjs).
const block=x=>typeof x==='string'?`<p>${x}</p>`:x.math?lines(x.math)
 :`<figure data-figure="${x.figure}" hidden><figcaption>${x.caption}</figcaption></figure>`;
export function argument(w){
 const e=w.essay,id=i=>`move-${i+1}`;
 return `<article class="page part argument" data-page="${w.id}">
 <header class="head"><p class="label">${esc(e.kicker)}</p><h1 tabindex="-1">${esc(w.title)}</h1></header>
 ${e.moves.map((m,i)=>`<section class="move" aria-labelledby="${id(i)}"><p class="label number" aria-hidden="true">${i+1}</p>
 <div><h2 id="${id(i)}">${m.title}</h2>${m.body.map(block).join('\n ')}</div></section>`).join('\n ')}
 <section class="move stops" aria-labelledby="stops"><div><h2 id="stops">Proved, and where it stops</h2><p>${e.stops}</p>
 <p class="meta">${status}</p><p class="links"><a href="#research" data-return>Back to Research</a></p></div></section>
 </article>`;
}
// Every other route: one page. Masthead (app), a quiet back link, the record, why the result holds and a computed
// figure where the paper has one, In brief, the limits, then the neighbouring work.
export function page(w){
 if(w.essay)return argument(w);
 const i=ordered.indexOf(w),prev=ordered[i-1],next=ordered[i+1];
 const sub=w.subtitle||w.question;
 const label=[kinds[w.kind],w.year].filter(Boolean).join(' · ');
 return `<article class="page part" data-page="${w.id}">
 <p class="back"><a href="#timeline" data-back>All work</a></p>
 <header class="head"><p class="label">${esc(label)}</p><h1 tabindex="-1">${esc(w.title)}</h1>
 ${sub?`<p class="question">${esc(sub)}</p>`:''}
 ${w.authors?`<p class="authors">${authors(w)}</p>`:''}${w.venue?`<p class="venue">${w.kind==='paper'?venue(w):esc(w.venue)}</p>`:''}
 ${links(w.links,cite(w))}</header>
 ${w.why?`<section class="why-holds" aria-labelledby="why-title"><h2 id="why-title" class="label">Why it holds</h2><div><p>${w.why.reason}</p>${w.why.math}<p>${w.why.example}</p></div></section>`:''}
 <section class="brief" aria-labelledby="brief-title"><h2 id="brief-title" class="label">In brief</h2>
 <div>${w.brief.map(p=>`<p>${esc(p)}</p>`).join('')}</div></section>
 ${w.figure?`<div class="demo-row"><figure class="demo" data-demo="${w.figure}"></figure></div>`:''}
 ${w.limits?`<section class="limits" aria-labelledby="limits-title"><h2 id="limits-title" class="label">Limits</h2><div><p>${esc(w.limits)}</p></div></section>`:''}
 ${w.related?`<p class="related"><span class="label">Related:</span> ${w.related.map(id=>`<a href="${href(byId[id])}" data-work="${id}">${esc(byId[id].title)}</a>`).join('; ')}</p>`:''}
 <nav class="pager" aria-label="Neighbouring work">${prev?`<a href="${href(prev)}" data-work="${prev.id}" rel="prev"><span class="label">Previous</span>${esc(prev.title)}</a>`:'<span></span>'}${next?`<a href="${href(next)}" data-work="${next.id}" rel="next"><span class="label">Next</span>${esc(next.title)}</a>`:''}</nav>
 </article>`;
}
// The index of all work: one row per piece, grouped by year, newest first; the current work leads.
function row(title,to,meta,line,attr=''){
 return `<li><a href="${to}"${attr}>${title}</a><span class="meta">${meta}</span><p>${line}</p></li>`;
}
export function index(){
 const groups=new Map();
 for(const w of ordered){
  const year=w.sort?String(w.sort):'Undated';
  if(!groups.has(year))groups.set(year,[]);
  groups.get(year).push(row(esc(w.title),href(w),esc(w.kind==='paper'?w.venue||'Paper':w.kind==='current'?'Under review':w.venue),esc(w.finding),` data-work="${w.id}"`));
 }
 return `<section class="index part" id="timeline" aria-labelledby="index-title">
 <header class="head"><h1 id="index-title" tabindex="-1">All work</h1>
 <p class="question">Papers, current work, systems and earlier questions, newest first.</p></header>
 ${[...groups].map(([year,rows])=>`<section class="year-group" id="y${year}" aria-labelledby="y${year}-title"><h2 id="y${year}-title" class="label">${year}</h2><ol class="rows">${rows.join('')}</ol></section>`).join('')}
 </section>`;
}
export function notFound(){return `<section class="page part not-found"><p class="back"><a href="#timeline">All work</a></p><header class="head"><h1 tabindex="-1">I couldn’t find that page.</h1></header></section>`;}

// The CV, #cv: the same records in a form that prints on one or two pages. No education, employment or
// citation counts: only what the site states. Publications in conventional citation form.
export function reference(w){
 const b=w.bib,venue=b.journal||b.booktitle;
 const tail=[b.volume&&`vol. ${b.volume}`,b.pages&&`pp. ${b.pages.replace('--','–')}`].filter(Boolean).join(', ');
 const id=b.doi?`doi:${b.doi}`:b.eprint?`arXiv:${b.eprint}`:'';
 return `${authors(w)}. ${esc(w.title)}. <i>${esc(venue)}</i>${tail?', '+tail:''}, ${b.year}.${id?` <span class="id">${esc(id)}</span>`:''}`;
}
export function cv(){
 const now=ordered.filter(w=>w.kind==='current'),site='kumarnavish.github.io';
 const block=(id,label,body)=>`<section aria-labelledby="cv-${id}"><h2 id="cv-${id}" class="label">${label}</h2><div>${body}</div></section>`;
 return `<article class="cv part" data-page="cv">
 <header class="head"><h1 tabindex="-1">${me}</h1><p class="cv-role">${esc(role.replace(' · ',', '))}, working with Aurelien Lucchi</p>
 <p class="cv-print"><button type="button" data-print hidden>Print or save as PDF</button></p></header>
 ${block('research','Research',`<p class="cv-statement">${intro}</p>`)}
 ${block('current','Current work',`<ol class="cv-list">${now.map(w=>`<li><p class="cv-title"><a href="#${w.routes[0]}" data-work="${w.id}">${esc(w.title)}</a></p><p>${esc(w.finding)}</p></li>`).join('')}</ol><p class="meta">All four ${status.toLowerCase().replace(', ',' in ')}.</p>`)}
 ${block('papers','Publications',`<ol class="cv-list cv-refs">${papers.map(w=>`<li>${reference(w)}</li>`).join('')}</ol>`)}
 ${block('built','Built',`<ul class="cv-list">${built.map(w=>`<li><p><span class="cv-title">${esc(w.title)}</span>. ${esc(w.subtitle)}.</p></li>`).join('')}</ul>`)}
 ${block('coauthors','Co-authors at',`<p>${institutions.join(', ')}.</p>`)}
 ${block('contact','Contact',`<ul class="cv-contact"><li><a href="mailto:${email}">${email}</a></li><li><a href="https://${site}/">${site}</a></li>${profiles.map(([label,url])=>`<li>${label}: <a href="${url}">${url.replace(/^https:\/\/(www\.)?/,'').replace(/\/$/,'')}</a></li>`).join('')}</ul>`)}
 </article>`;
}
