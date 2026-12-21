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
