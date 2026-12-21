import run from './exposures.mjs'
import {count} from './recollection.mjs'

// Home and its prints share one request even if they mount out of order.
const cache=new Map()
async function bytes(path){
  const response=await fetch(new URL(path,import.meta.url))
  if(!response.ok)throw Error('Missing '+path)
  const source=path.endsWith('.pack')
    ? new Response(response.body.pipeThrough(new DecompressionStream('deflate')))
    : response
  return new Uint8Array(await source.arrayBuffer())
}
function once(path){
  if(!cache.has(path))cache.set(path,bytes(path).catch(e=>{cache.delete(path);throw e}))
  return cache.get(path)
}
export const first=()=>once('exposure.bin')
export const arrows=()=>once('arrows.bin').then(bytes=>new Float32Array(bytes.buffer))
let memory
export function training(){
  if(!memory)memory=Promise.all([first(),once(typeof DecompressionStream==='function'?'answers.pack':'answers.bin')])
    .then(([face,data])=>{
      const stride=run.width*run.height,offset=3*run.count
      if(face.length!==stride||data.length!==offset+stride*(count-1))throw Error('Incomplete run')
      const planes=[face]
      for(let i=offset;i<data.length;i+=stride)planes.push(data.subarray(i,i+stride))
      return {planes,points:data.subarray(0,offset)}
    }).catch(e=>{memory=null;throw e})
  return memory
}
