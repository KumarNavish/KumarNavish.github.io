import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {inflateSync} from 'node:zlib'
import {vote,witness,fit,move,register,truth,remainder,seam} from './states.mjs'
const read=file=>readFileSync(new URL(file,import.meta.url))
const samples=new Float32Array(Uint8Array.from(read('arrows.bin')).buffer)
const face=Uint8Array.from(read('exposure.bin'))
test('the home page reads exactly the same answers as the trainer',()=>{
  assert.deepEqual(inflateSync(read('answers.pack')),read('answers.bin'))
})
test('all positions preserve all three individual counts and the exact vote',()=>{
  for(let i=0;i<=100;i++){
    const s=i/100,{errors,accuracy}=vote(s)
    for(const bit of [1,2,4])assert.equal(errors.reduce((a,b)=>a+!!(b&bit),0),.4*errors.length)
    const actual=witness(face,s).reduce((a,p,j)=>a+((p>127)===(face[j]>127)),0)
    assert.equal(accuracy,actual/errors.length)
    if(i%5===0)assert.equal(accuracy,(80+i)/200)
  }
})
test('both halves agree at storage, exchange their order across it',()=>{
  assert.equal(seam(face,1),face)
  for(const a of [.7,.9,1,1.12,1.4]){
    const q=seam(face,a)
    face.forEach((m,i)=>{
      const d=i%140<70?2:100000
      const f=remainder(m/255,a,d)
      assert.ok(Math.abs(f-q[i]/255)<.002)
      if(m&&m<255)assert.equal(Math.sign(f-remainder(m/255,a,d===2?100000:2)),Math.sign(a-1)*(d===2?1:-1)||0)
    })
  }
})
test('the measured arrows reproduce the five reference distances',()=>{
  let seed=1
  function rand(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32-.5}
  const sum=[0,0,0,0,0],all=register(samples,0),own=register(samples,1)
  for(let i=0;i<4000;i++){
    const x=.75*rand(),y=.85*rand(),[u,v]=move(truth,x,y)
    const near=label=>fit(samples,label,x,y,1/(2*.07**2))
    const rows=[[0,0,0,0,0,0],all,near(1),own,near(0)]
    rows.forEach((row,j)=>{
      const [a,b]=move(row,x,y)
      sum[j]+=Math.hypot(a-u,b-v)/4000
    })
  }
  ;[.058,.164,.157,.002,.0055].forEach((v,i)=>assert.ok(Math.abs(sum[i]-v)<.002, sum))
})

import {neighbourhood,warp} from './register.mjs'
test('registration solves the local field at one end and the own-only fit at the other',()=>{
  const table=neighbourhood(samples)
  for(const s of [0,1]){
    const t=table(s)
    for(let j=0;j<41**2;j+=13){
      const x=j%41/25-.8,y=Math.floor(j/41)/25-.8
      const [u,v]=move(fit(samples,1-s,x,y,s?0:1/.0098),x,y)
      assert.ok(Math.hypot(u-t[j*2],v-t[j*2+1])<1e-8)
    }
    const {map}=warp(t,1,1,1)
    let distance=0,n=0
    for(let j=16;j<=144;j+=2)for(let i=10;i<=130;i+=2){
      const k=2*(j*141+i)
      distance+=Math.hypot((map[k]-i/140)*.875,map[k+1]-j/160)
      n++
    }
    assert.ok(s?distance/n<.003:distance/n>.14)
  }
})
