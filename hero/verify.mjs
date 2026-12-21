import test from 'node:test'
import assert from 'node:assert/strict'
import {solve,relax} from './model.mjs'
import {thread,stars,original,mesh,pen,rest,stops,end,portraits} from './score.mjs'
const dist=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y)
const q=[{t:0,x:0,y:0},{t:1,x:1,y:1},{t:2,x:2,y:0}]
test('natural cubic limit and analytic half-interval under tension',()=>{
  for(const k of [0,1e-6,.3,1,2,10,100,1100]){
    const at=solve(q,k*k,1)
    const expected=k<1e-4 ? .6875 :
      .5+(.5-.5/Math.cosh(k*.5))/(k/Math.tanh(k)-1)
    assert.ok(Math.abs(at(.5).y-expected)<1e-8)
    assert.ok(Math.abs(at(1.5).y-expected)<1e-8)
  }
})
test('release is continuous and converges to a straight line',()=>{
  const active=[q[0],q[2]],release=[{pin:q[1],time:0}]
  const sample=t=>relax(active,release,t)(1).y
  assert.ok(Math.abs(sample(0)-1)<1e-10)
  assert.ok(sample(.1)>sample(.9))
  assert.equal(sample(2),0)
})
test('critically damped travel is independent of refresh rate',async()=>{
  const {damped}=await import('./model.mjs')
  const target=858
  for(const hz of [24,60,120]){
    let s={position:664,velocity:0}
    for(let i=1;i<=hz;i++){
      const q=damped(s.position,s.velocity,target,1/hz)
      assert.ok(q.position>=s.position&&q.position<=target)
      assert.ok(Math.abs(q.position-damped(664,0,target,i/hz).position)<1e-8)
      s=q
    }
    assert.ok(Math.abs(s.position-target)<1e-8)
  }
})

test('one ordered score, one complete walk and twelve review frames',()=>{
  assert.equal(rest,0)
  assert.equal(stops.length,8)
  assert.equal(stops.at(-1),end)
  assert.equal(portraits.length,12)
  assert.ok(stops.every((s,i)=>s>(stops[i-1]??rest)&&portraits.includes(s)))
  assert.ok(mesh.every((p,i)=>!i||p.t>mesh[i-1].t))
  assert.equal(pen(stops[0]),0)
  assert.equal(pen(stops[1]),mesh.at(-1).t)
  assert.equal(stars.length,56)
})
test('every unreleased constraint survives every rendered frame including free ends',()=>{
  for(let i=18*24;i<=25*24;i++){
    const time=i/24
    const at=thread(time)
    for(const p of mesh){
      if(p.out>=time)assert.ok(dist(p,at(p.t))<1e-7)
    }
  }
  assert.deepEqual(mesh.filter(p=>!Number.isFinite(p.out)),original)
})
test('relaxation is continuous at every release and independent of scrubbing order',()=>{
  for(const time of new Set(mesh.map(p=>p.out))){
    if(!Number.isFinite(time))continue
    const after=thread(time+1e-6)
    const before=thread(time-1e-6)
    for(const p of stars)assert.ok(dist(after(p.t),before(p.t))<.01)
    assert.deepEqual(after(3500),thread(time+1e-6)(3500))
  }
})
test('held line is the three-point minimum, with no hidden stag constraints',()=>{
  const at=solve(original,1,14)
  for(const t of [24.91,25,26.5,28,31.5]){
    const g=thread(t)
    for(const p of mesh)assert.ok(dist(g(p.t),at(p.t))<1e-7)
  }
})
test('every admissible three-star choice interpolates exactly, in any handle order',()=>{
  let n=0
  for(let i=0;i<stars.length;i++)for(let j=i+1;j<stars.length;j++)for(let k=j+1;k<stars.length;k++){
    const q=[stars[k],stars[i],stars[j]]
    const g=thread(31,q)
    for(const p of q)assert.ok(dist(g(p.t),p)<1e-7)
    n++
  }
  assert.equal(n,27720)
})

import {memoryAt,memoryStops,doubles} from './memory.mjs'

test('repetition returns precisely the released line, even between the kept stars',()=>{
  const base=thread(25)
  for(const t of [0,1,memoryStops[0],memoryStops[1],6.75,8.5,memoryStops[2],9.85]){
    const {at}=memoryAt(t)
    for(const p of mesh)assert.ok(dist(base(p.t),at(p.t))<1e-8)
  }
})
test('zero, full and half misses correct in proportion throughout the return',()=>{
  let last=Infinity
  for(let i=110;i<161;i++){
    const {at}=memoryAt(i/24)
    const [a,b,c]=original.map(p=>dist(p,at(p.t)))
    assert.ok(a<1e-9&&Math.abs(b-2*c)<1e-8)
    assert.ok(b<=last)
    last=b
  }
  assert.ok(last<1e-8)
})
test('companions come from the former stroke, which is sampled again only at those sites',()=>{
  const old=thread(10)
  for(const p of doubles)assert.ok(dist(p,old(p.t))<1e-8)
  const base=thread(25)
  for(const star of doubles)assert.ok(dist(base(star.t),star)>20)
  for(let frame=237;frame<=360;frame++){
    const {at}=memoryAt(frame/24)
    for(const star of original)assert.ok(dist(star,at(star.t))<1e-8)
  }
  for(const shift of [-100,-20,0,50]){
    const {at,targets}=memoryAt(15,shift)
    assert.equal(targets.length,6)
    const expected=solve([...targets].sort((a,b)=>a.t-b.t),1,14)
    for(const p of targets)assert.ok(dist(p,at(p.t))<1e-8)
    for(const p of mesh)assert.ok(dist(at(p.t),expected(p.t))<1e-8)
    assert.equal(targets[4].y,doubles[1].y+shift)
  }
})

import {weights,restShare,charted,kept,tailSize,mass} from './figure-models.mjs'

test('a prediction stays affine on either side of both stars',()=>{
  for(const [q,pair] of [[-1,[2,-1]],[0,[1,0]],[.5,[.5,.5]],[1,[0,1]],[2,[-1,2]]]){
    const [u,v]=weights(q)
    assert.deepEqual([u,v],pair)
    assert.equal(u+v,1)
    assert.equal((4*u+7*v)-(3*u+7*v),1-q)
  }
})

test('the same stored light opens onto both orders of the two extreme tails',()=>{
  for(const [p,d,m,packed] of [[kept,tailSize,mass,Array(6).fill(.05)],[[.5,.15],8,.35,[.15,.15,.05]]]){
    for(const a of [.5,.99,1,1.01,2,3]){
      const bounds=restShare(a,p,d,m)
      function direct(tail){
        const total=[...p,...tail].reduce((s,x)=>s+x**a,0)
        return tail.reduce((s,x)=>s+x**a/total,0)
      }
      assert.ok(Math.abs(bounds.even-direct(Array(d).fill(m/d)))<1e-12)
      assert.ok(Math.abs(bounds.packed-direct(packed))<1e-12)
      assert.equal(bounds.lower,a<1?bounds.packed:bounds.even)
      assert.equal(bounds.upper,a<1?bounds.even:bounds.packed)
      if(a===1)assert.equal(bounds.lower,m)
    }
  }
  assert.throws(()=>restShare(2,[.6,.1],2,.3),RangeError)
})

test('both ends of the chart are attainable without a duplicate sighting',()=>{
  assert.equal(charted([[0,1,2,3,4,5],[0,1,2,3,6,7],[0,1,2,3,8,9]]),4)
  assert.equal(charted([[0,1,2,3,4,5],[0,1,2,6,7,8],[3,4,5,6,7,8]]),9)
  assert.throws(()=>charted(Array(3).fill([0,1,2,3,4,4])),RangeError)
  assert.throws(()=>charted(Array(3).fill([0,1,2,3,4,10])),RangeError)
})

import {figureKinds} from './figure.mjs'
import {lossOf,pull,pullBounds,prediction,sectionOf,training,
  settle,cost,storedPrice,viewPrice,crossing,speeds,betaAfter,advantage,gap,
  flipBeta,flipGap,flipCount,dialPoint,unseen,gapOf,optimum} from './figure-models.mjs'

test('the host can discover both sets of figures',()=>{
  assert.deepEqual(figureKinds,['memory','pointers','light','majority','voice','price','dial','trigger','weights','trust','band','coupling'])
})

test('the equal-loss segment attains both bounds, including the face opposite the label',()=>{
  assert.deepEqual(training(1),[1,0,0])
  assert.equal(lossOf([0,.5,.5],0),Infinity)
  for(let i=0;i<=100;i++){
    const p=prediction(i/100,.1)
    const [lo,hi]=pullBounds(lossOf(p,0),3)
    const [a,b,c]=sectionOf(p)
    for(const v of [a,b,c])assert.equal(v[0],p[0])
    assert.ok(Math.abs(pull(a,0)-hi)<1e-14&&Math.abs(pull(c,0)-hi)<1e-14)
    assert.ok(Math.abs(pull(b,0)-lo)<1e-14)
    assert.ok(lo-1e-14<=pull(p,0)&&pull(p,0)<=hi+1e-14)
  }
  assert.deepEqual(pullBounds(0,3),[0,0])
  assert.equal(pull([.1,.9,0],1),Math.hypot(.1,.9-1))
})

test('the overfit interval ends at equality or extends to the end of the axis',()=>{
  assert.equal(settle(1),.5)
  assert.equal(cost(1),.32)
  assert.equal(crossing(12),null)
  for(let i=1;i<=1200;i++){
    const s=i/100,b=crossing(s)
    if(b===null)assert.ok(viewPrice(s)>1)
    else{
      assert.ok(b>settle(s))
      assert.ok(Math.abs(storedPrice(b)-viewPrice(s))<1e-14)
    }
  }
})

test('changes of clock preserve every height and bring the three zeros together',()=>{
  assert.deepEqual(speeds,[2.5,1,.5])
  assert.equal(advantage(0),.45)
  assert.equal(advantage(1),-.55)
  assert.equal(gap(0),0)
  assert.equal(gap(1),1.3)
  for(const k of speeds){
    assert.ok(Math.abs(betaAfter(flipCount(k),k)-flipBeta)<1e-14)
    for(const n of [1,2,5,10,20,50]){
      assert.ok(Math.abs(dialPoint(betaAfter(n,k),k,0).x-Math.log(n)/Math.log(200))<1e-11)
    }
    assert.ok(Math.abs(advantage(flipBeta))<1e-14)
    assert.equal(dialPoint(flipBeta,k,1).x,flipGap/1.3)
    for(let i=1;i<200;i++){
      const beta=i/200
      const start=dialPoint(beta,k,0),end=dialPoint(beta,k,1)
      assert.deepEqual(end,dialPoint(beta,1,1))
      const during=dialPoint(beta,k,.4)
      assert.equal(start.y,during.y)
      assert.equal(during.y,end.y)
      assert.ok(Math.abs(during.x-(.6*start.x+.4*end.x))<1e-14)
    }
  }
})

test('beyond the minimum the gap falls as unseen loss increases',()=>{
  assert.equal(unseen(optimum),1.1)
  assert.equal(gapOf(4),0)
  for(let i=0;i<400;i++){
    const a=i/100,b=(i+1)/100
    assert.ok(gapOf(a)>gapOf(b))
    assert.ok(a<optimum?unseen(a)>unseen(b):unseen(a)<unseen(b))
  }
})

import {contour,displacements,predictedMove,ownWeight,noise,peak,
  remainder,oneNumberBand,twoNumberBand,capacity,tailFraction,tailCount,
  worst,best,ballots,majorityRow} from './figure-models.mjs'

test('all points on a permanent contour have its labelled loss',()=>{
  for(const loss of [.08,.2,.5,1]){
    for(const p of contour(loss))assert.ok(Math.abs(lossOf(p,0)-loss)<1e-14)
  }
})

test('regularised weights sum to one even when a stored arrow is opposed',()=>{
  assert.deepEqual(weights(2,.25),[-.25,1.25])
  assert.ok(predictedMove(2,.25)>Math.max(...displacements))
  for(let i=-100;i<=300;i++){
    const q=i/100
    assert.deepEqual(weights(q),weights(q,0))
    for(const lambda of [0,.01,.25,.5,1]){
      const w=weights(q,lambda)
      for(let j=0;j<2;j++)assert.ok(Math.abs(w[j]-.5*(1+(j-.5)*(q-.5)/(.25+lambda)))<1e-15)
      assert.ok(Math.abs(w[0]+w[1]-1)<1e-15)
    }
  }
})

test('total weight rises while squared weight peaks at the second arrow',()=>{
  assert.equal(peak,2)
  assert.equal(noise(peak),1/8)
  for(let h=1;h<=30;h++){
    assert.ok(ownWeight(h)>ownWeight(h-1))
    assert.ok(Math.abs(ownWeight(h)**2/h-noise(h))<1e-15)
    assert.ok(h<=peak?noise(h)>noise(h-1):noise(h)<noise(h-1))
  }
})

test('every tail count and every selectable temperature obey both intervals',()=>{
  for(let k=2;k<=capacity;k++)assert.equal(tailCount(tailFraction(k)),k)
  for(let i=80;i<=200;i++){
    const T=i/100,[a,b]=oneNumberBand(T)
    assert.equal(a,remainder(T,capacity))
    assert.equal(b,remainder(T,2))
    for(let k=2;k<=capacity;k++){
      const r=remainder(T,k),[lo,hi]=twoNumberBand(T,k)
      if(!(a<=lo&&lo<=r&&r<=hi&&hi<=b))assert.fail('interval at '+T+', '+k)
      if((T===1||T===2||k===2||k===capacity)&&lo!==hi)assert.fail('open pin')
      if((T<1?lo:hi)!==r)assert.fail('wrong edge')
    }
    // Independent direct evaluation of a tail and its other bounding distribution.
    const k=16,p=2/T,d=99996,S=.25**p+3*.15**p
    const u=.09/k,x=(.30*.15-u)/(d*.15-.30),n=(.30-d*x)/(.15-x)
    const F=k*(.30/k)**p,G=n*.15**p+(d-n)*x**p
    assert.ok(Math.abs(remainder(T,k)-F/(S+F))<1e-14)
    const bounds=twoNumberBand(T,k)
    assert.ok(Math.abs(bounds[T<1?1:0]-G/(S+G))<1e-14)
  }
})

test('five single exchanges cover the entire attainable majority range',()=>{
  assert.equal(charted(worst()),4)
  assert.equal(charted(best()),9)
  for(let i=0;i<=5;i++){
    const rows=ballots(i)
    assert.equal(charted(rows),4+i)
    assert.equal(majorityRow(rows).filter(Boolean).length,charted(rows))
    if(i)assert.equal(rows.flat().filter((x,j)=>x!==ballots(i-1).flat()[j]).length,1)
  }
})

import {readFileSync} from 'node:fs'
import run from './exposures.mjs'
import {scene,stops as holds,wrong,torn,recovered,count} from './recollection.mjs'

const bytes=path=>readFileSync(new URL(path,import.meta.url))
const size=run.width*run.height
const answers=bytes('answers.bin')
const labels=answers.subarray(0,3*run.count)
const opening=bytes('exposure.bin')
function plane(n){
  const i=labels.length+(n-1)*size
  return n?answers.subarray(i,i+size):opening
}
function mse(a,b){
  assert.equal(a.length,size)
  assert.equal(b.length,size)
  return a.reduce((sum,p,i)=>sum+(p-b[i])**2,0)/size/255**2
}
test('shipped planes hold one distinct answer per stop and exactly one label per five pixels',()=>{
  assert.equal(answers.length,labels.length+(count-1)*size)
  assert.equal(run.count*5,size)
  const exact=plane(torn), seen=new Set()
  for(let i=0;i<labels.length;i+=3){
    const x=labels[i],y=labels[i+1],k=y*run.width+x
    assert.ok(x<run.width&&y<run.height)
    seen.add(k)
    assert.equal(Number(exact[k]>=128),labels[i+2])
  }
  assert.equal(seen.size,run.count)
  assert.equal(new Set(run.distances.map((_,i)=>plane(torn+i).toString('base64'))).size,run.distances.length)
})
test('the wrong answer shows him, exact practice breaks her image, nearby practice recovers it',()=>{
  const her=bytes('train/first.gray'),him=bytes('train/second.gray')
  const lost=plane(wrong),exact=plane(torn),near=plane(torn+recovered)
  assert.ok(mse(opening,her)<.025)
  assert.ok(mse(lost,him)<.2*mse(lost,her))
  assert.ok(mse(lost,plane(wrong-1))<.005)
  assert.ok(mse(near,her)<.7*mse(exact,her))
  assert.ok(mse(near,her)<.6*mse(near,him))
  assert.ok(mse(near,her)<.7*mse(plane(count-1),her))
  const [kept,whole]=run.errors[0]
  assert.ok(kept<.001&&whole>.9&&run.errors[recovered][1]<whole/6)
})
test('holds select unblended training frames, reversible through every interval and slider step',()=>{
  const frames=[0,0,wrong-1,wrong,0,torn,torn+recovered,torn+recovered]
  holds.forEach((t,i)=>{
    const s=scene(t)
    assert.deepEqual([s.i,s.a,s.f,s.opacity,s.pins],[i,frames[i],0,1,+(i===4||i===5)])
  })
  run.distances.forEach((_,i)=>assert.equal(scene(holds[7],i).a,torn+i))
  for(let k=0;k<=3200;k++){
    const s=scene(k/100)
    assert.ok(s.a>=0&&s.b<count&&s.f>=0&&s.f<1)
    if(k%100===0)assert.deepEqual(s,scene(32-(3200-k)/100))
  }
})
