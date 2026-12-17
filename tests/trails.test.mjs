import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {compare} from '../modules/trails.mjs';
import {home} from '../modules/render.mjs';
import {ids} from '../modules/fieldnotes.mjs';
import {byId} from '../modules/content.mjs';

test('all climbing costs preserve both familiar estimates and isolate the steeper trail',()=>{
  for(let i=0;i<=20;i++){
    const result=compare(i);
    assert.deepEqual(result.map(x=>x.original),[30,60,50]);
    assert.deepEqual(result.map(x=>x.updated),[30,60,30+2*i]);
  }
  for(const n of [-1,21,NaN,Infinity,undefined,null,'2'])assert.throws(()=>compare(n),RangeError);
});
test('each project has a unique route, comparison and inspectable destination',()=>{
  const markup=home();
  assert.equal(new Set(ids).size,8);
  for(const id of ids){
    assert.equal(markup.split('data-note="'+id+'"').length,2);
    assert.equal(markup.split('id="project/'+id+'"').length,2);
    const body=markup.split('data-study="'+id+'"')[1].split('</article>')[0];
    assert.equal(body.split('aria-pressed=').length,3);
    assert.match(body,/<span hidden>[^<]+<\/span>/);
    assert.match(body,/<div class="routes"><a href="(https:|#work)/);
  }
  for(const [,key] of markup.matchAll(/href="#work\/([^"]+)"/g))assert.ok(byId[key],key);
  assert.equal(markup.split('>Read paper ').length,6);
  assert(!markup.includes('undefined'));
});
test('published HTML contains the complete reading view and local art',()=>{
  const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
  assert.ok(html.includes(home()));
  assert.equal(html.split('data-beat="').length,5);
  for(const [,file] of html.matchAll(/(?:src|href)="\.\/(assets\/[^"]+)"/g)){
    assert.ok(readFileSync(new URL('../'+file,import.meta.url)).length>0);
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
test('each current project has its own illustration and a legible comparison',()=>{
 for(const id of ids){
   const scene=home().split('data-study="'+id+'"')[1].split('</article>')[0].split('class="scene"')[1];
   assert(scene.includes('<svg viewBox="0 0 350 126"'));
   assert(scene.includes('aria-live="polite"'));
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

import {audit, positions} from '../modules/trails.mjs';
test('the two agents agree on the first walks and only the pass detects a changed rule',()=>{
 for(let cost=0;cost<=20;cost++){
  const flat=audit(cost,'meadow'),steep=audit(cost,'pass');
  assert.equal(flat.gap,0);
  assert.equal(flat.updated,45);
  assert.equal(steep.gap,2*cost-20);
  for(const t of [steep,flat]){
   assert(t.rows.slice(0,2).every(v=>v.original===v.updated));
   for(let i=0;i<=100;i++){
    const {elapsed,walker,prediction}=positions(t,i/100);
    assert(walker<=1&&prediction<=1&&walker>=0&&prediction>=0);
    assert(Math.abs(walker*t.original-elapsed)<1e-9);
    assert(Math.abs(prediction*t.updated-elapsed)<1e-9);
    if(i===100)assert.equal(Math.max(walker,prediction),1);
   }
  }
 }
 assert.throws(()=>audit(10,'unknown'),RangeError);
});
test('scrubbing the pass reveals sixteen minutes of unaccounted climbing',()=>{
 const pass=audit(2);
 assert.deepEqual(positions(pass,-1),{elapsed:0,walker:0,prediction:0});
 assert.deepEqual(positions(pass,1),{elapsed:34,walker:.68,prediction:1});
 assert.equal(pass.original-pass.first,16);
 assert.deepEqual(positions(audit(10),1),{elapsed:50,walker:1,prediction:1});
});
test('the reader uses system type and the clock and model have independent controls',()=>{
 const markup=home();
 assert.equal(markup.split('class="trace"').length,5);
 assert.equal(markup.split('data-route=').length,3);
 assert.match(markup,/data-clock aria-label/);
 assert.match(markup,/output for="change"/);
 assert(!readFileSync(new URL('../fieldnotes.css',import.meta.url),'utf8').includes('@font-face'));
});
