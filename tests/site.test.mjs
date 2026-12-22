import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {home,page,publications,research,systems,origins,heading} from '../modules/render.mjs';
import {masthead,contact,statement,role,first,onLine,places,background,stays,institutions} from '../modules/fieldnotes.mjs';
import {four,status} from '../modules/four-works.mjs';
import {works,byId,moved,papers,applied,me} from '../modules/content.mjs';
import {published} from './published.mjs';
import {description,html as written} from '../scripts/build.mjs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const count=(s,x)=>s.split(x).length-1;

const text=s=>{let p;do{p=s;s=s.replace(/<[^>]+>/g,'')}while(s!==p);return s.replace(/\s+/g,' ').trim()};
const exists=f=>existsSync(new URL('../'+f,import.meta.url));

test('the page is the build’s, in order: first screen, Research, Papers, Applied, Background, Contact',()=>{
 assert.equal(html,written,'run npm run build');
 assert.ok(html.includes(home())&&html.includes(contact())&&!html.includes(masthead()));
 assert.equal(count(html,'<nav'),1);assert.equal(count(html,'<h1'),1);
 const order=['id="top"','id="research"','id="papers"','id="applied"','id="background"','id="contact"'].map(s=>html.indexOf(s));
 assert.deepEqual(order,[...order].sort((a,b)=>a-b));assert.ok(order.every(i=>i>0));
 // Headings never skip a level.
 const levels=[...html.matchAll(/<h([1-6])\b/g)].map(m=>+m[1]);
 assert.ok(levels.every((l,i)=>!i?l===1:l<=levels[i-1]+1),levels.join(''));
 const ids=[...html.matchAll(/ id="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length);
 assert.ok(html.includes('<link rel="stylesheet" href="./site.css?v=19"><link rel="stylesheet" href="./hero/hero.css"><link rel="stylesheet" href="./hero/line.css">'));
 assert.doesNotMatch(html,/data-hero|data-beat|worlds\.css|narrative\.css|vendor\/|studio|three\.(module|core)|data-demo|Interactive archive/);
 for(const link of ['mailto:navish.kumar@unibas.ch','https://github.com/KumarNavish','scholar.google.com','dmi.unibas.ch','href="#cv"'])assert.ok(contact().includes(link),link);
 // No citation counts.
 assert.doesNotMatch(html,/[Cc]ited by|h-index|i10/);
});
test('the first screen: the contract’s markup, who he is, and every name on the line in its order',()=>{
 const s=first();
 assert.ok(s.startsWith('<section id="top" class="ln" data-line aria-labelledby="who">'));
 const parts=['<div class="ln-plate" aria-hidden="true"><picture>','<header>','<div class="ln-words"><p class="ln-role">',`<h1 id="who">${statement}</h1>`,'<p class="ln-came">','<ol class="ln-works" aria-label="Work, in the order it was made">','<ol class="ln-places" aria-label="Places">'].map(x=>s.indexOf(x));
 assert.ok(parts.every((x,i)=>x>0&&(!i||x>parts[i-1])),parts.join());
 for(const f of ['desk','wide','phone'])assert.ok(s.includes(`./hero/line-${f}.webp`)&&exists(`hero/line-${f}.webp`),f);
 assert.equal(role,'PhD researcher in machine learning, University of Basel');assert.ok(s.includes(`<p class="ln-role">${role}</p>`));
 assert.equal(statement,'I study how machines learn something new without losing what they already know.');
 assert.deepEqual([...s.matchAll(/<nav[\s\S]+?<\/nav>/g)].flatMap(([n])=>[...n.matchAll(/href="#(\w+)">(\w+)</g)].map(m=>m[1]+' '+m[2])),['research Research','papers Papers','applied Applied','background Background','contact Contact']);
 assert.equal(text(s.split('<p class="ln-came">')[1].split('</p>')[0]),'I work with Aurelien Lucchi on language models, continual learning and optimization. Before Basel I studied economics at IIT Kharagpur, and worked on graphs, online conversations and cargo bikes.');
 const works=[...s.split('class="ln-works"')[1].split('</ol>')[0].matchAll(/<li><a href="#work\/([^"]+)" data-work="([^"]+)"><b>([^<]+)<\/b>(?:<small>([^<]+)<\/small>)?<\/a><\/li>/g)];
 assert.deepEqual(works.map(m=>[m[2],m[3],m[4]||'']),onLine);
 for(const m of works)assert.equal(m[1],m[2]);
 assert.deepEqual(onLine.map(x=>x[0]),['interaction-dynamics','spectral-bounds','gain-graphs','urban-microregions','natural-gradient','safepin','cl-plo','silent-memory','signed-drift','sparse-cache','majority']);
 assert.equal(onLine.length,works.length);
 // Under a paper stands its record's year (2022–23 for 2022–2023), under a current work its field.
 for(const [id,,small] of onLine)assert.equal(small.replace('2022–23','2022–2023'),byId[id].work?.field??(byId[id].kind==='paper'?byId[id].year:''),id);
 assert.deepEqual([...s.matchAll(/<li data-place="(\w+)"><b>([^<]+)<\/b><small>([^<]+)<\/small><\/li>/g)].map(m=>m.slice(1)),places);
 assert.deepEqual(places,[['kharagpur','IIT Kharagpur','2017'],['basel','Basel','since 2022']]);
});
test('the paragraph’s phrases lead somewhere and light only what is on the line',()=>{
 const on=new Set([...onLine,...places].map(x=>x[0])),links=[...first().matchAll(/href="#([^"]+)"(?: data-work="[^"]+")? data-light="([^"]+)">([^<]+)</g)];
 assert.deepEqual(links.map(m=>m.slice(1)),[
  ['research','sparse-cache majority','language models'],['research','silent-memory signed-drift','continual learning'],['work/natural-gradient','natural-gradient','optimization'],
  ['background','kharagpur','economics at IIT Kharagpur'],['work/spectral-bounds','spectral-bounds gain-graphs','graphs'],['work/interaction-dynamics','interaction-dynamics','online conversations'],['work/urban-microregions','urban-microregions','cargo bikes']]);
 for(const [,to,ids,name] of links){
  assert.ok(byId[to.replace('work/','')]||home().includes(`id="${to}"`),to);
  for(const id of ids.split(' '))assert.ok(on.has(id),name+': '+id);
 }
});
test('Applied: two systems as rows; Background: two places, then the research stays and the co-authors',()=>{
 const b=systems(),j=origins();
 assert.deepEqual(applied.map(w=>w.title),['SafePin','CL-PLO']);
 for(const w of applied)assert.ok(b.includes(`>${w.title}</h3>`)&&b.includes(w.subtitle)&&b.includes(w.finding)&&w.links.every(([,u])=>b.includes(`href="${u}"`)),w.id);
 assert.deepEqual([...j.matchAll(/<h3>([^<]+)<\/h3><p class="meta">([^<]+)</g)].map(m=>m.slice(1)),[['University of Basel','since 2022'],['IIT Kharagpur','2017–2022']]);
 for(const p of background)assert.ok(j.includes(p.line));
 // The six stays are the same ones the CV dates.
 const line=j.split('Research stays with ')[1].split('</p>')[0];
 assert.equal(stays.length,6);for(const [,place] of stays)assert.ok(line.includes(place.split(', ')[0]),place);
 assert.ok(j.includes('Co-authors at '+institutions.join(', ')+'.'));
});
test('what was taken down is gone from the page',()=>assert.doesNotMatch(html,/CasePath|Sciescape|Einstein|PromoPilot|MechanismFigures|All work/));
test('one row for every work: its coil and title are one link, the picture is decoration beside its name',()=>{
 for(const [list,records] of [[research(),four.map(f=>byId[f.slug])],[publications(),papers],[systems(),applied]]){
  const rows=list.split('<li class="row"').slice(1);assert.equal(rows.length,records.length);
  for(const [i,w] of records.entries())assert.ok(rows[i].startsWith(` id="${w.id}">${w.work?`<p class="field">${w.work.field}</p>`:''}<a class="open" href="#work/${w.id}" data-work="${w.id}"><span class="coil" aria-hidden="true"><img src="./hero/figures/print-${w.id}-day.webp" alt="" onerror="this.hidden=true" width="700" height="700"`)&&rows[i].includes(`><h3>${w.title}</h3></a>`),w.id);
 }
});
// hero/ delivers these; the page keeps their place until they are there.
for(const f of ['hero/line.mjs','hero/line.css',...onLine.map(([id])=>`hero/figures/print-${id}-day.webp`)])
 test(`${f} is there`,()=>assert.ok(exists(f)));
test('metadata: description, canonical, Open Graph and a Person with the profiles the site links to',()=>{
 assert.ok(html.includes(`<meta name="description" content="${description}">`));
 assert.ok(description.startsWith('Navish Kumar is a PhD researcher in machine learning at the University of Basel.')&&description.length<200);
 assert.ok(html.includes('<link rel="canonical" href="https://kumarnavish.github.io/">'));
 for(const p of ['og:title','og:description','og:url','og:type'])assert.ok(html.includes(`property="${p}"`),p);
 const person=JSON.parse(/<script type="application\/ld\+json">(.+?)<\/script>/.exec(html)[1]);
 assert.equal(person['@type'],'Person');assert.equal(person.affiliation.name,'University of Basel');assert.equal(person.alumniOf.name,'IIT Kharagpur');
 assert.deepEqual(person.knowsAbout,['Language models','Continual learning','Optimization','Spectral graph theory']);
 for(const url of person.sameAs)assert.ok(contact().includes(url),url);
});
const section=()=>html.split('<section id="research"')[1].split('</section>')[0];
test('Research: a label, one line, the status, then the four works, each its field, title and sentence',()=>{
 assert.equal(heading,'Four projects on how models learn, forget and agree.');
 assert.ok(section().includes(`<h2 id="research-title">${heading}</h2>`));
 const items=section().split('<ol class="coils">')[1].split('</ol>')[0].split('</li>').slice(0,-1);
 assert.equal(items.length,4);
 for(const [i,item] of items.entries()){assert.equal(count(item,'<a '),1);assert.equal(text(item.slice(item.indexOf('<p class="field"'))),`${four[i].field}${four[i].title} ${four[i].sentence}`);}
 for(const f of four)assert.ok(exists(`hero/figures/print-${f.slug}.webp`));
 // Nothing else.
 const [before,after]=[section().slice(section().indexOf('>')+1).split('<ol class="coils">')[0],section().split('</ol>')[1]];
 assert.deepEqual([...(before+after).matchAll(/(?:^|>)([^<>]+)/g)].map(m=>m[1].trim()).filter(Boolean),['Current research',heading,status]);
 assert.doesNotMatch(section(),/<figure|<details/);
});
test('vermilion means kept: in the page’s own styles only a paper figure’s kept summary uses it',()=>{
 const css=readFileSync(new URL('../site.css',import.meta.url),'utf8');
 assert.deepEqual(css.split('\n').filter(l=>l.includes('var(--pin)')).map(l=>l.split('{')[0]),['.demo .pin','.demo .pin-line']);
});
test('Papers: every paper once, newest first: authors, his name marked, venue and year, one-sentence finding, links',()=>{
 const list=publications();
 assert.deepEqual([...list.matchAll(/<h3>([^<]+)</g)].map(m=>m[1]),papers.map(w=>w.title));
 assert.deepEqual(papers.map(w=>w.sort),[2025,2023,2022,2021,2020]);
 assert.ok(!list.includes('co-authors'));
 assert.equal(papers.length,works.filter(w=>w.kind==='paper').length);
 assert.equal(count(list,`<span class="me">${me}</span>`),papers.length);
 for(const w of papers){
  assert.ok(list.includes(`href="#work/${w.id}" data-work="${w.id}" aria-label="Explained: ${w.title}">Explained</a>`));
  assert.ok(w.links.every(([,u])=>/^https:\/\//.test(u)&&list.includes(`href="${u}"`)));
  assert.equal(count(home(),`<p class="finding">${w.finding}</p>`),1);assert.equal(count(home(),`>${w.title}</h3>`),1);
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
test('every published address opens a page or lands on a section of home',()=>{
 const sections=new Set([...html.matchAll(/<(?:section|footer)[^>]* id="([^"]+)"/g)].map(m=>m[1]));
 for(const address of published){
  const page=works.some(w=>'work/'+w.id===address);
  assert.ok(page!==moved.has(address),address);if(!page)assert.ok(sections.has(moved.get(address)),address);
 }
 assert.ok([...moved.keys()].every(x=>published.includes(x)));
 for(const [old,now] of [['timeline','research'],['work/tic-lm','research'],['work/casepath','applied'],['project/einstein','applied'],['project/sciescape','applied'],['about','background']])assert.equal(moved.get(old),now);
});
test('a paper or a system has one page on one template, with a back link and its neighbours',()=>{
 for(const w of [...papers,...applied]){
  const body=page(w);
  assert.equal(count(body,'<h1'),1,w.id);
  assert.ok(body.includes(`<h1 tabindex="-1">${w.title}</h1>`),w.id);
  assert.ok(body.includes(w.kind==='paper'?'<a href="#papers" data-back>Papers</a>':'<a href="#applied" data-back>Applied</a>'));assert.match(body,/In brief/);
  assert.doesNotMatch(body,/undefined|null|NaN/);
  for(const [,to] of body.matchAll(/href="#work\/([^"]+)"/g))assert.ok(byId[to],to);
  assert.equal(count(body,'data-demo='),w.figure?1:0);
  assert.equal(count(body,`print-${w.id}-day.webp`),1,w.id);
 }
 assert.deepEqual(works.filter(w=>w.figure).map(w=>w.figure).sort(),['gain','natural','signed']);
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
 const markup=home();
 for(const [,to] of markup.matchAll(/href="#work\/([^"]+)"/g))assert.ok(byId[to],to);
 for(const [,to] of markup.matchAll(/href="#([\w-]+)"/g))assert.ok((markup+contact()).includes(`id="${to}"`),to);
 assert.ok(!markup.includes('undefined'));
});
