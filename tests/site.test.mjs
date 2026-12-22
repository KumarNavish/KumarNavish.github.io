import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,readdirSync,existsSync,statSync} from 'node:fs';
import {home,page,publications,research,systems,origins,texts,films,games} from '../modules/render.mjs';
import {contact,first,headline,aim,role,background,stays,visited} from '../modules/fieldnotes.mjs';
import {four,citation} from '../modules/four-works.mjs';
import {works,byId,moved,papers,applied,me} from '../modules/content.mjs';
import {published} from './published.mjs';
import {description,html as write} from '../scripts/build.mjs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
// What a reader with JavaScript gets: the page without the texts kept for those without.
const shown=html.replace(texts(),'');
const count=(s,x)=>s.split(x).length-1;

const text=s=>{let p;do{p=s;s=s.replace(/<[^>]+>/g,'')}while(s!==p);return s.replace(/\s+/g,' ').trim()};
const verb=id=>games.has(id)?'Play':films[id].src?'Watch':'See';
const exists=f=>existsSync(new URL('../'+f,import.meta.url));

test('the page is the build’s, in order: opening, Research, Papers, Applied, Background, Contact',()=>{
 assert.equal(html,write(),'run npm run build');
 assert.ok(html.includes(home())&&html.includes(texts()+contact()));
 assert.equal(count(shown,'<nav'),1);assert.equal(count(html,'<h1'),1);
 const order=['id="top"','id="research"','id="papers"','id="applied"','id="background"','id="contact"'].map(s=>html.indexOf(s));
 assert.deepEqual(order,[...order].sort((a,b)=>a-b));assert.ok(order.every(i=>i>0));
 // Headings never skip a level.
 const levels=[...shown.matchAll(/<h([1-6])\b/g)].map(m=>+m[1]);
 assert.ok(levels.every((l,i)=>!i?l===1:l<=levels[i-1]+1),levels.join(''));
 const ids=[...html.matchAll(/ id="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length);
 assert.ok(html.includes('<link rel="stylesheet" href="./site.css?v=22">'));
 for(const link of ['mailto:navish.kumar@unibas.ch','https://github.com/KumarNavish','scholar.google.com','dmi.unibas.ch','href="#cv"'])assert.ok(contact().includes(link),link);
 // No citation counts.
 assert.doesNotMatch(html,/[Cc]ited by|h-index|i10/);
});
test('the opening: his name, who he is and one aim beside the opening film, whose objects lead to the scenes; the navigation without the name again',()=>{
 const s=home().split('<section id="research"')[0],on=first('<picture></picture>',[['majority','Majority','A title',.46,.12,.27,.38]]);
 assert.ok(s.includes('<h1 id="who">Navish <span>Kumar</span></h1>')&&!s.includes('identity'));
 assert.deepEqual([...s.matchAll(/<p[^>]*>(.+)<\/p>/g)].map(m=>text(m[1])),['PhD researcher in machine learning, University of Basel',
  'I want to understand when a model can be trusted to remember, to copy and to agree. Four experiments lie on my table. Try them.']);
 assert.deepEqual([...s.matchAll(/href="#(\w+)">(\w+)</g)].map(m=>m[1]+' '+m[2]),['research Research','papers Papers','applied Applied','background Background','contact Contact']);
 assert.equal(count(s,'<img'),films.opening?1:0);assert.ok(!first('').includes('class="film"'));
 assert.equal(count(s,'data-name='),films.opening?4:0);
 assert.ok(on.includes('<a href="#majority" data-name="Majority" aria-label="Majority: A title" style="--x:0.46;--y:0.12;--w:0.27;--h:0.38"></a>'));
 // White paper until the film runs, for a reader at the top of home who wants motion.
 assert.match(html,/<script>if\([^<]+prefers-reduced-motion[^<]+waiting[^<]+2500\)}<\/script><\/head>/);
});
test('the page names the works that have a game, and only then',()=>{
 assert.equal(count(write([]),'Play the experiment'),0);if(films.majority)assert.equal(count(write(['majority']),'>Play the experiment'),1);
 if(films.majority)assert.ok(write(['majority']).includes('aria-label="Play the experiment: '+byId.majority.title));
 assert.ok(write([]).includes('<body data-view="home">'));assert.ok(write(['majority','silent-memory']).includes('<body data-view="home" data-games="majority silent-memory">'));
 for(const [,list] of html.matchAll(/data-games="([^"]+)"/g))for(const id of list.split(' '))assert.ok(films[id],id+' has a film to fall back on');
});
test('Applied: two systems in words; Background: two places, then the research stays',()=>{
 const b=systems(),j=origins();
 assert.deepEqual(applied.map(w=>w.title),['SafePin','CL-PLO']);assert.ok(!b.includes('<img')&&!b.includes('data-work'));
 for(const w of applied)assert.ok(b.includes(`>${w.title}</h3>`)&&b.includes(w.subtitle)&&b.includes(w.finding)&&w.links.every(([,u])=>b.includes(`href="${u}"`)),w.id);
 assert.deepEqual([...j.matchAll(/<h3>([^<]+)<\/h3><div><p class="field">([^<]+)</g)].map(m=>m.slice(1)),[['University of Basel','since 2022'],['IIT Kharagpur','2017–2022'],['Research stays','2019–2022']]);
 for(const p of background)assert.ok(j.includes(p.line));
 // The six stays are the same ones the CV dates.
 assert.ok(j.includes(visited));
 assert.equal(stays.length,6);for(const [,place] of stays)assert.ok(visited.includes(place.split(', ')[0]),place);
});
test('what was taken down is gone from the page',()=>assert.doesNotMatch(html,/CasePath|Sciescape|Einstein|PromoPilot|MechanismFigures|All work/));
test('one scene or row for every work: with a film its poster and “Watch the experiment”, or “Play” where it has a game, without one its words and “Read the details”',()=>{
 for(const [list,kind,records] of [[research(),'scene',four.map(f=>byId[f.slug])],[publications(),'row',papers]]){
  const items=list.split(/(?=<li class="(?:scene|row))/).slice(1);assert.equal(items.length,records.length);
  for(const [i,w] of records.entries()){
   const f=films[w.id],control=f?`${verb(w.id)} the experiment`:'Read the details';
   assert.ok(items[i].startsWith(`<li class="${kind}${f?'':' bare'}" id="${w.id}">`),w.id);
   assert.equal(count(items[i],'<img'),f?1:0,w.id);if(f)assert.ok(items[i].includes(f.poster)&&items[i].includes(f.phonePoster),w.id);
   assert.ok(items[i].includes(`<a class="${f?'watch':'more'}" href="#read/${w.id}" data-work="${w.id}">${control}<span class="visually-hidden">: ${w.title}</span></a>`),w.id);
   assert.ok(texts().includes(`<article id="read/${w.id}"`),w.id);
  }
 }
 assert.ok(texts().startsWith('<noscript>')&&!texts().includes('<h1')&&!texts().includes('data-demo')&&!texts().includes('#work/'));
});
test('nothing imports or loads what hero/ holds, and nothing of the drawings on dots is left',()=>{
 const files=['index.html','404.html','site.css','package.json','scripts/build.mjs',...readdirSync(new URL('../modules/',import.meta.url)).map(f=>'modules/'+f)];
 for(const f of files)assert.doesNotMatch(readFileSync(new URL('../'+f,import.meta.url),'utf8'),/hero\/|night-sky|"ns-|\.ns-|\.ln\b|#f3eee4|canvas\/|(opening|sketch|story)\.mjs|data-sketch/,f);
});
const slugs=works.filter(w=>w.kind!=='system').map(w=>w.id);
// table/ delivers the films; the page stands without them until they are there.
test('table/: each film belongs to the opening or a work, with its files and steps in order',()=>{
 for(const [id,f] of Object.entries(films)){
  assert.ok(id==='opening'||slugs.includes(id),id);
  const named=[f.poster,f.phonePoster,...f.src?[f.src,f.phone]:f.steps.map(s=>s.picture)];
  for(const file of named)assert.ok(file?.startsWith('./table/')&&exists(file),id+' '+file);
  if(id!=='opening')assert.ok(f.steps.length>1&&f.steps.every((s,i)=>s.title.trim()&&s.line.trim()&&(!f.src||s.until>(f.steps[i-1]?.until||0))),id);
 }
 // The four current works all have theirs, and nothing the page asks for is larger than 5 MB.
 for(const {slug} of four)assert.ok(films[slug]?.steps.length>1,slug);
 const host=readFileSync(new URL('../modules/game.mjs',import.meta.url),'utf8'),asked=['table/play.mjs',...[html,JSON.stringify(films)].flatMap(s=>s.match(/table\/[\w/-]+\.\w+/g)),...host.match(/play\/[\w-]+\.(glb|webp)|portrait\.gray/g).map(f=>'table/'+f)];
 assert.ok(['table/majority.mp4','table/sparse-cache-1.webp','table/play/water.glb','table/portrait.gray'].every(f=>asked.includes(f)));
 for(const f of new Set(asked))assert.ok(statSync(new URL('../'+f,import.meta.url)).size<=5e6,f);
});
test('metadata: description, canonical, Open Graph and a Person with the profiles the site links to',()=>{
 assert.ok(html.includes(`<meta name="description" content="${description}">`));
 assert.ok(html.includes('<title>Navish Kumar · PhD researcher in machine learning</title>')&&headline==='Navish Kumar · PhD researcher in machine learning');
 assert.ok(description===`${aim} Navish Kumar, ${role}.`&&description.length<200);
 assert.ok(html.includes('<link rel="canonical" href="https://kumarnavish.github.io/">'));
 for(const p of ['og:title','og:description','og:url','og:type'])assert.ok(html.includes(`property="${p}"`),p);
 const person=JSON.parse(/<script type="application\/ld\+json">(.+?)<\/script>/.exec(html)[1]);
 assert.equal(person['@type'],'Person');assert.equal(person.affiliation.name,'University of Basel');assert.equal(person.alumniOf.name,'IIT Kharagpur');
 assert.deepEqual(person.knowsAbout,['Language models','Continual learning','Optimization','Spectral graph theory']);
 for(const url of person.sameAs)assert.ok(contact().includes(url),url);
});
test('Research: the four works, numbered, each its field, title, sentence, citation and control',()=>{
 const scenes=research().split('<div class="words">').slice(1);
 for(const [i,f] of four.entries())assert.equal(text(scenes[i].replace(/<span class="visually.+?<\/span>/,'')),`0${i+1}${f.field}${f.title}${f.sentence}${text(citation)}${films[f.slug]?`${verb(f.slug)} the experiment`:'Read the details'}`);
});
test('red is the pins: in the page’s own styles the numbers, the ticks, a touched control and a figure’s kept result',()=>{
 const css=readFileSync(new URL('../site.css',import.meta.url),'utf8');
 assert.deepEqual([...new Set(css.split('\n').filter(l=>/var\(--pin(-dark)?\)/.test(l)).map(l=>l.trim().split('{')[0]))],['.number','.watch:hover,.film:hover~.words .watch','.ticks .on','.steps li::before','.demo .pin','.demo .pin-line']);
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
test('every published address opens a film or a text, or lands on a place of home',()=>{
 const sections=new Set([...shown.matchAll(/<(?:section|footer|li)[^>]* id="([^"]+)"/g)].map(m=>m[1]));
 for(const address of published){
  const page=slugs.some(id=>'work/'+id===address);
  assert.ok(page!==moved.has(address),address);if(!page)assert.ok(sections.has(moved.get(address)),address);
 }
 assert.ok([...moved.keys()].every(x=>published.includes(x)));
 for(const [old,now] of [['timeline','research'],['work/tic-lm','research'],['work/casepath','applied'],['project/einstein','applied'],['project/sciescape','applied'],['about','background'],['work/safepin','safepin']])assert.equal(moved.get(old),now);
});
test('a paper’s text has one template: a way back to its row, its film’s first frame and steps where there is one, the blocks, at most one figure, its neighbours',()=>{
 for(const w of papers){
  const body=page(w);
  assert.equal(count(body,'<h1'),1,w.id);assert.ok(body.includes(`<h1 tabindex="-1">${w.title}</h1>`)&&body.includes(`<a href="#${w.id}">Back</a>`),w.id);
  assert.match(body,/In brief/);assert.doesNotMatch(body,/undefined|null|NaN/);
  for(const [,to] of body.matchAll(/href="#read\/([^"]+)"/g))assert.ok(slugs.includes(to),to);
  assert.equal(count(body,'data-demo='),w.figure?1:0);assert.equal(count(body,'<img'),films[w.id]?1:0,w.id);assert.equal(count(body,'<li><b>'),films[w.id]?.steps.length||0,w.id);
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
});
test('every link on home has a destination and nothing is undefined',()=>{
 const markup=home();
 for(const [,to] of markup.matchAll(/href="#read\/([^"]+)"/g))assert.ok(slugs.includes(to),to);
 for(const [,to] of markup.matchAll(/href="#([\w-]+)"/g))assert.ok((markup+contact()).includes(`id="${to}"`),to);
 assert.ok(!markup.includes('undefined'));
});
