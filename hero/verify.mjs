import test from 'node:test'
import assert from 'node:assert/strict'
import {solve,relax} from './model.mjs'
import {thread,stars,original,mesh,pen,rest,stops,end,portraits} from './score.mjs'
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const q=[{t:0,x:0,y:0},{t:1,x:1,y:1},{t:2,x:2,y:0}]
test('natural cubic limit and analytic half-interval under tension',()=>{
  for(const k of [0,1e-6,.3,1,2,10,100,1100]){
    const at=solve(q,k*k,1)
    const expected=k<1e-4 ? .6875 :
      .5+(.5-.5/Math.cosh(k*.5))/(k/Math.tanh(k)-1)
    assert.ok(Math.abs(at(.5).y-expected)<1e-8)
    assert.ok(Math.abs(at(1.5).y-expected)<1e-8)
  }
})
test('release is continuous and converges to a straight line',()=>{
  const active=[q[0],q[2]],release=[{pin:q[1],time:0}]
  const sample=t=>relax(active,release,t)(1).y
  assert.ok(Math.abs(sample(0)-1)<1e-10)
  assert.ok(sample(.1)>sample(.9))
  assert.equal(sample(2),0)
})
test('critically damped travel is independent of refresh rate',async()=>{
  const {damped}=await import('./model.mjs')
  const target=858
  for(const hz of [24,60,120]){
    let s={position:664,velocity:0}
    for(let i=1;i<=hz;i++){
      const q=damped(s.position,s.velocity,target,1/hz)
      assert.ok(q.position>=s.position&&q.position<=target)
      assert.ok(Math.abs(q.position-damped(664,0,target,i/hz).position)<1e-8)
      s=q
    }
    assert.ok(Math.abs(s.position-target)<1e-8)
  }
})

test('one ordered score, one complete walk and twelve review frames',()=>{
  assert.equal(rest,0)
  assert.equal(stops.length,8)
  assert.equal(stops.at(-1),end)
  assert.equal(portraits.length,12)
  assert.ok(stops.every((s,i)=>s>(stops[i-1]??rest)&&portraits.includes(s)))
  assert.ok(mesh.every((p,i)=>!i||p.t>mesh[i-1].t))
  assert.equal(pen(stops[0]),0)
  assert.equal(pen(stops[1]),mesh.at(-1).t)
  assert.equal(stars.length,56)
})
test('every unreleased constraint survives every rendered frame including free ends',()=>{
  for(let i=18*24;i<=25*24;i++){
    const time=i/24
    const at=thread(time)
    for(const p of mesh){
      if(p.out>=time)assert.ok(dist(p,at(p.t))<1e-7)
    }
  }
  assert.deepEqual(mesh.filter(p=>!Number.isFinite(p.out)),original)
})
test('relaxation is continuous at every release and independent of scrubbing order',()=>{
  for(const time of new Set(mesh.map(p=>p.out))){
    if(!Number.isFinite(time))continue
    const after=thread(time+1e-6)
    const before=thread(time-1e-6)
    for(const p of stars)assert.ok(dist(after(p.t),before(p.t))<.01)
    assert.deepEqual(after(3500),thread(time+1e-6)(3500))
  }
})
test('held line is the three-point minimum, with no hidden stag constraints',()=>{
  const at=solve(original,1,14)
  for(const t of [24.91,25,26.5,28,31.5]){
    const g=thread(t)
    for(const p of mesh)assert.ok(dist(g(p.t),at(p.t))<1e-7)
  }
})
test('every admissible three-star choice interpolates exactly, in any handle order',()=>{
  let n=0
  for(let i=0;i<stars.length;i++)for(let j=i+1;j<stars.length;j++)for(let k=j+1;k<stars.length;k++){
    const q=[stars[k],stars[i],stars[j]]
    const g=thread(31,q)
    for(const p of q)assert.ok(dist(g(p.t),p)<1e-7)
    n++
  }
  assert.equal(n,27720)
})

import {memoryAt,memoryStops,doubles} from './memory.mjs'

test('repetition returns precisely the released line, even between the kept stars',()=>{
  const base=thread(25)
  for(const t of [0,1,memoryStops[0],memoryStops[1],6.75,8.5,memoryStops[2],9.85]){
    const {at}=memoryAt(t)
    for(const p of mesh)assert.ok(dist(base(p.t),at(p.t))<1e-8)
  }
})
test('zero, full and half misses correct in proportion throughout the return',()=>{
  let last=Infinity
  for(let i=110;i<161;i++){
    const {at}=memoryAt(i/24)
    const [a,b,c]=original.map(p=>dist(p,at(p.t)))
    assert.ok(a<1e-9&&Math.abs(b-2*c)<1e-8)
    assert.ok(b<=last)
    last=b
  }
  assert.ok(last<1e-8)
})
test('companions come from the former stroke, which is sampled again only at those sites',()=>{
  const old=thread(10)
  for(const p of doubles)assert.ok(dist(p,old(p.t))<1e-8)
  const base=thread(25)
  for(const star of doubles)assert.ok(dist(base(star.t),star)>20)
  for(let frame=237;frame<=360;frame++){
    const {at}=memoryAt(frame/24)
    for(const star of original)assert.ok(dist(star,at(star.t))<1e-8)
  }
  for(const shift of [-100,-20,0,50]){
    const {at,targets}=memoryAt(15,shift)
    assert.equal(targets.length,6)
    const expected=solve([...targets].sort((a,b)=>a.t-b.t),1,14)
    for(const p of targets)assert.ok(dist(p,at(p.t))<1e-8)
    for(const p of mesh)assert.ok(dist(at(p.t),expected(p.t))<1e-8)
    assert.equal(targets[4].y,doubles[1].y+shift)
  }
})
