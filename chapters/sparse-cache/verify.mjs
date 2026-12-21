import test from 'node:test'
import assert from 'node:assert/strict'
import {allocation,bounds,kept,m,d,h,storedSecond} from './model.mjs'
import * as ref from '../../tests/reference/sparse-cache.mjs'

const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-12,a+' differs from '+b)
test('both boundaries and every physical allocation agree with the reference',()=>{
  const M2=ref.secondMoment(storedSecond,ref.powerSum(kept,2))
  for(const two of [false,true])for(let i=60;i<=380;i++){
    const T=i/100,a=2/T,S=ref.powerSum(kept,a)
    const b=bounds(T,two)
    const r=two?ref.combinedBounds(m,M2,h,d,a):ref.oneMassBounds(m,h,d,a)
    for(const key of ['low','high'])close(b[key],ref.massFrom(S,r[key]))
    const tail=allocation(T,two)
    assert.ok(tail.length===d&&tail.every(x=>x>=0&&x<=h+1e-12))
    close(ref.powerSum(tail,1),m)
    if(two)close(ref.powerSum(tail,2),M2)
    const actual=ref.temper(kept.concat(tail),a).slice(kept.length).reduce((s,x)=>s+x,0)
    assert.ok(actual>=b.low-1e-12&&actual<=b.high+1e-12)
    if(two&&T>1&&T<2){
      const wide=bounds(T,false)
      assert.ok(b.high-b.low<wide.high-wide.low)
    }
    if(T===2||(two&&T===1))assert.equal(b.high,b.low)
  }
})
