import test from 'node:test'
import assert from 'node:assert/strict'
import {drift,movements} from './model.mjs'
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
