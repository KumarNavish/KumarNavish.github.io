import test from 'node:test'
import assert from 'node:assert/strict'
import {residualBounds,gradientBound,softmax,unitGradient,train,boundary,feature,evaluate,
  losses,optimum,compare,phi,parameters as P,fit,count,threshold} from './model.mjs'

const close=(a,b,tol=2e-12)=>assert.ok(Math.abs(a-b)<tol,a+' differs from '+b)
const derivative=(fn,x,h=1e-5)=>(fn(x+h)-fn(x-h))/(2*h)

test('both tight multiclass endpoints and interior softmax residuals',()=>{
  for(const C of [2,3,10,37]){
    for(const l of [0,1e-13,.03,1,7,100]){
      const {lower,upper}=residualBounds(l,C),r=1-Math.exp(-l)
      close(lower,Math.hypot(r,...Array(C-1).fill(r/(C-1))))
      close(upper,Math.hypot(r,r))
      close(gradientBound(l,3),3*upper)
    }
    for(let j=0;j<35;j++){
      const p=softmax(Array.from({length:C},(_,k)=>1000+12*Math.sin(j+2*k)))
      const {lower,upper}=residualBounds(-Math.log(p[0]),C)
      const actual=Math.hypot(p[0]-1,...p.slice(1))
      assert.ok(lower-1e-13<=actual&&actual<=upper+1e-13)
    }
  }
  assert.equal(unitGradient([0,0]),null)
  close(Math.hypot(...unitGradient([1e-28,-1e-28])),1)
})

test('every update, logit arrow, Jacobian bound and held-out boundary',()=>{
  for(const view of [false,true]){
    const run=train(view)
    for(const f of run){
      const {step,W,mem,incoming,probe}=f
      assert.ok(mem.magnitude<=mem.bound+1e-12)
      for(const p of mem.points){
        close(p.pull,Math.SQRT2*(1-Math.exp(-p.loss)))
        assert.ok(Math.hypot(...feature(p))<=1)
        if(step%40===0)W.forEach((w,j)=>{
          close(p.gradient[j],derivative(x=>evaluate(W.map((v,k)=>j===k?x:v),p).loss,w),1e-9)
        })
      }
      for(const p of probe.points)assert.equal(p.p[0]<.5,p.x1>boundary(W,p.x2))
      const alpha=.29+.43*step/160
      if(run[step+1])W.forEach((w,j)=>close(run[step+1].W[j],w-1.3*((1-alpha)*mem.gradient[j]+alpha*incoming.gradient[j])))
    }
  }
  const a=train(),b=train(true)
  assert.deepEqual(a[0].W,b[0].W)
  assert.ok(a.at(-1).mem.magnitude<a[0].mem.magnitude/10)
  const crossed=f=>f.probe.points.filter(p=>p.p[0]<.5).length
  assert.equal(crossed(a[0]),0)
  assert.ok(crossed(a.at(-1))>0)
  assert.equal(crossed(b.at(-1)),0)
  assert.ok(b.at(-1).probe.loss<a.at(-1).probe.loss)
  assert.ok(b.at(-1).incoming.loss>a.at(-1).incoming.loss)
  assert.ok(b.at(-1).mem.points.every((p,i)=>p.pull>a.at(-1).mem.points[i].pull))
})

test('fresh optimum is stationary in both coordinates, including non-unit nuisance',()=>{
  for(const params of [P,{...P,V:2.5,kappa:3,sigma:2}]){
    for(const s of [0,.01,.3,1.4,4]){
      const a=optimum(s,params)
      const Q=(u,v)=>losses(u,v,params).memory+s*(params.gamma*u*u+v*v)
      close(derivative(u=>Q(u,a.v),a.u),0,1e-9)
      close(derivative(v=>Q(a.u,v),a.v),0,1e-9)
      close(losses(a.u,[a.v,.5],params).probe,a.probe+.25)
    }
  }
})

test('sign, threshold and matched clocks from the original loss functions',()=>{
  for(let i=5;i<=360;i++){
    const s=i/100,{tau,betaStar,reachable}=threshold(s)
    assert.ok(reachable)
    close(compare(betaStar,s).delta,0)
    for(const c of [.04,.16]){
      const beta=fit(count(betaStar,c),c)
      close(phi(beta),tau)
      close(optimum(s).probe,losses(P.uStar,beta*Math.sqrt(P.V)).probe)
    }
    for(let j=0;j<=100;j++){
      const b=j/100,a=compare(b,s)
      close(a.delta,a.view.probe-a.baseline.probe)
      close(a.baseline.gap,phi(b))
      assert.equal(a.delta<0,phi(b)>tau)
    }
  }
  assert.equal(count(1),Infinity)
  assert.equal(threshold(0).reachable,false)
  assert.equal(threshold(1,{...P,V:.001}).reachable,false)
})

test('on the displayed family, stronger views decrease the gap and probe loss turns once',()=>{
  let previous=optimum(0),up=false
  for(let i=1;i<=1000;i++){
    const a=optimum(i/100)
    assert.ok(a.gap<previous.gap)
    if(up)assert.ok(a.probe>previous.probe)
    up=a.probe>previous.probe
    previous=a
  }
  assert.ok(up)
})
