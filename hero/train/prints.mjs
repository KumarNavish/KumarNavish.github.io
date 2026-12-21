// Offline only. Run with Node, sharp and @napi-rs/canvas from the root.
import {readFile,writeFile} from 'node:fs/promises'
import {createRequire} from 'node:module'
import {press} from '../prints.mjs'
import run from '../exposures.mjs'
const require=createRequire(import.meta.url)
const sharp=require('sharp'),{createCanvas}=require('@napi-rs/canvas')
const load=async name=>Uint8Array.from(await readFile('hero/'+name+'.bin'))
const face=await load('exposure'),data=await load('answers')
const samples=new Float32Array((await load('arrows')).buffer)
const points=data.slice(0,run.count*3),planes=[face]
for(let i=points.length;i<data.length;i+=face.length)planes.push(data.subarray(i,i+face.length))
const raw={width:840,height:960,channels:4}
for(const slug of ['silent-memory','signed-drift','sparse-cache','majority']){
  const make=()=>createCanvas(raw.width,raw.height)
  const canvas=make()
  canvas.ownerDocument={createElement:make}
  const draw=press(canvas,slug,{face,samples,points,planes},310)
  for(const t of [0,1]){
    draw(t)
    const pixels=canvas.getContext('2d').getImageData(0,0,raw.width,raw.height).data
    // Two spot colours, four coverage levels. Full precision during playback.
    for(let i=0;i<pixels.length;i+=4){
      const red=pixels[i+1]<150
      pixels[i]=red?224:246
      pixels[i+1]=red?69:238
      pixels[i+2]=red?43:220
      pixels[i+3]=85*Math.round(pixels[i+3]/85)
    }
    const encoded=await sharp(Buffer.from(pixels),{raw}).webp({lossless:true,effort:5}).toBuffer()
    await writeFile('hero/figures/print-'+slug+(t?'-resolved':'')+'.webp',encoded)
  }
}
