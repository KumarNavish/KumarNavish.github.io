import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {layout,endpoint} from './line-layout.mjs'
import {beams,project} from './train/solids.mjs'
import {sequence,portraits} from './burin.mjs'
const read=file=>readFileSync(new URL(file,import.meta.url))

test('the three beams close in the chosen projection only',()=>{
  assert.deepEqual(project(beams[0]),project(beams.at(-1)))
  assert.notDeepEqual(project(beams[0],.2),project(beams.at(-1),.2))
})
test('all eleven coils share both endpoints with their neighbours',()=>{
  for(const mode of ['desk','wide','phone']){
    const {coils,paths}=layout(mode)
    assert.deepEqual(coils.map(c=>c.id),sequence)
    coils.forEach((c,i)=>{
      assert.deepEqual(paths[i][3],endpoint(c))
      assert.deepEqual(paths[i+1][0],endpoint(c,-1))
    })
  }
})
test('each miniature has a grayscale plane and each print has a transparent square',()=>{
  for(const id of sequence){
    if(!portraits.includes(id)){
      const png=read('tones/'+id+'.png')
      assert.deepEqual([png.readUInt32BE(16),png.readUInt32BE(20),png[24],png[25]],[700,700,8,0])
    }
    for(const suffix of ['','-day']){
      const data=read('figures/print-'+id+suffix+'.webp'),bits=data.readUInt32LE(21)
      assert.equal(data.toString('ascii',12,16),'VP8L')
      assert.deepEqual([1+(bits&16383),1+((bits>>>14)&16383),(bits>>>28)&1],[700,700,1])
    }
  }
})
test('one convex passage leaves and meets each rim tangentially',()=>{
  for(const mode of ['desk','wide','phone']){
    const {coils,paths}=layout(mode)
    for(const [i,[a,b,c,d]] of paths.entries()){
      const tangency=(p,q,o)=>(p[0]-o.x)*(q[0]-p[0])+(p[1]-o.y)*(q[1]-p[1])
      if(i)assert.ok(Math.abs(tangency(a,b,coils[i-1]))<1e-7)
      if(i<coils.length)assert.ok(Math.abs(tangency(d,c,coils[i]))<1e-7)
      for(const j of [0,1])assert.ok(Math.abs(d[j]-3*c[j]+3*b[j]-a[j])<1e-7)
    }
  }
})
test('the paper turn has a complete square for every stop',()=>{
  const data=read('figures/turn.webp')
  const bits=data.readUInt32LE(21)
  assert.equal(data.toString('ascii',12,16),'VP8L')
  assert.deepEqual([1+(bits&16383),1+((bits>>>14)&16383)],[512,25*512])
  const span=angle=>project(beams.at(-1),angle)[0]-project(beams[0],angle)[0]
  assert.equal(span(0),0)
  assert.ok(span(.252)>240)
})
