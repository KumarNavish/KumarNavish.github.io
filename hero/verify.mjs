import test from 'node:test'
import assert from 'node:assert/strict'
import {solve,relax} from './model.mjs'
import {compose} from './score.mjs'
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
for(const phone of [false,true]){
  const s=compose(phone)
  test('fixed capacity and exact interpolation throughout transfer, portrait = '+phone,()=>{
    assert.equal(s.left.length,s.right.length+3)
    for(const pin of s.right){
      const f=s.frame(pin.at)
      const active=f.pins.filter(p=>p.up===0&&!(p.p.out<=pin.at))
      assert.equal(active.length,s.left.length)
      for(const {p} of active) assert.ok(dist(f.curve(p.t),p)<1e-7)
    }
    assert.ok(s.frame(13).pins.filter(p=>p.red>=0).length===3)
  })
  test('drag solves through the moved sample and all world constraints, portrait = '+phone,()=>{
    let moved=s.keep.slice()
    moved[1]=s.ink(858)
    const f=s.frame(18,moved)
    for(let p of moved.concat(s.right))assert.ok(dist(f.curve(p.t),p)<1e-8)
  })
}
test('retention is disclosed only after the last lifted sample clears the sheet',()=>{
  for(const phone of [false,true]){
    const score=compose(phone)
    for(const t of [-.46,1,4,7,10.65,10.91]){
      const f=score.frame(t)
      assert.ok(f.pins.every(p=>p.warmth===0))
    }
    const after=score.frame(11.6)
    assert.equal(after.pins.filter(p=>p.warmth===1).length,3)
    assert.equal(score.frame(24).finish,1)
  }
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
