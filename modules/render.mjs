import {opening,intro,closing,role,email,profiles,institutions,bio} from './fieldnotes.mjs';
import {me,ordered,papers,earlier,built,byId,works} from './content.mjs';
import {pattern,status} from './chapters.mjs';
import {bibtex} from './cite.mjs';
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const href=w=>'#'+w.routes[0];
const kinds={paper:'Paper',system:'System',note:'Note',current:'Current work'};
// Authors in order, his name marked.
export function authors(w){
 if(!w.authors)return '';
 return w.authors.map(a=>a===me?`<span class="me">${esc(a)}</span>`:esc(a)).join(', ');
}
const venue=w=>[w.venue,w.year].filter(Boolean).map(esc).join(', ');
const links=(list,more='')=>list.length||more?`<div class="links">${list.map(([label,url])=>`<a href="${esc(url)}">${esc(label)}</a>`).join('')}${more}</div>`:'';
const others=w=>w.authors?.length>1?'with '+w.authors.filter(a=>a!==me).map(esc).join(', ').replace(/, ([^,]+)$/,' and $1'):'';

// The designer's figures for the current work, in hero/README.md's exact markup: memory keeps its four
// captions as text; the other three keep a responsive picture and one caption, the no-JavaScript fallback
// that hero/figure.mjs replaces with a live instrument and restores on disposal.
export const memoryBeats=['So show it the three it kept, again and again.','Each one corrects it only as far as it is still wrong.','It gets all three right, so repeating them changes nothing.','Seen from a slightly different place, they teach again.'];
export const pictures={
 pointers:['A line through two stars extends to a ring. The dotted line shows their old positions.','Lift the left star and the prediction beyond the other star falls.'],
 light:['One glow can resolve into dust that disappears or six stars that remain visible.','Same total light. Raising the contrast hides the dust but leaves six stars visible.'],
 majority:['A dot marks one sighting. Rings mark four stars on the left and nine on the right.','Each sees six of ten, yet a majority sees four on the left and nine on the right.']
};
export function plate(slug){
 if(slug==='memory')return `<figure data-figure="memory"><figcaption>${memoryBeats.map(b=>`<span data-beat>${b}</span>`).join(' ')}</figcaption></figure>`;
 const [alt,caption]=pictures[slug];
 return `<figure data-figure="${slug}"><picture><source media="(max-width:560px)" srcset="./hero/figures/${slug}-phone.webp"><img loading="lazy" src="./hero/figures/${slug}.webp" alt="${alt}"></picture><figcaption>${caption}</figcaption></figure>`;
}

// The ledger: for each piece of work, what is kept (vermilion, the site's one meaning of the colour) and
// what is lost, or, where that form is not true of the paper, what it found. One link per entry.
function pair(w,link){
 const l=w.ledger,title=l.plain?esc(w.title):l.keeps;
 const h=link?`<h4><a href="${href(w)}" data-work="${w.id}">${title}</a></h4>`:`<p class="keeps-title">${title}</p>`;
 return `<div class="kept"><p class="tag">${l.plain?'Paper':'It keeps'}</p>${h}
 ${l.standsFor?`<p class="for">for ${l.standsFor}</p>`:''}${link&&w.question?`<p class="question">${w.question}</p>`:''}</div>
 <div class="lost"><p class="tag">${l.loses?'It loses':'Found'}</p><p>${l.loses||esc(l.found||w.finding)}</p>`;
}
// "Why?": the reason in at most three sentences, one displayed line of mathematics, one worked number. On home
// a disclosure that opens in place (native <details>: keyboard, screen readers and no JavaScript all work);
// on the work's page, open, as "Why it holds".
const reason=y=>`<p>${y.reason}</p>${y.math}<p class="worked">${y.example}</p>`;
const plainText=s=>{let p;do{p=s;s=s.replace(/<[^>]+>/g,'')}while(s!==p);return s};
function why(w){
 return w.why?`<details class="why"><summary>Why?<span class="visually-hidden"> ${esc(plainText(w.ledger.keeps))}</span></summary><div class="why-body">${reason(w.why)}</div></details>`:'';
}
function entry(w){
 const meta=w.kind==='current'?w.venue:[w.ledger.where,others(w)].filter(Boolean).join(' · ');
 return `<li class="ledger-entry${w.ledger.plain?' plain':''}" id="${w.kind==='current'?w.id:'l-'+w.id}">${pair(w,true)}
 ${why(w)}${w.open?`<p class="open"><span>Open:</span> ${w.open}</p>`:''}<p class="meta">${meta}</p></div>
 ${w.plate?plate(w.plate):''}</li>`;
}
const current=()=>ordered.filter(w=>w.kind==='current');
export function research(){
 return `<section id="research" class="part" aria-labelledby="research-title"><h2 id="research-title" class="label">Research</h2>
 <div><p class="intro">${intro}</p>
 <h3 class="sub" id="current">Current work</h3>
 <ol class="ledger">${current().map(entry).join('')}</ol>
 <p class="pattern">${pattern}</p>
 <h3 class="sub" id="earlier">Earlier work</h3>
 <ol class="ledger">${earlier.map(entry).join('')}</ol>
 <h3 class="sub" id="built">Built</h3>
 <ul class="built">${built.map(w=>`<li><a href="${href(w)}" data-work="${w.id}">${esc(w.title)}</a><span>${esc(w.subtitle)}</span></li>`).join('')}</ul>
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

// Every other route: one page. Masthead (app), a quiet back link, the record, the ledger pair where home
// uses it, the designer's figure (current work), In brief, a computed figure where the paper has one, the
// open question or the limits, then the neighbouring work.
const para=p=>typeof p==='string'?`<p>${p}</p>`:`<p class="math">${p.math}</p>`;
export function page(w){
 const i=ordered.indexOf(w),prev=ordered[i-1],next=ordered[i+1];
 const sub=w.subtitle||w.question;
 const label=[kinds[w.kind],w.year].filter(Boolean).join(' · ');
 const lead=w.ledger&&!w.ledger.plain?`<section class="lead" aria-label="What it keeps and loses"><div class="ledger-pair">${pair(w,false)}</div></div></section>`:'';
 return `<article class="page part" data-page="${w.id}">
 <p class="back"><a href="#timeline" data-back>All work</a></p>
 <header class="head"><p class="label">${esc(label)}</p><h1 tabindex="-1">${esc(w.title)}</h1>
 ${sub?`<p class="question">${esc(sub)}</p>`:''}
 ${w.authors?`<p class="authors">${authors(w)}</p>`:''}${w.venue&&w.kind!=='current'?`<p class="venue">${esc(w.venue)}${w.kind==='paper'?', '+esc(w.year):''}</p>`:''}
 ${links(w.links,cite(w))}</header>
 ${lead}
 ${w.why?`<section class="why-holds" aria-labelledby="why-title"><h2 id="why-title" class="label">Why it holds</h2><div>${reason(w.why)}</div></section>`:''}
 ${w.plate?`<div class="plate-row">${plate(w.plate)}</div>`:''}
 <section class="brief" aria-labelledby="brief-title"><h2 id="brief-title" class="label">In brief</h2>
 <div>${w.brief.map(p=>w.html?para(p):`<p>${esc(p)}</p>`).join('')}</div></section>
 ${w.figure?`<div class="demo-row"><figure class="demo" data-demo="${w.figure}"></figure></div>`:''}
 ${w.open?`<section class="open-question" aria-labelledby="open-title"><h2 id="open-title" class="label">Open</h2><div><p>${w.open}</p><p class="status">Under review. Details on publication.</p></div></section>`:''}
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
 ${block('current','Current work',`<ol class="cv-list">${now.map(w=>`<li><p class="cv-title"><a href="#${w.routes[0]}" data-work="${w.id}">${esc(w.title)}</a></p><p>${w.cv}</p></li>`).join('')}</ol><p class="meta">All four ${status.toLowerCase().replace(', ',' in ')}.</p>`)}
 ${block('papers','Publications',`<ol class="cv-list cv-refs">${papers.map(w=>`<li>${reference(w)}</li>`).join('')}</ol>`)}
 ${block('built','Built',`<ul class="cv-list">${built.map(w=>`<li><p><span class="cv-title">${esc(w.title)}</span>. ${esc(w.subtitle)}.</p></li>`).join('')}</ul>`)}
 ${block('coauthors','Co-authors at',`<p>${institutions.join(', ')}.</p>`)}
 ${block('contact','Contact',`<ul class="cv-contact"><li><a href="mailto:${email}">${email}</a></li><li><a href="https://${site}/">${site}</a></li>${profiles.map(([label,url])=>`<li>${label}: <a href="${url}">${url.replace(/^https:\/\/(www\.)?/,'').replace(/\/$/,'')}</a></li>`).join('')}</ul>`)}
 </article>`;
}
