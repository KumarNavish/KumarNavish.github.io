// Equal mass at x = 0 and 1. Mean 1/2, variance 1/4. At ridge 1/4
// the signed weights are .75 - q/2 and .25 + q/2. The movements
// are constructed so their weighted sum .64 - .32 q reverses at 2.
export const movements=[.8,.16]
export function drift(q,ridge=.25){
  const tilt=.5*(q-.5)/(.25+ridge)
  const weights=[.5*(1-tilt),.5*(1+tilt)]
  const parts=weights.map((w,i)=>w*movements[i])
  return {weights,parts,shift:parts[0]+parts[1]}
}
