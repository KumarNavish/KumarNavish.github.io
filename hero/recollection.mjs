import run from './exposures.mjs'

export const stops=[0,2.8,8,12.4,17.3,23,28.6,32]
export const end=stops.at(-1)
export const captions=[
  'A small neural network has learned one face.',
  'Then it learns another.',
  'Ask for her again, and it shows him.',
  'So it keeps one point in seven of her, and practises them.',
  'It gets every point right.',
  'Practise beside the points instead, and she comes back.',
  'How far beside?'
]
export const clamp=x=>Math.max(0,Math.min(1,x))
export function span(t,a,b){
  const u=clamp((t-a)/(b-a))
  return u*u*(3-2*u)
}
export const wrong=1+run.learn.length
export const torn=wrong+1+run.practise.length
export const recovered=run.distances.indexOf(.018)
export const count=torn+run.distances.length
const range=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i)
const learning=range(0,wrong-1)
const practice=[0,...range(wrong+1,torn)]
const recovery=range(torn,torn+recovered)
const changes=[.15,3.3,8.35,12.65,21.15,24.1,29.25]
function pair(a,b=a,f=0){
  if(f===1)return {a:b,b,f:0}
  return {a,b,f}
}
function along(path,u){
  const v=u*(path.length-1),i=Math.floor(v)
  return pair(path[i],path[i+1],v-i)
}
// Both passes start with the same learned portrait. During recovery the
// checkpoints are final answers from successively wider practice distances.
function frame(t,distance){
  if(t<3.6)return pair(0)
  if(t<8)return along(learning,span(t,3.6,7.9))
  if(t<13)return pair(wrong-1,wrong,span(t,9.1,10.7))
  if(t<15.1)return pair(wrong,0,span(t,13,15.1))
  if(t<17.55)return pair(0)
  if(t<22)return along(practice,span(t,17.55,21.8))
  if(t<24.65)return pair(torn)
  if(t<28.6)return along(recovery,span(t,24.65,28.35))
  const d=recovered+(distance-recovered)*span(t,29.3,end)
  return pair(torn+Math.floor(d),torn+Math.ceil(d),d-Math.floor(d))
}
export function scene(t,distance=recovered){
  const i=changes.filter(s=>t>s+.25).length
  const opacity=(i?span(t,changes[i-1]+.25,changes[i-1]+.63):1)*
    (i===changes.length?1:1-span(t,changes[i],changes[i]+.25))
  const pins=span(t,15.1,16.9)*(1-span(t,24.9,27.8))+span(t,29.3,end)*(1-span(distance,0,2))
  return {...frame(t,distance),i,opacity,pins}
}
