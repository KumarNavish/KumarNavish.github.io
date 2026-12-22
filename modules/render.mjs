import {first,statement,role,email,profiles,institutions,background,staysLine,stays} from './fieldnotes.mjs';
import {me,works,papers,applied,byId} from './content.mjs';
import {four,status,citation} from './four-works.mjs';
import {lines} from './math.mjs';
import {bibtex} from './cite.mjs';
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// Authors in order, his name marked.
export const authors=w=>w.authors.map(a=>a===me?`<span class="me">${esc(a)}</span>`:esc(a)).join(', ');
// A venue that already carries its years needs no other.
const venue=w=>[w.venue,/\b20\d\d\b/.test(w.venue)?'':w.year].filter(Boolean).map(esc).join(', ');
const cited=w=>w.work?`<p class="meta">${citation}</p>`:`<p class="meta">${authors(w)}</p><p class="meta">${venue(w)}</p>`;
const links=(list,more='')=>`<div class="links">${list.map(([label,url])=>`<a href="${esc(url)}">${esc(label)}</a>`).join('')}${more}</div>`;
// "Cite": without JavaScript it shows the BibTeX entry; with it, a click copies the entry (app.mjs).
export const cite=w=>`<details class="cite" data-cite="${w.id}"><summary>Cite<span class="visually-hidden">: BibTeX for ${esc(w.title)}</span></summary><pre tabindex="0" aria-label="BibTeX for ${esc(w.title)}">${esc(bibtex(w))}</pre></details>`;
// The films of the works, each an experiment with its steps (table/films.mjs); a work without one shows its words only.
export const films=await import('../table/films.mjs').then(m=>({...m.films}),()=>({}));
export const narrow='(max-aspect-ratio:1/1),(max-width:699px)';
export const poster=(id,first)=>films[id]?`<picture><source media="${narrow}" srcset="${films[id].phonePoster}" width="900" height="900"><img src="${films[id].poster}" alt="" width="1600" height="900" ${first?'fetchpriority="high"':'loading="lazy"'}></picture>`:'';
// A work on home: its film's first frame, and one control. Both are written as links to its text, which needs no film;
// app.mjs turns them into #work/<id>.
const label=id=>films[id]?'Watch the experiment':'Read the details';
const picture=w=>films[w.id]?`<a class="film" href="#read/${w.id}" data-work="${w.id}" tabindex="-1" aria-label="${label(w.id)}: ${esc(w.title)}">${poster(w.id)}</a>`:'';
const watch=w=>`<a class="${films[w.id]?'watch':'more'}" href="#read/${w.id}" data-work="${w.id}">${label(w.id)}<span class="visually-hidden">: ${esc(w.title)}</span></a>`;
const item=(kind,w,body)=>`<li class="${kind}${films[w.id]?'':' bare'}" id="${w.id}">${picture(w)}
 <div class="words">${body}${watch(w)}</div></li>`;
const part=(id,name,body)=>`<section id="${id}" class="part" aria-labelledby="${id}-title"><h2 id="${id}-title" class="name">${name}</h2>
 ${body}</section>`;
export const research=()=>`<section id="research" aria-label="Research"><ol>${four.map((f,i)=>item('scene',byId[f.slug],`<p class="field"><span class="number">0${i+1}</span>${f.field}</p><h2 class="huge">${esc(f.title)}</h2><p class="sentence">${esc(f.sentence)}</p><p class="meta">${citation}</p>`)).join('\n ')}</ol></section>`;
export const publications=()=>part('papers','Published',`<ol class="rows">${papers.map(w=>item('row',w,`<h3>${esc(w.title)}</h3><div>${cited(w)}<p class="sentence">${esc(w.sentence)}</p>${links(w.links,cite(w))}</div>`)).join('\n ')}</ol>`);
export const systems=()=>part('applied','Applied',`<ul class="pair">${applied.map(w=>`<li id="${w.id}"><h3>${esc(w.title)}</h3><p class="field">${esc(w.subtitle)}</p><p class="sentence">${esc(w.finding)}</p>${links(w.links)}</li>`).join('\n ')}</ul>`);
export const origins=()=>part('background','Background',`<ol class="pair">${background.map(p=>`<li><h3>${p.place}</h3><p class="field">${p.years}</p><p class="sentence">${p.line}</p></li>`).join('\n ')}</ol>
 <div class="pair"><p class="meta">${staysLine}</p><p class="meta">Co-authors at ${institutions.join(', ')}.</p></div>`);
export const home=()=>first(poster('opening',true))+research()+publications()+systems()+origins();

// The text of a work, #read/<id>: the record, the steps of its film, its blocks, what limits
// it, and its neighbours. A paper may compute one exact example.
const read=works.filter(w=>w.kind!=='system');
export function page(w){
 const i=read.indexOf(w),near=(n,rel,label)=>n?`<a href="#read/${n.id}" rel="${rel}"><span class="field">${label}</span>${esc(n.title)}</a>`:'';
 const block=(id,label,body)=>`<section aria-labelledby="${w.id}-${id}"><h2 id="${w.id}-${id}" class="field">${label}</h2><div>${body}</div></section>`;
 const film=films[w.id],steps=film?[block('steps','Step by step',`<ol class="steps">${film.steps.map(s=>`<li><b>${esc(s.title)}</b> ${esc(s.line)}</li>`).join('')}</ol><p class="again"><a class="watch" href="#work/${w.id}">Watch the experiment</a></p>`)]:[];
 const text=w.work?[...w.work.blocks.map((b,k)=>block('b'+k,b.label,b.body.map(x=>typeof x==='string'?`<p>${x}</p>`:lines(x.math)).join('\n '))),block('stops','Proved, and where it stops',`<p>${w.work.stops}</p>`)]
  :[w.why&&block('why','Why it holds',`<p>${w.why.reason}</p>${w.why.math}<p>${w.why.example}</p>`),
   block('brief','In brief',w.brief.map(p=>`<p>${esc(p)}</p>`).join('')),
   w.figure&&`<figure class="demo" data-demo="${w.figure}"></figure>`,
   w.limits&&block('limits','Limits',`<p>${esc(w.limits)}</p>`),
   w.related&&`<p class="related meta">Related: <a href="#read/${w.related}">${esc(byId[w.related].title)}</a></p>`].filter(Boolean);
 return `<article class="page${film?'':' bare'}" data-page="${w.id}">
 <p class="links back"><a href="#${w.id}">Back</a></p>
 ${film?`<div class="film">${poster(w.id)}</div>
 `:''} <header>${w.work?`<p class="field">${w.work.field}</p>`:''}<h1 tabindex="-1">${esc(w.title)}</h1>
 ${cited(w)}<p class="sentence">${esc(w.finding)}</p>${w.links?links(w.links,cite(w)):''}</header>
 ${[...steps,...text].join('\n ')}
 <nav class="pager" aria-label="Neighbouring work">${near(read[i-1],'prev','Previous')}${near(read[i+1],'next','Next')}</nav>
 </article>`;
}
// Without JavaScript the same texts stand at the end of home, each shown when its address is followed (site.css).
export const texts=()=>`<noscript>${read.map(w=>page(w).replace('<article','<article id="read/'+w.id+'"').replace(/ data-demo="\w+"/,' hidden').replace(/<p class="again">.+?<\/p>/,'').replace(/(<\/?)h1\b/g,'$1h2')).join('\n')}</noscript>`;
export const notFound=()=>`<article class="page"><p class="links back"><a href="#top">Home</a></p><header><h1 tabindex="-1">I couldn’t find that page.</h1></header></article>`;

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
 return `<article class="cv" data-page="cv">
 <header class="head"><h1 tabindex="-1">${me}</h1><p class="cv-role">${esc(role)}, working with Aurelien Lucchi</p>
 <p class="cv-print"><button type="button" data-print-page hidden>Print or save as PDF</button></p></header>
 ${block('research','Research',`<p class="cv-statement">${statement}</p>`)}
 ${block('education','Education',steps(background.map(p=>[p.years,`<p class="cv-title">${p.place}</p><p>${p.line}</p>`])))}
 ${block('current','Current research',`<ol class="cv-list">${four.map(f=>`<li><p class="cv-title"><a href="#read/${f.slug}">${esc(f.title)}</a></p><p>${esc(f.sentence)}</p></li>`).join('')}</ol><p class="meta">${status}</p>`)}
 ${block('papers','Publications',`<ol class="cv-list cv-refs">${papers.map(w=>`<li>${reference(w)}</li>`).join('')}</ol>`)}
 ${block('applied','Applied',`<ul class="cv-list">${applied.map(w=>`<li><p><span class="cv-title">${esc(w.title)}</span>. ${esc(w.subtitle)}.</p></li>`).join('')}</ul>`)}
 ${block('stays','Research stays',steps(stays.map(([years,place])=>[years,`<p>${place}</p>`])))}
 ${block('contact','Contact',`<ul class="cv-contact"><li><a href="mailto:${email}">${email}</a></li><li><a href="https://${site}/">${site}</a></li>${profiles.map(([label,url])=>`<li>${label}: <a href="${url}">${url.replace(/^https:\/\/(www\.)?/,'').replace(/\/$/,'')}</a></li>`).join('')}</ul>`)}
 </article>`;
}
