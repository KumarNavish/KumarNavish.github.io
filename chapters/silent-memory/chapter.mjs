import {stage,term,live,rangeInput,toggle,clamp} from '../kit/kit.mjs'
import {train,steps,printed} from './model.mjs'
import {features} from './figures.mjs'

export function mountChapter(section){
  const ui=stage(section,{
    slug:'silent-memory',
    description:'Drag right to train. Hollow marks are unseen members of the old class. Hatching grows with their loss.',
    controls:'<label>Training'+rangeInput('Training',0,steps,0)+'</label>'+toggle('New view'),
    formula:term('pull','pull')+' ≤ √2 × (1 − <span>e<sup>−'+term('loss','<small>loss</small>'+live('loss'))+'</sup>)</span>',
    after:'A new view is not free. It pays only once the memory is fitted past a threshold.',
    exact:[
      'For cross-entropy ℓ with C classes, √(C/(C−1))(1−e<sup>−ℓ</sup>) ≤ ‖p−eᵧ‖₂ ≤ √2(1−e<sup>−ℓ</sup>). The arrows give these logit norms. Both bounds coincide here (C = 2). The live loss belongs to the front pin.',
      'For arithmetic mean stored loss L and logit-to-parameter operator norms ≤ J<sub>max</sub>, the mean gradient obeys ‖g‖ ≤ √2 J<sub>max</sub>(1−e<sup>−L</sup>) by the triangle inequality, the bound above and Jensen’s inequality for exp.',
      'For a bias-free linear head with feature norms ≤ R and memory separated at margin γ by a unit-Frobenius W*, every g ≠ 0 satisfies ⟨−g/‖g‖, W*⟩ ≥ γ/(√2 R).',
      'In the quadratic model with shrinkage γ<sub>s</sub> = λ/(λ+s) and view cost C ≥ 0, a new view lowers held-out loss iff the stored state’s held-out minus stored loss exceeds τ(C). On a common fit path, the crossing count scales as 1/c with fit speed c. The gap threshold stays fixed.'
    ]
  })
  let step=0,fresh=false
  const trials=[]
  const sync=ui.connect(ui.one('input'),v=>{step=v;ui.redraw()})
  const button=ui.one('button')
  ui.on(button,'click',()=>{
    fresh=!fresh
    button.setAttribute('aria-checked',String(fresh))
    ui.one('.sk-after').hidden=!fresh
    ui.redraw()
  })
  ui.drag(x=>({x,step}),(x,y,a)=>{
    step=Math.round(clamp(a.step+(x-a.x)*steps/440,0,steps));ui.redraw()
  })
  return ui.start(()=>{
    const run=trials[+fresh]??=train(fresh)
    const f=run[step],lost=f.probe.points.filter(p=>p.p[0]<.5).length
    sync(step,'Step '+step+' of '+steps+', '+lost+' of 11 forgotten')
    ui.write('loss',printed(f.mem.points[0].loss))
    ui.say(fresh?'Seen in a new view, the same four pull again.':
      !step?'Four stored examples pull the boundary back.':
      !lost?'The better the fit, the weaker the pull.':
      step<70?'As the pull fades, similar examples are lost.':
      'Once fitted, the four barely pull at all.')
    return features(ui.id,f,lost)
  })
}
