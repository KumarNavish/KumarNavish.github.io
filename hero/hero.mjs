import {stops,end,captions,recovered,scene,clamp,span,count} from './recollection.mjs'
import {portrait} from './spiral.mjs'
import run from './exposures.mjs'

const labels=['One face','Another face','Ask again','Keep points','Practise on them','Practise beside them','Try it']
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
  const steps=stops
  const stage=section.querySelector('.ns-stage')
  const plate=stage.querySelector('.ns-plate'),image=plate.querySelector('img')
  const lines=[stage.querySelector('h1'),...stage.querySelectorAll('p[data-beat]')]
  const role=stage.querySelector('header [data-role]')
  const oldHeight=section.style.height
  section.style.height=100+88*(steps.length-1)+(CSS.supports('height','100svh')?'svh':'vh')
  const abort=new AbortController()
  const on=(target,type,handler)=>target.addEventListener(type,handler,{signal:abort.signal})
  const pin=getComputedStyle(section).getPropertyValue('--pin').trim()||'#e0452b'
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  const field=document.createElement('div')
  field.className='ns-field'

  field.innerHTML='<canvas></canvas><canvas></canvas>'
  plate.append(field)
  const previous=lines.map(line=>line.textContent)
  captions.forEach((s,i)=>{lines[i+1].textContent=s})
  const ui=document.createElement('div')
  stage.append(ui)
  ui.innerHTML='<div class="ns-errors"></div>'+
    '<div class="ns-distance"><input type="range" min="0" step="1" aria-labelledby="ns-question">'+
    '<div><span>on the points</span><span>too far</span></div></div>'+
    '<div class="ns-controls"><button></button><button></button><button></button><div class="ns-dashes" role="group" aria-label="Go to scene"></div></div>'
  const [errors,adjust,controls]=ui.children
  const question=lines.at(-1),oldId=question.id
  question.id='ns-question'
  const input=adjust.firstChild
  input.max=run.distances.length-1
  input.value=recovered
  const [kept,whole]=run.errors[0]
  errors.textContent='Error on kept points '+kept.toPrecision(2)+' · on her '+whole.toFixed(2)
  errors.hidden=adjust.hidden=true
  const [play,skip,cue,dashes]=controls.children
  nameButton(skip,'Skip');nameButton(cue,'Scroll to start')
  nameButton(play,'Auto-play')
  const buttons=labels.map((name,i)=>{
    const btn=document.createElement('button')
    btn.setAttribute('aria-label',name)
    dashes.append(btn)
    on(btn,'click',()=>go(steps[i+1]))
    on(btn,'keydown',e=>{
      const dir={ArrowLeft:-1,ArrowRight:1}[e.key]
      if(!dir)return
      e.preventDefault()
      const j=Math.max(0,Math.min(labels.length-1,i+dir))
      go(steps[j+1])
      ;(dashes.hidden?play:buttons[j]).focus({preventScroll:true})
    })
    return btn
  })

  let sky,dead=false,playing=false,frame=0,alarm=0,finish
  let top=0,length=0,w,h,last=0,expected=null,now=0,drawn=-1
  let reveal=0,pen=0,penLast=0,slide=0,distance=recovered
  let points,flat=motion.matches
  const planes=[]
  const timeAt=y=>y>=top+length-.75?end:clamp((y-top)/length)*end
  const visible=()=>!document.hidden&&scrollY+innerHeight>top&&scrollY<top+section.offsetHeight
  function size(){
    const box=section.getBoundingClientRect()
    top=box.top+scrollY
    length=Math.max(1,box.height-stage.offsetHeight)
    w=plate.clientWidth;h=plate.clientHeight;drawn=-1
  }
  function stop(){
    if(slide)distance=+input.value
    cancelAnimationFrame(slide);slide=0
    clearTimeout(alarm);cancelAnimationFrame(frame)
    frame=last=0;playing=false;finish=null
  }
  function buttonsAt(t){
    const current=Math.max(1,scene(t).i)
    nameButton(play,playing?'Pause':t===end?'Replay':'Auto-play')
    skip.hidden=t===end
    cue.hidden=t>0||playing
    dashes.hidden=!cue.hidden||t===end
    buttons.forEach((b,i)=>{
      b.style.setProperty('--lit',clamp((t-steps[i])/(steps[i+1]-steps[i])))
      b.tabIndex=current===i+1?0:-1
      b.setAttribute('aria-current',current===i+1?'step':'false')
    })
  }

  function closePen(){
    cancelAnimationFrame(pen)
    pen=penLast=0
    reveal=1
  }
  function trace(ms){
    pen=0
    if(dead||!visible()){penLast=0;return}
    reveal=clamp(reveal+(penLast?ms-penLast:0)/3000)
    penLast=ms
    draw(scene(now,distance))
  }
  function render(time,force=false){
    now=clamp(time/end)*end
    if(dead||!w||!h||!visible()){drawn=-1;return}
    if(!sky)sky=portrait(field,pin,lost)
    flat=sky.flat||motion.matches
    if(flat||now>0)closePen()
    const t=flat?steps.reduce((a,b)=>Math.abs(b-now)<Math.abs(a-now)?b:a):now
    if(drawn===t&&!force)return
    drawn=t
    const s=scene(t,distance)
    buttonsAt(t)
    lines.forEach((line,j)=>{
      const show=s.i===j
      line.style.opacity=show?s.opacity:0
      line.setAttribute('aria-hidden',String(!show))
      line.style.pointerEvents=show?'':'none'
    })
    if(role)role.style.opacity=1-span(t,0,.5)
    errors.hidden=s.i!==5
    adjust.hidden=s.i!==7
    if(!errors.hidden)errors.style.opacity=s.opacity
    if(!adjust.hidden)adjust.style.opacity=s.opacity
    draw(s)
  }
  function draw(s){
    if(!planes[0])return
    if(!planes[s.b]||(!points&&s.pins)){s.a=s.b=s.f=s.pins=0}
    // Ease out at the outer turns. Only the length changes during the greeting.
    const traversal=1-(1-reveal)**1.35
    sky.draw(s,planes,points,traversal)
    if(!pen&&reveal<1)pen=requestAnimationFrame(trace)
  }
  function place(t){
    expected=Math.round(top+length*t/end)
    window.scrollTo({top:expected,behavior:'instant'})
    render(t)
  }
  function go(t){
    stop();expected=null
    if(t===0){closePen();distance=recovered;input.value=recovered;sync();reveal=0}
    if(t===end)distance=+input.value
    place(t);buttonsAt(t)
  }
  function tick(ms){
    frame=0
    if(dead||!visible()){last=0;return}
    const dt=last?Math.max(0,Math.min((ms-last)/1000,.1)):0
    last=ms
    if(playing){
      if(reveal<1){frame=requestAnimationFrame(tick);return}
      if(now+dt>=end){go(end);return}
      place(now+dt)
    }else if(finish){
      finish.elapsed+=dt
      const {a,b,elapsed,duration}=finish
      if(elapsed>=duration){go(b);return}
      place(a+(b-a)*span(elapsed,0,duration))
    }else return
    frame=requestAnimationFrame(tick)
  }
  function start(){
    if(playing){stop();buttonsAt(drawn);return}
    if(drawn===end||now>=end-.025)go(0)
    stop();playing=true;buttonsAt(now);frame=requestAnimationFrame(tick)
  }
  function complete(){
    if(!visible()||playing||dead)return
    const b=steps.find(s=>s>now)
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

  function sync(){
    const n=+input.value
    input.setAttribute('aria-valuetext',n===0?'On the points':(run.distances[n]*100).toFixed(1)+'% of the picture width')
  }
  sync()
  on(input,'input',()=>{
    const a=distance,b=+input.value
    stop()
    sync()
    if(now!==end)place(end)
    buttonsAt(end)
    if(flat){distance=b;render(end,true);return}
    const start=performance.now()
    function interpolate(ms){
      slide=0
      const f=span(ms-start,0,180+Math.abs(a-b)*43)
      distance=a+(b-a)*f
      if(dead||!visible()){distance=b;return}
      draw(scene(end,distance))
      if(f<1)slide=requestAnimationFrame(interpolate)
    }
    slide=requestAnimationFrame(interpolate)
  })
  // Stop all scroll writers before the host or browser handles navigation.
  for(const link of stage.querySelectorAll('header a'))on(link,'click',event=>{
    if(event.ctrlKey||event.metaKey||event.altKey||event.shiftKey)return
    stop()
    expected=null
    if(drawn>=0)buttonsAt(drawn)
  })
  const name=stage.querySelector('[data-name]')
  if(name)on(name,'click',event=>{
    if(location.hash==='#opening'&&!event.ctrlKey&&!event.metaKey&&!event.altKey&&!event.shiftKey){
      event.preventDefault()
      go(0)
    }
  })
  on(play,'click',start)
  on(skip,'click',()=>go(end))
  on(cue,'click',()=>{stop();if(flat)go(steps[1]);else complete()})
  on(window,'scroll',scroll)
  on(window,'resize',()=>{size();render(timeAt(scrollY),true)})
  on(document,'visibilitychange',()=>{
    if(document.hidden){
      cancelAnimationFrame(frame);cancelAnimationFrame(pen);clearTimeout(alarm)
      frame=last=pen=penLast=0
    }
    else{
      size();render(timeAt(scrollY),true)
      if(playing||finish)frame=requestAnimationFrame(tick)
    }
  })

  on(motion,'change',()=>{
    stop()
    distance=+input.value
    render(now,true)
  })
  function lost(){
    if(dead)return
    stop()
    sky?.dispose()
    field.innerHTML='<canvas></canvas><canvas></canvas>'
    sky=portrait(field,pin,null)
    render(now,true)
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
  const bytes=run.width*run.height
  async function load(path,size){
    const r=await fetch(new URL(path,import.meta.url),{signal:abort.signal})
    const data=new Uint8Array(await r.arrayBuffer())
    if(!r.ok||data.length!==size)throw Error('Incomplete training frames')
    return data
  }
  const first=load('exposure.bin',bytes).then(a=>{
    planes[0]=a
    render(now,true)
  })
  const film=load('answers.bin',run.count*3+bytes*(count-1)).then(data=>{
    points=data.subarray(0,run.count*3)
    for(let i=1,j=points.length;i<count;i++,j+=bytes)planes[i]=data.subarray(j,j+bytes)
    render(now,true)
  })
  const ready=Promise.all([first,film,image.decode().catch(()=>{}),document.fonts.ready]).then(()=>{
    if(!dead){size();render(timeAt(scrollY),true)}
  }).catch(()=>{if(!dead)stop()})
  return {ready,dispose(){
    if(dead)return
    dead=true;stop();closePen();abort.abort();observer.disconnect()
    sky?.dispose();field.remove();ui.remove()
    lines.forEach((line,i)=>{
      line.textContent=previous[i]
      line.removeAttribute('aria-hidden')
      line.style.removeProperty('pointer-events');line.style.removeProperty('opacity')
    })
    if(oldId)question.id=oldId
    else question.removeAttribute('id')
    role?.style.removeProperty('opacity')
    section.style.height=oldHeight
  }}
}
