import test from 'node:test';
import assert from 'node:assert/strict';
import {rng} from './reference/random.mjs';
import * as V from './reference/reliable-majority.mjs';

const close=(a,b,tol=1e-7)=>assert.ok(Math.abs(a-b)<=tol*(1+Math.abs(a)+Math.abs(b)),`${a} vs ${b}`);
const law=(r,O,peak=2)=>{const w=Array.from({length:O},()=>r.uniform(0,1)**peak),s=w.reduce((a,b)=>a+b,0);return w.map(x=>x/s);};
function instance(r,{K=3,A=r.int(1,3),N=r.int(1,2)}={}){
 const p=Array.from({length:N},()=>Array.from({length:K},()=>law(r,A+1,r.uniform(.5,4))));
 return {p,gold:p.map(()=>r.int(0,A-1)),A,m:V.quorum(K),c:r.uniform(.2,.98),alpha:r.uniform(0,.3)};
}

test('the simplex solves small linear programmes to their brute-force optimum',()=>{
 const r=rng(51);
 for(let n=0;n<300;n++){
  // minimise c.x over a box cut by one random half-plane; brute force on a fine grid of vertices.
  const c=[r.normal(),r.normal()],a=[r.uniform(.1,1),r.uniform(.1,1)],b=r.uniform(.2,1.5);
  const res=V.linprog(c,[{a:[1,0],op:'<=',b:1},{a:[0,1],op:'<=',b:1},{a,op:'>=',b}]);
  if(a[0]+a[1]<b){assert.equal(res.status,'infeasible');continue;}
  const pts=[[0,0],[1,0],[0,1],[1,1],[b/a[0],0],[0,b/a[1]],[1,(b-a[0])/a[1]],[(b-a[1])/a[0],1]].filter(([x,y])=>x>=-1e-12&&y>=-1e-12&&x<=1+1e-12&&y<=1+1e-12&&a[0]*x+a[1]*y>=b-1e-12);
  close(res.value,Math.min(...pts.map(([x,y])=>c[0]*x+c[1]*y)),1e-9);
 }
});

test('strict majority has at most one winner, and invalid answers never win',()=>{
 for(const K of [1,2,3,4,5])for(const t of V.ballots(K,4)){
  const m=V.quorum(K),winners=[0,1,2].filter(a=>t.filter(x=>x===a).length>=m);
  assert.ok(winners.length<=1);assert.equal(V.outcome(t,3,m),winners.length?winners[0]:3);
 }
});

test('the compact event-flow programme has the same optimum as the full ballot-distribution programme',()=>{
 const r=rng(52);let positive=0;
 for(let n=0;n<70;n++){
  const I=instance(r),d=V.price(V.compactLP(I));
  close(d,V.price(V.tupleLP(I)),1e-6);positive+=d>1e-6;
 }
 for(let n=0;n<6;n++){const I=instance(r,{K:5,A:2,N:1});close(V.price(V.compactLP(I)),V.price(V.tupleLP(I)),1e-6);}
 assert.ok(positive>20,`${positive} instances needed edits`);
});

test('the price is total variation: the optimum equals the summed distances of the chosen laws',()=>{
 const r=rng(53);
 for(let n=0;n<40;n++){
  const I=instance(r),P=V.tupleLP(I),res=V.linprog(P.c,P.rows),K=I.p[0].length,O=I.A+1,all=V.ballots(K,O),per=all.length+K*O;
  let total=0;
  I.p.forEach((pi,i)=>{for(let j=0;j<K;j++){const q=Array.from({length:O},(_,a)=>all.reduce((s,t,ti)=>s+(t[j]===a?res.x[i*per+ti]:0),0));total+=V.tv(pi[j],q);}});
  close(res.value,total/I.p.length,1e-6);
 }
});

test('three voters with three distinct wrong answers: both prices are 1.755 and the gap identity fails',()=>{
 const p=[[0,1,2].map(j=>[0,0,0,0,0].map((_,a)=>a===j+1?1:0))],I={p,gold:[0],A:4,m:2,c:.9,alpha:.05};
 const D=V.price(V.compactLP(I)),Pr=V.privateWrong(I),Dp=V.price(V.compactLP({...Pr,m:2,c:.9,alpha:.05}));
 close(D,1.755,1e-9);close(Dp,1.755,1e-9);
 close(V.saturationFull(I,.9,.05),1.71,1e-12);close(V.saturationPrivate(I,.9,.05),1.755,1e-12);
 assert.ok(Math.abs((D-Dp)-(-(2-1)*.05*.9))>.04);
});

test('saturation bounds hold everywhere, and the shared-minus-private identity holds exactly when both are attained',()=>{
 const r=rng(54);let attained=0;
 for(let n=0;n<160;n++){
  const I=instance(r,{A:r.int(2,3),N:1});I.c=r.uniform(.6,.98);
  // Weak gold mass makes coverage expensive, which is where the bounds can bind.
  I.p=I.p.map((pi,i)=>pi.map(l=>{const s=r.uniform(0,.5),g=l[I.gold[i]]*s,out=l.map((x,a)=>a===I.gold[i]?g:x*(1-g)/(1-l[I.gold[i]]));return out;}));
  const D=V.price(V.compactLP(I)),Pr={...V.privateWrong(I),m:I.m,c:I.c,alpha:I.alpha},Dp=V.price(V.compactLP(Pr));
  const G=V.saturationFull(I,I.c,I.alpha),P=V.saturationPrivate(Pr,I.c,I.alpha);
  assert.ok(G<=D+1e-7&&P<=Dp+1e-7,JSON.stringify({G,D,P,Dp}));
  close(V.availableGold(I),V.availableGold(Pr),1e-12);
  const rawG=I.m*(1-I.alpha)*I.c-V.availableGold(I),rawP=(I.m-I.alpha)*I.c-V.availableGold(I);
  if(Math.abs(D-G)<1e-7&&Math.abs(Dp-P)<1e-7&&rawG>=0&&rawP>=0){attained++;close(D-Dp,-(I.m-1)*I.alpha*I.c,1e-6);}
 }
 assert.ok(attained>=5,`only ${attained} attained cases`);
});

test('two-of-three agreement: the sharp range over all couplings of three voters',()=>{
 const r=rng(55),outcomes=V.ballots(3,2);
 for(let n=0;n<300;n++){
  const ps=[r.uniform(0,1),r.uniform(0,1),r.uniform(0,1)];
  const rows=[{a:outcomes.map(()=>1),op:'=',b:1},...ps.map((q,j)=>({a:outcomes.map(t=>t[j]===1?1:0),op:'=',b:q}))];
  const two=outcomes.map(t=>t.filter(x=>x===1).length>=2?1:0);
  const lo=V.linprog(two,rows).value,hi=-V.linprog(two.map(x=>-x),rows).value,b=V.twoOfThree(ps);
  close(lo,b.low,1e-9);close(hi,b.high,1e-9);
 }
});

test('a shared wrong answer can save edits or cost them, depending on which target binds',()=>{
 // Two voters lean to the same wrong label, the third to a different one.
 const p=[[[.3,.6,0,.1],[.3,.6,0,.1],[.3,0,.6,.1]]];
 const prices=(c,alpha)=>{const I={p,gold:[0],A:3,m:2,c,alpha};return [V.price(V.compactLP(I)),V.price(V.compactLP({...V.privateWrong(I),m:2,c,alpha}))];};
 // Coverage binds: the shared wrong pair is a free quorum, and both saturation bounds are attained.
 const [D,Dp]=prices(.9,.05);close(D,.81,1e-9);close(Dp,.855,1e-9);close(D-Dp,-(2-1)*.05*.9,1e-9);
 // Risk binds: the shared pair forms wrong majorities that must be broken; private answers need nothing.
 const [D2,Dp2]=prices(.3,.01);assert.ok(D2>.19&&Dp2<1e-9,`${D2} ${Dp2}`);
});
