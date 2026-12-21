// The three live instruments (hero/figure-models.mjs, the designer's) against the reference mathematics, so the
// readouts cannot drift from what the papers claim. hero/ is not edited here: a disagreement is reported.
import test from 'node:test';
import assert from 'node:assert/strict';
import {weights,restShare,charted,kept,tailSize,mass} from '../hero/figure-models.mjs';
import * as D from './reference/signed-drift.mjs';
import * as S from './reference/sparse-cache.mjs';
import * as V from './reference/majority.mjs';
import {rng} from './reference/random.mjs';
const close=(a,b,tol=1e-12,what='')=>assert.ok(Math.abs(a-b)<=tol*Math.max(1,Math.abs(b)),`${what} ${a} vs ${b}`);

test('pointers: the two-star line is the reference affine (zero-ridge) weights, signs on both sides',()=>{
 for(let k=0;k<=300;k++){
  const q=-1+k/100,[u,v]=weights(q),ref=D.arrowWeights([[0],[1]],[.5,.5],0,[q]).weights;
  close(u,ref[0],1e-12,`q=${q} first`);close(v,ref[1],1e-12,`q=${q} second`);close(u+v,1);
 }
 assert.deepEqual(weights(2),[-1,2]);
 const [a,b]=weights(.5);assert.ok(a>0&&b>0);
 assert.ok(weights(-.5)[1]<0&&weights(1.5)[0]<0);
});

test('light: the rest’s share interval is the reference one-mass bounds at every power, exact at 1',()=>{
 const h=Math.min(...kept),powers=[.5,.55,.6,.75,.9,.99,1,1.01,1.1,1.5,2,2.5,3];
 for(let k=0;k<=250;k++)powers.push(.5+k/100);
 for(const a of powers){
  const r=restShare(a),b=S.oneMassBounds(mass,h,tailSize,a),Sa=S.powerSum(kept,a);
  close(r.lower,S.massFrom(Sa,b.low),1e-9,`a=${a} lower`);close(r.upper,S.massFrom(Sa,b.high),1e-9,`a=${a} upper`);
  // The two named tails, tempered in full.
  const tail=t=>S.temper([...kept,...t],a).slice(kept.length).reduce((x,y)=>x+y,0);
  close(r.even,tail(S.uniformTail(mass,tailSize)),1e-9,`a=${a} even`);
  close(r.packed,tail(S.packedTail(mass,h,tailSize)),1e-9,`a=${a} packed`);
 }
 const one=restShare(1);assert.equal(one.lower,mass);assert.equal(one.upper,mass);
});

test('majority: the charted range 4 to 9 for three observers with six sightings of ten is the reference two-of-three range at 0.6',()=>{
 const masks=[];for(let m=0;m<1024;m++){let c=0;for(let x=m;x;x&=x-1)c++;if(c===6)masks.push(m);}
 const bits=m=>{let c=0;for(let x=m;x;x&=x-1)c++;return c;},stars=m=>[...Array(10).keys()].filter(i=>m>>i&1);
 let lo=10,hi=0,witness={};
 for(const a of masks)for(const b of masks)for(const c of masks){
  const n=bits(a&b|b&c|a&c);
  if(n<lo){lo=n;witness.lo=[a,b,c];}if(n>hi){hi=n;witness.hi=[a,b,c];}
 }
 const {low,high}=V.twoOfThree([.6,.6,.6]);
 assert.equal(lo,4);assert.equal(hi,9);close(lo/10,low);close(hi/10,high);
 assert.equal(charted(witness.lo.map(stars)),4);assert.equal(charted(witness.hi.map(stars)),9);
 const r=rng(71);
 for(let k=0;k<2000;k++){const t=[0,1,2].map(()=>masks[r.int(0,masks.length-1)]);assert.equal(charted(t.map(stars)),bits(t[0]&t[1]|t[1]&t[2]|t[0]&t[2]));}
});
