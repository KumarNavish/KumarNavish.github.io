// Each chapter's model, held to the reference mathematics in tests/reference/ (the arbiter).
// Every check reads what the chapter shows: the numbers it writes, the sentence it chooses
// and the shapes it draws come from these model values.
import test from 'node:test';
import assert from 'node:assert/strict';
import {rng} from './reference/random.mjs';
import * as memoryRef from './reference/silent-memory.mjs';
import * as driftRef from './reference/signed-drift.mjs';
import * as cacheRef from './reference/sparse-cache.mjs';
import * as majorityRef from './reference/majority.mjs';
import * as memory from '../chapters/silent-memory/model.mjs';
import * as drift from '../chapters/signed-drift/model.mjs';
import * as cache from '../chapters/sparse-cache/model.mjs';
import * as votes from '../chapters/majority/model.mjs';

const close=(a,b,tol=1e-12,what='')=>assert.ok(Math.abs(a-b)<=tol,`${what} ${a} differs from ${b}`);

// ---- Why does a remembered example stop teaching? ----
// The chapter writes the front pin's loss to three places and draws its pull; the bound in the
// formula is √2·(1 − e^(−loss)). The parameter gradient of the memory is bounded by the same
// expression times J_max, the largest logit-to-parameter operator norm, which is ‖feature‖ ≤ 1.
const memoryRuns=[false,true].map(view=>({view,run:memory.train(view)}));
test('silent memory: the displayed bound holds at every step, with the view switch off and on',()=>{
 for(const {view,run} of memoryRuns){
  assert.equal(run.length,memory.steps+1);
  for(const f of run){
   const rows=[f.W.slice(0,3),f.W.slice(3)],H=f.mem.points.map(memory.feature);
   for(const [j,p] of f.mem.points.entries()){
    const z=memoryRef.logits(rows,H[j]),loss=memoryRef.crossEntropy(z,0);
    close(p.loss,loss,1e-12,'loss');
    const pull=memoryRef.norm(memoryRef.logitGradient(z,0)),{upper}=memoryRef.gradientBounds(loss,2);
    close(p.pull,pull,1e-12,'pull');
    assert.ok(pull<=upper+1e-12,`step ${f.step} view ${view}: pull ${pull} above ${upper}`);
   }
   const Jmax=Math.max(...H.map(memoryRef.norm));
   assert.ok(Jmax<=1+1e-12,'the model takes J_max = 1, so every feature has norm at most 1');
   const L=memoryRef.memoryLoss(rows,H,H.map(()=>0)),g=memoryRef.frobenius(memoryRef.memoryGradient(rows,H,H.map(()=>0)));
   close(f.mem.loss,L,1e-12,'mean loss');close(f.mem.magnitude,g,1e-12,'gradient');
   close(f.mem.bound,memoryRef.replayBound(1,L),1e-12,'displayed bound');
   assert.ok(g<=memoryRef.replayBound(Jmax,L)+1e-12&&memoryRef.replayBound(Jmax,L)<=f.mem.bound+1e-12);
  }
 }
});

test('silent memory: the bound read off the printed loss is never below the pull it sits beside, at any step',()=>{
 // With two classes the bound is an equality, so the printed loss must not round down.
 let steps=0;
 for(const {view,run} of memoryRuns)for(const f of run){
  const p=f.mem.points[0],text=memory.printed(p.loss),shown=Number(text),bound=-Math.SQRT2*Math.expm1(-shown);
  assert.match(text,/^\d\.\d{3}$/);
  assert.ok(shown>=p.loss&&shown-p.loss<1e-3,`step ${f.step}: ${text} for ${p.loss}`);
  assert.ok(p.pull<=bound,`step ${f.step} view ${view}: pull ${p.pull} above ${bound} read off ${text}`);
  steps++;
 }
 assert.equal(steps,2*(memory.steps+1));
});

test('silent memory: the count of forgotten points is a direct recount from the weights',()=>{
 let seen=new Set();
 for(const {run} of memoryRuns)for(const f of run){
  const W=f.W,recount=memory.unseen.filter(p=>(W[3]-W[0])*p.x1+(W[4]-W[1])*p.x2+(W[5]-W[2])>0).length;
  const shown=f.probe.points.filter(p=>p.p[0]<.5).length;
  assert.equal(shown,recount,`step ${f.step}`);
  seen.add(recount);
 }
 assert.ok(seen.has(0)&&Math.max(...seen)>0&&Math.max(...seen)<=memory.unseen.length);
});

// ---- When does new data move an old class the wrong way? ----
// Two examples of equal mass at 0 and 1, ridge 1/4. The slider moves the class in steps of 0.02 on [−1, 3].
const grid=Array.from({length:201},(_,i)=>Math.round((-1+i*.02)*50)/50);
test('signed drift: the weights are the reference ridge weights at every class position, and sum to one',()=>{
 const X=[[0],[1]],p=[.5,.5];
 for(const q of grid){
  const s=drift.drift(q),ref=driftRef.arrowWeights(X,p,.25,[q]).weights;
  s.weights.forEach((w,i)=>close(w,ref[i],1e-12,`q=${q} weight ${i}`));
  close(s.weights[0]+s.weights[1],1,1e-12,'sum');
  close(s.shift,driftRef.ridgeDisplacement(X,drift.movements.map(r=>[r]),p,.25,[q])[0],1e-12,'shift');
  // The printed formula, a ± |b| = 1, is exact to its two decimals.
  const [a,b]=s.weights;
  assert.equal(Math.round(100*(+a.toFixed(2)+(b<0?-1:1)*+Math.abs(b).toFixed(2))),100,`q=${q}`);
 }
});

test('signed drift: "both examples move right, yet the class moves left" is a real state',()=>{
 assert.ok(drift.movements.every(r=>r>0));
 const left=grid.filter(q=>driftRef.ridgeDisplacement([[0],[1]],drift.movements.map(r=>[r]),[.5,.5],.25,[q])[0]<-1e-12);
 assert.ok(left.length>0);
 for(const q of grid)assert.equal(drift.drift(q).shift<0,left.includes(q),`q=${q}`);
 assert.ok(left.every(q=>q>2)&&left.includes(3));
});

// ---- How much of a distribution does one number remember? ----
const temperatures=Array.from({length:321},(_,i)=>Math.round((cache.minT+i/100)*100)/100);
const head=cache.kept,{m,h,d}=cache,M2=cacheRef.secondMoment(cache.storedSecond,cacheRef.powerSum(head,2));
const massAt=(tail,T)=>{const a=2/T;return cacheRef.massFrom(cacheRef.powerSum(head,a),cacheRef.powerSum(tail,a));};
test('sparse cache: with one number the band ends are the reference bounds, on the right sides',()=>{
 const even=cacheRef.uniformTail(m,d),packed=cacheRef.packedTail(m,h,d);
 for(const T of temperatures){
  const b=cache.bounds(T,false),a=2/T,S=cacheRef.powerSum(head,a),r=cacheRef.oneMassBounds(m,h,d,a);
  close(b.low,cacheRef.massFrom(S,r.low),1e-12,`T=${T} low`);close(b.high,cacheRef.massFrom(S,r.high),1e-12,`T=${T} high`);
  assert.ok(b.low<=b.high+1e-15);
  // Colder than stored (a > 1) the even spread is the low end and the packed tail the high end; hotter, the reverse.
  const [lo,hi]=T<2?[even,packed]:[packed,even];
  close(b.low,massAt(lo,T),1e-12,`T=${T} low side`);close(b.high,massAt(hi,T),1e-12,`T=${T} high side`);
 }
 const at2=cache.bounds(2,false);assert.equal(at2.low,m);assert.equal(at2.high,m);
});

// Random tails with d entries in [0, h], sum m and, with the second number, the stored second moment.
function tails(second,count,seed){
 const R=rng(seed),out=[];let tries=0;
 while(out.length<count&&tries++<400000){
  const shape=[.15,.4,1,3][R.int(0,3)],g=Array.from({length:d},()=>{let x=0;for(let k=0;k<4;k++)x-=Math.log(1-R.next());return x**(1/shape);});
  const s=g.reduce((x,y)=>x+y,0);let t=g.map(x=>m*x/s);
  if(second){
   const v=t.map(x=>x-m/d),n=v.reduce((x,y)=>x+y*y,0);if(!n)continue;
   const k=Math.sqrt((M2-m*m/d)/n);t=v.map(x=>m/d+k*x);
  }
  if(t.every(x=>x>=0&&x<=h))out.push(t);
 }
 return out;
}
test('sparse cache: the second number pins both stored temperatures, narrows the band inside the first, and stays sound',()=>{
 const one=tails(false,400,7),two=tails(true,400,11);
 assert.equal(one.length,400);assert.equal(two.length,400);
 for(const t of two){close(cacheRef.powerSum(t,1),m,1e-12);close(cacheRef.powerSum(t,2),M2,1e-12);}
 // Neither drawn shape carries the stored second mass, so both are ruled out once it is stored.
 for(const t of [cacheRef.uniformTail(m,d),cacheRef.packedTail(m,h,d)])assert.ok(Math.abs(cacheRef.powerSum(t,2)-M2)>1e-6);
 for(const T of [1,2]){const b=cache.bounds(T,true);assert.equal(b.low,b.high,`zero width at ${T}`);}
 close(cache.bounds(1,true).low,cache.storedSecond,0,'stored second number');
 for(const T of temperatures){
  const w=cache.bounds(T,false),b=cache.bounds(T,true),a=2/T,S=cacheRef.powerSum(head,a);
  if(T!==2&&T!==1){const r=cacheRef.combinedBounds(m,M2,h,d,a);close(b.low,cacheRef.massFrom(S,r.low),1e-12);close(b.high,cacheRef.massFrom(S,r.high),1e-12);}
  assert.ok(w.low-1e-12<=b.low&&b.low<=b.high+1e-12&&b.high<=w.high+1e-12,`T=${T}: [${b.low}, ${b.high}] not inside [${w.low}, ${w.high}]`);
  for(const t of one){const x=massAt(t,T);assert.ok(w.low-1e-12<=x&&x<=w.high+1e-12,`T=${T} one-number tail at ${x}`);}
  for(const t of two){const x=massAt(t,T);assert.ok(b.low-1e-12<=x&&x<=b.high+1e-12,`T=${T} two-number tail at ${x}`);}
  // The two drawn rows are the one-number extremes, each tempered with its own normalization.
  const r=cache.rows(T),sum=xs=>xs.reduce((s,x)=>s+x,0);
  close(sum(r.even),massAt(cacheRef.uniformTail(m,d),T),1e-12,`T=${T} even row`);
  close(sum(r.packed),massAt(cacheRef.packedTail(m,h,d),T),1e-12,`T=${T} packed row`);
 }
});

// ---- Is a majority better than its voters? ----
// Three voters on 100 cases, each slid to an integer offset 0..99. Every configuration is checked.
test('majority: every reachable configuration keeps each voter at 60%, and the majority is a recount of the drawn bars',()=>{
 const bars=[0,1,2].map(i=>Array.from({length:100},(_,x)=>{
  const row=votes.correct(i,x),drawn=new Uint8Array(100);
  assert.equal(row.filter(Boolean).length,60,`voter ${i} at ${x}`);
  for(const [start,length] of votes.runs(row))for(let k=start;k<start+length;k++)drawn[k]=1;
  return drawn;
 }));
 // Offsets reached by dragging past the seam, or by the arrow keys, wrap onto 0..99.
 for(const x of [-250,-1,100,101,199,250])for(let i=0;i<3;i++)assert.deepEqual(votes.correct(i,x),votes.correct(i,votes.wrap(x)));
 const R=rng(5);let low=101,high=-1,checked=0;
 for(let a=0;a<100;a++)for(let b=0;b<100;b++)for(let c=0;c<100;c++){
  const A=bars[0][a],B=bars[1][b],C=bars[2][c];let n=0;
  for(let k=0;k<100;k++)n+=(A[k]+B[k]+C[k]>=2);
  low=Math.min(low,n);high=Math.max(high,n);
  if(R.next()<.01||(a===0&&b<30)){
   const shown=votes.majority([a,b,c]);checked++;
   assert.equal(shown.score,n,`offsets ${a},${b},${c}`);
   assert.equal(votes.runs(shown.wins).reduce((s,[,l])=>s+l,0),n);
  }
 }
 assert.ok(checked>10000);
 // The reachable range is exactly the reference range for three 60% voters.
 const {low:l,high:u}=majorityRef.twoOfThree([.6,.6,.6]);
 assert.equal(low,Math.round(100*l));assert.equal(high,Math.round(100*u));
 assert.equal(votes.majority(votes.worst).score,40);assert.equal(votes.majority(votes.best).score,90);
 assert.equal(low,40);assert.equal(high,90);
});
