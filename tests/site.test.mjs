import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {home,page,index,publications,research,authors} from '../modules/render.mjs';
import {masthead,about,beats,statement,opening,role,intro,bio} from '../modules/fieldnotes.mjs';
import {chapters,chapter,status} from '../modules/chapters.mjs';
import {works,byRoute,byId,ordered,papers,selected,me} from '../modules/content.mjs';
import {description} from '../scripts/build.mjs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const count=(s,x)=>s.split(x).length-1;
const text=s=>s.replace(/<[^>]+>/g,'');
import {published} from './published.mjs';

test('the page opens with the night sky as hero/README.md writes it, plus the role line, then the work',()=>{
 const readme=readFileSync(new URL('../hero/README.md',import.meta.url),'utf8');
 const squash=s=>s.replace(/>\s+</g,'><').replace(/\s+/g,' ').trim();
 const contract=/```html\n([\s\S]+?)```/.exec(readme)[1];
 assert.equal(squash(opening().replace(`<p data-role>${role}</p>`,'')),squash(contract));
 assert.ok(opening().includes('<a href="#opening" data-name>Navish Kumar</a><p data-role>PhD researcher · University of Basel</p><nav'));
 assert.deepEqual([...opening().matchAll(/<p data-beat>([^<]+)<\/p>/g)].map(m=>m[1]),beats);
 assert.ok(html.includes(home())&&html.includes(about()));
 assert.ok(html.includes(`<h1 id="opening-title">${statement}</h1>`));
 assert.ok(!html.includes(masthead()));
 assert.equal(count(html,'<nav'),1);
 assert.equal(count(html,'<h1'),1);
 const order=['id="opening"','id="research"','id="earlier"','id="papers"','id="about"'].map(s=>html.indexOf(s));
 assert.deepEqual(order,[...order].sort((a,b)=>a-b));assert.ok(order.every(i=>i>0));
 assert.match(html,/<link rel="stylesheet" href="\.\/site\.css\?v=13"><link rel="stylesheet" href="\.\/hero\/hero\.css"><\/head>/);
 assert.doesNotMatch(html,/worlds\.css|narrative\.css|vendor\/|studio|three\.(module|core)|data-demo|Interactive archive/);
 for(const link of ['mailto:navish.kumar@unibas.ch','https://github.com/KumarNavish','scholar.google.com','dmi.unibas.ch'])assert.ok(html.includes(link),link);
 assert.ok(html.includes(intro)&&html.includes(bio.join(' ')));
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
test('Research: the four current lines, each with title, question, mechanism, status and a hidden figure slot',()=>{
 assert.deepEqual(chapters.map(c=>c.slug),['silent-memory','signed-drift','sparse-cache','majority']);
 assert.deepEqual(chapters.map(c=>c.figure),['memory','pointers','light','majority']);
 assert.equal(chapter('majority').question,'Is a majority better than its voters?');
 assert.equal(chapter('nothing'),undefined);
 const section=html.split('<section id="research"')[1].split('</section>')[0];
 assert.match(section,/<h2 id="research-title" class="label">Research<\/h2>/);
 assert.match(section,/<h3 class="sub">Current work<\/h3>/);
 for(const c of chapters){
  const entry=section.split(`<li class="entry" id="${c.slug}">`)[1].split('</li>')[0];
  assert.ok(entry.includes(`<h4>${c.title}</h4>`)&&entry.includes(c.question)&&entry.includes(c.text),c.slug);
  assert.ok(entry.includes(`<figure class="slot" data-figure="${c.figure}" hidden></figure>`),c.slug);
  assert.ok(entry.includes(`<p class="meta">${status}</p>`));
  assert.doesNotMatch(entry,/<a |<button/);
  const words=text(c.text).split(/\s+/).length;assert.ok(words>50&&words<140,c.slug+' '+words);
 }
 assert.equal(count(section,'<h4>'),4);
});
test('selected earlier work: real titles, venue and year, co-authors, a finding and a page for each',()=>{
 const section=html.split('<section id="earlier"')[1].split('</section>')[0];
 assert.match(section,/Selected earlier work/);
 for(const w of selected){
  assert.ok(section.includes(`<a href="#${w.routes[0]}" data-work="${w.id}">${w.title}</a>`),w.id);
  assert.ok(text(section).includes(text(w.finding).replace(/&/g,'&amp;').replace(/’/g,'’')),w.id);
 }
 assert.ok(selected.some(w=>w.kind==='system')&&selected.some(w=>w.kind==='paper'));
 assert.ok(section.includes('href="#timeline"'));
});
test('Publications: every paper in the data, newest first, conventional citation, his name marked',()=>{
 const list=publications();
 assert.deepEqual([...list.matchAll(/class="title" href="[^"]+">([^<]+)</g)].map(m=>m[1]),papers.map(w=>w.title));
 assert.deepEqual(papers.map(w=>w.sort),[2025,2023,2022,2021,2020]);
 assert.equal(papers.length,works.filter(w=>w.kind==='paper').length);
 assert.equal(count(list,`<span class="me">${me}</span>`),papers.length);
 for(const w of papers){
  assert.ok(list.includes(`href="#${w.routes[0]}" data-work="${w.id}" aria-label="Explained: ${w.title}">Explained</a>`));
  assert.ok(w.links.every(([,u])=>/^https:\/\//.test(u)));
 }
 // Author order as the public records give it.
 assert.deepEqual(byId['natural-gradient'].authors,['Navish Kumar','Thomas Möllenhoff','Mohammad Emtiyaz Khan','Aurelien Lucchi']);
 assert.equal(byId['urban-microregions'].authors.length,8);
 assert.equal(authors(byId['interaction-dynamics']),'<span class="me">Navish Kumar</span> and co-authors');
});
test('every published address opens one page on one template, with a back link and its neighbours',()=>{
 assert.deepEqual(Object.keys(byRoute).sort(),[...published].sort());
 for(const route of published){
  const w=byRoute[route],body=page(w);
  assert.equal(count(body,'<h1'),1,route);
  assert.ok(body.includes(`<h1 tabindex="-1">${w.title.replace(/&/g,'&amp;')}</h1>`),route);
  assert.match(body,/data-back/);assert.match(body,/In brief/);
  assert.doesNotMatch(body,/undefined|null|NaN/);
  for(const [,to] of body.matchAll(/href="#((?:work|project)\/[^"]+)"/g))assert.ok(byRoute[to],to);
  assert.equal(count(body,'data-demo='),w.figure?1:0);
 }
 assert.deepEqual(works.filter(w=>w.figure).map(w=>w.figure).sort(),['gain','natural','signed']);
 // The walk through the pager visits every record once.
 assert.equal(new Set(ordered).size,works.length);
});
test('the index lists all work by year: current work first, then every record',()=>{
 const list=index();
 assert.equal(count(list,'<h1'),1);
 for(const c of chapters)assert.ok(list.includes(`href="#chapter/${c.slug}"`));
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
