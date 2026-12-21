import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {home,page,index,publications,research,authors,plate,pictures,memoryBeats} from '../modules/render.mjs';
import {masthead,about,beats,statement,opening,role,intro,bio,closing,institutions} from '../modules/fieldnotes.mjs';
import {chapters,chapter,status} from '../modules/chapters.mjs';
import {works,byRoute,byId,ordered,papers,earlier,built,me} from '../modules/content.mjs';
import {description} from '../scripts/build.mjs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const count=(s,x)=>s.split(x).length-1;
const text=s=>{let p;do{p=s;s=s.replace(/<[^>]+>/g,'')}while(s!==p);return s};
import {published} from './published.mjs';

test('the page opens with the night sky as hero/README.md writes it, plus the role line, then the work',()=>{
 const readme=readFileSync(new URL('../hero/README.md',import.meta.url),'utf8');
 const squash=s=>s.replace(/>\s+</g,'><').replace(/\s+/g,' ').trim();
 const contract=/```html\n([\s\S]+?)```/.exec(readme)[1];
 assert.equal(squash(opening()),squash(contract));
 assert.ok(opening().includes('<a href="#opening" data-name>Navish Kumar</a><p data-role>PhD researcher · University of Basel</p><nav'));
 assert.deepEqual([...opening().matchAll(/<p data-beat>([^<]+)<\/p>/g)].map(m=>m[1]),beats);
 assert.ok(html.includes(home())&&html.includes(about()));
 assert.ok(html.includes(`<h1 id="opening-title">${statement}</h1>`));
 assert.ok(!html.includes(masthead()));
 assert.equal(count(html,'<nav'),1);
 assert.equal(count(html,'<h1'),1);
 const order=['id="opening"','id="research"','id="current"','id="earlier"','id="built"','id="papers"','id="about"'].map(s=>html.indexOf(s));
 assert.deepEqual(order,[...order].sort((a,b)=>a-b));assert.ok(order.every(i=>i>0));
 assert.match(html,/<link rel="stylesheet" href="\.\/site\.css\?v=15"><link rel="stylesheet" href="\.\/hero\/hero\.css"><\/head>/);
 assert.doesNotMatch(html,/worlds\.css|narrative\.css|vendor\/|studio|three\.(module|core)|data-demo|Interactive archive/);
 for(const link of ['mailto:navish.kumar@unibas.ch','https://github.com/KumarNavish','scholar.google.com','dmi.unibas.ch'])assert.ok(html.includes(link),link);
 assert.ok(html.includes(intro)&&html.includes(bio.join(' '))&&html.includes(closing));
 assert.equal(intro,'Anything that learns for long keeps only a summary of its past: a few examples, an average, a handful of numbers, a vote. I work out exactly what each summary keeps, what it quietly loses, and I prove it.');
 assert.ok(about().includes('<span>Co-authors at</span> '+institutions.join(', ')+'.'));
 // No citation counts, h-index or places he studied or worked.
 assert.doesNotMatch(html,/[Cc]ited by|h-index|i10/);
});
test('metadata: description, canonical, Open Graph and a Person with the profiles the site links to',()=>{
 assert.ok(html.includes(`<meta name="description" content="${description}">`));
 assert.ok(description.startsWith('Navish Kumar studies how machines learn something new')&&description.length<200);
 assert.ok(html.includes('<link rel="canonical" href="https://kumarnavish.github.io/">'));
 for(const p of ['og:title','og:description','og:url','og:type'])assert.ok(html.includes(`property="${p}"`),p);
 const person=JSON.parse(/<script type="application\/ld\+json">(.+?)<\/script>/.exec(html)[1]);
 assert.equal(person['@type'],'Person');assert.equal(person.affiliation.name,'University of Basel');
 for(const url of person.sameAs)assert.ok(about().includes(url),url);
});
const section=()=>html.split('<section id="research"')[1].split('</section>')[0];
const entries=()=>[...section().matchAll(/<li class="ledger-entry[^"]*" id="([^"]+)">([\s\S]*?)<\/li>/g)].map(m=>({id:m[1],body:m[2]}));
test('Research: the intro, then the ledger: four current entries, each kept and lost, its question, open question and figure',()=>{
 assert.deepEqual(chapters.map(c=>c.slug),['silent-memory','signed-drift','sparse-cache','majority']);
 assert.deepEqual(chapters.map(c=>c.figure),['memory','pointers','light','majority']);
 assert.equal(chapter('majority').question,'Is a majority better than its voters?');
 const list=entries();
 assert.deepEqual(list.map(e=>e.id),[...chapters.map(c=>c.slug),...earlier.map(w=>'l-'+w.id)]);
 for(const c of chapters){
  const {body}=list.find(e=>e.id===c.slug);
  // The kept line is the title and the one link.
  assert.ok(body.includes(`<h4><a href="#work/${c.slug}" data-work="${c.slug}">${c.keeps}</a></h4>`),c.slug);
  assert.equal(count(body,'<a '),1,c.slug);
  assert.ok(body.includes(`<p class="for">for ${c.standsFor}</p>`)&&body.includes(c.question)&&body.includes(c.loses)&&body.includes(`<span>Open:</span> ${c.open}`)&&body.includes(`<p class="meta">${status}</p>`),c.slug);
  assert.ok(!body.includes(c.title),'no working title on home: '+c.slug);
  assert.ok(body.includes(plate(c.figure)),c.slug);
  const words=text(c.loses).split(/\s+/).length;assert.ok(words<50,c.slug+' '+words);
 }
 // The figures as hero/README.md writes them: memory's four captions as text, the others a picture with alt text and caption.
 const readme=readFileSync(new URL('../hero/README.md',import.meta.url),'utf8');
 for(const b of memoryBeats)assert.ok(readme.includes(`<span data-beat>${b}</span>`),b);
 for(const [slug,[alt,caption]] of Object.entries(pictures)){
  const flat=x=>x.replace(/>\s+</g,'><').replace(/\s+/g,' ');
  assert.ok(flat(readme).includes(flat(plate(slug))),'README markup: '+slug);assert.ok(plate(slug).includes(`<figcaption>${caption}</figcaption>`),slug);
  assert.ok(plate(slug).includes(`srcset="./hero/figures/${slug}-phone.webp"`)&&plate(slug).includes(`src="./hero/figures/${slug}.webp" alt="${alt}"`));
  for(const f of [slug,slug+'-phone'])assert.ok(readFileSync(new URL(`../hero/figures/${f}.webp`,import.meta.url)).length>1000,f);
 }
 assert.ok(readme.includes('alt="A line through two stars extends to a ring. The dotted line shows their old positions."'));
 assert.equal(count(section(),'data-figure="memory"'),1);
});
test('Research: the earlier work in ledger form where it is true, a plain finding where it is not, then Built',()=>{
 const list=entries();
 for(const w of earlier){
  const {body}=list.find(e=>e.id==='l-'+w.id);
  assert.equal(count(body,'<a '),1,w.id);
  assert.ok(body.includes(`href="#${w.routes[0]}" data-work="${w.id}"`),w.id);
  assert.ok(body.includes(w.ledger.where),w.id);
  for(const a of w.authors.filter(a=>a!==me))assert.ok(body.includes(a),w.id+' '+a);
  if(w.ledger.plain)assert.ok(body.includes('<p class="tag">Found</p>')&&!body.includes('It keeps'),w.id);
  else assert.ok(body.includes(w.ledger.keeps)&&body.includes(w.ledger.loses?'It loses':'Found'),w.id);
 }
 assert.deepEqual(earlier.map(w=>w.ledger.loses?'loses':w.ledger.plain?'plain':'found'),['found','loses','found','plain']);
 for(const w of built)assert.ok(section().includes(`<a href="#${w.routes[0]}" data-work="${w.id}">${w.title}</a>`),w.id);
 assert.deepEqual(built.map(w=>w.title),['CasePath','Sciescape','Einstein Lab']);
 assert.ok(section().includes('href="#timeline"'));
 // Vermilion means kept: the ledger's dot, never anything else in the page's own styles.
 const css=readFileSync(new URL('../site.css',import.meta.url),'utf8');
 assert.deepEqual(css.split('\n').filter(l=>l.includes('var(--pin)')).map(l=>l.split('{')[0]),['.ledger-entry:not(.plain) .kept h4::before,.ledger-pair .keeps-title::before','.demo .pin','.demo .pin-line']);
});
test('Publications: every paper in the data, newest first, conventional citation, his name marked',()=>{
 const list=publications();
 assert.deepEqual([...list.matchAll(/class="title" href="[^"]+">([^<]+)</g)].map(m=>m[1]),papers.map(w=>w.title));
 assert.deepEqual(papers.map(w=>w.sort),[2025,2023,2022,2021,2020]);
 assert.ok(!list.includes('co-authors'));
 assert.equal(papers.length,works.filter(w=>w.kind==='paper').length);
 assert.equal(count(list,`<span class="me">${me}</span>`),papers.length);
 for(const w of papers){
  assert.ok(list.includes(`href="#${w.routes[0]}" data-work="${w.id}" aria-label="Explained: ${w.title}">Explained</a>`));
  assert.ok(w.links.every(([,u])=>/^https:\/\//.test(u)));
 }
 // Author order as the public records give it.
 assert.deepEqual(byId['natural-gradient'].authors,['Navish Kumar','Thomas Möllenhoff','Mohammad Emtiyaz Khan','Aurelien Lucchi']);
 assert.equal(byId['urban-microregions'].authors.length,8);
 assert.deepEqual(byId['interaction-dynamics'].authors,['Binny Mathew','Navish Kumar','Pawan Goyal','Animesh Mukherjee']);
 assert.match(byId['interaction-dynamics'].venue,/CoDS and 25th COMAD, pages 116–124/);
 assert.deepEqual(byId['gain-graphs'].authors,['M. Rajesh Kannan','Navish Kumar','Shivaramakrishna Pragada']);
 assert.equal(byId['urban-microregions'].authors[0],'Max Schrader');
});
test('every published address opens one page on one template, with a back link and its neighbours',()=>{
 assert.deepEqual(Object.keys(byRoute).sort(),[...published,...chapters.flatMap(c=>['work/'+c.slug,'chapter/'+c.slug])].sort());
 for(const route of published){
  const w=byRoute[route],body=page(w);
  assert.equal(count(body,'<h1'),1,route);
  assert.ok(body.includes(`<h1 tabindex="-1">${w.title.replace(/&/g,'&amp;')}</h1>`),route);
  assert.match(body,/data-back/);assert.match(body,/In brief/);
  assert.doesNotMatch(body,/undefined|null|NaN/);
  for(const [,to] of body.matchAll(/href="#((?:work|project)\/[^"]+)"/g))assert.ok(byRoute[to],to);
  assert.equal(count(body,'data-demo='),w.figure?1:0);
  // The ledger pair leads every page whose work home shows in ledger form.
  assert.equal(count(body,'class="lead"'),w.ledger&&!w.ledger.plain?1:0,route);
 }
 // The four current pages: kept and lost, the figure at column width, In brief with displayed mathematics,
 // the open question, the status, previous and next.
 for(const c of chapters){
  const w=byRoute['work/'+c.slug],body=page(w);
  assert.equal(byRoute['chapter/'+c.slug],w);
  assert.ok(body.includes(`<h1 tabindex="-1">${c.title}</h1>`)&&body.includes(c.keeps)&&body.includes(c.loses),c.slug);
  assert.ok(body.includes(`<div class="plate-row">${plate(c.figure)}</div>`),c.slug);
  assert.ok(count(body,'<p class="math">')===1&&body.indexOf('class="lead"')<body.indexOf('plate-row')&&body.indexOf('plate-row')<body.indexOf('In brief'),c.slug);
  assert.ok(body.includes(c.open)&&body.includes('Under review. Details on publication.')&&/rel="(prev|next)"/.test(body),c.slug);
  for(const p of c.brief.filter(p=>typeof p==='string'))assert.ok(text(p).split(/\s+/).length<80,c.slug);
 }
 assert.deepEqual(works.filter(w=>w.figure).map(w=>w.figure).sort(),['gain','natural','signed']);
 // The walk through the pager visits every record once.
 assert.equal(new Set(ordered).size,works.length);
});
test('the index lists all work by year: current work first, then every record',()=>{
 const list=index();
 assert.equal(count(list,'<h1'),1);
 for(const c of chapters)assert.ok(list.includes(`href="#work/${c.slug}"`));
 for(const w of works)assert.ok(list.includes(`href="#${w.routes[0]}" data-work="${w.id}"`),w.id);
 const years=[...list.matchAll(/class="label">(\d{4}|Undated)</g)].map(m=>m[1]);
 assert.deepEqual(years,['2026','2025','2023','2022','2021','2020','Undated']);
});
test('the page uses its own two faces and ink on paper, with no neutral greys',()=>{
 const css=readFileSync(new URL('../site.css',import.meta.url),'utf8');
 for(const [,file] of css.matchAll(/url\(\.\/(assets\/[^)]+\.woff)\)/g))assert.ok(readFileSync(new URL('../'+file,import.meta.url)).length>1000,file);
 assert.match(css,/font-family:Fraunces/);assert.match(css,/font-family:'DM Sans'/);
 for(const [hex] of css.matchAll(/#[0-9a-f]{3,8}\b/gi)){
  const h=hex.slice(1),rgb=h.length<6?[...h.slice(0,3)].map(c=>c+c):[h.slice(0,2),h.slice(2,4),h.slice(4,6)];
  assert.ok(new Set(rgb).size>1,'neutral grey '+hex);
 }
 assert.doesNotMatch(css,/box-shadow|border-radius:\s*([2-9]|\d{2,})px/);
});
test('every link on home has a destination and nothing is undefined',()=>{
 const markup=home()+research();
 for(const [,to] of markup.matchAll(/href="#((?:work|project)\/[^"]+)"/g))assert.ok(byRoute[to],to);
 assert.ok(!markup.includes('undefined'));
});
