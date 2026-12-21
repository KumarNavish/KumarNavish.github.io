import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import run from './exposures.mjs'
import {scene,stops as holds,wrong,torn,recovered,count} from './recollection.mjs'

const bytes=path=>readFileSync(new URL(path,import.meta.url))
const size=run.width*run.height
const answers=bytes('answers.bin')
const labels=answers.subarray(0,3*run.count)
const opening=bytes('exposure.bin')
function plane(n){
  const i=labels.length+(n-1)*size
  return n?answers.subarray(i,i+size):opening
}
function mse(a,b){
  assert.equal(a.length,size)
  assert.equal(b.length,size)
  return a.reduce((sum,p,i)=>sum+(p-b[i])**2,0)/size/255**2
}
test('shipped planes hold one distinct answer per stop and exactly one label per five pixels',()=>{
  assert.equal(answers.length,labels.length+(count-1)*size)
  assert.equal(run.count*5,size)
  const exact=plane(torn), seen=new Set()
  for(let i=0;i<labels.length;i+=3){
    const x=labels[i],y=labels[i+1],k=y*run.width+x
    assert.ok(x<run.width&&y<run.height)
    seen.add(k)
    assert.equal(Number(exact[k]>=128),labels[i+2])
  }
  assert.equal(seen.size,run.count)
  assert.equal(new Set(run.distances.map((_,i)=>plane(torn+i).toString('base64'))).size,run.distances.length)
})
test('the wrong answer shows him, exact practice breaks her image, nearby practice recovers it',()=>{
  const her=bytes('train/first.gray'),him=bytes('train/second.gray')
  const lost=plane(wrong),exact=plane(torn),near=plane(torn+recovered)
  assert.ok(mse(opening,her)<.025)
  assert.ok(mse(lost,him)<.2*mse(lost,her))
  assert.ok(mse(lost,plane(wrong-1))<.005)
  assert.ok(mse(near,her)<.7*mse(exact,her))
  assert.ok(mse(near,her)<.6*mse(near,him))
  assert.ok(mse(near,her)<.7*mse(plane(count-1),her))
  const [kept,whole]=run.errors[0]
  assert.ok(kept<.001&&whole>.9&&run.errors[recovered][1]<whole/6)
})
test('holds select unblended training frames, reversible through every interval and slider step',()=>{
  const frames=[0,0,wrong-1,wrong,0,torn,torn+recovered,torn+recovered]
  holds.forEach((t,i)=>{
    const s=scene(t)
    assert.deepEqual([s.i,s.a,s.f,s.opacity,s.pins],[i,frames[i],0,1,+(i===4||i===5)])
  })
  run.distances.forEach((_,i)=>assert.equal(scene(holds[7],i).a,torn+i))
  for(let k=0;k<=3200;k++){
    const s=scene(k/100)
    assert.ok(s.a>=0&&s.b<count&&s.f>=0&&s.f<1)
    if(k%100===0)assert.deepEqual(s,scene(32-(3200-k)/100))
  }
})
