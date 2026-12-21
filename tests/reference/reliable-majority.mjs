// Reference mathematics for "How many votes must change before a majority can be trusted?"
// K voters each answer an item with a valid label or "invalid". The panel outputs the label that
// at least m voters give (m = floor(K/2) + 1 for strict majority; invalid never wins) and abstains
// otherwise. Each voter j on item i has a law p[i][j][a] over labels a = 0..A-1 (valid) and A (invalid).
// A deployer may replace the laws by q and couple the voters in any way. The price is
//   D = min (1/N) sum_i sum_j TV(q_ij, p_ij)       ("votes changed per item")
// subject to coverage C + W >= c and selective risk W <= alpha (C + W), where C and W are the
// average probabilities of a correct and of a wrong winning label. Risk is written alpha C - (1-alpha) W >= 0.

// ---- A small dense two-phase simplex (Bland's rule). minimise c.x, rows {a, op, b}, x >= 0. ----
export function linprog(c,rows,{tol=1e-9}={}){
 const n=c.length,R=rows.map(({a,op,b})=>b<0?{a:a.map(x=>-x),op:op==='<='?'>=':op==='>='?'<=':'=',b:-b}:{a,op,b});
 const m=R.length,slack=R.filter(r=>r.op!=='=').length,art=R.filter(r=>r.op!=='<=').length,W=n+slack+art;
 const T=[],basis=[];let si=n,ai=n+slack;
 for(const r of R){
  const row=new Float64Array(W+1);r.a.forEach((x,k)=>row[k]=x);row[W]=r.b;
  if(r.op==='<='){row[si]=1;basis.push(si++);}
  else{if(r.op==='>=')row[si++]=-1;row[ai]=1;basis.push(ai++);}
  T.push(row);
 }
 const pivot=(r,k)=>{const pr=T[r],v=pr[k];for(let j=0;j<=W;j++)pr[j]/=v;for(let i=0;i<m;i++){if(i===r)continue;const f=T[i][k];if(f)for(let j=0;j<=W;j++)T[i][j]-=f*pr[j];}basis[r]=k;};
 const run=(cost,allowed)=>{
  for(let it=0;it<200000;it++){
   const red=new Float64Array(W);
   for(let j=0;j<W;j++)if(allowed(j)){let z=cost[j]||0;for(let i=0;i<m;i++)z-=(cost[basis[i]]||0)*T[i][j];red[j]=z;}
   let k=-1;for(let j=0;j<W;j++)if(allowed(j)&&red[j]<-tol){k=j;break;}
   if(k<0)return 'optimal';
   let r=-1,best=Infinity;
   for(let i=0;i<m;i++)if(T[i][k]>tol){const q=T[i][W]/T[i][k];if(q<best-1e-12||(Math.abs(q-best)<=1e-12&&basis[i]<basis[r])){best=q;r=i;}}
   if(r<0)return 'unbounded';
   pivot(r,k);
  }
  throw new Error('simplex did not terminate');
 };
 const phase1=new Float64Array(W);for(let j=n+slack;j<W;j++)phase1[j]=1;
 run(phase1,()=>true);
 const infeas=basis.reduce((s,b,i)=>s+(b>=n+slack?T[i][W]:0),0);
 if(infeas>1e-7)return {status:'infeasible'};
 // Drive artificial variables out of the basis where possible.
 for(let i=0;i<m;i++)if(basis[i]>=n+slack){for(let j=0;j<n+slack;j++)if(Math.abs(T[i][j])>tol){pivot(i,j);break;}}
 const cost=new Float64Array(W);c.forEach((x,k)=>cost[k]=x);
 if(run(cost,j=>j<n+slack)==='unbounded')return {status:'unbounded'};
 const x=new Float64Array(n);basis.forEach((b,i)=>{if(b<n)x[b]=T[i][W];});
 return {status:'optimal',x:[...x],value:c.reduce((s,ci,k)=>s+ci*x[k],0)};
}

// ---- Panel outcomes ----
export const quorum=K=>Math.floor(K/2)+1;
export function outcome(ballot,A,m){for(let a=0;a<A;a++)if(ballot.filter(x=>x===a).length>=m)return a;return A;}
export function ballots(K,options){const out=[];const rec=(t)=>{if(t.length===K){out.push(t);return;}for(let a=0;a<options;a++)rec([...t,a]);};rec([]);return out;}
export const tv=(p,q)=>p.reduce((s,x,i)=>s+Math.abs(x-q[i]),0)/2;

// Variables are laid out per item; the cost slack e_ija >= q_ija - p_ija makes sum e = sum TV.
function servicerows(N,blocks,c,alpha,total){
 const cover=Array(total).fill(0),risk=Array(total).fill(0);
 for(const {coverage,risky} of blocks){coverage.forEach(([k,w])=>cover[k]+=w/N);risky.forEach(([k,w])=>risk[k]+=w/N);}
 return [{a:cover,op:'>=',b:c},{a:risk,op:'>=',b:0}];
}
// Full ballot-distribution LP: one probability per ballot in (A+1)^K, for every item.
export function tupleLP({p,gold,A,m,c,alpha}){
 const N=p.length,K=p[0].length,O=A+1,all=ballots(K,O),per=all.length+K*O,total=N*per,rows=[],blocks=[],cost=Array(total).fill(0);
 p.forEach((pi,i)=>{
  const base=i*per,e=(j,a)=>base+all.length+j*O+a;
  rows.push({a:Object.assign(Array(total).fill(0),Object.fromEntries(all.map((_,t)=>[base+t,1]))),op:'=',b:1});
  for(let j=0;j<K;j++)for(let a=0;a<O;a++){const row=Array(total).fill(0);all.forEach((t,ti)=>{if(t[j]===a)row[base+ti]=1;});row[e(j,a)]=-1;rows.push({a:row,op:'<=',b:pi[j][a]});cost[e(j,a)]=1/N;}
  const coverage=[],risky=[];
  all.forEach((t,ti)=>{const o=outcome(t,A,m);if(o<A){coverage.push([base+ti,1]);risky.push([base+ti,o===gold[i]?alpha:-(1-alpha)]);}});
  blocks.push({coverage,risky});
 });
 return {c:cost,rows:[...rows,...servicerows(N,blocks,c,alpha,total)]};
}
// Compact LP over outcomes: per item, an event mass s_d for each valid winner d and for abstention
// (d = A), and cells x_{d,j,a} >= 0 (mass of event d on which voter j says a) with
//   sum_a x_{d,j,a} = s_d,  sum_d s_d = 1,
//   winner d:    sum_j x_{d,j,d} >= m s_d,
//   abstention:  sum_j x_{A,j,a} <= (m-1) s_A for every valid a,
// and voter j's law q_ja = sum_d x_{d,j,a}. O(K (A+1)^2) variables per item instead of (A+1)^K.
export function compactLP({p,gold,A,m,c,alpha}){
 const N=p.length,K=p[0].length,O=A+1,per=O+O*K*O+K*O,total=N*per,rows=[],blocks=[],cost=Array(total).fill(0);
 const zero=()=>Array(total).fill(0);
 p.forEach((pi,i)=>{
  const base=i*per,s=d=>base+d,x=(d,j,a)=>base+O+(d*K+j)*O+a,e=(j,a)=>base+O+O*K*O+j*O+a;
  {const row=zero();for(let d=0;d<O;d++)row[s(d)]=1;rows.push({a:row,op:'=',b:1});}
  for(let d=0;d<O;d++)for(let j=0;j<K;j++){const row=zero();for(let a=0;a<O;a++)row[x(d,j,a)]=1;row[s(d)]=-1;rows.push({a:row,op:'=',b:0});}
  for(let d=0;d<A;d++){const row=zero();for(let j=0;j<K;j++)row[x(d,j,d)]=1;row[s(d)]=-m;rows.push({a:row,op:'>=',b:0});}
  for(let a=0;a<A;a++){const row=zero();for(let j=0;j<K;j++)row[x(A,j,a)]=1;row[s(A)]=-(m-1);rows.push({a:row,op:'<=',b:0});}
  for(let j=0;j<K;j++)for(let a=0;a<O;a++){const row=zero();for(let d=0;d<O;d++)row[x(d,j,a)]=1;row[e(j,a)]=-1;rows.push({a:row,op:'<=',b:pi[j][a]});cost[e(j,a)]=1/N;}
  const coverage=[],risky=[];
  for(let d=0;d<A;d++){coverage.push([s(d),1]);risky.push([s(d),d===gold[i]?alpha:-(1-alpha)]);}
  blocks.push({coverage,risky});
 });
 return {c:cost,rows:[...rows,...servicerows(N,blocks,c,alpha,total)]};
}
export const price=problem=>{const r=linprog(problem.c,problem.rows);if(r.status!=='optimal')throw new Error(r.status);return r.value;};

// ---- Shared versus distinct wrong answers ----
// Distinct-wrong transform: keep gold and invalid mass; give voter j's whole wrong mass to a label
// only voter j uses. Output labels: gold first, then one private label per voter, then invalid.
export function privateWrong({p,gold,A}){
 const K=p[0].length,A2=1+K;
 return {A:A2,gold:p.map(()=>0),p:p.map((pi,i)=>pi.map((law,j)=>{const out=Array(A2+1).fill(0);out[0]=law[gold[i]];out[A2]=law[A];out[1+j]=1-law[gold[i]]-law[A];return out;}))};
}
// Saturation lower bounds. g_i = sum_j p_ij(gold), Avail = (1/N) sum_i min(m, g_i).
//   G = max(0, m (1-alpha) c - Avail)    bounds D from below for every panel,
//   P = max(0, (m - alpha) c - Avail)    bounds D from below for panels whose wrong answers never coincide.
// If D = G and D_priv = P with both raw terms >= 0 (and the gold masses agree), then
//   D - D_priv = -(m-1) alpha c. This is conditional: it fails when the bounds are not attained.
export function availableGold({p,gold,m}){return p.reduce((s,pi,i)=>s+Math.min(m,pi.reduce((t,law)=>t+law[gold[i]],0)),0)/p.length;}
export const saturationFull=(I,c,alpha)=>Math.max(0,I.m*(1-alpha)*c-availableGold(I));
export const saturationPrivate=(I,c,alpha)=>Math.max(0,(I.m-alpha)*c-availableGold(I));

// Three voters with success probabilities p1..p3: the probability that at least two succeed ranges
// over [max(0, (S-1)/2, S - min - 1), min(1, S/2, S - max)], S = p1 + p2 + p3, across all couplings.
export function twoOfThree(ps){const S=ps.reduce((a,b)=>a+b,0);return {low:Math.max(0,(S-1)/2,S-Math.min(...ps)-1),high:Math.min(1,S/2,S-Math.max(...ps))};}
