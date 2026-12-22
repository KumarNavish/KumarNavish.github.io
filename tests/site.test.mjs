import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,existsSync} from 'node:fs';
import {home,page,publications,research,systems,origins,texts} from '../modules/render.mjs';
import {contact,first,little,headline,background,stays,institutions} from '../modules/fieldnotes.mjs';
import {four,citation} from '../modules/four-works.mjs';
import {works,byId,moved,papers,applied,me} from '../modules/content.mjs';
import {published} from './published.mjs';
import {description,html as written} from '../scripts/build.mjs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
// What a reader with JavaScript gets: the page without the texts kept for those without.
const shown=html.replace(texts(),'');
const count=(s,x)=>s.split(x).length-1;

const text=s=>{let p;do{p=s;s=s.replace(/<[^>]+>/g,'')}while(s!==p);return s.replace(/\s+/g,' ').trim()};
const exists=f=>existsSync(new URL('../'+f,import.meta.url));

test('the page is the build’s, in order: opening, Research, Papers, Applied, Background, Contact',()=>{
 assert.equal(html,written,'run npm run build');
 assert.ok(html.includes(home())&&html.includes(texts()+contact()));
 assert.equal(count(shown,'<nav'),1);assert.equal(count(html,'<h1'),1);
 const order=['id="top"','id="research"','id="papers"','id="applied"','id="background"','id="contact"'].map(s=>html.indexOf(s));
 assert.deepEqual(order,[...order].sort((a,b)=>a-b));assert.ok(order.every(i=>i>0));
 // Headings never skip a level.
 const levels=[...shown.matchAll(/<h([1-6])\b/g)].map(m=>+m[1]);
 assert.ok(levels.every((l,i)=>!i?l===1:l<=levels[i-1]+1),levels.join(''));
 const ids=[...html.matchAll(/ id="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length);
 assert.ok(html.includes('<link rel="stylesheet" href="./site.css?v=20"><link rel="stylesheet" href="./canvas/canvas.css">'));
 for(const link of ['mailto:navish.kumar@unibas.ch','https://github.com/KumarNavish','scholar.google.com','dmi.unibas.ch','href="#cv"'])assert.ok(contact().includes(link),link);
 // No citation counts.
 assert.doesNotMatch(html,/[Cc]ited by|h-index|i10/);
});
test('the opening: the question, two sentences whose phrases open the four stories, and who he is',()=>{
 const s=first();
 assert.ok(s.startsWith('<section id="top" data-opening aria-labelledby="who">')&&s.includes('<h1 id="who">When is a little enough?</h1>'));
 assert.deepEqual([...s.matchAll(/<p[^>]*>(.+)<\/p>/g)].map(m=>text(m[1])),['Thirteen dots, and you see someone walking.',
  'Models live on little too: a few examples, a few landmarks, a few numbers, a few votes. I study when that is enough.',
  'I’m Navish Kumar, a PhD researcher in machine learning at the University of Basel, working with Aurelien Lucchi.']);
 assert.ok(s.includes('<p data-count>')&&s.includes('<p class="who">'));
 assert.deepEqual([...s.matchAll(/<nav[\s\S]+?<\/nav>/g)].flatMap(([n])=>[...n.matchAll(/href="#(\w+)">(\w+)</g)].map(m=>m[1]+' '+m[2])),['research Research','papers Papers','applied Applied','background Background','contact Contact']);
 assert.deepEqual(little,[['a few examples','silent-memory'],['a few landmarks','signed-drift'],['a few numbers','sparse-cache'],['a few votes','majority']]);
 for(const [words,slug] of little)assert.ok(s.includes(`<a href="#read/${slug}" data-work="${slug}">${words}</a>`));
});
test('Applied: two systems in words; Background: two places, then the research stays and the co-authors',()=>{
 const b=systems(),j=origins();
 assert.deepEqual(applied.map(w=>w.title),['SafePin','CL-PLO']);assert.ok(!b.includes('<img')&&!b.includes('data-work'));
 for(const w of applied)assert.ok(b.includes(`>${w.title}</h3>`)&&b.includes(w.subtitle)&&b.includes(w.finding)&&w.links.every(([,u])=>b.includes(`href="${u}"`)),w.id);
 assert.deepEqual([...j.matchAll(/<h3>([^<]+)<\/h3><p class="field">([^<]+)</g)].map(m=>m.slice(1)),[['University of Basel','since 2022'],['IIT Kharagpur','2017–2022']]);
 for(const p of background)assert.ok(j.includes(p.line));
 // The six stays are the same ones the CV dates.
 const line=j.split('Research stays with ')[1].split('</p>')[0];
 assert.equal(stays.length,6);for(const [,place] of stays)assert.ok(line.includes(place.split(', ')[0]),place);
 assert.ok(j.includes('Co-authors at '+institutions.join(', ')+'.'));
});
test('what was taken down is gone from the page',()=>assert.doesNotMatch(html,/CasePath|Sciescape|Einstein|PromoPilot|MechanismFigures|All work/));
test('one row for every work: the sketch and the control lead to its story, each written as its text for a page without JavaScript',()=>{
 for(const [list,records] of [[research(),four.map(f=>byId[f.slug])],[publications(),papers]]){
  const rows=list.split('<li class="row"').slice(1);assert.equal(rows.length,records.length);
  for(const [i,w] of records.entries()){
   assert.ok(rows[i].startsWith(` id="${w.id}"><a class="open" href="#read/${w.id}" data-work="${w.id}" tabindex="-1"`),w.id);
   assert.ok(rows[i].includes(`<div class="sketch" data-sketch="${w.id}"><img src="./canvas/stills/${w.id}.webp" alt="" width="1120" height="700" loading="lazy"`),w.id);
   assert.ok(rows[i].includes(`<a class="watch" href="#read/${w.id}" data-work="${w.id}">Watch it unfold<span class="visually-hidden">: ${w.title}</span></a>`),w.id);
   assert.ok(texts().includes(`<article id="read/${w.id}"`),w.id);
  }
 }
 assert.ok(texts().startsWith('<noscript>')&&!texts().includes('<h1')&&!texts().includes('data-demo'));
});
test('nothing imports or loads what hero/ holds, and no film, print or line is left',()=>{
 const files=['index.html','404.html','site.css','package.json','scripts/build.mjs',...readdirSync(new URL('../modules/',import.meta.url)).map(f=>'modules/'+f)];
 for(const f of files)assert.doesNotMatch(readFileSync(new URL('../'+f,import.meta.url),'utf8'),/hero\/|night-sky|"ns-|\.ns-|\.ln\b|#f3eee4/,f);
});
// canvas/ delivers these; the page stands without them until they are there.
const slugs=works.filter(w=>w.kind!=='system').map(w=>w.id);
for(const f of ['canvas/canvas.css','canvas/opening.mjs','canvas/sketch.mjs','canvas/story.mjs',...slugs.map(id=>`canvas/stills/${id}.webp`)])
 test(`${f} is there`,()=>assert.ok(exists(f)));
test('every work has a story of at least two sentences',async()=>{
 const {stories}=await import('../canvas/story.mjs');
 for(const id of slugs)assert.ok(stories[id]?.steps.length>1&&stories[id].steps.every(s=>typeof s==='string'&&s.trim()),id);
});
test('metadata: description, canonical, Open Graph and a Person with the profiles the site links to',()=>{
 assert.ok(html.includes(`<meta name="description" content="${description}">`));
 assert.ok(html.includes('<title>Navish Kumar · When is a little enough?</title>')&&headline==='Navish Kumar · When is a little enough?');
 assert.ok(description.includes('Navish Kumar, PhD researcher in machine learning at the University of Basel')&&description.length<200);
 assert.ok(html.includes('<link rel="canonical" href="https://kumarnavish.github.io/">'));
 for(const p of ['og:title','og:description','og:url','og:type'])assert.ok(html.includes(`property="${p}"`),p);
 const person=JSON.parse(/<script type="application\/ld\+json">(.+?)<\/script>/.exec(html)[1]);
 assert.equal(person['@type'],'Person');assert.equal(person.affiliation.name,'University of Basel');assert.equal(person.alumniOf.name,'IIT Kharagpur');
 assert.deepEqual(person.knowsAbout,['Language models','Continual learning','Optimization','Spectral graph theory']);
 for(const url of person.sameAs)assert.ok(contact().includes(url),url);
});
test('Research: its label, then the four works, each its field, title, sentence, citation and control',()=>{
 const rows=research().split('<li class="row"');
 assert.equal(text(rows[0].slice(rows[0].indexOf('<h2'))),'What I’m working on');
 for(const [i,f] of four.entries())assert.equal(text(rows[i+1].split('<div class="words">')[1].replace(/<span.+?<\/span>/,'')),`${f.field}${f.title}${f.sentence}${text(citation)}Watch it unfold`);
});
test('red is the dot: in the page’s own styles the control, the links under the opening’s phrases and a figure’s kept result',()=>{
 const css=readFileSync(new URL('../site.css',import.meta.url),'utf8');
 assert.deepEqual([...new Set(css.split('\n').filter(l=>l.includes('var(--pin)')).map(l=>l.trim().split('{')[0]))],['#top p a','#top p a:hover','.watch::before','.demo .pin','.demo .pin-line']);
});
test('Papers: every paper once, newest first: authors, his name marked, venue and year, one plain sentence, links; its page keeps the exact finding',()=>{
 const list=publications();
 assert.deepEqual([...list.matchAll(/<h3>([^<]+)</g)].map(m=>m[1]),papers.map(w=>w.title));
 assert.deepEqual(papers.map(w=>w.sort),[2025,2023,2022,2021,2020]);
 assert.ok(!list.includes('co-authors'));
 assert.equal(papers.length,works.filter(w=>w.kind==='paper').length);
 assert.equal(count(list,`<span class="me">${me}</span>`),papers.length);
 for(const w of papers){
  assert.ok(w.links.every(([,u])=>/^https:\/\//.test(u)&&list.includes(`href="${u}"`)));
  assert.ok(list.includes(`<p class="sentence">${w.sentence}</p>`)&&!list.includes(w.finding)&&page(w).includes(`<p class="sentence">${w.finding}</p>`),w.id);assert.equal(count(home(),`>${w.title}</h3>`),1);
  assert.equal(w.finding.split(/(?<=[.?!])\s+(?=[A-Z])/).length,1,w.id);
  assert.match(list.split(w.title+'</h3>')[1].split('</li>')[0],/<p class="meta">[^<]*20\d\d/,w.id);
 }
 // Author order as the public records give it.
 assert.deepEqual(byId['natural-gradient'].authors,['Navish Kumar','Thomas Möllenhoff','Mohammad Emtiyaz Khan','Aurelien Lucchi']);
 assert.equal(byId['urban-microregions'].authors.length,8);
 assert.deepEqual(byId['interaction-dynamics'].authors,['Binny Mathew','Navish Kumar','Pawan Goyal','Animesh Mukherjee']);
 assert.match(byId['interaction-dynamics'].venue,/CoDS and 25th COMAD, pages 116–124/);
 assert.deepEqual(byId['gain-graphs'].authors,['M. Rajesh Kannan','Navish Kumar','Shivaramakrishna Pragada']);
 assert.equal(byId['urban-microregions'].authors[0],'Max Schrader');
});
test('every published address opens a story or lands on a place of home',()=>{
 const sections=new Set([...shown.matchAll(/<(?:section|footer|li)[^>]* id="([^"]+)"/g)].map(m=>m[1]));
 for(const address of published){
  const page=slugs.some(id=>'work/'+id===address);
  assert.ok(page!==moved.has(address),address);if(!page)assert.ok(sections.has(moved.get(address)),address);
 }
 assert.ok([...moved.keys()].every(x=>published.includes(x)));
 for(const [old,now] of [['timeline','research'],['work/tic-lm','research'],['work/casepath','applied'],['project/einstein','applied'],['project/sciescape','applied'],['about','background'],['work/safepin','safepin']])assert.equal(moved.get(old),now);
});
test('a paper’s text has one template: a way back to its row, the still, the blocks, at most one figure, its neighbours',()=>{
 for(const w of papers){
  const body=page(w);
  assert.equal(count(body,'<h1'),1,w.id);assert.ok(body.includes(`<h1 tabindex="-1">${w.title}</h1>`)&&body.includes(`<a href="#${w.id}">Back</a>`),w.id);
  assert.match(body,/In brief/);assert.doesNotMatch(body,/undefined|null|NaN/);
  for(const [,to] of body.matchAll(/href="#read\/([^"]+)"/g))assert.ok(slugs.includes(to),to);
  assert.equal(count(body,'data-demo='),w.figure?1:0);assert.equal(count(body,'<img'),1,w.id);
 }
 assert.deepEqual(works.filter(w=>w.figure).map(w=>w.figure).sort(),['gain','natural','signed']);
});
test('the page uses its own two faces and ink on white, with no neutral greys',()=>{
 const css=readFileSync(new URL('../site.css',import.meta.url),'utf8');
 for(const [,file] of css.matchAll(/url\(\.\/(assets\/[^)]+\.woff)\)/g))assert.ok(readFileSync(new URL('../'+file,import.meta.url)).length>1000,file);
 assert.match(css,/font-family:Fraunces/);assert.match(css,/font-family:'DM Sans'/);
 for(const [hex] of css.matchAll(/#[0-9a-f]{3,8}\b/gi)){
  const h=hex.slice(1),rgb=h.length<6?[...h.slice(0,3)].map(c=>c+c):[h.slice(0,2),h.slice(2,4),h.slice(4,6)];
  assert.ok(new Set(rgb).size>1||hex==='#ffffff','neutral grey '+hex);
 }
 assert.doesNotMatch(css,/box-shadow|border-radius:\s*([2-9]|\d{2,})px/);
});
test('every link on home has a destination and nothing is undefined',()=>{
 const markup=home();
 for(const [,to] of markup.matchAll(/href="#read\/([^"]+)"/g))assert.ok(slugs.includes(to),to);
 for(const [,to] of markup.matchAll(/href="#([\w-]+)"/g))assert.ok((markup+contact()).includes(`id="${to}"`),to);
 assert.ok(!markup.includes('undefined'));
});
