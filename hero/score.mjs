import {solve} from './model.mjs'

// Seconds. The landing is outside the eight sentences.
export const rest=0, end=34
export const stops=[3.5,10,15,18,25,28,31.5,end]
export const portraits=[rest,3.5,6.8,10,15,18,20,22.55,25,28,31.5,end]
export const clamp=x=>Math.min(1,Math.max(0,x))
export const mix=(a,b,u)=>a+(b-a)*u
export const span=(x,a,b)=>{const u=clamp((x-a)/(b-a));return u*u*(3-2*u)}
export const byTime=(a,b)=>a.t-b.t

// Coordinates measured on the square engraving. A walk, not a collection of
// strokes: the pen returns along the same edge at a tine or a fork in a leg.
// Every visit to the same star has its own material coordinate.
const walk=[
 [270,518],[301,489],[413,427],[538,402],
 [526,351],[539,275],[466,242],[460,230],[526,211],[562,201],
 [549,166],[518,137],[549,166],[555,151],[562,109],[582,80],
 [562,109],[555,151],[593,138],[619,109],[593,138],[555,151],[549,166],[562,201],
 [595,187],[645,166],[677,98],[670,74],[677,98],[722,57],[677,98],[645,166],
 [700,165],[749,131],[769,85],[749,131],[800,113],[836,68],
 [800,113],[749,131],[700,165],[756,191],[801,182],[831,138],[801,182],[874,156],[910,99],
 [874,156],[801,182],[756,191],[700,165],[645,166],[595,187],[562,201],
 [585,208],[635,206],[593,224],[588,236],[627,309],[658,340],
 [538,402],[572,472],[437,456],[341,523],[319,555],[341,523],[437,456],[572,472],
 [621,460],[718,503],[888,504],[960,579],[1078,621],[1155,734],
 [1078,621],[960,579],[888,504],[718,503],[621,460],[572,472],[538,402],
 [658,340],[732,368],[822,395],[942,393],[1030,461],[1025,549],[1104,589],[1169,706],[1216,742]
]
// The hull, two sails and mast share a single stroke too.
const skiff=[[370,745],[415,794],[581,794],[641,745],[370,745],[501,745],
 [501,557],[392,722],[501,722],[501,745],[519,745],[519,600],[611,722],[519,722]]
function knots(list){
  let t=0
  return list.map(([x,y],i)=>{
    if(i)t+=Math.hypot(x-list[i-1][0],y-list[i-1][1])
    return {t,x,y}
  })
}
const visits=knots(walk)
export const stars=visits.filter((p,i)=>visits.findIndex(q=>q.x===p.x&&q.y===p.y)===i)
const starAt=x=>stars.find(p=>p.x===x)
export const original=[270,572,1030].map(starAt)
export const boat=knots(skiff)
export const sail=solve(boat,1,9)
const tine=solve(visits,1,14)
// Faster on the way back over a branch, a small dwell at its tip.
const seen=new Set()
let total=0
for(let i=1;i<visits.length;i++){
  const {x,y,t}=visits[i],p=visits[i-1],edge=[x+','+y,p.x+','+p.y].sort().join('/')
  total+=seen.has(edge)?(t-p.t)*.17:(t-p.t)**.86*1.6+19
  seen.add(edge)
  visits[i].arrive=total
}
visits[0].arrive=0
export function pen(t){
  const u=clamp((t-3.87)/5.44),at=total*(.78*u+.22*span(u,0,1))
  const i=visits.findIndex(p=>p.arrive>=at)
  if(i<=0)return u===1?visits.at(-1).t:0
  const a=visits[i-1],b=visits[i]
  return mix(a.t,b.t,(at-a.arrive)/(b.arrive-a.arrive))
}

// Score the unfastening by hand. Releasing a physical star frees every
// visit to it. At the chest the first visit remains bolted to the paper.
const phrases=[
 [18.48,19.13,[1216,1169,1104,1025,1155,1078,960]],
 [19.25,19.89,[319,341,437,301,413,888,718,621,572]],
 [20.05,20.91,[910,874,831,801,756,836,800,769,749,700]],
 [21.02,21.8,[722,670,677,645,595,619,593,582,562,518,549,555]],
 [21.99,22.66,[635,585,588,627,460,466,526,539]],
 [22.86,23.52,[942,822,732,658,538]]
]
function release(p){
  if(original.includes(p))return Infinity
  // Disambiguate stars sharing an abscissa.
  if(p.y===201)return 22.18
  if(p.y===224)return 22.12
  if(p.y===351)return 22.78
  const [a,b,order]=phrases.find(([,,xs])=>xs.includes(p.x))
  return mix(a,b,order.indexOf(p.x)/(order.length-1))
}
visits.forEach(p=>p.out=release(p))
const events=[...new Set(visits.map(p=>p.out))].filter(Number.isFinite).sort((a,b)=>a-b)
const equilibria=[tine]
function state(i){
  if(!equilibria[i])equilibria[i]=solve(visits.filter(p=>p.out>events[i-1]),1,14)
  return equilibria[i]
}
// Superpose differences of successive minimisers, evaluated directly so
// retiring an END knot also retracts the free end continuously. Clamping
// outside each interval is part of solve(). Weights sum to 1 and every
// surviving constraint lies on every term. No opacity or screen-space morph.
export function thread(t,chosen=original){
  if(t>=stops[4])return solve([...chosen].sort(byTime),1,14)
  let first=0
  while(events[first]<=t-1.35)first++
  const terms=[]
  let weight=1
  for(let i=first;events[i]<t;i++){
    const age=t-events[i],z=9*age
    const u=1-(1+z)*Math.exp(-z)*(1-span(age,1.15,1.35))
    terms.push([state(i),weight-u])
    weight=u
  }
  if(!terms.length)return state(first)
  terms.push([state(first+terms.length),weight])
  return s=>{
    let x=0,y=0
    for(const [curve,a] of terms){const p=curve(s);x+=p.x*a;y+=p.y*a}
    return {x,y,t:s}
  }
}
export const mesh=visits
export const turn=t=>span(t,10.26,14.8)
export const chart=t=>span(t,25.55,27.66)
export const exit=t=>span(t,31.65,33.95)
