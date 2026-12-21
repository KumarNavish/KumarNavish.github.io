import test from 'node:test';
import assert from 'node:assert/strict';
import {rng} from './reference/random.mjs';
import * as M from './reference/silent-memory.mjs';

const close=(a,b,tol=1e-9)=>assert.ok(Math.abs(a-b)<=tol*(1+Math.abs(a)+Math.abs(b)),`${a} vs ${b}`);

test('the logit gradient norm sits between sqrt(C/(C-1)) and sqrt(2) times the off-class mass',()=>{
 const r=rng(11);
 for(let n=0;n<4000;n++){
  const C=r.int(2,12),z=r.vector(C).map(x=>x*r.uniform(.1,15)),y=r.int(0,C-1);
  const l=M.crossEntropy(z,y),g=M.norm(M.logitGradient(z,y)),b=M.gradientBounds(l,C);
  close(-Math.expm1(-l),M.softmax(z).reduce((s,x,j)=>j===y?s:s+x,0),1e-9);
  assert.ok(b.lower<=g*(1+1e-9)&&g<=b.upper*(1+1e-9)&&b.upper<=b.linear+1e-15,JSON.stringify({C,l,g,b}));
  if(C===2)close(g,b.upper,1e-12);
 }
});

test('both gradient bounds are attained: uniform off-class mass for the lower, one rival class for the upper',()=>{
 const r=rng(12);
 for(let n=0;n<200;n++){
  const C=r.int(3,9),gap=r.uniform(-3,6);
  const uniform=Array.from({length:C},(_,j)=>j?0:gap);
  const l=M.crossEntropy(uniform,0);close(M.norm(M.logitGradient(uniform,0)),M.gradientBounds(l,C).lower,1e-12);
  // One rival class and the rest pushed far down: the norm approaches the upper bound.
  const rival=Array.from({length:C},(_,j)=>j===0?gap:j===1?0:-60);
  const l2=M.crossEntropy(rival,0);close(M.norm(M.logitGradient(rival,0)),M.gradientBounds(l2,C).upper,1e-9);
 }
});

// Largest singular value by power iteration on J^T J.
function opNorm(J){
 let v=J[0].map(()=>1);
 for(let k=0;k<300;k++){const Jv=J.map(row=>M.dot(row,v)),w=v.map((_,c)=>J.reduce((s,row,i)=>s+row[c]*Jv[i],0)),n=M.norm(w);if(!n)return 0;v=w.map(x=>x/n);}
 return M.norm(J.map(row=>M.dot(row,v)));
}
test('replay gradient bound for arbitrary linear maps: triangle inequality, then Jensen on the mean loss',()=>{
 const r=rng(13);
 for(let n=0;n<300;n++){
  const C=r.int(2,6),P=r.int(1,8),m=r.int(1,12);
  const items=Array.from({length:m},()=>({z:r.vector(C).map(x=>x*r.uniform(.1,8)),y:r.int(0,C-1),J:Array.from({length:P},()=>r.vector(C))}));
  const Jmax=Math.max(...items.map(i=>opNorm(i.J)));
  const losses=items.map(i=>M.crossEntropy(i.z,i.y)),L=losses.reduce((a,b)=>a+b,0)/m;
  const g=Array(P).fill(0);
  for(const it of items){const e=M.logitGradient(it.z,it.y);it.J.forEach((row,k)=>{g[k]+=M.dot(row,e)/m;});}
  // Jensen step on its own: the mean of (1 - e^-l_i) never exceeds 1 - e^-(mean l_i).
  assert.ok(losses.reduce((s,l)=>s+1-Math.exp(-l),0)/m<=1-Math.exp(-L)+1e-12);
  assert.ok(M.norm(g)<=M.replayBound(Jmax,L)*(1+1e-6)+1e-12,`${M.norm(g)} > ${M.replayBound(Jmax,L)}`);
  assert.ok(M.replayBound(Jmax,L)<=Math.SQRT2*Jmax*L+1e-12);
 }
});

// A separable memory for a bias-free linear softmax model, with a known unit-norm separator.
function memory(r,C,d,count){
 const Ws=Array.from({length:C},()=>r.vector(d)),f=M.frobenius(Ws);Ws.forEach(row=>row.forEach((_,k)=>row[k]/=f));
 const H=[],Y=[];
 while(H.length<count){
  const h=r.vector(d).map(x=>x*r.uniform(.5,2)),s=M.logits(Ws,h),y=s.indexOf(Math.max(...s));
  const margin=Math.min(...s.map((x,c)=>c===y?Infinity:s[y]-x));
  if(margin>.15){H.push(h);Y.push(y);}
 }
 const gamma=Math.min(...H.map((h,i)=>{const s=M.logits(Ws,h);return Math.min(...s.map((x,c)=>c===Y[i]?Infinity:s[Y[i]]-x));}));
 return {Ws,H,Y,gamma,R:Math.max(...H.map(M.norm))};
}
test('trained by gradient descent, the memory gradient stays under its bound and fades as the memory is fitted',()=>{
 const r=rng(14);
 for(let run=0;run<6;run++){
  const C=r.int(2,4),d=r.int(2,4),{Ws,H,Y,gamma,R}=memory(r,C,d,r.int(4,10));
  let W=Array.from({length:C},()=>Array(d).fill(0)),first=null,last=null;
  for(let step=0;step<3000;step++){
   const L=M.memoryLoss(W,H,Y),G=M.memoryGradient(W,H,Y),g=M.frobenius(G);
   // J_i maps a logit gradient e to e h_i^T, so J_max = max ||h_i|| = R.
   assert.ok(g<=M.replayBound(R,L)*(1+1e-9),`step ${step}: ${g} > ${M.replayBound(R,L)}`);
   if(g>0)assert.ok(-M.inner(G,Ws)/g>=M.alignmentFloor(gamma,R)*(1-1e-9),'normalised direction keeps its margin');
   if(step===0)first={L,g};last={L,g};
   W=W.map((row,c)=>row.map((w,k)=>w-2*G[c][k]));
  }
  assert.ok(last.L<first.L/20&&last.g<first.g/10,JSON.stringify({first,last}));
 }
});

const params=r=>({Rstar:r.uniform(0,2),sigma:r.uniform(.1,3),kappa:r.uniform(.1,3),lambda:r.uniform(.05,3),gamma:r.uniform(0,3),ustar:r.uniform(-2,2),vhat:r.vector(r.int(1,4)).map(x=>x*r.uniform(.2,2)),Vview:r.uniform(0,.3)});
test('the fresh-view optimum is the unique minimiser of the regularised memory objective',()=>{
 const r=rng(21);
 for(let n=0;n<200;n++){
  const P=params(r),s=r.uniform(0,4);
  // Minimise Q_s by plain gradient descent from a random start, using only its definition.
  let u=r.normal(),v=r.vector(P.vhat.length);const eta=.4/(P.kappa+P.gamma*s+P.lambda+s+1);
  for(let k=0;k<6000;k++){
   const du=2*P.kappa*(u-P.ustar)+2*P.gamma*s*u,dv=v.map((x,i)=>2*P.lambda*(x-P.vhat[i])+2*s*x);
   u-=eta*du;v=v.map((x,i)=>x-eta*dv[i]);
  }
  const f=M.freshState(P,s);
  close(u,f.u,1e-7);v.forEach((x,i)=>close(x,f.v[i],1e-7));
  close(M.shrink(P.lambda,s),P.lambda/(P.lambda+s));
  for(let k=0;k<5;k++){const du=r.normal()*.1,dv=r.vector(v.length).map(x=>x*.1);assert.ok(M.objective(P,s,f.u+du,f.v.map((x,i)=>x+dv[i]))>M.objective(P,s,f.u,f.v));}
 }
});

test('closed forms for the stored gap, the view cost and the change in probe loss match their definitions',()=>{
 const r=rng(22);
 for(let n=0;n<2000;n++){
  const P=params(r),s=r.uniform(.01,5),beta=r.uniform(0,1);
  const st=M.storedState(P,beta),fr=M.freshState(P,s);
  close(M.probeLoss(P,st.u,st.v)-M.memLoss(P,st.u,st.v),M.storedGap(P,beta));
  // View cost = class damage of the fresh optimum (against exact class acquisition) + variance floor.
  close(M.probeLoss(P,fr.u,fr.v)-M.probeLoss(P,P.ustar,fr.v)+P.Vview,M.viewCost(P,s));
  close(M.probeLoss(P,fr.u,fr.v)+P.Vview-M.probeLoss(P,st.u,st.v),M.deltaProbe(P,s,beta));
 }
});

test('two-condition sign law: fresh wins iff the gap clears tau0 and the view cost, iff the gap clears tau(C)',()=>{
 const r=rng(23);let wins=0,band=0,never=0;
 for(let n=0;n<20000;n++){
  const P=params(r),s=r.uniform(.01,5),beta=r.uniform(0,1);
  const st=M.storedState(P,beta),fr=M.freshState(P,s);
  const delta=M.probeLoss(P,fr.u,fr.v)+P.Vview-M.probeLoss(P,st.u,st.v);
  if(Math.abs(delta)<1e-9)continue;
  const gap=M.probeLoss(P,st.u,st.v)-M.memLoss(P,st.u,st.v),gs=M.shrink(P.lambda,s);
  const both=gap>M.tau0(P,s)&&M.viewCost(P,s)<(beta*beta-gs*gs)*M.V(P);
  assert.equal(delta<0,both);assert.equal(delta<0,gap>M.tau(P,s));
  wins+=delta<0;
  // Stored wins on the band between tau0 and tau(C) when the view costs something.
  if(gap>M.tau0(P,s)&&gap<M.tau(P,s)){band++;assert.ok(delta>0);}
  if(M.tau(P,s)===Infinity){never++;assert.ok(delta>0);}
 }
 assert.ok(wins>500&&band>500&&never>100,JSON.stringify({wins,band,never}));
});

test('the stored gap increases strictly with fitting progress on [0,1]',()=>{
 const r=rng(24);
 for(let n=0;n<500;n++){const P=params(r),a=r.uniform(0,1),b=r.uniform(0,1);if(a!==b)assert.equal(M.storedGap(P,a)<M.storedGap(P,b),a<b);}
});

test('fitting speed moves the crossover replay count as 1/c but leaves the gap threshold where it was',()=>{
 const r=rng(25),fit=x=>1-Math.exp(-x),inverse=y=>-Math.log(1-y);
 let checked=0;
 for(let n=0;n<400&&checked<60;n++){
  const P=params(r),s=r.uniform(.05,5);
  if(M.shrink(P.lambda,s)**2+M.viewCost(P,s)/M.V(P)>=.98)continue;
  const delta=(c,rho)=>{const b=fit(c*rho),st=M.storedState(P,b),fr=M.freshState(P,s);return M.probeLoss(P,fr.u,fr.v)+P.Vview-M.probeLoss(P,st.u,st.v);};
  const crossings=[];
  for(const c of [r.uniform(.2,1),r.uniform(1,5)]){
   let lo=0,hi=1;while(delta(c,hi)>=0)hi*=2;
   for(let k=0;k<200;k++){const mid=(lo+hi)/2;if(delta(c,mid)>=0)lo=mid;else hi=mid;}
   const st=M.storedState(P,fit(c*hi));
   crossings.push({c,rho:hi,gap:M.probeLoss(P,st.u,st.v)-M.memLoss(P,st.u,st.v)});
   close(hi,M.rhoStar(P,s,inverse,c),1e-8);
  }
  close(crossings[0].rho*crossings[0].c,crossings[1].rho*crossings[1].c,1e-8);
  close(crossings[0].gap,crossings[1].gap,1e-7);close(crossings[0].gap,M.tau(P,s),1e-7);
  checked++;
 }
 assert.ok(checked>=60);
});

test('a stronger fresh-view schedule can lower the probe loss while the gap rises',()=>{
 const P={Rstar:1,sigma:1,kappa:1,lambda:1,gamma:1,ustar:1,vhat:[1],Vview:0};
 const at=s=>{const f=M.freshState(P,s);return {probe:M.probeLoss(P,f.u,f.v),mem:M.memLoss(P,f.u,f.v)};};
 const a=at(1),b=at(3);
 close(a.probe,3/2);close(b.probe,13/8);close(a.mem,1/2);close(b.mem,9/8);
 // Read from s = 3 to s = 1: probe loss falls, and the gap (probe minus memory) rises, from 1/2 to 1.
 assert.ok(a.probe<b.probe&&a.probe-a.mem>b.probe-b.mem);
 // Model-free form: probe falls while the gap rises iff memory loss falls by more than probe loss.
 const r=rng(26);
 for(let n=0;n<5000;n++){const [pa,pb,ma,mb]=r.vector(4);assert.equal(pa-pb<0&&(pa-ma)-(pb-mb)>0,ma-mb<pa-pb&&pa-pb<0);}
});
