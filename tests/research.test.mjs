import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {home} from '../modules/render.mjs';
import {ids} from '../modules/fieldnotes.mjs';
import {byId} from '../modules/content.mjs';


import {examples,predict,masthead} from '../modules/fieldnotes.mjs';
test('an updated rule can keep every stored prediction and lose every unseen one',()=>{
  assert.deepEqual(examples.map(item=>predict(item,false)),['Circle','Square','Circle','Square']);
  assert.deepEqual(examples.map(item=>predict(item,true)),['Circle','Square','Square','Circle']);
  for(let i=0;i<4;i++){
   const x=examples[i];
   assert.equal(predict(x,false),x.shape);
   assert.equal(predict(x,true)===x.shape,i<2);
  }
  const chart=home().split('</figure>')[0];
  assert.equal(chart.split('class="guess right"').length,7);
  assert.equal(chart.split('class="guess wrong"').length,3);
  assert.match(chart,/aria-pressed="true">After update/);
  assert.match(chart,/Illustrative predictions/);
});
test('first screen goes directly to research',()=>{
 const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
 assert.ok(html.includes(masthead()));
 assert.ok(html.includes(home()));
 assert.doesNotMatch(html,/alpine|meadow|trails|hiker|trailhead|data-beat|agent story|overture|Try the experiment|Play story|safepin|promopilot|cl-plo/i);
 assert.ok(html.indexOf('data-study="replay"')<html.indexOf('data-study="forgetting"'));
 assert.equal(html.split('<h1>').length,2);
 assert.equal(html.split('>Read paper ').length,6);
 assert.match(html,/id="papers".*?Publications/s);
 assert(!readFileSync(new URL('../fieldnotes.css',import.meta.url),'utf8').includes('@font-face'));
});
test('all projects are addressable from desktop and mobile and have valid destinations',()=>{
 const markup=home();
 assert.equal(new Set(ids).size,8);
 for(const id of ids){
   for(const attribute of ['data-note', 'data-study','value'])assert.equal(markup.split(attribute+'="'+id+'"').length,2,attribute+' '+id);
   assert.ok(markup.includes('id="project/'+id+'"'));
   const body=markup.split('data-study="'+id+'"')[1].split('</article>')[0];
   assert.match(body,/<h2 tabindex="-1">.*?\?<\/h2>/);
   assert.match(body,/<div class="routes"><a href="(https:|#work|#project)/);
 }
 for(const [,key] of markup.matchAll(/href="#work\/([^"]+)"/g))assert.ok(byId[key],key);
 for(const [,key] of markup.matchAll(/href="#project\/([^"]+)"/g))assert.ok(ids.includes(key),key);
 assert(!markup.includes('undefined'));
});
test('the five research comparisons include two states and accessible explanations',()=>{
 for(const id of ids.slice(0,5)){
  const body=home().split('data-study="'+id+'"')[1].split('</article>')[0];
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
