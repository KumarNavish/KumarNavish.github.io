import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import {home,page,index,publications,research,systems,journey,heading} from '../modules/render.mjs';
import {masthead,contact,statement,role,first,onLine,places,path,smaller,institutions} from '../modules/fieldnotes.mjs';
import {four,status} from '../modules/four-works.mjs';
import {works,byRoute,byId,ordered,papers,built,me} from '../modules/content.mjs';
import {published} from './published.mjs';
import {description,html as written} from '../scripts/build.mjs';
const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
const count=(s,x)=>s.split(x).length-1;

const text=s=>{let p;do{p=s;s=s.replace(/<[^>]+>/g,'')}while(s!==p);return s.replace(/\s+/g,' ').trim()};
const exists=f=>existsSync(new URL('../'+f,import.meta.url));

test('the page is the build’s, in order: first screen, Research, Papers, Built, Path, Contact',()=>{
 assert.equal(html,written,'run npm run build');
 assert.ok(html.includes(home())&&html.includes(contact())&&!html.includes(masthead()));
 assert.equal(count(html,'<nav'),1);assert.equal(count(html,'<h1'),1);
 const order=['id="top"','id="research"','id="papers"','id="built"','id="path"','id="contact"'].map(s=>html.indexOf(s));
 assert.deepEqual(order,[...order].sort((a,b)=>a-b));assert.ok(order.every(i=>i>0));
 // Headings never skip a level.
 const levels=[...html.matchAll(/<h([1-6])\b/g)].map(m=>+m[1]);
 assert.ok(levels.every((l,i)=>!i?l===1:l<=levels[i-1]+1),levels.join(''));
 const ids=[...html.matchAll(/ id="([^"]+)"/g)].map(m=>m[1]);assert.equal(new Set(ids).size,ids.length);
 assert.ok(html.includes('<link rel="stylesheet" href="./site.css?v=18"><link rel="stylesheet" href="./hero/hero.css">'));
 assert.equal(html.includes('href="./hero/line.css"'),exists('hero/line.css'));
 assert.doesNotMatch(html,/data-hero|data-beat|worlds\.css|narrative\.css|vendor\/|studio|three\.(module|core)|data-demo|Interactive archive/);
 for(const link of ['mailto:navish.kumar@unibas.ch','https://github.com/KumarNavish','scholar.google.com','dmi.unibas.ch','href="#cv"'])assert.ok(contact().includes(link),link);
 // No citation counts.
 assert.doesNotMatch(html,/[Cc]ited by|h-index|i10/);
});
test('the first screen: the contract’s markup, who he is, and every name on the line in its order',()=>{
 const s=first();
 assert.ok(s.startsWith('<section id="top" class="ln" data-line aria-labelledby="who">'));
 const parts=['<div class="ln-plate" aria-hidden="true"><picture class="ln-hill">','<picture class="ln-still">','<header>','<div class="ln-words"><p class="ln-role">',`<h1 id="who">${statement}</h1>`,'<p class="ln-came">','<ol class="ln-works" aria-label="Work, in the order it was made">','<ol class="ln-places" aria-label="Places">'].map(x=>s.indexOf(x));
 assert.ok(parts.every((x,i)=>x>0&&(!i||x>parts[i-1])),parts.join());
 assert.ok(['hero/hill.webp','hero/hill-phone.webp'].every(f=>s.includes(f)&&exists(f)));
 assert.equal(role,'PhD researcher in machine learning, University of Basel');assert.ok(s.includes(`<p class="ln-role">${role}</p>`));
 assert.equal(statement,'I study how machines learn something new without losing what they already know.');
 assert.deepEqual([...s.matchAll(/<nav[\s\S]+?<\/nav>/g)].flatMap(([n])=>[...n.matchAll(/href="#(\w+)">(\w+)</g)].map(m=>m[1]+' '+m[2])),['research Research','papers Papers','built Built','path Path','contact Contact']);
 assert.equal(text(s.split('<p class="ln-came">')[1].split('</p>')[0]),'I work with Aurelien Lucchi on continual learning and optimization. I came to it from economics at IIT Kharagpur, by way of graph theory, streaming algorithms, recurrent networks and cargo bikes.');
 const works=[...s.split('class="ln-works"')[1].split('</ol>')[0].matchAll(/<li><a href="#([^"]+)" data-work="([^"]+)"><b>([^<]+)<\/b>(?:<small>([^<]+)<\/small>)?<\/a><\/li>/g)];
 assert.deepEqual(works.map(m=>[m[2],m[3],m[4]||'']),onLine);
 for(const m of works)assert.equal(byRoute[m[1]].id,m[2]);
 assert.deepEqual(onLine.map(x=>x[0]).sort(),[...four.map(f=>f.slug),...papers.map(w=>w.id),...built.map(w=>w.id)].sort());
 // A year on the line is its record's: 2022–23 stands for 2022–2023.
 for(const [id,,year] of onLine.filter(x=>x[2]))assert.equal(year.replace('2022–23','2022–2023'),byId[id].year,id);
 assert.deepEqual([...s.matchAll(/<li data-place="(\w+)"><b>([^<]+)<\/b><small>(\d{4})<\/small><\/li>/g)].map(m=>m.slice(1)),places);
 assert.deepEqual(places.map(p=>p[1]),['Kharagpur','Chennai','Bergen','Fukuoka','Zürich','Espoo','Copenhagen','Basel']);
});
test('the paragraph’s phrases lead somewhere and light only what is on the line',()=>{
 const on=new Set([...onLine,...places].map(x=>x[0])),links=[...first().matchAll(/href="#([^"]+)"(?: data-work="[^"]+")? data-light="([^"]+)">([^<]+)</g)];
 assert.equal(links.length,7);
 for(const [,to,ids,name] of links){
  assert.ok(byRoute[to]||home().includes(`id="${to}"`),to);
  for(const id of ids.split(' '))assert.ok(on.has(id),name+': '+id);
 }
 assert.equal(links[0][2],four.map(f=>f.slug).join(' '));
});
test('Built: four systems as rows, then three smaller things in words; Path: eight places, newest first',()=>{
 const b=systems();
 assert.deepEqual(built.map(w=>w.title),['Sciescape','CasePath','Einstein Lab','SafePin']);
 for(const w of built)assert.ok(b.includes(`>${w.title}</h3>`)&&b.includes(w.subtitle)&&b.includes(w.finding)&&w.links.every(([,u])=>b.includes(`href="${u}"`)),w.id);
 assert.deepEqual(smaller.map(x=>x[0]),['PromoPilot','CL-PLO','MechanismFigures']);
 for(const [name,url,code,line] of smaller)assert.ok(b.includes(`<a href="${url}">${name}</a><a href="${code}" aria-label="Code: ${name}">Code</a>`)&&b.includes(line));
 const j=journey();
 assert.deepEqual([...j.matchAll(/<li id="path-(\w+)">/g)].map(m=>m[1]),['basel','copenhagen','espoo','zurich','fukuoka','bergen','chennai','kharagpur']);
 assert.deepEqual(path.map(p=>p.id).sort(),places.map(p=>p[0]).sort());
 // The year on the line is the year a place began.
 for(const [id,,year] of places)assert.ok(path.find(p=>p.id===id).years.startsWith(year),id);
 assert.ok(j.includes('Co-authors at '+institutions.join(', ')+'.'));
});
test('one row for every work: its coil and title are one link, the picture is decoration beside its name',()=>{
 for(const [list,records] of [[research(),four.map(f=>byId[f.slug])],[publications(),papers],[systems(),built]]){
  const rows=list.split('<li class="row"').slice(1);assert.equal(rows.length,records.length);
  for(const [i,w] of records.entries())assert.ok(rows[i].startsWith(` id="${w.id}"><a class="open" href="#${w.routes[0]}" data-work="${w.id}"><span class="coil" aria-hidden="true"><img src="./hero/figures/print-${w.id}-day.webp" alt="" onerror="this.hidden=true" width="700" height="700"`)&&rows[i].includes(`><h3>${w.title}</h3></a>`),w.id);
 }
});
// hero/ delivers these; the page keeps their place until they are there.
for(const f of ['hero/line.mjs','hero/line.css','hero/figures/line.webp','hero/figures/line-phone.webp',...onLine.map(([id])=>`hero/figures/print-${id}-day.webp`)])
 test(`${f} is there`,()=>assert.ok(exists(f)));
test('metadata: description, canonical, Open Graph and a Person with the profiles the site links to',()=>{
 assert.ok(html.includes(`<meta name="description" content="${description}">`));
 assert.ok(description.startsWith('Navish Kumar is a PhD researcher in machine learning at the University of Basel.')&&description.length<200);
 assert.ok(html.includes('<link rel="canonical" href="https://kumarnavish.github.io/">'));
 for(const p of ['og:title','og:description','og:url','og:type'])assert.ok(html.includes(`property="${p}"`),p);
 const person=JSON.parse(/<script type="application\/ld\+json">(.+?)<\/script>/.exec(html)[1]);
 assert.equal(person['@type'],'Person');assert.equal(person.affiliation.name,'University of Basel');assert.equal(person.alumniOf.name,'IIT Kharagpur');
 for(const x of ['Continual learning','Optimization'])assert.ok(person.knowsAbout.includes(x));
 for(const url of person.sameAs)assert.ok(contact().includes(url),url);
});
const section=()=>html.split('<section id="research"')[1].split('</section>')[0];
test('Research: a label, one line, the status, then the four works, each its title and one sentence',()=>{
 assert.equal(heading,'Four ways a machine loses what it knew, and what it takes to keep it.');
 assert.ok(section().includes(`<h2 id="research-title">${heading}</h2>`));
 const items=section().split('<ol class="coils">')[1].split('</ol>')[0].split('</li>').slice(0,-1);
 assert.equal(items.length,4);
 for(const [i,item] of items.entries()){assert.equal(count(item,'<a '),1);assert.equal(text(item.slice(item.indexOf('<span'))),`${four[i].title} ${four[i].sentence}`);}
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
 // One link reaches the rest.
 assert.equal(count(home(),'<a href="#timeline">All work, by year</a>'),1);
 assert.equal(papers.length,works.filter(w=>w.kind==='paper').length);
 assert.equal(count(list,`<span class="me">${me}</span>`),papers.length);
 for(const w of papers){
  assert.ok(list.includes(`href="#${w.routes[0]}" data-work="${w.id}" aria-label="Explained: ${w.title}">Explained</a>`));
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
  assert.equal(count(body,`print-${w.id}-day.webp`),w.kind==='note'?0:1,route);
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
 const markup=home();
 for(const [,to] of markup.matchAll(/href="#((?:work|project)\/[^"]+)"/g))assert.ok(byRoute[to],to);
 for(const [,to] of markup.matchAll(/href="#([\w-]+)"/g))assert.ok(to==='timeline'||(markup+contact()).includes(`id="${to}"`),to);
 assert.ok(!markup.includes('undefined'));
});
