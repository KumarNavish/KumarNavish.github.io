import {opening,intro} from './fieldnotes.mjs';
import {chapters,status} from './chapters.mjs';
import {me,works,ordered,papers,selected} from './content.mjs';
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const href=w=>'#'+w.routes[0];
const kinds={paper:'Paper',system:'System',note:'Note'};
// Authors in order, his name marked. A record that names only him and says there were others says so.
export function authors(w){
 if(!w.authors)return '';
 const names=w.authors.map(a=>a===me?`<span class="me">${esc(a)}</span>`:esc(a));
 return names.join(', ')+(w.withOthers?' and co-authors':'');
}
const venue=w=>[w.venue,w.year].filter(Boolean).map(esc).join(', ');
const links=(list,more='')=>list.length||more?`<p class="links">${list.map(([label,url])=>`<a href="${esc(url)}">${esc(label)}</a>`).join('')}${more}</p>`:'';

// Home: the opening, then the work. Current work first, each with a figure slot that stays hidden
// until its file arrives; then selected earlier work, the publications and (after main) About.
function current(c){
 return `<li class="entry" id="${c.slug}">
 <div class="text"><h4>${c.title}</h4><p class="question">${c.question}</p>
 <p>${c.text}</p><p class="meta">${status}</p></div>
 <figure class="slot" data-figure="${c.figure}" hidden></figure></li>`;
}
function earlier(w){
 const by=w.kind==='paper'&&w.authors.length>1?`<p class="meta">with ${w.authors.filter(a=>a!==me).map(esc).join(', ').replace(/, ([^,]+)$/,' and $1')}</p>`:'';
 return `<li class="entry"><div class="text">
 <h4><a href="${href(w)}" data-work="${w.id}">${esc(w.title)}</a></h4>
 <p class="meta">${venue(w)||kinds[w.kind]}</p>${by}
 <p>${esc(w.finding)}</p>${links(w.links)}</div></li>`;
}
function citation(w){
 return `<li class="paper"><span class="year">${esc(w.year)}</span><div>
 <a class="title" href="${esc(w.links[0][1])}">${esc(w.title)}</a>
 <p class="authors">${authors(w)}</p>${w.venue?`<p class="venue">${esc(w.venue)}</p>`:''}
 ${links(w.links.slice(1),`<a href="${href(w)}" data-work="${w.id}" aria-label="Explained: ${esc(w.title)}">Explained</a>`)}</div></li>`;
}
export function research(){
 return `<section id="research" class="part" aria-labelledby="research-title"><h2 id="research-title" class="label">Research</h2>
 <div><p class="intro">${intro}</p>
 <h3 class="sub">Current work</h3>
 <ol class="entries current">${chapters.map(current).join('')}</ol></div></section>
 <section id="earlier" class="part" aria-labelledby="earlier-title"><h2 id="earlier-title" class="label">Selected earlier work</h2>
 <div><ol class="entries">${selected.map(earlier).join('')}</ol>
 <p class="links"><a href="#timeline">All work, by year</a></p></div></section>`;
}
export function publications(){
 return `<section id="papers" class="part" aria-labelledby="papers-title"><h2 id="papers-title" class="label">Publications</h2>
 <div><ol class="papers">${papers.map(citation).join('')}</ol></div></section>`;
}
export function home(){return opening()+research()+publications();}

// Every other route: one page. Masthead (app), a quiet back link, the record, In brief, one figure where
// the work has a computation worth showing, its limits, then the neighbouring work in the index.
export function page(w){
 const i=ordered.indexOf(w),prev=ordered[i-1],next=ordered[i+1];
 const sub=w.subtitle||w.question;
 const label=[kinds[w.kind],w.year].filter(Boolean).join(' · ');
 return `<article class="page part" data-page="${w.id}">
 <p class="back"><a href="#timeline" data-back>All work</a></p>
 <header class="head"><p class="label">${esc(label)}</p><h1 tabindex="-1">${esc(w.title)}</h1>
 ${sub?`<p class="question">${esc(sub)}</p>`:''}
 ${w.authors?`<p class="authors">${authors(w)}</p>`:''}${w.venue?`<p class="venue">${esc(w.venue)}${w.kind==='paper'?', '+esc(w.year):''}</p>`:''}
 ${links(w.links)}</header>
 <section class="brief" aria-labelledby="brief-title"><h2 id="brief-title" class="label">In brief</h2>
 <div>${w.brief.map(p=>`<p>${esc(p)}</p>`).join('')}</div></section>
 ${w.figure?`<div class="demo-row"><figure class="demo" data-demo="${w.figure}"></figure></div>`:''}
 ${w.limits?`<section class="limits" aria-labelledby="limits-title"><h2 id="limits-title" class="label">Limits</h2><div><p>${esc(w.limits)}</p></div></section>`:''}
 <nav class="pager" aria-label="Neighbouring work">${prev?`<a href="${href(prev)}" data-work="${prev.id}" rel="prev"><span class="label">Previous</span>${esc(prev.title)}</a>`:'<span></span>'}${next?`<a href="${href(next)}" data-work="${next.id}" rel="next"><span class="label">Next</span>${esc(next.title)}</a>`:''}</nav>
 </article>`;
}
// The index of all work: one row per piece, grouped by year, newest first; the current work leads.
function row(title,to,meta,line,attr=''){
 return `<li><a href="${to}"${attr}>${title}</a><span class="meta">${meta}</span><p>${line}</p></li>`;
}
export function index(){
 const groups=new Map([['2026',chapters.map(c=>row(c.title,'#chapter/'+c.slug,'Under review',c.question))]]);
 for(const w of ordered){
  const year=w.sort?String(w.sort):'Undated';
  if(!groups.has(year))groups.set(year,[]);
  groups.get(year).push(row(esc(w.title),href(w),esc(w.kind==='paper'?w.venue||'Paper':w.venue),esc(w.finding),` data-work="${w.id}"`));
 }
 return `<section class="index part" id="timeline" aria-labelledby="index-title">
 <header class="head"><h1 id="index-title" tabindex="-1">All work</h1>
 <p class="question">Papers, current work, systems and earlier questions, newest first.</p></header>
 ${[...groups].map(([year,rows])=>`<section class="year-group" id="y${year}" aria-labelledby="y${year}-title"><h2 id="y${year}-title" class="label">${year}</h2><ol class="rows">${rows.join('')}</ol></section>`).join('')}
 </section>`;
}
export function notFound(){return `<section class="page part not-found"><p class="back"><a href="#timeline">All work</a></p><header class="head"><h1 tabindex="-1">I couldn’t find that page.</h1></header></section>`;}
