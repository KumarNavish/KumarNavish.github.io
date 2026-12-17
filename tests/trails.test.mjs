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
