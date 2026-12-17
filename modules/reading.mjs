import {compare} from './trails.mjs';

export function mountReading(main){
 const signaler = new AbortController(),signal=signaler.signal;
 const section=main.querySelector('.overture'),frame=section.querySelector('.frame');
 const panels=[...frame.querySelectorAll('.leaf')],marks=[...frame.querySelectorAll('[data-beat]')];
 const reduce=matchMedia('(prefers-reduced-motion: reduce)');
 const play=frame.querySelector('[data-play-story]'),range=frame.querySelector('#change');
 const trail=frame.querySelector('.t2 .trace'),walker=frame.querySelector('.walker'),length=trail.getTotalLength();
 let timer=0,render=0,step=-1,manual=0;
 const compact=()=>innerHeight<740||innerWidth<820||innerHeight<=innerWidth*.40||reduce.matches;
 const stride=()=>Math.max(400,(section.offsetHeight-frame.offsetHeight)/3);
 const paused=()=>{clearInterval(timer);timer=0;play.setAttribute('aria-label','Play story');play.querySelector('span').textContent='Play story';};
 function show(i){
  if(i===step)return;
  step=i;frame.dataset.step=i;
  panels.forEach((p,j)=>{p.inert=i!==j;p.setAttribute('aria-hidden',i!==j);marks[j].setAttribute('aria-current',i===j?'step':'false');});
  frame.querySelector('[data-prev-step]').disabled=i===0;
  frame.querySelector('[data-next-step]').setAttribute('aria-label',i===3?'Continue to research':'Next scene');
  if(i===3)paused();
 }
 function draw(){
  render=0;
  const screen=compact(),height=document.querySelector('.site-header').offsetHeight;
  const p=screen?manual:Math.max(0,Math.min(3,(height-section.getBoundingClientRect().top)/stride()));
  if(!screen)manual=Math.round(p);
  show(Math.round(p));
  const along=Math.max(0,Math.min(1,(p-1.25)/1.07));
  const point=trail.getPointAtLength((.075+.89*along)*length);
  walker.setAttribute('transform','translate('+point.x+' '+point.y+')');
  frame.style.setProperty('--trace',String(100-100*along));
  frame.style.setProperty('--zoom',reduce.matches?1:1+p*.022);
  if(timer && (section.getBoundingClientRect().bottom<height||section.getBoundingClientRect().top>innerHeight))paused();
 }
 function queue(){if(!render)render=requestAnimationFrame(draw);}
 function go(i,focus=false){
   if(i>3){paused();location.hash='research';return;}
   manual=Math.max(0,i);
   if(compact()){show(manual);draw();section.scrollIntoView({behavior:'instant'});}
   else window.scrollTo({top:section.getBoundingClientRect().top+scrollY-document.querySelector('.site-header').offsetHeight+stride()*manual,behavior:'instant'});
   draw();
   if(focus){const heading=panels[manual].querySelector('h1,h2');heading.tabIndex=-1;heading.focus({preventScroll:true});}
 }
 function calculate(){
  const cost=+range.value;
  frame.querySelector('output').textContent=cost+' min';
  frame.querySelector('[data-flat]').textContent=(15-cost/2)+' min per km';
  const result=compare(cost);
  range.setAttribute('aria-valuetext',cost+' minutes per 100 metres climbed. Pass prediction '+result[2].updated+' minutes');
  for(const td of frame.querySelectorAll('.last [data-time]')){
    const row=result[+td.dataset.time];
    td.textContent=row.updated+' min';td.classList.toggle('off',row.updated!==row.original);
  }
 }
 range.addEventListener('input',calculate,{signal});calculate();
 frame.addEventListener('click',e=>{
  const button=e.target.closest('button');if(!button)return;
  if(button===play){
   if(timer){paused();return;}
   if(step===3)go(0);else go(step+1);
   if(step===3)return;
   play.querySelector('span').textContent='Pause';play.setAttribute('aria-label','Pause story');
   timer=setInterval(()=>go(step+1),9500);return;
  }
  paused();
  if(button.hasAttribute('data-reset')){range.value=10;calculate();return;}
  go(button.hasAttribute('data-beat')? +button.dataset.beat:step+(button.hasAttribute('data-prev-step')?-1:1),button.hasAttribute('data-advance'));
 },{signal});
 for(const name of ['wheel','touchstart','keydown','pagehide'])window.addEventListener(name,paused,{signal,passive:true});
 document.addEventListener('visibilitychange',paused,{signal});
 window.addEventListener('resize',queue,{signal});window.addEventListener('scroll',queue,{signal,passive:true});reduce.addEventListener('change',queue,{signal});
 const links=[...main.querySelectorAll('[data-note]')],studies=[...main.querySelectorAll('[data-study]')];
 function select(id){
  if(!links.some(a=>a.dataset.note===id))id='replay';
  links.forEach(a=>a.setAttribute('aria-current',a.dataset.note===id?'true':'false'));
  studies.forEach(el=>el.hidden=el.dataset.study!==id);
 }
 main.querySelector('.desk').addEventListener('click',e=>{
  const button=e.target.closest('.duo button');
  if(!button)return;
  const choices=[...button.parentNode.children];
  const scene=button.closest('.scene');
  const index=choices.indexOf(button);
  scene.dataset.state=index;
  scene.querySelectorAll('.take span').forEach((span,i)=>span.hidden=i!==index);
  choices.forEach(b=>b.setAttribute('aria-pressed',b===button));
 },{signal});
 draw();select(location.hash.split('/')[1]);
 return { select, go, dispose(){signaler.abort();cancelAnimationFrame(render);paused();} };
}
