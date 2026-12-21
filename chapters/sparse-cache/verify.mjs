import test from 'node:test'
import assert from 'node:assert/strict'
import {rows,bounds,kept,m,d,h,storedSecond} from './model.mjs'
import * as ref from '../../tests/reference/sparse-cache.mjs'

const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-12,a+' differs from '+b)
test('both enclosures agree with the reference',()=>{
  const M2=ref.secondMoment(storedSecond,ref.powerSum(kept,2))
  for(const two of [false,true])for(let i=60;i<=380;i++){
    const T=i/100,a=2/T,S=ref.powerSum(kept,a)
    const b=bounds(T,two)
    const r=two?ref.combinedBounds(m,M2,h,d,a):ref.oneMassBounds(m,h,d,a)
    for(const key of ['low','high'])close(b[key],ref.massFrom(S,r[key]))
    if(two&&T>1&&T<2){
      const wide=bounds(T,false)
      assert.ok(b.high-b.low<wide.high-wide.low)
    }
    if(T===2||(two&&T===1))assert.equal(b.high,b.low)
  }
})

test('two fixed shapes have the physical volume of the two crossing threads',()=>{
  const source={even:ref.uniformTail(m,d),packed:ref.packedTail(m,h,d)}
  for(let i=60;i<=380;i++){
    const T=i/100,{low,high}=bounds(T,false)
    const {even,packed}=rows(T)
    for(const [name,xs] of Object.entries({even,packed})){
      const actual=ref.temper([...kept,...source[name]],2/T).slice(kept.length)
      assert.equal(xs.length,d)
      xs.forEach((v,j)=>close(v,actual[j]))
    }
    const u=ref.powerSum(even,1),v=ref.powerSum(packed,1)
    close(u,T<=2?low:high)
    close(v,T<=2?high:low)
    close(Math.abs(u-v),high-low)
    if(T===2)close(packed[0],5*even[0])
    if(T===1)assert.ok(u<storedSecond&&storedSecond<v)
  }
})
