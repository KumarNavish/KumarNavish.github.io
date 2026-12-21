import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {home} from '../modules/render.mjs';
import {ids} from '../modules/fieldnotes.mjs';
import {byId} from '../modules/content.mjs';


import {examples,predict,masthead,about,beats,statement,opening,research,project,projectPage} from '../modules/fieldnotes.mjs';
import {chapters,chapter,embargo} from '../modules/chapters.mjs';
const page=id=>projectPage(project(id));
test('an updated rule can keep every stored prediction and lose every unseen one',()=>{
  assert.deepEqual(examples.map(item=>predict(item,false)),['Circle','Square','Circle','Square']);
  assert.deepEqual(examples.map(item=>predict(item,true)),['Circle','Square','Square','Circle']);
  for(let i=0;i<4;i++){
   const x=examples[i];
   assert.equal(predict(x,false),x.shape);
   assert.equal(predict(x,true)===x.shape,i<2);
  }
  const chart=page('replay').split('</figure>')[0];
  assert.equal(chart.split('class="guess right"').length,7);
  assert.equal(chart.split('class="guess wrong"').length,3);
  assert.match(chart,/aria-pressed="true">After update/);
  assert.match(chart,/Illustrative predictions/);
});
test('the page opens with the night sky exactly as hero/README.md writes it, then research, papers and contact',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 const readme=readFileSync(new URL('../hero/README.md',import.meta.url),'utf8');
 // The contract's markup, compared tag by tag and word by word, whitespace aside.
 const squash=s=>s.replace(/>\s+</g,'><').replace(/\s+/g,' ').trim();
 const contract=/```html\n([\s\S]+?)```/.exec(readme)[1];
 assert.equal(squash(opening()),squash(contract));
 assert.ok(html.includes(opening()));
 assert.ok(html.includes(home()));
 assert.ok(html.includes(about()));
 assert.deepEqual([...opening().matchAll(/<p data-beat>([^<]+)<\/p>/g)].map(m=>m[1]),beats);
 assert.equal(beats.length,7);
 assert.equal(beats.at(-1),'Which three would you keep?');
 assert.match(html,new RegExp(`<h1 id="opening-title">${statement}</h1>`));
 // One name and one navigation on the home page: the masthead belongs to the other routes.
 assert.ok(!html.includes(masthead()));
 assert.equal(html.split('<nav').length,2);
 assert.equal(html.split('<h1').length,2);
 assert.match(html,/<link rel="stylesheet" href="\.\/site\.css\?v=12"><link rel="stylesheet" href="\.\/hero\/hero\.css"><\/head>/);
 assert.doesNotMatch(html,/alpine|meadow|trails|hiker|trailhead|agent story|overture|Try the experiment|Play story|safepin|promopilot|cl-plo/i);
 assert.doesNotMatch(html,/chapters\/|kit\.css|pulp|studio|data-chapter|modulepreload|worlds\.css|narrative\.css/);
 assert.match(html,new RegExp(`<meta name="description" content="Navish Kumar studies how machines learn something new without losing what they already know\.`));
 assert.ok(html.indexOf('id="opening"')<html.indexOf('id="research"'));
 assert.ok(html.indexOf('id="research"')<html.indexOf('id="earlier"'));
 assert.ok(html.indexOf('id="earlier"')<html.indexOf('id="papers"'));
 assert.ok(html.indexOf('id="papers"')<html.indexOf('id="about"'));
 assert.equal(html.split('class="more"').length,6);
 assert.equal(html.split('>explained</a>').length,6);
 assert.ok(html.indexOf('Square-Root Natural-Gradient')<html.indexOf('Normalized Laplacians'));
 assert.match(html,/id="papers-title" class="label">Papers</);
 assert.doesNotMatch(html,/Publications|Interactive explanation/);
 assert.match(html,/>Interactive archive /);
 for(const link of ['mailto:navish.kumar@unibas.ch','https://github.com/KumarNavish','scholar.google.com','dmi.unibas.ch'])assert.ok(html.includes(link),link);
 for(const old of ['class="desk"','data-note=','<select','class="switch"','<figure'])assert.ok(!html.includes(old),old);
});
test('the four current questions are plain lines under Research, the review line said once, and nothing is pending',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 assert.deepEqual(chapters.map(c=>c.slug),['silent-memory','signed-drift','sparse-cache','majority']);
 assert.deepEqual(chapters.map(c=>c.question),[
  'Why does a remembered example stop teaching?',
  'When does new data move an old class the wrong way?',
  'How much of a distribution does one number remember?',
  'Is a majority better than its voters?'
 ]);
 assert.ok(chapters.every(c=>c.published===false));
 assert.equal(chapter('majority').question,'Is a majority better than its voters?');
 assert.equal(chapter('nothing'),undefined);
 const section=html.split('<section id="research"')[1].split('</section>')[0];
 assert.match(section,/<h2 id="research-title" class="label">Current questions<\/h2>/);
 assert.deepEqual([...section.matchAll(/<li>([^<]+)<\/li>/g)].map(m=>m[1]),chapters.map(c=>c.question));
 assert.doesNotMatch(section,/<a |<button|In preparation|Coming soon/i);
 assert.equal(html.split(embargo).length,2);
 assert.ok(section.includes(embargo));
 assert.match(html,/<h2 id="earlier-title" class="label">Earlier questions<\/h2>/);
 assert.equal((research().match(/href="#project\//g)||[]).length,8);
});
test('the page uses its own two faces and ink on paper, with no neutral greys',()=>{
 const css=readFileSync(new URL('../site.css',import.meta.url),'utf8');
 for(const [,file] of css.matchAll(/url\(\.\/(assets\/[^)]+\.woff)\)/g))assert.ok(readFileSync(new URL('../'+file,import.meta.url)).length>1000,file);
 assert.match(css,/font-family:Fraunces/);
 assert.match(css,/font-family:'DM Sans'/);
 for(const [hex] of css.matchAll(/#[0-9a-f]{3,8}\b/gi)){
  const h=hex.slice(1),rgb=h.length<6?[...h.slice(0,3)].map(c=>c+c):[h.slice(0,2),h.slice(2,4),h.slice(4,6)];
  assert.ok(new Set(rgb).size>1,'neutral grey '+hex);
 }
});
test('each research question opens its own page, and every link has a destination',()=>{
 const markup=home();
 assert.equal(new Set(ids).size,8);
 assert.deepEqual([...markup.matchAll(/href="#project\/([^"]+)"/g)].map(m=>m[1]),ids);
 for(const id of ids){
   const body=page(id);
   assert.match(body,/<h1 tabindex="-1">[^<]*\?<\/h1>/);
   assert.match(body,/data-back/);
   assert.match(body,/<p class="routes"><a href="(https:|#work|#project)/);
   for(const [,key] of body.matchAll(/href="#work\/([^"]+)"/g))assert.ok(byId[key],key);
   for(const [,key] of body.matchAll(/href="#project\/([^"]+)"/g))assert.ok(ids.includes(key),key);
   assert(!body.includes('undefined'));
 }
 for(const [,key] of markup.matchAll(/href="#work\/([^"]+)"/g))assert.ok(byId[key],key);
 assert(!markup.includes('undefined'));
});
test('the five research comparisons include two states and accessible explanations',()=>{
 for(const id of ids.slice(0,5)){
  const body=page(id);
  assert.equal(body.split('aria-pressed="true"').length,2);
  assert.equal(body.split('aria-pressed="false"').length,2);
  assert.match(body,/aria-live="polite"/);
  assert.match(body,/<figcaption>.+?<\/figcaption>/);
 }
});
import {archive, detail} from '../modules/render.mjs';
import {works} from '../modules/content.mjs';
test('each archived essay has a question, a worked example, an evidence section and a return path',()=>{
 const volume=archive();
 for(const w of works){
   assert.ok(volume.includes('data-work="'+w.id+'"'));
   const html=detail(w);
   assert.match(html,/<h1 tabindex="-1">[^<]+<\/h1>/);
   assert.match(html,/class="lead">[^<]+<\/p>/);
   assert.match(html,/id="demo-root"/);
   assert.match(html,/Evidence and limits/);
   assert.match(html,/data-back/);
   assert(!html.includes('undefined'));
 }
});
import {diagram} from '../modules/narrative/diagrams.mjs';
import {evaluateNarrative} from '../modules/narrative/model.mjs';
test('all nine GPU-free diagrams follow the guide without invalid SVG values',()=>{
 for(const {mechanism} of works.filter(w=>w.mechanism!=='case')){
   const states=new Set();
   for(let i=0;i<=50;i++){
     const graphic=diagram(evaluateNarrative(mechanism,i/50));
     assert(!/NaN|Infinity|undefined|null/.test(graphic),mechanism+' '+i);
     states.add(graphic);
   }
   assert(states.size>1,mechanism);
 }
});
