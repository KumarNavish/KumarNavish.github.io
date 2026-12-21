import {compose,clamp,span,stops,end,mix} from './score.mjs'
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
  stage.innerHTML='<canvas aria-hidden="true"></canvas><div class="at-hit"></div><div class="at-actions"><button type="button"></button><button type="button"></button></div><span class="at-note">An illustration</span>'
  stage.append(...lines)
  const [play,skip]=stage.querySelectorAll('button'),hit=stage.querySelector('.at-hit'),note=stage.querySelector('.at-note')
  const signal=new AbortController()
  const on=(el,type,fn)=>el.addEventListener(type,fn,{signal:signal.signal})
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let canvas=stage.firstElementChild,renderer,flat,score,w,h,phone,top,lens,scene,moved,drag
  let time=.84,playing=false,raf=0,last=0,timer=0,snap=null,expected=null,dead=false,drawn=-1
  function setButton(b,label,d){
    if(b.textContent===label)return
    b.innerHTML='<svg viewBox="0 0 20 20" aria-hidden="true"><path d="'+d+'"/></svg>'+label
  }
  setButton(skip,'Skip','M4 4L14 10L4 16Z M16 4V16')
  function controls(){
    if(playing)setButton(play,'Pause','M6 4V16M14 4V16')
    else if(time>=end)setButton(play,'Replay','M3 4V10H9 M3 10A7 7 0 1 1 6 16')
    else setButton(play,'Play','M5 3L16 10L5 17Z')
    skip.hidden=time>=end
  }
  controls()
  function render(t,force=false){
    if(dead||!renderer||!w)return
    time=t>end-.005?end:Math.max(.84,t)
    const i=stops.findIndex(k=>time<=k+.18)
    const clock=flat?[4,7.9,13.55,16.8,20.5,24][i]:Math.round(time*24)/24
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
    scene=score.frame(clock,selection)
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
    expected=Math.round(scrollY+a.top+clamp((t-.84)/(end-.84))*(a.height-stage.clientHeight))
    scrollTo({top:expected,behavior:'instant'})
  }
  function stop(){
    clearTimeout(timer);cancelAnimationFrame(raf);snap=null;playing=false;last=0;controls()
  }
  function tick(now){
    const dt=last?Math.min(.1,(now-last)/1000):0
    last=now
    if(snap){
      const u=clamp((now-snap.start)/snap.duration)
      move(mix(snap.from,snap.to,u*u*(3-2*u)))
      if(u>=1)snap=null
    }else if(playing)move(time+dt)
    if(time>=end)stop()
    else if(snap||playing)raf=requestAnimationFrame(tick)
  }
  function scrolled(){
    if(!h||!renderer||drag!==undefined||Math.abs(scrollY-(expected??-100))<=1)return
    expected=null
    const a=section.getBoundingClientRect()
    const target=mix(.84,end,position()),forward=target>time+.001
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
    const was=playing;stop()
    if(was)return
    if(time>=end){moved=score.keep.slice();move(.84)}
    playing=true;controls();raf=requestAnimationFrame(tick)
  })
  on(skip,'click',()=>{stop();move(end)})
  on(window,'scroll',scrolled)
  on(window,'wheel',()=>{if(playing||snap)stop()})
  function slide(i,t){
    stop()
    const gap=score.keep[2].t*.016
    const lo=i?moved[i-1].t+gap:0,hi=i===2?score.keep[2].t:moved[i+1].t-gap
    moved[i]=score.ink(Math.max(lo,Math.min(hi,t)))
    render(Math.min(20.56,Math.max(time,17.55)),true)
  }
  const pins=[0,1,2].map(i=>{
    const b=document.createElement('button')
    b.type='button';b.hidden=true
    b.setAttribute('aria-label','Move kept pin '+(i+1)+' along the trace with arrow keys or drag')
    hit.append(b)
    on(b,'pointerdown',e=>{
      stop();drag=i;b.setPointerCapture(e.pointerId)
    })
    on(b,'lostpointercapture',()=>{drag=undefined})
    on(b,'pointermove',e=>{
      if(drag!==i)return
      const box=stage.getBoundingClientRect()
      let best=Infinity,where=moved[i].t
      for(const p of score.trace){
        const q=lens.project(p)
        const d=(q.x+box.left-e.clientX)**2+(q.y+box.top-e.clientY)**2+.0006*(p.t-moved[i].t)**2
        if(d<best){best=d;where=p.t}
      }
      slide(i,where)
    })
    on(b,'keydown',e=>{
      if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
        e.preventDefault();slide(i,moved[i].t+(['ArrowRight','ArrowUp'].includes(e.key)?16:-16))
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
    time=mix(.84,end,position());resize()
  }
  on(reduced,'change',()=>{stop();init()})
  const ready=Promise.all([init(),document.fonts.ready]).then(()=>{
    if(!dead){if(top!==Math.max(...lines.map(p=>p.offsetTop+p.offsetHeight)))resize();observer.observe(stage)}
  })
  const observer=new ResizeObserver(()=>{if(stage.clientWidth!==w||stage.clientHeight!==h)resize()})
  return {ready,seek(t){stop();render(t,true)},get scene(){return scene},get lens(){return lens},get still(){return flat},
    dispose(){if(dead)return;dead=true;stop();observer.disconnect();signal.abort();renderer?.dispose();section.append(...lines)
      lines.forEach(p=>{p.style.removeProperty('opacity');p.removeAttribute('aria-hidden')})
      stage.remove();section.classList.remove('astra');section.style.height=oldHeight}}
}
