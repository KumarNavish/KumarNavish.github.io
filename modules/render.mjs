import {first,film,statement,role,email,profiles,institutions,background,staysLine,stays} from './fieldnotes.mjs';
import {me,works,papers,applied,byId} from './content.mjs';
import {four,status} from './four-works.mjs';
import {lines} from './math.mjs';
import {bibtex} from './cite.mjs';
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Authors in order, his name marked.
export function authors(w){
 if(!w.authors)return '';
 return w.authors.map(a=>a===me?`<span class="me">${esc(a)}</span>`:esc(a)).join(', ');
}
// A venue that already carries its years needs no other.
const venue=w=>[w.venue,/\b20\d\d\b/.test(w.venue)?'':w.year].filter(Boolean).map(esc).join(', ');
const links=(list,more='')=>list.length||more?`<div class="links">${list.map(([label,url])=>`<a href="${esc(url)}">${esc(label)}</a>`).join('')}${more}</div>`:'';

// The engraving of a work: hero/figures' still, which hero/prints.mjs brings to life (prints.mjs).
const print=f=>`<div class="ns-print" data-print="${f.slug}" aria-hidden="true"><img src="./hero/figures/print-${f.slug}.webp" alt="" width="840" height="960" loading="lazy" decoding="async"></div>`;
// The same engraving in ink on paper: one coil of the line, beside the title that names it.
const coil=id=>`<span class="coil" aria-hidden="true"><img src="./hero/figures/print-${id}-day.webp" alt="" onerror="this.hidden=true" width="700" height="700" loading="lazy" decoding="async"></span>`;
// Home below the first screen: one row for every work, its coil and title one link to its page.
const entry=(w,body,field='')=>`<li class="row" id="${w.id}">${field}<a class="open" href="#work/${w.id}" data-work="${w.id}">${coil(w.id)}<h3>${esc(w.title)}</h3></a>
 ${body}</li>`;
export const heading='Four projects on how models learn, forget and agree.';
export function research(){
 return `<section id="research" class="part thread" aria-labelledby="research-title"><p class="name">Current research</p>
 <div class="lead"><h2 id="research-title">${heading}</h2><p>${status}</p></div>
 <ol class="coils">${four.map(f=>entry(byId[f.slug],`<p>${esc(f.sentence)}</p>`,`<p class="field">${f.field}</p>`)).join('\n ')}</ol></section>`;
}
// "Cite": without JavaScript it shows the BibTeX entry; with it, a click copies the entry (app.mjs).
export function cite(w){
 return w.bib?`<details class="cite" data-cite="${w.id}"><summary>Cite<span class="visually-hidden">: BibTeX for ${esc(w.title)}</span></summary><pre tabindex="0" aria-label="BibTeX for ${esc(w.title)}">${esc(bibtex(w))}</pre></details>`:'';
}
const citation=w=>entry(w,`<p class="meta">${authors(w)}</p><p class="meta">${venue(w)}</p>
 <p class="finding">${esc(w.finding)}</p>
 ${links(w.links,`<a href="#work/${w.id}" data-work="${w.id}" aria-label="Explained: ${esc(w.title)}">Explained</a>${cite(w)}`)}`);
export function publications(){
 return `<section id="papers" class="part thread" aria-labelledby="papers-title"><h2 id="papers-title" class="name">Papers</h2>
 <ol class="coils">${papers.map(citation).join('\n ')}</ol></section>`;
}
export function systems(){
 return `<section id="applied" class="part thread" aria-labelledby="applied-title"><h2 id="applied-title" class="name">Applied</h2>
 <ol class="coils">${applied.map(w=>entry(w,`<p class="question">${esc(w.subtitle)}</p><p class="finding">${esc(w.finding)}</p>
 ${links(w.links)}`)).join('\n ')}</ol></section>`;
}
export function origins(){
 return `<section id="background" class="part thread" aria-labelledby="background-title"><h2 id="background-title" class="name">Background</h2>
 <div><ol class="knots">${background.map(p=>`<li><h3>${p.place}</h3><p class="meta">${p.years}</p><p>${p.line}</p></li>`).join('\n ')}</ol>
 <p class="aside">${staysLine}</p><p class="aside">Co-authors at ${institutions.join(', ')}.</p></div></section>`;
}
export function home(){return first()+research()+publications()+systems()+origins();}

// A current work's page: its film, then a few short blocks, what is proved and where that stops, the way back and the
// next of the four. The film's sentences are hero/films.mjs's; app.mjs hands them over once the module is there.
const piece=x=>typeof x==='string'?`<p>${x}</p>`:lines(x.math);
const part=(label,body,i)=>`<section aria-labelledby="b-${i}"><h2 id="b-${i}" class="label">${label}</h2><div>${body}</div></section>`;
export function workPage(f){
 const next=four[(four.indexOf(f)+1)%four.length];
 return `${film(f)}
 <article class="part work-text" data-page="${f.slug}">
 ${[...f.blocks.map(b=>[b.label,b.body.map(piece).join('\n ')]),['Proved, and where it stops',`<p>${f.stops}</p>`]].map(([l,b],i)=>part(l,b,i+1)).join('\n ')}
 <nav class="onward" aria-label="The four works"><p class="links"><a href="#research" data-return>Back to the four</a></p>
 <a class="next" href="#work/${next.slug}" data-work="${next.slug}" rel="next">${print(next)}<span class="label">Next</span><span class="title">${esc(next.title)}</span></a></nav>
 </article>`;
}
// A paper or a system: one page. Masthead (app), a quiet back link, the record, why the result holds and a computed
// figure where the paper has one, In brief, the limits, then the neighbouring work.
export function page(w){
 if(w.work)return workPage(w.work);
 const i=works.indexOf(w),prev=works[i-1],next=works[i+1],section=w.kind==='paper'?'Papers':'Applied';
 return `<article class="page part" data-page="${w.id}">
 <p class="back"><a href="#${section.toLowerCase()}" data-back>${section}</a></p>
 ${coil(w.id)}
 <header class="head"><p class="label">${section.replace('Papers','Paper')} · ${w.year}</p><h1 tabindex="-1">${esc(w.title)}</h1>
 ${w.subtitle?`<p class="question">${esc(w.subtitle)}</p>`:''}
 ${w.authors?`<p class="authors">${authors(w)}</p>`:''}<p class="venue">${w.authors?venue(w):w.venue}</p>
 ${links(w.links,cite(w))}</header>
 ${w.why?`<section class="why-holds" aria-labelledby="why-title"><h2 id="why-title" class="label">Why it holds</h2><div><p>${w.why.reason}</p>${w.why.math}<p>${w.why.example}</p></div></section>`:''}
 <section class="brief" aria-labelledby="brief-title"><h2 id="brief-title" class="label">In brief</h2>
 <div>${w.brief.map(p=>`<p>${esc(p)}</p>`).join('')}</div></section>
 ${w.figure?`<div class="demo-row"><figure class="demo" data-demo="${w.figure}"></figure></div>`:''}
 ${w.limits?`<section class="limits" aria-labelledby="limits-title"><h2 id="limits-title" class="label">Limits</h2><div><p>${esc(w.limits)}</p></div></section>`:''}
 ${w.related?`<p class="related"><span class="label">Related:</span> <a href="#work/${w.related}" data-work="${w.related}">${esc(byId[w.related].title)}</a></p>`:''}
 <nav class="pager" aria-label="Neighbouring work"><a href="#work/${prev.id}" data-work="${prev.id}" rel="prev"><span class="label">Previous</span>${esc(prev.title)}</a>${next?`<a href="#work/${next.id}" data-work="${next.id}" rel="next"><span class="label">Next</span>${esc(next.title)}</a>`:''}</nav>
 </article>`;
}
export function notFound(){return `<section class="page part not-found"><p class="back"><a href="#top">Home</a></p><header class="head"><h1 tabindex="-1">I couldn’t find that page.</h1></header></section>`;}

// The CV, #cv: the same records in a form that prints on one or two pages: only what the site states. Publications in conventional citation form.
export function reference(w){
 const b=w.bib,venue=b.journal||b.booktitle;
 const tail=[b.volume&&`vol. ${b.volume}`,b.pages&&`pp. ${b.pages.replace('--','–')}`].filter(Boolean).join(', ');
 const id=b.doi?`doi:${b.doi}`:b.eprint?`arXiv:${b.eprint}`:'';
 return `${authors(w)}. ${esc(w.title)}. <i>${esc(venue)}</i>${tail?', '+tail:''}, ${b.year}.${id?` <span class="id">${esc(id)}</span>`:''}`;
}
export function cv(){
 const site='kumarnavish.github.io';
 const block=(id,label,body)=>`<section aria-labelledby="cv-${id}"><h2 id="cv-${id}" class="label">${label}</h2><div>${body}</div></section>`;
 const steps=rows=>`<ol class="cv-list cv-steps">${rows.map(([years,body])=>`<li><span class="meta">${years}</span><div>${body}</div></li>`).join('')}</ol>`;
 return `<article class="cv part" data-page="cv">
 <header class="head"><h1 tabindex="-1">${me}</h1><p class="cv-role">${esc(role)}, working with Aurelien Lucchi</p>
 <p class="cv-print"><button type="button" data-print-page hidden>Print or save as PDF</button></p></header>
 ${block('research','Research',`<p class="cv-statement">${statement}</p>`)}
 ${block('education','Education',steps(background.map(p=>[p.years,`<p class="cv-title">${p.place}</p><p>${p.line}</p>`])))}
 ${block('current','Current research',`<ol class="cv-list">${four.map(f=>`<li><p class="cv-title"><a href="#work/${f.slug}" data-work="${f.slug}">${esc(f.title)}</a></p><p>${esc(f.sentence)}</p></li>`).join('')}</ol><p class="meta">${status}</p>`)}
 ${block('papers','Publications',`<ol class="cv-list cv-refs">${papers.map(w=>`<li>${reference(w)}</li>`).join('')}</ol>`)}
 ${block('applied','Applied',`<ul class="cv-list">${applied.map(w=>`<li><p><span class="cv-title">${esc(w.title)}</span>. ${esc(w.subtitle)}.</p></li>`).join('')}</ul>`)}
 ${block('stays','Research stays',steps(stays.map(([years,place])=>[years,`<p>${place}</p>`])))}
 ${block('contact','Contact',`<ul class="cv-contact"><li><a href="mailto:${email}">${email}</a></li><li><a href="https://${site}/">${site}</a></li>${profiles.map(([label,url])=>`<li>${label}: <a href="${url}">${url.replace(/^https:\/\/(www\.)?/,'').replace(/\/$/,'')}</a></li>`).join('')}</ul>`)}
 </article>`;
}
