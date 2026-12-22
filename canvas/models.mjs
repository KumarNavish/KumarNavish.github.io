// Each bit marks one wrong answer. Exchange one wrong answer and
// one right answer within a row, so the row total cannot change.
const changes=[[0,6,0],[1,7,0],[2,8,2],[4,9,1],[3,5,0]]
export const ballots=[[3,5,5,3,6,6,0,0,0,0]]
for(const [i,j,r] of changes){
  const next=ballots.at(-1).slice()
  next[i]^=1<<r;next[j]^=1<<r;ballots.push(next)
}
export function vote(k){
  const columns=ballots[k]
  const rows=[1,2,4].map(bit=>columns.map(m=>+( !(m&bit) )))
  const result=columns.map((_,i)=>+(rows[0][i]+rows[1][i]+rows[2][i]>=2))
  return {rows,result,score:result.reduce((a,b)=>a+b)}
}
export const saved=[20,18,17,15]
export function distribution(temperature,words){
  const power=1/temperature
  const mass=[...saved, ...Array(words).fill(30/words)].map(p=>p**power)
  const total=mass.reduce((a,b)=>a+b)
  const shares=mass.map(x=>100*x/total)
  return {shares,rest:shares.slice(4).reduce((a,b)=>a+b)}
}
