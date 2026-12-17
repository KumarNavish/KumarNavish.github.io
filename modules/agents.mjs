import {audit,positions} from './trails.mjs?v=7';

// The map and the HTML readout share one timeline. No external model is involved.
export function animateWalk(frame,reduce,signal){
 const one=q=>frame.querySelector(q);
 const paths=[...frame.querySelectorAll('.trace')].map(p=>({p,length:p.getTotalLength(),group:p.parentElement}));
 const hiker=one('.walker'),agent=one('.prediction'),gap=one('.gap-line');
 const choices=[...frame.querySelectorAll('[data-route]')];
 const slider=one('[data-clock]'),range=one('#change');
 let step=-1,route='pass',trial=audit(2),request=0,progress=0;
 function move(node,path,u){
   const pt=path.p.getPointAtLength(path.length*u);
   node.setAttribute('transform','translate('+pt.x+' '+pt.y+')');
   return pt;
 }
 function showTrace(item,u){
   item.group.style.setProperty('--covered',u);
   item.group.classList.toggle('arrived',u>=.9999);
   move(item.group.querySelector('.scout'),item,u);
 }
 function paint(u){
   progress=u;
   if(step===0||step===1){
     for(const [i,item] of paths.entries()){
       const part=step===0?[Math.min(1,u*1.6),u,.08+u*.5,0][i]:[Math.min(1,u*2),u,0,0][i];
       showTrace(item,part);
     }
     move(hiker,paths[2],step===0?.09+.19*u:0);
     return;
   }
   const p=paths[route==='meadow'?3:2],state=positions(trial,u);
   showTrace(paths[0],1);showTrace(paths[1],1);
   showTrace(p,state.prediction);
   const a=move(agent,p,state.prediction),w=move(hiker,p,state.walker);
   gap.setAttribute('d',p.p.getAttribute('d'));
   const diff=Math.abs(state.prediction-state.walker);
   gap.setAttribute('stroke-dasharray','0 '+(Math.min(state.prediction,state.walker)*100)+' '+(diff*100)+' 101');
   agent.classList.toggle('together',Math.hypot(a.x-w.x,a.y-w.y)<18);
   if(step===2){
     slider.value=String(Math.round(u*100));
     one('[data-elapsed]').textContent=Math.round(state.elapsed)+' min';
     slider.setAttribute('aria-valuetext',Math.round(state.elapsed)+' minutes elapsed');
     const remaining=Math.max(0,trial.original-Math.round(state.elapsed));
     one('[data-remaining]').textContent=remaining?remaining+' min left':'Arrived';
   }
 }
 function stop(){cancelAnimationFrame(request);request=0;}
 function run(){
   stop();
   if(reduce.matches||step===3){paint(1);return;}
   const duration=step===0?4000:step===1?2950:3200;
   let start;
   paint(0);
   function tick(t){
     start??=t;
     const u=Math.min(1,(t-start)/duration);
     paint(u);
     if(u<1)request=requestAnimationFrame(tick);else request=0;
   }
   request=requestAnimationFrame(tick);
 }
 function update(){
   const r=step===2?route:'pass';
   trial=audit(step===3?Number(range.value):2,r);
   frame.dataset.route=r;
   const n=trial.rows[2];
   if(step===2){
     choices.forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.route===r)));
     one('[data-outcome]').textContent=r==='pass'?
      'The model says you’ve arrived while you’re still climbing. On the first two walks, distance and climb grew together. Here they come apart.':
      'Another perfect prediction. The meadow has the same climb per kilometre as both familiar trails. Could a steeper path expose a mistake?';
     const cells=one('.choice-row').children;
     [n.name,n.km+' km',n.rise+' m',n.original+' min',n.updated+' min'].forEach((t,i)=>cells[i].textContent=t);
   }
   if(step===3){
     const g=trial.gap;
     one('[data-difference]').textContent=g===0?'Both arrive together.':g<0?'The model arrives '+(-g)+' min early.':'The model arrives '+g+' min late.';
   }
   one('[data-endpoint]').textContent=n.name+' · '+n.updated+' min';
   const tag=one('[data-endpoint-box]');
   tag.setAttribute('transform','translate('+(r==='pass'?'848 230':'925 527')+')');
   frame.classList.toggle('agrees',trial.gap===0);
 }
 function enter(next){
   if(step===next)return;
   step=next;update();run();
 }
 for(const el of choices)el.addEventListener('click',()=>{route=el.dataset.route;update();run();},{signal});
 one('[data-again]').addEventListener('click',run,{signal});
 slider.addEventListener('input',()=>{stop();paint(+slider.value/100);},{signal});
 const snap=()=>{stop();paint(1);};
 reduce.addEventListener('change',snap,{signal});
 document.addEventListener('visibilitychange',()=>{if(document.hidden)snap();},{signal});
 signal.addEventListener('abort',stop,{once:true});
 return {enter,adjust(){if(step===3){update();paint(1);}}};
}
