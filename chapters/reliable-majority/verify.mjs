import test from 'node:test'
import assert from 'node:assert/strict'
import {twoOfThree} from '../../tests/reference/reliable-majority.mjs'
import {majority,worst,best,correct,runs} from './model.mjs'

test('each voter keeps sixty successes, including through both seams',()=>{
  for(let j=0;j<3;j++)for(let x=-100;x<=200;x++){
    const cells=correct(j,x)
    assert.equal(cells.filter(Boolean).length,60)
    assert.equal(runs(cells).reduce((n,[,length])=>n+length,0),60)
    assert.deepEqual(cells,correct(j,x+100))
  }
})
test('all joint scores in the reference interval are reachable to one case',()=>{
  const {low,high}=twoOfThree([.6,.6,.6])
  assert.equal(majority(worst).score,Math.round(100*low))
  assert.equal(majority(best).score,Math.round(100*high))
  // The two endpoints and each intervening percentage can be found
  // on this small part of the configuration space alone.
  const seen=new Set()
  for(let i=0;i<100;i++)for(let j=0;j<=20;j++){
    const {wins,rows,score}=majority([0,i,j])
    const [a,b,c]=rows
    const expected=a.map((v,k)=>(v&&b[k])||(v&&c[k])||(b[k]&&c[k]))
    assert.deepEqual(wins,expected)
    assert.equal(score,expected.filter(Boolean).length)
    seen.add(score)
  }
  assert.deepEqual([...seen].sort((a,b)=>a-b),Array.from({length:51},(_,i)=>40+i))
})
