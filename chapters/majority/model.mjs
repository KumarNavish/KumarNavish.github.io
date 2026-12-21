// Constructed coupling on 100 equally weighted cases. Row starts wrap.
// A single circular interval per voter cannot realize the endpoints.
// At 90%, the correct sets must have no triple overlap and must miss
// 10% together. Cutting the circle there would leave three intervals
// with pairwise overlap but no common point. At 40% the three must
// share 40% and have disjoint exclusive pieces of 20% each. Only the
// two outermost intervals through a common point can have exclusive parts.
//
// Use a split third band. Slide its two leading edges together, with a
// transfer of up to ten cells across the split. The two other rows wrap
// normally. All three red lengths stay at exactly 60 for every offset.
export const worst=[0,20,20],best=[0,30,0]
export const wrap=x=>((Math.round(x)%100)+100)%100
export function correct(row,phase){
  const x=wrap(phase)
  const first=30+Math.round(Math.min(x,100-x,20)/2)
  return Array.from({length:100},(_,j)=>{
    const k=wrap(j-x)
    return row===2?k<first||(k>=60&&k<120-first):k<60
  })
}
export function majority(phases){
  const rows=phases.map((x,i)=>correct(i,x))
  const wins=rows[0].map((_,c)=>rows.reduce((n,row)=>n+row[c],0)>=2)
  return {rows,wins,score:wins.filter(Boolean).length}
}
export function runs(cells){
  const result=[]
  for(let i=0;i<cells.length;){
    if(!cells[i]){i++;continue}
    const start=i
    while(cells[i])i++
    result.push([start,i-start])
  }
  return result
}
