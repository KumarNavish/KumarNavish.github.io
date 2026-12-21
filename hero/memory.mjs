import {solve} from './model.mjs'
import {thread,mesh,original,byTime,mix,span} from './score.mjs'

export const memoryStops=[2.75,6.25,9.5,15]
const relaxed=thread(25)
const stag=thread(10)
// Take three nearby samples of the actual walk, before it came loose.
// The first lies partway up the foreleg. The latter two are original knots.
export const doubles=[stag(111),mesh[60],mesh[84]]
const approach=(from,to,u)=>({t:to.t,x:mix(from.x,to.x,u),y:mix(from.y,to.y,u)})
function settle(age){
  const a=Math.max(0,age),z=5*a
  return 1-(1+z)*Math.exp(-z)*(1-span(a,1.45,1.9))
}

export function memoryAt(t,shift=0){
  // A brief disturbance leaves one correct, one near and one further off.
  // Each correction takes the same fraction of its own remaining error.
  const drift=span(t,3.1,4.31)*(1-settle(t-4.72))*(1-span(t,6,6.25))
  const knots=original.map((p,i)=>({...p,y:p.y+drift*[0,132,66][i]}))
  const targets=[...original]
  if(t>9.85){
    doubles.forEach((star,i)=>{
      const age=t-9.85-.41*i
      if(age<=0)return
      const target=approach(original[i],{...star,y:star.y+(i===1?shift:0)},span(age,0,.89))
      targets.push(target)
      // Inserting a sample of the relaxed solution itself changes nothing.
      // Move that sample by a scalar fraction of the residual, then minimise
      // again with all three original constraints still present.
      knots.push(approach(relaxed(star.t),target,settle(age-1.2)))
    })
  }
  knots.sort(byTime)
  const at=solve(knots,1,14)
  return {at,knots,targets}
}
