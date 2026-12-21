import test from 'node:test';
import assert from 'node:assert/strict';
import {rng} from './reference/random.mjs';
import * as D from './reference/signed-drift.mjs';

const close=(a,b,tol=1e-9)=>assert.ok(Math.abs(a-b)<=tol*(1+Math.abs(a)+Math.abs(b)),`${a} vs ${b}`);
function instance(r){
 const n=r.int(2,9),d=r.int(1,4),e=r.int(1,4);
 const X=Array.from({length:n},()=>r.vector(d)),R=Array.from({length:n},()=>r.vector(e));
 const w=Array.from({length:n},()=>r.uniform(.05,1)),t=w.reduce((a,b)=>a+b,0);
 return {X,R,p:w.map(x=>x/t),lambda:r.uniform(.01,3),q:r.vector(d).map(x=>x*r.uniform(.2,4)),n,d,e};
}
// Weighted least squares with an unpenalised intercept, solved from its normal equations
// on the raw (uncentred) features: an independent route to the same prediction.
function directRidge({X,R,p,lambda,q}){
 const d=X[0].length,phi=x=>[...x,1];
 const A=Array.from({length:d+1},(_,a)=>Array.from({length:d+1},(_,b)=>X.reduce((s,x,i)=>s+p[i]*phi(x)[a]*phi(x)[b],0)+(a===b&&a<d?lambda:0)));
 const B=Array.from({length:d+1},(_,a)=>R[0].map((_,k)=>X.reduce((s,x,i)=>s+p[i]*phi(x)[a]*R[i][k],0)));
 const theta=D.solve(A,B);
 return R[0].map((_,k)=>phi(q).reduce((s,f,a)=>s+f*theta[a][k],0));
}

test('the one-dimensional witness: two equally weighted arrows at 0 and 1, the class at 2, ridge 1/4',()=>{
 const {weights,defect}=D.arrowWeights([[0],[1]],[.5,.5],.25,[2]);
 close(weights[0],-1/4,1e-14);close(weights[1],5/4,1e-14);close(defect[0],-1/4*3,1e-14);
});

test('a ridge drift update is a signed affine combination of the arrows, and equals a direct ridge solve',()=>{
 const r=rng(31);let negative=0;
 for(let k=0;k<3000;k++){
  const I=instance(r),move=D.ridgeDisplacement(I.X,I.R,I.p,I.lambda,I.q),direct=directRidge(I);
  move.forEach((x,i)=>close(x,direct[i],1e-8));
  const {weights,defect}=D.arrowWeights(I.X,I.p,I.lambda,I.q);
  close(weights.reduce((a,b)=>a+b,0),1,1e-10);
  move.forEach((x,c)=>close(x,weights.reduce((s,l,i)=>s+l*I.R[i][c],0),1e-8));
  I.q.forEach((x,c)=>close(weights.reduce((s,l,i)=>s+l*I.X[i][c],0)-x,defect[c],1e-8));
  if(weights.some(l=>l<-1e-9))negative++;
 }
 assert.ok(negative>300,`only ${negative} instances had a negative weight`);
});

test('at the weighted mean of the inputs the weights are the input weights themselves',()=>{
 const r=rng(32);
 for(let k=0;k<500;k++){const I=instance(r),xbar=I.X[0].map((_,c)=>I.X.reduce((s,x,i)=>s+I.p[i]*x[c],0));D.arrowWeights(I.X,I.p,I.lambda,xbar).weights.forEach((l,i)=>close(l,I.p[i],1e-10));}
});

test('the shared fit with a shrunk own-class correction has weights l(q) + (a/h)[own] - a l(mean own x)',()=>{
 const r=rng(33);
 for(let k=0;k<2000;k++){
  const I=instance(r),h=r.int(0,I.n),own=[...Array(I.n).keys()].sort(()=>r.next()-.5).slice(0,h),kappa=r.uniform(.1,5);
  const move=D.sharedDisplacement(I.X,I.R,I.p,I.lambda,I.q,own,kappa),w=D.sharedWeights(I.X,I.p,I.lambda,I.q,own,kappa);
  close(w.reduce((a,b)=>a+b,0),1,1e-10);
  move.forEach((x,c)=>close(x,w.reduce((s,l,i)=>s+l*I.R[i][c],0),1e-8));
  // With a single own arrow the correction weighs it by 1/(1+kappa).
  if(h===1)close(D.ownWeight(1,kappa),1/(1+kappa));
 }
});

test('the own-class leverage h/(h+kappa)^2 peaks at h = kappa, at 1/(4 kappa)',()=>{
 for(let kappa=1;kappa<=12;kappa++){
  const values=Array.from({length:200},(_,h)=>D.ownLeverage(h,kappa)),best=values.indexOf(Math.max(...values));
  assert.equal(best,kappa);close(values[best],1/(4*kappa),1e-15);
  // It is the squared-weight sum of h equal weights alpha/h.
  for(const h of [1,3,7])close(D.ownLeverage(h,kappa),h*(D.ownWeight(h,kappa)/h)**2,1e-15);
 }
 const r=rng(34);
 for(let k=0;k<2000;k++){const kappa=r.uniform(.1,20),h=r.uniform(0,60);assert.ok(D.ownLeverage(h,kappa)<=1/(4*kappa)+1e-15);}
});
