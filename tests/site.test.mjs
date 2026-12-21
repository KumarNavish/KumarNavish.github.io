import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {home,page,index,publications,research} from '../modules/render.mjs';
import {masthead,about,beats,statement,opening,role,intro,bio,closing,institutions} from '../modules/fieldnotes.mjs';
import {essays,status} from '../modules/arguments.mjs';
import {works,byRoute,byId,ordered,papers,earlier,built,me} from '../modules/content.mjs';
import {published} from './published.mjs';
import {description} from '../scripts/build.mjs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const count=(s,x)=>s.split(x).length-1;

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
 assert.match(html,/<link rel="stylesheet" href="\.\/site\.css\?v=16"><link rel="stylesheet" href="\.\/hero\/hero\.css"><\/head>/);
 assert.doesNotMatch(html,/worlds\.css|narrative\.css|vendor\/|studio|three\.(module|core)|data-demo|Interactive archive/);
 for(const link of ['mailto:navish.kumar@unibas.ch','https://github.com/KumarNavish','scholar.google.com','dmi.unibas.ch'])assert.ok(html.includes(link),link);
 assert.ok(html.includes(intro)&&html.includes(bio.join(' '))&&html.includes(closing));
 assert.ok(intro.startsWith('A learning system never keeps its whole past.')&&intro.endsWith('Four times now, the answer has overturned the rule of thumb.'));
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
test('Research: the intro, then four propositions, each one link with its number, gist and status',()=>{
 const list=section().split('<ol class="propositions" id="current">')[1].split('</ol>')[0];
 assert.deepEqual([...list.matchAll(/<h3 id="p-([^"]+)">([^<]+)<\/h3>/g)].map(m=>[m[1],m[2]]),essays.map(e=>[e.slug,e.title+'.']));
 for(const [i,item] of list.split('</li>').slice(0,-1).entries()){
  const e=essays[i];
  assert.equal(count(item,'<a '),1);
  assert.ok(item.includes(`<li id="${e.slug}"><a href="#work/${e.slug}" data-work="${e.slug}"`)&&item.includes(`<span class="label number">${i+1}</span>`)&&item.includes(e.gist)&&item.includes(status),e.slug);
  assert.equal(e.gist.split(/(?<=[.])\s+(?=[A-Z])/).length,2,e.slug);
 }
 assert.doesNotMatch(section(),/<figure|<details|>It keeps<|>It loses<|>Found<|Why\?|Open:/);
});
test('Research: Earlier work and Built are plain entries: title, venue and year, one sentence, links',()=>{
 for(const w of [...earlier,...built]){
  const body=section().split(`<li><h4><a href="#${w.routes[0]}" data-work="${w.id}">${w.title}</a></h4>`)[1]?.split('</li>')[0];
  assert.ok(body?.includes(w.finding)&&body.includes(w.venue),w.id);
  assert.equal(w.finding.split(/(?<=[.?!])\s+(?=[A-Z])/).length,1,w.id);
  for(const [label,url] of w.links)assert.ok(body.includes(`<a href="${url}">${label}</a>`),w.id+' '+label);
  if(w.kind==='paper')assert.match(body,/<p class="meta">[^<]*20\d\d/,w.id);
 }
 assert.deepEqual(earlier.map(w=>w.id),['natural-gradient','spectral-bounds','gain-graphs','urban-microregions','interaction-dynamics']);
 assert.deepEqual(built.map(w=>w.title),['CasePath','Sciescape','Einstein Lab']);
 assert.ok(section().includes('href="#timeline"'));
 // Vermilion means kept: only a paper figure's kept summary uses it in the page's own styles.
 const css=readFileSync(new URL('../site.css',import.meta.url),'utf8');
 assert.deepEqual(css.split('\n').filter(l=>l.includes('var(--pin)')).map(l=>l.split('{')[0]),['.demo .pin','.demo .pin-line']);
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
 assert.deepEqual(Object.keys(byRoute).sort(),[...published,...essays.flatMap(e=>['work/'+e.slug,'chapter/'+e.slug])].sort());
 for(const route of published){
  const w=byRoute[route],body=page(w);
  assert.equal(count(body,'<h1'),1,route);
  assert.ok(body.includes(`<h1 tabindex="-1">${w.title.replace(/&/g,'&amp;')}</h1>`),route);
  assert.match(body,/data-back/);assert.match(body,/In brief/);
  assert.doesNotMatch(body,/undefined|null|NaN/);
  for(const [,to] of body.matchAll(/href="#((?:work|project)\/[^"]+)"/g))assert.ok(byRoute[to],to);
  assert.equal(count(body,'data-demo='),w.figure?1:0);
 }
 for(const e of essays)assert.equal(byRoute['chapter/'+e.slug],byRoute['work/'+e.slug]);
 assert.deepEqual(works.filter(w=>w.figure).map(w=>w.figure).sort(),['gain','natural','signed']);
 // The walk through the pager visits every record once.
 assert.equal(new Set(ordered).size,works.length);
});
test('the index lists all work by year: current work first, then every record',()=>{
 const list=index();
 assert.equal(count(list,'<h1'),1);
 for(const e of essays)assert.ok(list.includes(`href="#work/${e.slug}"`)&&list.includes(e.title));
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
