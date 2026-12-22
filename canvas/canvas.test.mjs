import {test} from 'node:test'
import assert from 'node:assert/strict'
import {vote,distribution,ballots} from './models.mjs'
import {walker,stride} from './gait.mjs'
import {stories} from './story.mjs'
import {paper} from './paper.mjs'

test('each move exchanges exactly one pair in one row',()=>{
  for(let k=0;k<6;k++){
    const {rows,score,result}=vote(k)
    assert.equal(score,k+4)
    for(const row of rows)assert.equal(row.reduce((a,b)=>a+b),6)
    for(const [j,v] of result.entries())assert.equal(v,+(rows.filter(r=>r[j]).length>=2))
    if(k)assert.equal(ballots[k].filter((m,i)=>m!==ballots[k-1][i]).length,2)
  }
})
test('the two saved records match and the order swaps at one',()=>{
  for(let i=50;i<=150;i++){
    const a=distribution(i/100,2),b=distribution(i/100,30)
    for(const {shares} of [a,b])assert.ok(Math.abs(shares.reduce((x,y)=>x+y)-100)<1e-10)
    assert.equal(Math.sign(a.rest-b.rest),Math.sign(100-i))
    const p=paper()
    stories['sparse-cache'].draw(p,6,1,i/100)
    for(const r of [0,1]){
      const total=[...p.items].reduce((s,[id,d])=>s+(id.startsWith('r'+r+'-')&&d.r?d.fill:0),0)
      assert.ok(Math.abs(total-100)<1e-9)
    }
  }
  assert.deepEqual([2,30].map(n=>distribution(.5,n).rest.toFixed(1)),['26.7','2.4'])
})
test('one stride is periodic with fixed limbs and a planted midstance foot',()=>{
  assert.deepEqual(walker(0),walker(1))
  const f=t=>walker(t)[11][0]-t*stride*Math.cos(25*Math.PI/180)
  assert.ok(Math.abs(f(.13)-f(.37))<.015)
  for(let k=0;k<1000;k++){
    const pose=walker(k/1000),next=walker((k+1)/1000)
    assert.equal(pose.length,13)
    pose.forEach(([x,y],j)=>assert.ok(Math.hypot(next[j][0]-x,next[j][1]-y)<.009))
  }
})
test('all scenes have timed steps and finite positions',()=>{
 for(const s of Object.values(stories)){
  assert.equal(s.steps.length,s.durations.length)
  for(const small of [true,false])for(const i of s.steps.keys())for(const t of [0,.5,1]){
    const p=paper(small)
    s.draw(p,i,t)
    assert.ok(p.items.size)
    for(const d of p.items.values())assert.ok(Number.isFinite(d.x+d.y))
  }
 }
})
