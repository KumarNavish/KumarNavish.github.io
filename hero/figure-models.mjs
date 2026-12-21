// One coordinate along the line, measured in units of the distance from A to B.
export function weights(q){
  if(!Number.isFinite(q))throw new RangeError('Expected a finite position')
  return [1-q,q]
}

export const kept=Object.freeze([.35,.30,.05])
export const tailSize=600
export const mass=.30

// Retain the identities of the distributions even where the bounds cross.
export function restShare(a,p=kept,d=tailSize,m=mass){
  const h=Math.min(...p)
  if(!(Number.isFinite(a)&&a>0&&p.length&&p.every(x=>x>0&&x<=1)
      &&Number.isSafeInteger(d)&&d>0&&m>=0&&m<=d*h+1e-12
      &&Math.abs(p.reduce((s,x)=>s+x,m)-1)<1e-12))
    throw new RangeError('Expected a positive power and a feasible distribution')
  // A decimal multiple such as .30/.05 can fall just below an integer.
  const n=Math.round(m/h)
  const b=Math.min(d,Math.abs(m-n*h)<=4*Number.EPSILON*m?n:Math.floor(m/h))
  const residue=Math.max(0,m-b*h)
  const S=p.reduce((s,x)=>s+x**a,0)
  const share=F=>a===1?m:F/(S+F)
  const even=share(d*(m/d)**a)
  const packed=share(b*h**a+residue**a)
  return {even,packed,lower:Math.min(even,packed),upper:Math.max(even,packed)}
}

// Each row lists the six distinct zero-based star indices seen by one observer.
export function charted(sightings){
  if(sightings.length!==3)throw new RangeError('Expected three observers')
  const votes=Array(10).fill(0)
  for(const row of sightings){
    if(row.length!==6||new Set(row).size!==6)throw new RangeError('Expected six different stars')
    for(const i of row){
      if(!Number.isInteger(i)||i<0||i>=10)throw new RangeError('Unknown star')
      votes[i]++
    }
  }
  return votes.filter(n=>n>=2).length
}

// Probabilities are ordered from the apex to the left and right base corners.
export function lossOf(p,y){
  return p[y]===1?0:-Math.log(p[y])
}
export function pull(p,y){
  return Math.hypot(...p.map((v,i)=>v-(i===y?1:0)))
}
export function pullBounds(loss,C){
  const error=-Math.expm1(-loss)
  return [Math.sqrt(C/(C-1))*error,Math.SQRT2*error]
}
export const incoming=Object.freeze([.40,.39,.21])
export function prediction(depth,offset){
  const d=Math.max(0,Math.min(1,depth))
  const right=Math.max(0,Math.min(d,(d+offset)/2))
  return [1-d,d-right,right]
}
export function training(t){
  return prediction((2/3)*(1-t)**2,0)
}
export function sectionOf(p){
  const d=p[1]+p[2]
  return [prediction(d,-d),prediction(d,0),prediction(d,d)]
}

export const settle=s=>1/(1+s)
export const cost=s=>1.2*(s/(1+s))**2+.02
export const storedPrice=beta=>beta**2
export const viewPrice=s=>storedPrice(settle(s))+cost(s)
export function crossing(s){
  const beta=Math.sqrt(viewPrice(s))
  return beta>1?null:beta
}

export const speeds=Object.freeze([2.5,1,.5])
export const betaAfter=(n,k)=>-Math.expm1(-k*n/10)
export const advantage=beta=>.2-(beta**2-.5**2)
export const gap=beta=>.3+beta**2-.3*(1-beta)**2
export const betaAtAdvantage=value=>Math.sqrt(advantage(0)-value)
export const flipBeta=betaAtAdvantage(0)
export const flipCount=k=>-10*Math.log1p(-flipBeta)/k
export const flipGap=gap(flipBeta)

// One material point per amount fitted. Keep the unbounded count coordinate
// until clipping, so the ends enter the plot without sliding vertically.
export function dialPoint(beta,k,t){
  const n=-10*Math.log1p(-beta)/k
  const shared=gap(beta)/gap(1)
  const x=t===1?shared:(1-t)*Math.log(n)/Math.log(200)+t*shared
  return {x,y:advantage(beta)}
}

export const unseen=s=>.6+(s/(1+s))**2+1/(1+s)**2
export const gapOf=s=>.6+(1-s)/(1+s)
export const optimum=1
