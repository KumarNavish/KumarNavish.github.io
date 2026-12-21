import {stops as openingStops,rest,stars,original,clamp,span,exit,mix} from './score.mjs'
import {backdrop,paperStars} from './field.mjs'
import {illustrate,project} from './drawing.mjs'

const openingLabels=['Examples','Pattern','New learning','Kept examples','Release','Chart','Choose','Statement']
const icons={
  'Auto-play':'M4 3L16 10L4 17Z',Pause:'M6 4V16M14 4V16',
  Skip:'M3 4L13 10L3 16Z M16 4V16',Replay:'M3 3V10H10M3 10A7 7 0 1 1 6 16',
  'Scroll to start':'M10 2V18M3 11L10 18L17 11'
}
function nameButton(button,name){
  if(button.textContent===name)return
  button.innerHTML='<svg viewBox="0 0 20 20" aria-hidden="true"><path d="'+icons[name]+'"/></svg>'+name
}
export function mountHero(section){
  return mountStage(section)
}

export function mountStage(section,scene){
  const stops=scene?.stops??openingStops,labels=scene?.labels??openingLabels
  const steps=[rest,...stops],end=stops.at(-1)
  const beat=t=>Math.min(stops.length,steps.filter(s=>s+.21<t).length)
  const letters=(t,i)=>(i?span(t,steps[i-1]+.21,steps[i-1]+.55):1)*(i===stops.length?1:1-span(t,steps[i],steps[i]+.21))

  const stage=section.querySelector('.ns-stage')
  const plate=stage.querySelector('.ns-plate'),image=plate.querySelector('img')
  const lines=Array.from(stage.querySelectorAll('p[data-beat]'))
  if(!scene)lines.unshift(stage.querySelector('h1'))
  const oldHeight=section.style.height
  if(scene)section.classList.add('ns-live')
  section.style.height=100+88*stops.length+(CSS.supports('height','100svh')?'svh':'vh')
  const abort=new AbortController()
  const on=(target,type,handler)=>target.addEventListener(type,handler,{signal:abort.signal})
  const pin=getComputedStyle(section).getPropertyValue('--pin').trim()||'#e0452b'
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  const portrait=matchMedia('(max-aspect-ratio: 1/1)')
  const field=document.createElement('div')
  field.className='ns-field'
  field.innerHTML='<canvas></canvas><svg></svg>'
  const canvas=field.firstChild,ink=field.lastChild
  plate.append(field)
  const ui=document.createElement('div')
  stage.append(ui)
  ui.innerHTML='<div class="ns-key" aria-hidden="true"><span>example</span><span>pattern</span><span>kept</span></div>'+
    '<div class="ns-controls"><button></button><button></button><button></button><div class="ns-dashes" role="group" aria-label="Go to scene"></div></div>'+
    '<div class="ns-drag at-hit" hidden></div>'
  const [legend,controls,hit]=ui.children
  const [play,skip,cue,dashes]=controls.children
  nameButton(skip,'Skip');nameButton(cue,'Scroll to start')
  if(scene)legend.innerHTML=scene.legend
  nameButton(play,'Auto-play')
  cue.hidden=!!scene
  const buttons=labels.map((name,i)=>{
    const btn=document.createElement('button')
    btn.setAttribute('aria-label',name)
    dashes.append(btn)
    on(btn,'click',()=>go(stops[i]))
    on(btn,'keydown',e=>{
      const dir={ArrowLeft:-1,ArrowRight:1}[e.key]
      if(!dir)return
      e.preventDefault()
      const j=Math.max(0,Math.min(stops.length-1,i+dir))
      go(stops[j])
      ;(dashes.hidden?play:buttons[j]).focus({preventScroll:true})
    })
    return btn
  })
  let sky,dead=false,flat=false,playing=false,frame=0,alarm=0,finish,drag
  let top=0,length=0,w,h,last=0,expected=null,now=0,drawn=-1,points=[],chosen=[...original]
  const timeAt=y=>clamp((y-top)/length)*end
  const visible=()=>!document.hidden&&scrollY+innerHeight>top&&scrollY<top+section.offsetHeight
  function size(){
    const box=section.getBoundingClientRect()
    top=box.top+scrollY
    length=Math.max(1,box.height-stage.offsetHeight)
    w=plate.clientWidth;h=plate.clientHeight;drawn=-1
  }
  function stop(){
    clearTimeout(alarm);cancelAnimationFrame(frame)
    frame=last=0;playing=false;finish=null
  }
  function buttonsAt(t){
    nameButton(play,playing?'Pause':t===end?'Replay':'Auto-play')
    skip.hidden=t===end
    cue.hidden=!!scene||t>0||playing
    dashes.hidden=!cue.hidden||(!scene&&t===end)
    buttons.forEach((b,i)=>{
      b.style.setProperty('--lit',clamp((t-steps[i])/(stops[i]-steps[i])))
      const current=Math.max(1,beat(t))===i+1
      b.tabIndex=current?0:-1
      b.setAttribute('aria-current',current?'step':'false')
    })
  }
  function render(time,force=false){
    now=clamp(time/end)*end
    if(dead||!w||!h||!visible()){drawn=-1;return}
    if(!sky)sky=motion.matches?paperStars(canvas):backdrop(canvas,lost)
    flat=!!sky.still||motion.matches
    const t=flat?steps.reduce((a,b)=>Math.abs(b-now)<Math.abs(a-now)?b:a):Math.round(now*24)/24
    if(drawn===t&&!force)return
    drawn=t
    buttonsAt(t)
    const i=beat(t)
    lines.forEach((line,j)=>{
      const show=(scene?Math.max(0,i-1):i===stops.length?0:i)===j
      line.style.opacity=show?(flat||scene&&i<2&&t<=stops[0]?1:letters(t,i)):0
      line.style.pointerEvents=show?'':'none'
    })
    if(scene){
      const lens=project(w,h,portrait.matches,25)
      sky.draw(lens)
      scene.draw(ink,lens,t,pin,flat)
      return
    }
    const leaving=exit(t)
    // Let the chart recede first. The hill travels up with the page.
    ink.style.opacity=1-leaving
    field.style.opacity=1-.55*leaving
    plate.style.opacity=1-.12*leaving
    if(leaving){
      const rim=portrait.matches?'linear-gradient(transparent 29%,black 45%)':'linear-gradient(90deg,transparent,black 15%)'
      const bottom='linear-gradient(black 91%,rgba(0,0,0,'+(1-leaving)+'))'
      const reach=portrait.matches?58:95
      const dusk='radial-gradient(ellipse 133% '+reach+'% at 93% 96%,black 26%,rgba(0,0,0,'+(1-leaving)+') 100%)'
      plate.style.maskImage=[rim,dusk,bottom].join(',')
      plate.style.maskComposite='intersect'
    }else plate.style.removeProperty('mask-image')
    Array.from(legend.children).forEach((el,j)=>{
      el.style.opacity=span(t,[.4,4,15.65][j],[.8,4.5,16.15][j])*(1-leaving)
    })
    const use=t>=28.5&&t<=31.65
    hit.hidden=!use
    if(leaving===1){sky.draw(project(w,h,portrait.matches,25));return}
    const lens=project(w,h,portrait.matches,t)
    sky.draw(lens)
    points=illustrate(ink,lens,t,chosen,pin)
    if(use)handles.forEach((b,j)=>{
      const n=stars.indexOf(chosen[j]),q=points[n]
      b.style.left=(plate.offsetLeft+q.x)+'px'
      b.style.top=q.y+'px'
      b.setAttribute('aria-valuenow',n+1)
    })
  }
  function place(t){
    expected=Math.round(top+length*t/end)
    window.scrollTo({top:expected,behavior:'instant'})
    render(t)
  }
  function go(t){
    stop();expected=null
    if(t===0){chosen=[...original];scene?.reset()}
    place(t);buttonsAt(t)
  }
  function tick(ms){
    frame=0
    if(dead||!visible()){last=0;return}
    const dt=last?Math.max(0,Math.min((ms-last)/1000,.1)):0
    last=ms
    if(playing){
      if(now+dt>=end){go(end);return}
      place(now+dt)
    }else if(finish){
      finish.elapsed+=dt
      const {a,b,elapsed,duration}=finish
      if(elapsed>=duration){go(b);return}
      place(mix(a,b,span(elapsed,0,duration)))
    }else return
    frame=requestAnimationFrame(tick)
  }
  function start(){
    if(playing){stop();buttonsAt(drawn);return}
    if(now>=end-.025)go(0)
    stop();playing=true;buttonsAt(now);frame=requestAnimationFrame(tick)
  }
  function complete(){
    if(!visible()||playing||drag||dead)return
    const b=stops.find(s=>s>now)
    const nearest=steps.some(s=>Math.abs(s-now)<.025)
    if(!b||(nearest&&now!==0))return
    if(flat){go(b);return}
    finish={a:now,b,elapsed:0,duration:Math.min(3.8,.42+(b-now)*.62)}
    frame=requestAnimationFrame(tick)
  }
  function scroll(){
    if(dead||document.hidden)return
    top=section.getBoundingClientRect().top+scrollY
    if(expected!=null&&Math.abs(scrollY-expected)<1.5)return
    expected=null
    const t=timeAt(scrollY),forward=t>now
    // Coalesced scroll notifications at the same pixel must not cancel
    // the preceding input's 240 ms completion timer.
    if(t===now&&drawn>=0&&visible())return
    stop()
    render(t)
    if(drawn>=0)buttonsAt(drawn)
    if(forward&&t<end&&visible())alarm=setTimeout(complete,240)
  }
  function move(i,n){
    if(!stars[n]||chosen.includes(stars[n]))return
    chosen[i]=stars[n]
    render(now,true)
  }
  const handles=scene?[]:chosen.map((_,i)=>{
    const b=document.createElement('button')
    b.type='button'
    b.setAttribute('role','slider')
    b.setAttribute('aria-label','Kept star '+(i+1)+'. Arrow keys move along the stag.')
    b.setAttribute('aria-valuemin',1);b.setAttribute('aria-valuemax',stars.length)
    hit.append(b)
    on(b,'keydown',e=>{
      const dir={ArrowLeft:-1,ArrowDown:-1,ArrowRight:1,ArrowUp:1}[e.key]
      if(!dir&&e.key!=='Home'&&e.key!=='End')return
      e.preventDefault();stop()
      let n=dir?stars.indexOf(chosen[i])+dir:e.key==='Home'?0:stars.length-1
      while(chosen.includes(stars[n]))n+=dir||(e.key==='Home'?1:-1)
      move(i,n)
    })
    on(b,'pointerdown',e=>{
      if(drag||e.button!==0)return
      stop();buttonsAt(drawn)
      b.setPointerCapture(e.pointerId)
      // Touch targets can overlap in the antlers. Pick the nearest centre
      // even if another button happens to be later in the tab order.
      const box=plate.getBoundingClientRect()
      const distances=chosen.map(p=>{
        const q=points[stars.indexOf(p)]
        return Math.hypot(e.clientX-box.left-q.x,e.clientY-box.top-q.y)
      })
      const slot=distances.indexOf(Math.min(...distances))
      drag={id:e.pointerId,slot,start:chosen[slot]}
    })
    on(b,'pointermove',e=>{
      if(drag?.id!==e.pointerId)return
      const box=plate.getBoundingClientRect()
      const d=points.map(p=>Math.hypot(e.clientX-box.left-p.x,e.clientY-box.top-p.y))
      const n=d.indexOf(Math.min(...d))
      if(d[n]+2<d[stars.indexOf(chosen[drag.slot])])move(drag.slot,n)
    })
    on(b,'pointercancel',()=>{if(drag)move(drag.slot,stars.indexOf(drag.start))})
    on(b,'lostpointercapture',()=>{drag=null})
    return b
  })
  if(scene)scene.bind({plate,hit,on,redraw(){stop();render(now,true)}})
  const name=stage.querySelector('[data-name]')
  if(name)on(name,'click',event=>{
    if(location.hash==='#opening'&&!event.ctrlKey&&!event.metaKey&&!event.altKey&&!event.shiftKey){
      event.preventDefault()
      go(0)
    }
  })
  on(play,'click',start)
  on(skip,'click',()=>go(end))
  on(cue,'click',()=>{stop();if(flat)go(stops[0]);else complete()})
  on(window,'scroll',scroll)
  on(window,'resize',()=>{size();render(timeAt(scrollY),true)})
  on(document,'visibilitychange',()=>{
    if(document.hidden){cancelAnimationFrame(frame);clearTimeout(alarm);frame=last=0}
    else{
      size();render(timeAt(scrollY),true)
      if(playing||finish)frame=requestAnimationFrame(tick)
    }
  })
  on(motion,'change',()=>{
    stop()
    if(sky){sky.dispose();sky=null;canvas.hidden=false}
    render(now,true)
  })
  function lost(){
    if(dead)return
    stop();sky?.dispose();sky=paperStars(canvas);render(now,true)
  }
  const observer=new ResizeObserver(()=>{
    if(dead)return
    size()
    render(timeAt(scrollY))
  })
  observer.observe(document.body)
  observer.observe(stage)
  size()
  render(timeAt(scrollY))
  const ready=Promise.all([image.decode().catch(()=>{}),document.fonts.ready]).then(()=>{
    if(!dead){size();render(timeAt(scrollY),true)}
  })
  return {ready,dispose(){
    if(dead)return
    dead=true;stop();abort.abort();observer.disconnect()
    sky?.dispose();field.remove();ui.remove()
    lines.forEach(line=>{
      line.style.removeProperty('pointer-events');line.style.removeProperty('opacity')
    })
    for(const key of ['opacity','mask-image','mask-composite'])plate.style.removeProperty(key)
    if(scene)section.classList.remove('ns-live')
    section.style.height=oldHeight
  }}
}
