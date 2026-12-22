import {stories} from './catalog.mjs'
import {snapshots} from './sketch.mjs'
import {paper,paint,sizeCanvas,ease,mix,clamp} from './paper.mjs'
export {stories}

let active
export function openStory(slug,{from,onClose}={}){
  const s=stories[slug]
  if(!s)throw new RangeError('Unknown story')
  active?.finish()
  const stage=document.createElement('dialog')
  stage.className='dc-stage'
  stage.setAttribute('aria-labelledby','dc-heading')
  stage.innerHTML=`<header><span id="dc-heading"></span><button type="button" data-close>Close</button></header>
  <div class="dc-frame"><h2 aria-live="polite"></h2><canvas aria-hidden="true"></canvas>
  <div class="dc-input" hidden><label><span></span><output></output></label><input type="range"><div><span></span><span></span></div></div></div>
  <footer><button type="button" data-back>Back</button><div class="dc-steps" role="group" aria-label="Steps"></div>
  <button type="button" data-next>Next</button><button type="button" data-play>Pause</button></footer>`
  const $=sel=>stage.querySelector(sel),title=$('h2'),canvas=$('canvas'),closeButton=$('[data-close]')
  const back=$('[data-back]'),next=$('[data-next]'),play=$('[data-play]'),steps=$('.dc-steps')
  const input=$('input'),control=$('.dc-input'),output=$('output')
  $('#dc-heading').textContent=s.title
  const abort=new AbortController()
  const on=(target,event,fn)=>target.addEventListener(event,fn,{signal:abort.signal})
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  let index=0,elapsed=0,prior=snapshots.get(from),scene,frame=0,last=0,playing=true,ended=false,dead=false,closing=false
  let transition=0,enter=true,value=s.control?.value,target=value,controlStart=value,adjust=1
  const end=s.steps.length-1
  const buttons=s.steps.map((sentence,j)=>{
    const b=document.createElement('button')
    b.type='button';b.setAttribute('aria-label','Step '+(j+1)+'. '+sentence)
    steps.append(b);on(b,'click',()=>go(j,true));return b
  })
  if(s.control){
    const c=s.control
    for(const key of ['min','max','step','value'])input[key]=c[key]
    input.id='dc-slider';$('label').htmlFor=input.id
    $('label span').textContent=c.label
    $('.dc-input div span').textContent=c.from;$('.dc-input div span:last-child').textContent=c.to
    on(input,'input',()=>{
      controlStart=value;target=+input.value
      adjust=motion.matches?1:0
      if(motion.matches)value=target
      readout();wake()
    })
  }
  function readout(){
    if(!s.control)return
    const text=s.control.read(target)
    output.textContent=text
    input.setAttribute('aria-valuetext',text)
  }
  function sync(){
    const text=ended?s.last:s.steps[index]
    if(text!==title.textContent){
      if(!enter&&!motion.matches)title.animate([{opacity:0,transform:'translateY(5px)'},{opacity:1,transform:'none'}],{duration:440,easing:'ease-out'})
      title.textContent=text
    }
    back.disabled=index===0
    next.disabled=ended
    play.textContent=ended?'Replay':playing?'Pause':'Play'
    buttons.forEach((b,i)=>{
      b.setAttribute('aria-current',i===index?'step':'false')
      b.tabIndex=index===i?0:-1
    })
    control.hidden=!ended||!s.control
    readout()
  }
  const tell=()=>document.dispatchEvent(new Event('canvas-story'))
  document.body.append(stage);stage.showModal();tell()
  closeButton.focus({preventScroll:true})
  const startBox=from?.getBoundingClientRect()
  const source=startBox&&startBox.bottom>0&&startBox.top<innerHeight&&startBox.width?startBox:null
  function camera(t){
    const k=ease(t)
    if(source){
      const r=canvas.getBoundingClientRect()
      const dx=source.left+source.width/2-r.left-r.width/2,dy=source.top+source.height/2-r.top-r.height/2
      const zoom=source.width/r.width
      canvas.style.transform='translate('+dx*(1-k)+'px,'+dy*(1-k)+'px) scale('+mix(zoom,1,k)+')'
    }
    stage.style.setProperty('--appear',k)
    stage.style.setProperty('--words',ease(t,.41,1))
    if(from)from.style.visibility=t===0&&closing?'':'hidden'
  }
  let endReady
  const ready=new Promise(resolve=>{endReady=resolve})
  function draw(){
    const small=canvas.clientWidth<640
    const p=paper(small)
    const t=ended||motion.matches?1:clamp(elapsed/s.durations[index])
    if(adjust<1)value=mix(controlStart,target,ease(adjust))
    else value=target
    s.draw(p,index,t,ended?value:undefined)
    if(transition<1&&prior&&prior.w!==p.w){
      const a=prior.w/p.w
      for(const dot of prior.items.values()){
        dot.x/=a;dot.y=(dot.y-prior.h/2)/a+p.h/2
        if(dot.r)dot.r/=a
      }
      prior.w=p.w;prior.h=p.h
    }
    if(closing&&home){
      paint(canvas,home,prior,transition)
      return
    }
    paint(canvas,p,transition<1?prior:null,transition)
    scene=p
  }
  function tick(now){
    frame=0
    if(dead||document.hidden)return
    const dt=last?Math.min(180,now-last):0
    last=now
    transition=motion.matches?1:Math.min(1,transition+dt/(enter?970:780))
    if(enter||closing){
      canvas.style.transform=''
      camera(closing?1-transition:transition)
      if(transition===1){
        if(closing){finish();return}
        enter=false;endReady()
      }
    }
    if(playing&&!enter&&!closing)elapsed+=dt
    if(adjust<1)adjust=Math.min(1,adjust+dt/(slug==='majority'?350*Math.max(1,Math.abs(controlStart-target)):320))
    draw()
    if(playing&&!closing&&elapsed>=s.durations[index])go(index+1)
    if(playing||transition<1||adjust<1)wake()
    else last=0
  }
  function wake(){if(!frame&&!dead&&!document.hidden)frame=requestAnimationFrame(tick)}
  function go(n,manual=false){
    if(closing||dead||n<0||n>end+1)return
    if(enter){enter=false;canvas.style.transform='';camera(1);endReady()}
    prior=scene
    ended=n>end||(manual&&n===end)
    index=Math.min(n,end);elapsed=manual?s.durations[index]:0
    playing=!ended&&!manual
    if(ended||index===0){
      value=target=controlStart=s.control?.value
      if(s.control)input.value=target
      adjust=1
    }
    transition=motion.matches?1:0
    sync();wake()
  }
  function toggle(){
    if(ended){go(0);return}
    playing=!playing;last=0;sync();wake()
  }
  on(back,'click',()=>go(index-1,true))
  on(next,'click',()=>go(index+1,true))
  on(play,'click',toggle);on(closeButton,'click',close)
  on(stage,'cancel',e=>{e.preventDefault();close()})
  on(stage,'keydown',e=>{
    if(e.key==='Escape'){e.preventDefault();close();return}
    if(e.key===' '&&e.target===input){e.preventDefault();toggle();return}
    if(e.target===input)return
    const n={ArrowLeft:-1,ArrowRight:1}[e.key]
    if(n){e.preventDefault();go(index+n,true)}
    if(e.key===' '){e.preventDefault();toggle()}
  })
  let touch
  on(stage,'touchstart',e=>{touch=e.target===input?null:e.touches[0]})
  on(stage,'touchend',e=>{
    if(!touch)return
    const dx=e.changedTouches[0].clientX-touch.clientX,dy=e.changedTouches[0].clientY-touch.clientY
    if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.6)go(index-Math.sign(dx),true)
    touch=null
  })
  const sizes=new ResizeObserver(()=>{sizeCanvas(canvas);wake()})
  sizes.observe(canvas)
  on(motion,'change',wake)
  on(document,'visibilitychange',()=>{last=0;wake()})
  function close(){
    if(dead||closing)return
    if(motion.matches||document.hidden){finish();return}
    closing=true;playing=false;enter=false
    prior=scene;transition=0;wake()
  }
  function finish(){
    if(dead)return
    dead=true;cancelAnimationFrame(frame);abort.abort();sizes.disconnect()
    if(from)from.style.visibility=''
    stage.close();stage.remove()
    active=null;endReady();tell();onClose?.()
  }
  if(prior)prior={...prior,items:new Map([...prior.items].map(([id,d])=>[id,{...d}]))}
  const home=prior
  active={finish}
  sync();sizeCanvas(canvas)
  if(motion.matches){transition=1;enter=false;camera(1);endReady()}
  else camera(0)
  draw();wake()
  return {ready,close}
}
