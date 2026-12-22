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
  for(const a of [.7,.9,1,1.12,1.45]){
    const q=seam(face,a)
    face.forEach((tone,i)=>{
      const m=(2/3)*(tone/255)
      assert.ok(m/2<=1-m)
      const d=i%140<70?2:100000
      const f=remainder(m,a,d)
      const tail=d*(m/d)**a
      const expected=Math.min(1,1.5*tail/((1-m)**a+tail))
      assert.ok(Math.abs(expected-q[i]/255)<.002)
      if(m)assert.equal(Math.sign(f-remainder(m,a,d===2?100000:2)),Math.sign(a-1)*(d===2?1:-1)||0)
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

import {films,scores,power} from './films.mjs'
import {torn,recovered} from './recollection.mjs'
import {statSync} from 'node:fs'
test('each title, beat and question has a fully visible hold in both directions',()=>{
  for(const [slug,film] of Object.entries(films)){
    const {scene,stops,initial}=scores[slug]
    assert.equal(stops.length,film.captions.length+2)
    if(slug==='silent-memory')assert.equal(stops.at(-1),32)
    else assert.ok(stops.at(-1)>=14&&stops.at(-1)<=18)
    for(const i of stops.keys()){
      const s=scene(stops[i],initial)
      assert.equal(s.i,i,slug)
      assert.equal(s.opacity,1,slug)
    }
  }
  const cut=scores['silent-memory']
  assert.equal(cut.scene(cut.stops[5],recovered).a,torn)
  assert.equal(cut.scene(cut.stops[6],recovered).a,torn+recovered)
})
test('every interactive scalar is the answer shown on its plate',()=>{
  const ballot=scores.majority
  for(let i=0;i<=80;i++){
    const s=ballot.scene(ballot.stops.at(-1),i)
    const {plane}=ballot.compute(face,s)
    const right=plane.reduce((n,v,j)=>n+((v>127)===(face[j]>127)),0)
    assert.equal(right/face.length,(64+i)/160)
    assert.equal(ballot.readout(i),'Each witness 60% · the vote '+(40+i*.625)+'%')
  }
  const split=scores['sparse-cache']
  for(const [step,p] of [[60,1],[44,1.12],[0,1.45],[80,.9],[120,.7]]){
    assert.ok(Math.abs(power(step)-p)<1e-12)
    assert.deepEqual(split.compute(face,split.scene(split.stops.at(-1),step)).plane,seam(face,p))
  }
})
test('the opening, prints, backgrounds, fonts and code fit the home budget',()=>{
  const files=['hero.css','hero.mjs','recollection.mjs','spiral.mjs','resources.mjs','states.mjs',
    'exposures.mjs','prints.mjs','burin.mjs','register.mjs','exposure.bin','arrows.bin','hill.webp',
    'DMSans_400Regular.woff','Fraunces_400Regular.woff']
  for(const slug in films){
    for(const suffix of ['','-resolved']){
      const name='figures/print-'+slug+suffix+'.webp'
      if(!suffix)files.push(name)
      const data=read(name)
      assert.equal(data.toString('ascii',12,16),'VP8L')
      const header=data.readUInt32LE(21)
      assert.deepEqual([1+(header&16383),1+((header>>>14)&16383),(header>>>28)&1],[700,700,1])
    }
  }
  const bytes=files.reduce((n,file)=>n+statSync(new URL(file,import.meta.url)).size,0)
  // Older browsers can still fetch the original training payload.
  assert.ok(bytes+read('answers.bin').length<1500000)
  const wide=read('night.webp'),phone=read('night-phone.webp')
  assert.ok(wide.length<260000&&phone.length<90000)
  const total=bytes+read('answers.pack').length+wide.length
  assert.ok(total<1500000,total)
})

import {exposure} from './burin.mjs'
test('the prints use the film exposures, including the local fit under the cream plate',()=>{
  const table=neighbourhood(samples)
  for(const slug of ['signed-drift','sparse-cache','majority']){
    const score=scores[slug]
    const draw=exposure(slug,face,{samples})
    for(const t of [0,1]){
      const {image,map}=draw(t)
      if(slug==='signed-drift'){
        const state=score.scene(t?score.stops[3]:score.stops[2],100)
        const expected=score.compute(face,state,table)
        assert.deepEqual(image,expected.plane)
        assert.deepEqual(map,expected.warp.map)
      }else if(slug==='sparse-cache'){
        assert.deepEqual(image,seam(face,t?1:1.45))
      }else{
        assert.deepEqual(image,witness(face,t?1:.56))
      }
    }
  }
})
