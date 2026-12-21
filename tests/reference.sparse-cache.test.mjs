import test from 'node:test';
import assert from 'node:assert/strict';
import {rng} from './reference/random.mjs';
import * as S from './reference/sparse-cache.mjs';

const close=(a,b,tol=1e-9)=>assert.ok(Math.abs(a-b)<=tol*(1+Math.abs(a)+Math.abs(b)),`${a} vs ${b}`);
const within=(x,{low,high},tol=1e-9)=>assert.ok(x>=low*(1-tol)-1e-15&&x<=high*(1+tol)+1e-15,`${x} not in [${low}, ${high}]`);

// A random tail with d entries in [0, h] and total m: scale random weights, then fill to the cap.
function tail(r,m,h,d,spread=3){
 let w=Array.from({length:d},()=>r.uniform(0,1)**spread),t=Array(d).fill(0),free=[...Array(d).keys()],left=m;
 for(;;){
  const s=free.reduce((a,i)=>a+w[i],0),over=free.filter(i=>left*w[i]/s>h);
  if(!over.length){free.forEach(i=>t[i]=left*w[i]/s);return t;}
  over.forEach(i=>{t[i]=h;left-=h;});free=free.filter(i=>!over.includes(i));
 }
}
function setting(r){const d=r.int(2,40),h=r.uniform(.002,.3),m=r.uniform(.02,1)*d*h;return {d,h,m:Math.min(m,.95)};}

test('tempering is a power map, and the tempered tail mass is Phi_a/(S_a + Phi_a)',()=>{
 const r=rng(41);
 for(let n=0;n<2000;n++){
  const V=r.int(3,30),K=r.int(1,V-1),p0=r.vector(V).map(x=>Math.exp(2*x)),z=p0.reduce((a,b)=>a+b,0),p=p0.map(x=>x/z).sort((a,b)=>b-a);
  const a=r.uniform(.2,4),head=p.slice(0,K),rest=p.slice(K),m=rest.reduce((x,y)=>x+y,0);
  const mt=S.temper(p,a).slice(K).reduce((x,y)=>x+y,0),Sa=S.powerSum(head,a),Phi=S.powerSum(rest,a);
  close(mt,S.massFrom(Sa,Phi),1e-12);
  const condTail=rest.map(x=>x/m),condHead=head.map(x=>x/(1-m));
  close(S.logit(mt),a*S.logit(m)+Math.log(S.powerSum(condTail,a))-Math.log(S.powerSum(condHead,a)),1e-9);
 }
});

test('one stored mass: every feasible tail lies between the uniform and the cap-packed tail, in the right order',()=>{
 const r=rng(42);
 for(let n=0;n<3000;n++){
  const {d,h,m}=setting(r),a=r.uniform(.1,4),t=tail(r,m,h,d,r.uniform(.2,6));
  close(t.reduce((x,y)=>x+y,0),m,1e-9);assert.ok(t.every(x=>x>=0&&x<=h*(1+1e-12)));
  const b=S.oneMassBounds(m,h,d,a);within(S.powerSum(t,a),b);
  // The uniform tail is the lower end when a >= 1 and the upper end when a <= 1.
  const L=S.powerSum(S.uniformTail(m,d),a),U=S.powerSum(S.packedTail(m,h,d),a);
  close(a>=1?b.low:b.high,L,1e-10);close(a>=1?b.high:b.low,U,1e-10);
  close(S.oneMassBounds(m,h,d,1).low,m,1e-12);close(S.oneMassBounds(m,h,d,1).high,m,1e-12);
 }
});

// Pairwise exchange search: move mass between two entries, keep the best of a grid of splits.
function optimise(t,h,a,sign,sweeps=60){
 t=[...t];
 for(let s=0;s<sweeps;s++)for(let i=0;i<t.length;i++)for(let j=i+1;j<t.length;j++){
  const tot=t[i]+t[j],lo=Math.max(0,tot-h),hi=Math.min(h,tot);let best=t[i],val=sign*(t[i]**a+t[j]**a);
  for(let k=0;k<=24;k++){const x=lo+(hi-lo)*k/24,v=sign*(x**a+(tot-x)**a);if(v>val+1e-15){val=v;best=x;}}
  t[i]=best;t[j]=tot-best;
 }
 return S.powerSum(t,a);
}
test('the one-mass bounds are sharp: an optimiser over feasible tails reaches both ends and no further',()=>{
 const r=rng(43);
 for(let n=0;n<120;n++){
  const {d,h,m}=setting(r),a=r.next()<.5?r.uniform(.2,.95):r.uniform(1.05,3.5),start=tail(r,m,h,Math.min(d,14),1);
  const D=start.length,mm=start.reduce((x,y)=>x+y,0),b=S.oneMassBounds(mm,h,D,a);
  const top=optimise(start,h,a,1),bottom=optimise(start,h,a,-1);
  assert.ok(top<=b.high*(1+1e-9)&&bottom>=b.low*(1-1e-9));
  close(top,b.high,2e-3);close(bottom,b.low,2e-3);
 }
});

test('one mass leaves a whole interval of tempered tail masses whenever T differs from the anchor',()=>{
 const r=rng(44);
 for(let n=0;n<500;n++){
  const K=r.int(1,6),head=Array.from({length:K},()=>r.uniform(.05,1)),{d}=setting(r);
  const hs=head.reduce((a,b)=>a+b,0),m=r.uniform(.05,.6);head.forEach((x,i)=>head[i]=x/hs*(1-m));
  const h=Math.min(...head);if(m>=d*h)continue;
  const a=r.uniform(.3,3);if(Math.abs(a-1)<.05)continue;
  const b=S.oneMassBounds(m,h,d,a),Sa=S.powerSum(head,a);
  const t=tail(r,m,h,d,2),mt=S.massFrom(Sa,S.powerSum(t,a));
  assert.ok(mt>=S.massFrom(Sa,b.low)-1e-12&&mt<=S.massFrom(Sa,b.high)+1e-12);
  assert.ok(S.massFrom(Sa,b.high)-S.massFrom(Sa,b.low)>0);
 }
});

test('two stored masses: Hoelder and the two-point bound bracket the tail, in an order that flips outside 1 <= a <= 2',()=>{
 const r=rng(45);
 for(let n=0;n<4000;n++){
  const {d,h,m}=setting(r),t=tail(r,m,h,d,r.uniform(.2,6)).map(x=>Math.max(x,1e-9)),a=r.uniform(.1,4);
  const M1=S.powerSum(t,1),M2=S.powerSum(t,2),Phi=S.powerSum(t,a),hh=Math.max(h,...t);
  // Feasibility of the moments.
  const s1=M1/hh,s2=M2/hh**2;assert.ok(s1<=d+1e-9&&s1*s1/d<=s2*(1+1e-9)&&s2<=s1*(1+1e-9));
  within(Phi,S.twoMassBounds(M1,M2,hh,d,a),1e-7);
  const c=S.combinedBounds(M1,M2,hh,d,a),o=S.oneMassBounds(M1,hh,d,a);within(Phi,c,1e-7);
  assert.ok(c.high-c.low<=o.high-o.low+1e-12);
 }
});

test('the two-mass interval has zero width at both stored temperatures',()=>{
 const r=rng(46);
 for(let n=0;n<1000;n++){
  const {d,h,m}=setting(r),t=tail(r,m,h,d,2).map(x=>Math.max(x,1e-9)),M1=S.powerSum(t,1),M2=S.powerSum(t,2),hh=Math.max(h,...t);
  for(const a of [1,2]){const c=S.combinedBounds(M1,M2,hh,d,a);close(c.low,c.high,1e-8);close(c.low,S.powerSum(t,a),1e-8);}
 }
});

test('the second moment follows from the second stored mass and the head',()=>{
 const r=rng(47);
 for(let n=0;n<1000;n++){
  const V=r.int(4,40),K=r.int(1,V-2),p0=r.vector(V).map(x=>Math.exp(1.5*x)),z=p0.reduce((a,b)=>a+b,0),p=p0.map(x=>x/z).sort((a,b)=>b-a);
  const m1=S.temper(p,2).slice(K).reduce((a,b)=>a+b,0);
  close(S.secondMoment(m1,S.powerSum(p.slice(0,K),2)),S.powerSum(p.slice(K),2),1e-10);
 }
});

test('both two-mass bounds are attained when their multiplicities are whole numbers',()=>{
 const r=rng(48);
 for(let n=0;n<1000;n++){
  const d=r.int(2,30),h=r.uniform(.01,.2),a=r.uniform(.1,4);
  // Hoelder: k equal entries v <= h, the rest zero; then k = M1^2/M2.
  const k=r.int(1,d),v=r.uniform(.1,1)*h,eq=[...Array(k).fill(v),...Array(d-k).fill(0)];
  close(S.powerSum(eq,a),S.holder(k*v,k*v*v,a),1e-10);
  // Two-point: W2 entries at the cap, the other W1 = d - W2 at x h with 0 < x < 1.
  const W2=r.int(0,d-1),x=r.uniform(.01,.99),two=[...Array(W2).fill(h),...Array(d-W2).fill(x*h)];
  const M1=S.powerSum(two,1),M2=S.powerSum(two,2),f=S.twoPointTail(M1,M2,h,d);
  close(f.W2,W2,1e-8);close(f.W1,d-W2,1e-8);close(f.x,x,1e-8);
  close(S.powerSum(two,a),S.twoPoint(M1,M2,h,d,a),1e-8);
 }
});

test('between the stored temperatures the two-mass bounds are strictly tighter than both uniform one-mass bounds',()=>{
 const r=rng(49);let seen=0;
 for(let n=0;n<3000;n++){
  const {d,h,m}=setting(r),t=tail(r,m,h,d,r.uniform(.5,4)).map(x=>Math.max(x,1e-6)),hh=Math.max(...t)*1.001;
  const M1=S.powerSum(t,1),M2=S.powerSum(t,2);
  if(!(M1*M1<d*M2*(1-1e-6)&&M2<M1*hh*(1-1e-6)&&M1<d*hh*(1-1e-6)))continue;
  const a=r.uniform(1.01,1.99);
  // Uniform bounds: from M1 at power a (a lower bound) and from M2 at power a/2 (an upper bound).
  assert.ok(S.twoPoint(M1,M2,hh,d,a)>d**(1-a)*M1**a*(1+1e-12));
  assert.ok(S.holder(M1,M2,a)<d**(1-a/2)*M2**(a/2)*(1-1e-12));
  seen++;
 }
 assert.ok(seen>1000);
});
