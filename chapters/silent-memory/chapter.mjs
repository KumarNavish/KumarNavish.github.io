import {stage} from '../kit/kit.mjs'
import {train,compare,count} from './model.mjs'
import {story} from './text.mjs'
import {features,gradientPlot,pulls,bowls,relief,hitBead,betaAt,changePlot,clocks,number,signed,speeds} from './figures.mjs'

export function mountChapter(section){
  const kit=stage(section,story())
  const {one,on,surface}=kit
  const plane=surface('[data-surface=features]',730,418)
  const panel=surface('[data-surface=gradient]',396,199)
  const pins=surface('[data-surface=pins]',396,25)
  const reliefStage=surface('[data-surface=bowls]',730,413)
  const sign=surface('[data-surface=sign]',396,225)
  const times=surface('[data-surface=counts]',396,62)
  reliefStage.background(bowls())
  const control=k=>one('[data-input="'+k+'"]')
  const write=(key,value)=>{one('[data-value="'+key+'"]').textContent=value}
  const knob=(key,val,formatted)=>kit.setRange(control(key),val,formatted)
  const trials=[train(),train(true)]
  let step=0,fresh=false,beta=.78,s=.8,matched=false
  const toggle=one('[data-view-toggle]')
  function updateTraining(){
    const frames=trials[Number(fresh)],f=frames[step]
    knob('step',step,String(step))
    toggle.setAttribute('aria-checked',String(fresh))
    features(plane,f);gradientPlot(panel,frames,f);pulls(pins,f)
    write('magnitude',number(f.mem.magnitude));write('bound',number(f.mem.bound))
    write('probe',number(f.probe.loss));write('newLoss',number(f.incoming.loss))
    const crossed=f.probe.points.filter(p=>p.p[0]<p.p[1]).length
    one('[data-surface=pins]').setAttribute('aria-label','Residual lengths from front to back, '+f.mem.points.map(p=>number(p.pull)).join(', '))
    const prefix=crossed+' of '+f.probe.points.length+' unseen points lost.'
    const alt=trials[0][step]
    one('[data-outcome]').textContent=prefix+(fresh?
      '  Probe '+signed(f.probe.loss-alt.probe.loss)+', new class '+signed(f.incoming.loss-alt.incoming.loss):
      '  Stored loss '+number(f.mem.loss)+'.')
  }
  on(control('step'),'input',e=>{step=+e.target.value;updateTraining()})
  on(toggle,'click',()=>{fresh=!fresh;updateTraining()})
  function updateLaw(){
    if(matched)beta=compare(beta,s).betaStar
    const a=compare(beta,s)
    knob('fit',beta,number(beta));knob('strength',s,s.toFixed(2))
    relief(reliefStage,a,matched);changePlot(sign,a);clocks(times,a)
    write('phi',number(a.baseline.gap));write('delta',signed(a.delta))
    write('cost',number(a.view.cost));write('saved',signed(a.saved))
    write('tau','τ = '+number(a.tau))
    const [slow,fast]=speeds.map(c=>count(a.betaStar,c).toFixed(1))
    one('[data-surface=counts]').setAttribute('aria-label',speeds.map(c=>'Speed '+c+', replay count '+count(beta,c).toFixed(1)).join('. '))
    one('[data-verdict]').textContent=matched?'Same gap. Four times the replay.':
      Math.abs(a.delta)<.0005?'The two views break even.':a.delta<0?'The fresh view wins.':'The stored view wins.'
    one('[data-summary]').textContent=matched?
      'Both break even at Φ = '+number(a.tau)+'. Change the strength to move both crossings together.':
      'Break-even at Φ = '+number(a.tau)+' takes '+slow+' replays at the slower speed and '+fast+' at the faster one.'
    one('.sk-match-button').textContent=matched?'Return to the selected fit':'Match both speeds at the threshold'
    one('.sk-match-button').setAttribute('aria-pressed',String(matched))
  }
  let previous=beta
  const chooseFit=x=>{kit.stop();matched=false;beta=x;updateLaw()}
  on(control('fit'),'input',e=>chooseFit(+e.target.value))
  on(control('strength'),'input',e=>{kit.stop();s=+e.target.value;updateLaw()})
  kit.drag(reliefStage,(x,y)=>hitBead(x,y,beta),x=>chooseFit(betaAt(x)))
  on(one('.sk-match-button'),'click',()=>{
    if(matched){chooseFit(previous);return}
    previous=beta
    const target=compare(beta,s).betaStar
    kit.transition(360,u=>{beta=previous+u*(target-previous);matched=u===1;updateLaw()})
  })
  updateTraining();updateLaw()
  return {dispose:kit.dispose}
}
