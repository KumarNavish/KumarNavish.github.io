import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {home,page,index,publications,research,heading} from '../modules/render.mjs';
import {masthead,about,statement,opening,bio,institutions} from '../modules/fieldnotes.mjs';
import {captions} from '../hero/recollection.mjs';
import {four,status} from '../modules/four-works.mjs';
import {works,byRoute,byId,ordered,papers,me} from '../modules/content.mjs';
import {published} from './published.mjs';
import {description} from '../scripts/build.mjs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const count=(s,x)=>s.split(x).length-1;

test('the page opens with the night sky as hero/README.md writes it, plus the role line, then the work',()=>{
 const readme=readFileSync(new URL('../hero/README.md',import.meta.url),'utf8');
 const squash=s=>s.replace(/>\s+</g,'><').replace(/\s+/g,' ').trim();
 const contract=/```html\n([\s\S]+?)```/.exec(readme)[1];
 // The contract's sentences are placeholders: the page writes the film's own.
 const slots=s=>squash(s).replace(/<p data-beat>[^<]*<\/p>/g,'<p data-beat></p>');
 assert.equal(slots(opening()),slots(contract));
 assert.ok(opening().includes('<a href="#opening" data-name>Navish Kumar</a><p data-role>PhD researcher · University of Basel</p><nav'));
 assert.deepEqual([...opening().matchAll(/<p data-beat>([^<]+)<\/p>/g)].map(m=>m[1]),[...captions]);assert.equal(captions.length,7);
 assert.ok(html.includes(home())&&html.includes(about()));
 assert.ok(html.includes(`<h1 id="opening-title">${statement}</h1>`));
 assert.ok(!html.includes(masthead()));
 assert.equal(count(html,'<nav'),1);
 assert.equal(count(html,'<h1'),1);
 const order=['id="opening"','id="research"','id="papers"','id="about"'].map(s=>html.indexOf(s));
 assert.deepEqual(order,[...order].sort((a,b)=>a-b));assert.ok(order.every(i=>i>0));
 assert.match(html,/<link rel="stylesheet" href="\.\/site\.css\?v=17"><link rel="stylesheet" href="\.\/hero\/hero\.css"><\/head>/);
 assert.doesNotMatch(html,/worlds\.css|narrative\.css|vendor\/|studio|three\.(module|core)|data-demo|Interactive archive/);
 for(const link of ['mailto:navish.kumar@unibas.ch','https://github.com/KumarNavish','scholar.google.com','dmi.unibas.ch'])assert.ok(html.includes(link),link);
 assert.ok(html.includes(bio.join(' ')));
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
test('Research: one line, then the four works in a series, each one link: its print, title and sentence',()=>{
 assert.equal(heading,'Four ways a machine loses what it knew, and what it takes to keep it.');
 assert.ok(section().includes(`<h2 id="research-title">${heading}</h2>`));
 const items=section().split('<ol class="works">')[1].split('</ol>')[0].split('</li>').slice(0,-1);
 assert.equal(items.length,4);
 for(const [i,item] of items.entries()){
  const f=four[i];
  assert.equal(count(item,'<a '),1);assert.ok(item.includes(`<li id="${f.slug}"><a href="#work/${f.slug}" data-work="${f.slug}"`));
  assert.ok(item.includes(`<div class="ns-print" data-print="${f.slug}"><img src="./hero/figures/print-${f.slug}.webp" alt="${f.alt}" width="840" height="960"`)&&f.alt.length>20);
  assert.ok(readFileSync(new URL(`../hero/figures/print-${f.slug}.webp`,import.meta.url)).length>1000);
  assert.ok(item.includes(`>${f.title}</h3>`)&&item.includes(`>${f.sentence}</p>`));
 }
 assert.equal(new Set(four.map(f=>f.alt)).size,4);
 // Nothing else: the heading, the four, the status.
 const [before,after]=[section().split('<ol class="works">')[0].split('</h2>')[1],section().split('</ol>')[1]];
 const words=[...(before+after).matchAll(/(?:^|>)([^<>]+)/g)].map(m=>m[1].trim()).filter(Boolean);
 assert.deepEqual(words,[status]);
 assert.doesNotMatch(section(),/<figure|<details|class="number|Earlier work|Built/);
});
test('vermilion means kept: in the page’s own styles only a paper figure’s kept summary uses it',()=>{
 const css=readFileSync(new URL('../site.css',import.meta.url),'utf8');
 assert.deepEqual(css.split('\n').filter(l=>l.includes('var(--pin)')).map(l=>l.split('{')[0]),['.demo .pin','.demo .pin-line']);
});
test('Papers: every paper once, newest first: authors, his name marked, venue and year, one-sentence finding, links',()=>{
 const list=publications();
 assert.deepEqual([...list.matchAll(/class="title" href="[^"]+">([^<]+)</g)].map(m=>m[1]),papers.map(w=>w.title));
 assert.deepEqual(papers.map(w=>w.sort),[2025,2023,2022,2021,2020]);
 assert.ok(!list.includes('co-authors'));
 // One link reaches the rest.
 assert.equal(count(home(),'<a href="#timeline">All work, by year</a>'),1);assert.doesNotMatch(home(),/Earlier work|>Built</);
 assert.equal(papers.length,works.filter(w=>w.kind==='paper').length);
 assert.equal(count(list,`<span class="me">${me}</span>`),papers.length);
 for(const w of papers){
  assert.ok(list.includes(`href="#${w.routes[0]}" data-work="${w.id}" aria-label="Explained: ${w.title}">Explained</a>`));
  assert.ok(w.links.every(([,u])=>/^https:\/\//.test(u)&&list.includes(`href="${u}"`)));
  assert.equal(count(home(),`<p class="finding">${w.finding}</p>`),1);assert.equal(count(home(),`>${w.title}</a>`),1);
  assert.equal(w.finding.split(/(?<=[.?!])\s+(?=[A-Z])/).length,1,w.id);
  assert.match(list.split(w.title+'</a>')[1].split('</li>')[0],/<p class="venue">[^<]*20\d\d/,w.id);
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
 assert.deepEqual(Object.keys(byRoute).sort(),[...published,...four.flatMap(e=>['work/'+e.slug,'chapter/'+e.slug])].sort());
 for(const route of published){
  const w=byRoute[route],body=page(w);
  assert.equal(count(body,'<h1'),1,route);
  assert.ok(body.includes(`<h1 tabindex="-1">${w.title.replace(/&/g,'&amp;')}</h1>`),route);
  assert.match(body,/data-back/);assert.match(body,/In brief/);
  assert.doesNotMatch(body,/undefined|null|NaN/);
  for(const [,to] of body.matchAll(/href="#((?:work|project)\/[^"]+)"/g))assert.ok(byRoute[to],to);
  assert.equal(count(body,'data-demo='),w.figure?1:0);
 }
 for(const e of four)assert.equal(byRoute['chapter/'+e.slug],byRoute['work/'+e.slug]);
 assert.deepEqual(works.filter(w=>w.figure).map(w=>w.figure).sort(),['gain','natural','signed']);
 // The walk through the pager visits every record once.
 assert.equal(new Set(ordered).size,works.length);
});
test('the index lists all work by year: current work first, then every record',()=>{
 const list=index();
 assert.equal(count(list,'<h1'),1);
 for(const e of four)assert.ok(list.includes(`href="#work/${e.slug}"`)&&list.includes(e.title));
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
