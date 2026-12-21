/** Exact small computations behind the paper pages' figures. None of these values are paper measurements. */
export const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
// A triangle whose closing edge carries the unit gain e^{iθ}: the normalized gain Laplacian I − A/2 has
// eigenvalues 1 − cos((θ + 2πk)/3), k = 0, 1, 2.
export function gainTriangle(degrees=0){
 const a=degrees*Math.PI/180;
 return {degrees,eigenvalues:[0,1,2].map(k=>1-Math.cos((a+2*Math.PI*k)/3)).sort((x,y)=>x-y),balanced:Math.abs(Math.sin(a/2))<1e-9};
}
// Jacobi rotations for a small real symmetric matrix; eigenvalues in increasing order.
export function eigenvaluesSymmetric(matrix){
 const a=matrix.map(r=>r.slice()),n=a.length;
 for(let iter=0;iter<100*n*n;iter++){
  let p=0,q=1,max=0;
  for(let i=0;i<n;i++)for(let j=i+1;j<n;j++)if(Math.abs(a[i][j])>max){max=Math.abs(a[i][j]);p=i;q=j;}
  if(max<1e-12)break;
  const phi=.5*Math.atan2(2*a[p][q],a[q][q]-a[p][p]),c=Math.cos(phi),s=Math.sin(phi),app=a[p][p],aqq=a[q][q],apq=a[p][q];
  for(let k=0;k<n;k++)if(k!==p&&k!==q){const x=a[k][p],y=a[k][q];a[k][p]=a[p][k]=c*x-s*y;a[k][q]=a[q][k]=s*x+c*y;}
  a[p][p]=c*c*app-2*s*c*apq+s*s*aqq;a[q][q]=s*s*app+2*s*c*apq+c*c*aqq;a[p][q]=a[q][p]=0;
 }
 return a.map((r,i)=>Math.abs(r[i])<1e-10?0:r[i]).sort((x,y)=>x-y);
}
// The complete signed graph on four vertices. Frustration (fewest edges to remove for balance) by exhaustive
// switching; the Rayleigh quotient of a switching vector gives ε ≥ nλ₁/4, here ε ≥ λ₁.
export const edges=[[0,1],[0,2],[0,3],[1,2],[1,3],[2,3]];
export function signedGraph(signs=[1,1,1,1,1,1],removed=[]){
 const L=Array.from({length:4},()=>Array(4).fill(0));
 edges.forEach(([u,v],i)=>{if(!removed.includes(i)){L[u][u]++;L[v][v]++;L[u][v]=-signs[i];L[v][u]=-signs[i];}});
 let best=Infinity,repair=[],assignment=[];
 for(let m=0;m<8;m++){
  const x=[1,...[0,1,2].map(k=>(m>>k)&1?-1:1)];
  const bad=edges.flatMap(([u,v],i)=>!removed.includes(i)&&x[u]*x[v]!==signs[i]?[i]:[]);
  if(bad.length<best){best=bad.length;repair=bad;assignment=x;}
 }
 const eig=eigenvaluesSymmetric(L),min=Math.max(0,eig[0]);
 return {matrix:L,eigenvalues:eig,minimum:min,frustration:best,repair,assignment,lowerBound:Math.ceil(4*min/4-1e-9)};
}
// Algorithm 1 of the TMLR paper (square-root natural-gradient VI) on a diagonal Gaussian target, γ = 1.
export const posteriorTarget={mean:[1,-.5],h:[1,7]};
export function posteriorStep(state,method='natural',rate=.07){
 const {mean,h}=posteriorTarget,m=state.m.slice(),c=state.c.slice();
 // Both updates use the old c.
 return {m:m.map((v,i)=>v-rate*(method==='natural'?c[i]**2:1)*h[i]*(v-mean[i])),
  c:c.map((v,i)=>method==='natural'?v-rate*.5*v*(h[i]*v*v-1):v-rate*(h[i]*v-1/v))};
}
export function posteriorKL(state){
 return .5*state.m.reduce((sum,m,i)=>sum+posteriorTarget.h[i]*(m-posteriorTarget.mean[i])**2+posteriorTarget.h[i]*state.c[i]**2-Math.log(posteriorTarget.h[i]*state.c[i]**2)-1,0);
}
export function posteriorExample(steps=0,method='natural'){
 let s={m:[-2,1.5],c:[.8,.45]},path=[s],loss=[posteriorKL(s)];
 for(let t=0;t<steps;t++){s=posteriorStep(s,method);path.push(s);loss.push(posteriorKL(s));}
 return {...s,steps,path,loss,kl:loss.at(-1)};
}
