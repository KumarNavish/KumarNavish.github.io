import test from 'node:test'
import assert from 'node:assert/strict'
import {drift,movements,lever,halfLength} from './model.mjs'
import * as ref from '../../tests/reference/signed-drift.mjs'

test('rod and class motion agree with both reference forms',()=>{
  const X=[[0],[1]],R=movements.map(x=>[x]),p=[.5,.5]
  for(const ridge of [.25,.5,2])for(let j=-100;j<=300;j++){
    const q=j/100,{weights,shift}=drift(q,ridge)
    const w=ref.arrowWeights(X,p,ridge,[q]).weights
    w.forEach((v,i)=>assert.ok(Math.abs(v-weights[i])<1e-12))
    assert.ok(Math.abs(shift-ref.ridgeDisplacement(X,R,p,ridge,[q])[0])<1e-12)
    assert.ok(Math.abs(weights[0]+weights[1]-1)<1e-12)
  }
  assert.deepEqual(drift(2).weights,[-.25,1.25])
  assert.equal(drift(2).shift,0)
  assert.ok(movements.every(x=>x>0)&&drift(3).shift<0&&drift(-1).shift>0)
})

test('the beam is rigid, pivots at one half and meets both weights',()=>{
  for(let j=-50;j<=150;j++){
    const q=j/50,{weights,parts,shift}=drift(q)
    const {point,contacts}=lever(weights)
    assert.deepEqual(point(0),[.5,0,.5])
    const end=point(halfLength)
    assert.ok(Math.abs(Math.hypot(end[0]-.5,end[2]-.5)-halfLength)<1e-12)
    contacts.forEach((s,i)=>{
      assert.ok(Math.abs(s)<=halfLength)
      const [x,,z]=point(s)
      assert.ok(Math.abs(x-i)<1e-12&&Math.abs(z-weights[i])<1e-12)
      assert.ok(Math.abs(z*movements[i]-parts[i])<1e-12)
    })
    assert.ok(Math.abs(q+parts[0]+parts[1]-(q+shift))<1e-12)
  }
})
