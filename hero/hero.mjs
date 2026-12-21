import {compose,clamp,span,stops,end,rest,mix} from './score.mjs'
import {damped} from './model.mjs'
import {camera} from './camera.mjs'
import {studio} from './studio.mjs'
import {stills} from './stills.mjs'

export function mountHero(section){
  const lines=Array.from(section.querySelectorAll(':scope > p[data-beat]'))
  const stage=document.createElement('div')
  stage.className='at-stage'
  section.classList.add('astra')
  // The host positions anchors immediately after mount, before GPU setup.
  const oldHeight=section.style.height
  section.style.height=CSS.supports('height','100svh')?'660svh':'660vh'
  const theme=getComputedStyle(section)
  const tone=(name,fallback)=>theme.getPropertyValue(name).trim()||fallback
  const palette={stock:tone('--paper','#f3eee4'),ink:tone('--ink','#17182c'),pin:tone('--pin','#e0452b')}
  section.append(stage)
  stage.innerHTML='<canvas aria-hidden="true"></canvas><div class="at-actions"><button type="button"></button><button type="button"></button></div><div class="at-hit"></div><span class="at-note">An illustration</span>'
  const cue=document.createElement('span')
  cue.className='at-cue'
  cue.setAttribute('aria-hidden','true')
  cue.innerHTML='<svg viewBox="0 0 17 26" fill="none" stroke="currentColor" stroke-width="1.3"><path d="M8.5 1V22M2 16L8.5 23L15 16"/></svg>'
  stage.append(cue,...lines)
  const [play,skip]=stage.querySelectorAll('button'),hit=stage.querySelector('.at-hit'),note=stage.querySelector('.at-note')
  const limit=document.createElement('span')
  limit.className='at-limit';limit.setAttribute('role','status');hit.append(limit)
  let notice
  function atLimit(i,start){
    clearTimeout(notice)
    limit.textContent=start?'Start of trace':'End of trace'
    limit.style.left=pins[i].style.left
    limit.style.top=pins[i].style.top
    notice=setTimeout(()=>{limit.textContent=''},1250)
  }
  const signal=new AbortController()
  const on=(el,type,fn)=>el.addEventListener(type,fn,{signal:signal.signal})
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let canvas=stage.firstElementChild,renderer,flat,score,w,h,phone,top,lens,scene,moved,drag
  let time=rest,playing=false,raf=0,last=0,timer=0,snap=null,expected=null,dead=false,drawn=-1
  let start=rest,greeting=false,saluted=false,invited=false,invite=0,hintFrame=0,dragFrame=0,spring=null
  function cancelHint(){
    cancelAnimationFrame(hintFrame);hintFrame=0;invite=0
  }
  function hint(){
    invited=true
    let then=performance.now(), age=0
    function pulse(now){
      if(dead||time<16.9||time>20.75||flat){cancelHint();return}
      // Bound each step so even a missed frame cannot swallow the lift.
      age+=Math.max(0,Math.min(.08,(now-then)/1000))
      then=now
      const next=span(age,.12,.43)*(1-span(age,.43,.91))
      if(next!==invite){invite=next;render(time,true)}
      if(age<.91)hintFrame=requestAnimationFrame(pulse)
      else hintFrame=0
    }
    hintFrame=requestAnimationFrame(pulse)
  }
  function setButton(b,label,d){
    if(b.textContent===label)return
    b.innerHTML='<svg viewBox="0 0 20 20" aria-hidden="true"><path d="'+d+'"/></svg>'+label
  }
  setButton(skip,'Skip','M4 4L14 10L4 16Z M16 4V16')
  function controls(){
    if(playing||greeting)setButton(play,'Pause','M6 4V16M14 4V16')
    else if(time>=end)setButton(play,'Replay','M3 4V10H9 M3 10A7 7 0 1 1 6 16')
    else setButton(play,'Play','M5 3L16 10L5 17Z')
    skip.hidden=time>=end
    cue.toggleAttribute('data-show',!flat&&!playing&&!greeting&&time>=4.42&&time<=4.51)
  }
  controls()
  function render(t,force=false){
    if(dead||!renderer||!w)return
    time=t>end-.005?end:Math.max(-.46,t)
    const i=stops.findIndex(k=>time<=k+.18)
    const clock=flat?[4,7.9,13.55,16.8,20.5,24][i]:Math.round(time*24)/24
    if(!flat&&!invited&&time>=17.32&&time<=20.75)hint()
    if(hintFrame&&(time<16.9||time>20.75||flat))cancelHint()
    controls()
    if(!force&&drawn===clock)return
    drawn=clock
    lines.forEach((p,j)=>{
      let enter=j?span(time,stops[j-1]+.18,stops[j-1]+.51):1
      const alpha=flat?1:enter*(j===5?1:1-span(time,stops[j],stops[j]+.18))
      p.style.opacity=i===j?alpha:0
      p.setAttribute('aria-hidden',String(i!==j))
    })
    note.style.opacity=i===3?lines[i]?.style.opacity||1:0
    const selection=flat?(i===4?[score.keep[0],score.ink(858),score.keep[2]]:score.keep):moved
    scene=score.frame(clock,selection,invite)
    lens=camera(w,h,clock,phone,top)
    renderer.draw(scene,lens)
    pins.forEach((b,k)=>{
      b.hidden=flat||clock<16.67||clock>20.75
      if(!b.hidden){
        const q=lens.project(scene.adjusted[k])
        b.style.left=q.x+'px'; b.style.top=q.y+'px'
      }
    })
  }
  function position(){
    const a=section.getBoundingClientRect()
    return clamp(-a.top/Math.max(1,a.height-stage.clientHeight))
  }
  function move(t){
    render(t)
    const a=section.getBoundingClientRect()
    expected=Math.round(scrollY+a.top+clamp((t-start)/(end-start))*(a.height-stage.clientHeight))
    scrollTo({top:expected,behavior:'instant'})
  }
  function stop(){
    if(greeting){start=time;greeting=false}
    clearTimeout(timer);cancelAnimationFrame(raf);snap=null;playing=false;last=0;controls()
  }
  function tick(now){
    const dt=last?Math.min(.1,(now-last)/1000):0
    last=now
    if(greeting){
      render(Math.min(stops[0],time+dt))
      if(time>=stops[0]){stop();return}
      raf=requestAnimationFrame(tick);return
    }
    if(snap){
      const u=clamp((now-snap.start)/snap.duration)
      move(mix(snap.from,snap.to,u*u*(3-2*u)))
      if(u>=1)snap=null
    }else if(playing)move(time+dt)
    if(time>=end)stop()
    else if(snap||playing)raf=requestAnimationFrame(tick)
  }
  function scrolled(){
    if(!h||!renderer||drag!==undefined)return
    const leaving=clamp((h-section.getBoundingClientRect().bottom)/(.24*h))
    stage.style.opacity=1-span(leaving,0,1)
    play.parentElement.style.opacity=1-span(leaving,0,.29)
    stage.style.transform=leaving?'translateY('+(leaving*.17*h)+'px)':''
    if(Math.abs(scrollY-(expected??-100))<=1)return
    expected=null
    const a=section.getBoundingClientRect()
    if(greeting)stop()
    const target=mix(start,end,position()),forward=target>time+.001
    if(time>=end&&target>=end-.005)return
    stop();render(target)
    const dest=stops.find(t=>t>=target)
    if(!flat&&forward&&a.top<=0&&dest-target>.015){
      timer=setTimeout(()=>{
        snap={from:time,to:dest,start:performance.now(),duration:Math.max(490,(dest-time)*950)}
        raf=requestAnimationFrame(tick)
      },240)
    }
  }
  on(play,'click',()=>{
    const was=playing||greeting;stop()
    if(was)return
    if(time>=end){moved=score.keep.slice();start=-.46;invited=false;move(start)}
    playing=true;controls();raf=requestAnimationFrame(tick)
  })
  on(skip,'click',()=>{stop();move(end)})
  on(window,'scroll',scrolled)
  on(window,'wheel',()=>{if(playing||snap)stop()})
  function settle(now){
    if(!spring||dead||time<16.67||time>20.75){spring=null;dragFrame=0;return}
    const {i,goal,velocity,lastTick}=spring
    const state=damped(moved[i].t,velocity,goal,Math.max(0,(now-lastTick)/1000))
    spring.velocity=state.velocity;spring.lastTick=now
    const done=Math.abs(state.position-goal)<.035&&Math.abs(state.velocity)<1.2
    const pos=Math.min(spring.hi,Math.max(spring.lo,state.position))
    moved[i]=score.ink(done?goal:pos)
    render(time,true)
    if(done){spring=null;dragFrame=0}
    else dragFrame=requestAnimationFrame(settle)
  }
  function slide(i,t){
    stop();cancelHint();invited=true
    const gap=score.keep[2].t*.016
    const lo=i?moved[i-1].t+gap:0,hi=i===2?score.keep[2].t:moved[i+1].t-gap
    const goal=Math.max(lo,Math.min(hi,t))
    if(t<lo||t>hi)atLimit(i,t<lo)
    else limit.textContent=''
    if(spring?.i===i)spring.goal=goal
    else spring={i,goal,lo,hi,velocity:0,lastTick:performance.now()}
    if(!dragFrame)dragFrame=requestAnimationFrame(settle)
  }
  const pins=[0,1,2].map(i=>{
    const b=document.createElement('button')
    b.type='button';b.hidden=true
    b.setAttribute('aria-label','Move kept pin '+(i+1)+' along the trace with arrow keys or drag')
    hit.append(b)
    on(b,'pointerdown',e=>{
      stop();cancelHint();invited=true;render(time,true);drag=i;b.setPointerCapture(e.pointerId)
    })
    on(b,'lostpointercapture',()=>{drag=undefined})
    on(b,'pointermove',e=>{
      if(drag!==i)return
      const box=stage.getBoundingClientRect()
      let best=Infinity,where=moved[i].t
      for(const p of score.trace){
        const q=lens.project(p)
        const d=(q.x+box.left-e.clientX)**2+(q.y+box.top-e.clientY)**2+.0006*(p.t-(spring?.i===i?spring.goal:moved[i].t))**2
        if(d<best){best=d;where=p.t}
      }
      const q=lens.project(moved[i])
      if(i===2&&where===score.keep[2].t&&e.clientX>box.left+q.x+8)where+=1
      slide(i,where)
    })
    on(b,'keydown',e=>{
      if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
        e.preventDefault();slide(i,(spring?.i===i?spring.goal:moved[i].t)+(['ArrowRight','ArrowUp'].includes(e.key)?16:-16))
      }
    })
    return b
  })
  function resize(){
    w=stage.clientWidth;h=stage.clientHeight
    if(!w||!h)return
    phone=w/h<.9
    const ratio=Math.min(devicePixelRatio||1,phone?2.75:1.8,Math.sqrt(2950000/(w*h)))
    canvas.width=Math.round(w*ratio);canvas.height=Math.round(h*ratio)
    top=Math.max(...lines.map(p=>p.offsetTop+p.offsetHeight))
    const next=compose(phone)
    moved=score?moved.map((p,i)=>next.ink(p.t/score.keep[2].t*next.keep[2].t)):next.keep.slice()
    score=next
    render(time,true)
  }
  async function init(){
    await Promise.resolve()
    if(dead)return
    renderer?.dispose()
    const fresh=document.createElement('canvas')
    canvas.replaceWith(fresh);canvas=fresh;canvas.setAttribute('aria-hidden','true')
    try{
      const gl=!reduced.matches&&canvas.getContext('webgl2',{antialias:true,alpha:false,depth:false})
      if(!gl)throw Error('Still mode')
      renderer=studio(canvas,gl,palette);flat=false
      await renderer.ready
      on(canvas,'webglcontextlost',init)
    }catch(err){
      if(err.message!=='Still mode')console.warn(err)
      const c=canvas.cloneNode();canvas.replaceWith(c);canvas=c
      flat=true;renderer=stills(c,palette)
    }
    if(dead)return
    const atTop=position()===0&&Math.abs(section.getBoundingClientRect().top)<1
    greeting=!saluted&&!flat&&atTop&&!location.hash.replace(/^#top$/,'')
    saluted=true
    time=greeting?-.46:mix(start,end,position())
    resize()
    if(greeting)raf=requestAnimationFrame(tick)
  }
  on(reduced,'change',()=>{stop();init()})
  const ready=Promise.all([init(),document.fonts.ready]).then(()=>{
    if(!dead){if(top!==Math.max(...lines.map(p=>p.offsetTop+p.offsetHeight)))resize();observer.observe(stage)}
  })
  const observer=new ResizeObserver(()=>{if(stage.clientWidth!==w||stage.clientHeight!==h)resize()})
  return {ready,seek(t){stop();render(t,true)},get scene(){return scene},get lens(){return lens},get still(){return flat},
    dispose(){if(dead)return;dead=true;clearTimeout(notice);stop();cancelHint();cancelAnimationFrame(dragFrame);observer.disconnect();signal.abort();renderer?.dispose();section.append(...lines)
      lines.forEach(p=>{p.style.removeProperty('opacity');p.removeAttribute('aria-hidden')})
      stage.remove();section.classList.remove('astra');section.style.height=oldHeight}}
}
