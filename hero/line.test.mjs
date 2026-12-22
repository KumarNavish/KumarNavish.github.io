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
test('all thirteen coils share both endpoints with their neighbours',()=>{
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
