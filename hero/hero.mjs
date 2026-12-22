import {stops,captions,recovered,scene,clamp,span} from './recollection.mjs'
import {portrait} from './spiral.mjs'
import * as resources from './resources.mjs'
import run from './exposures.mjs'

const homeLabels=['One face','Another face','Ask again','Keep points','Practise on them','Practise beside them','Try it']
const icons={
  Play:'M4 3L16 10L4 17Z','Auto-play':'M4 3L16 10L4 17Z',Pause:'M6 4V16M14 4V16',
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

export function mountStage(section,work){
  const rest=!!work?.rest
  const steps=work?.stops??stops
  const duration=steps.at(-1)
  const holds=rest?steps.slice(0,-1):steps
  const words=work?[...work.captions,work.gesture.label]:captions
  const labels=work?words:homeLabels
  const initial=work?.initial??recovered
  const read=work?.scene??scene
  const errorBeat=work?work.errorBeat:5
  const memory=!work||work.memory
  const stage=section.querySelector('.ns-stage')
  const plate=stage.querySelector('.ns-plate'),image=plate.querySelector('img')
  const added=[]
  if(work){
    for(let i=stage.querySelectorAll('p[data-beat]').length;i<work.captions.length;i++){
      const slot=document.createElement('p')
      slot.dataset.beat=''
      stage.append(slot);added.push(slot)
    }
  }
  const prompt=work&&document.createElement('p')
  if(work){
    section.classList.add('ns-work')
    if(rest)section.classList.add('ns-inplace')
    prompt.dataset.beat=''
    stage.append(prompt)
  }
  const lines=[stage.querySelector('h1'),...stage.querySelectorAll('p[data-beat]')]
  const role=stage.querySelector('header [data-role]')
  const oldHeight=section.style.height
  section.style.height=(rest?100:100+88*(steps.length-1))+(CSS.supports('height','100svh')?'svh':'vh')
  const abort=new AbortController()
  const on=(target,type,handler)=>target.addEventListener(type,handler,{signal:abort.signal})
  const pin=getComputedStyle(section).getPropertyValue('--pin').trim()||'#e0452b'
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  const field=document.createElement('div')
  field.className='ns-field'

  field.innerHTML='<canvas></canvas><canvas></canvas>'
  plate.append(field)
  const previous=lines.map(line=>line.textContent)
  words.forEach((s,i)=>{lines[i+1].textContent=s})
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
  input.max=work?.maximum??run.distances.length-1
  input.value=initial
  const output=document.createElement('div')
  if(work){
    const [from,to]=adjust.querySelectorAll('span')
    from.textContent=work.gesture.from
    to.textContent=work.gesture.to
    if(work.readout){
      output.className='ns-result'
      output.setAttribute('role','status')
      adjust.append(output)
    }
  }
  if(work?.snap)adjust.classList.add('ns-detent')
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
  let top=0,length=0,w,h,last=0,expected=null,now=rest?duration:0,drawn=-1
  let reveal=work?1:0,pen=0,penLast=0,slide=0,distance=initial
  let points,flat=motion.matches
  const planes=[]
  let extra,computed,key
  const timeAt=y=>rest?now:y>=top+length-.75?duration:clamp((y-top)/length)*duration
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
    const current=Math.max(1,read(t,distance).i)
    nameButton(play,playing?'Pause':rest?'Play':t===duration?'Replay':'Auto-play')
    if(rest){
      section.classList.toggle('ns-finished',t===duration)
      section.classList.toggle('ns-landing',current===words.length)
    }
    skip.hidden=t===duration
    cue.hidden=rest||t>0||playing
    dashes.hidden=!cue.hidden||t===duration||(rest&&current===words.length)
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
    draw(read(now,distance))
  }
  function render(time,force=false){
    now=clamp(time/duration)*duration
    if(dead||!w||!h||!visible()){drawn=-1;return}
    if(!sky)sky=portrait(field,pin,lost)
    flat=sky.flat||motion.matches
    if(flat||now>0)closePen()
    const t=flat&&now<duration?holds.reduce((a,b)=>Math.abs(b-now)<Math.abs(a-now)?b:a):now
    if(drawn===t&&!force)return
    drawn=t
    const s=read(t,rest?+input.value:distance)
    buttonsAt(t)
    lines.forEach((line,j)=>{
      const show=s.i===j||(rest&&s.i===words.length&&j===0)
      line.style.opacity=show?s.opacity:0
      line.setAttribute('aria-hidden',String(!show))
      line.style.pointerEvents=show?'':'none'
    })
    if(role)role.style.opacity=1-span(t,0,.5)
    errors.hidden=s.i!==errorBeat
    adjust.hidden=s.i!==words.length
    if(!errors.hidden)errors.style.opacity=s.opacity
    if(!adjust.hidden)adjust.style.opacity=s.opacity
    draw(s)
  }
  function draw(s){
    if(!planes[0])return
    if(!memory){
      if(work.extra&&!extra)return
      if(key!==s.key){
        computed=work.compute(planes[0],s,extra)
        key=s.key
      }
      sky.draw({a:0,b:0,f:0,pins:0,key,...computed},[computed.plane],null,1)
      return
    }
    if(!planes[s.b]||(!points&&s.pins)){s.a=s.b=s.f=s.pins=0}
    // Ease out at the outer turns. Only the length changes during the greeting.
    const traversal=1-(1-reveal)**1.35
    sky.draw(s,planes,points,traversal)
    if(!pen&&reveal<1)pen=requestAnimationFrame(trace)
  }
  function place(t){
    if(rest){render(t);return}
    expected=Math.round(top+length*t/duration)
    window.scrollTo({top:expected,behavior:'instant'})
    render(t)
  }
  function go(t){
    stop();expected=null
    if(t===0){
      closePen();distance=initial;reveal=work?1:0
      if(!rest){input.value=initial;sync()}
    }
    if(t===duration)distance=+input.value
    place(t);buttonsAt(t)
  }
  function tick(ms){
    frame=0
    if(dead||!visible()){last=0;return}
    const elapsed=last?Math.max(0,(ms-last)/1000):0
    const dt=rest?elapsed:Math.min(elapsed,.1)
    last=ms
    if(playing){
      if(reveal<1){frame=requestAnimationFrame(tick);return}
      if(now+dt>=duration){go(duration);return}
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
    if(drawn===duration||now>=duration-.025)go(0)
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
    if(forward&&t<duration&&visible())alarm=setTimeout(complete,240)
  }

  function sync(){
    const n=+input.value
    if(work?.readout)output.textContent=work.readout(n)
    input.setAttribute('aria-valuetext',work?.value?work.value(n):n===0?'On the points':(run.distances[n]*100).toFixed(1)+'% of the picture width')
  }
  sync()
  on(input,'input',()=>{
    const a=distance,b=work?.snap&&input.matches(':active')?work.snap(+input.value):+input.value
    input.value=b
    stop()
    sync()
    if(now!==duration)place(duration)
    buttonsAt(duration)
    if(flat||!memory){distance=b;render(duration,true);return}
    const start=performance.now()
    function interpolate(ms){
      slide=0
      const f=span(ms-start,0,180+Math.abs(a-b)*43)
      distance=a+(b-a)*f
      if(dead||!visible()){distance=b;return}
      draw(read(duration,distance))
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
    if(!work&&location.hash==='#opening'&&!event.ctrlKey&&!event.metaKey&&!event.altKey&&!event.shiftKey){
      event.preventDefault()
      go(0)
    }
  })
  on(play,'click',start)
  on(skip,'click',()=>go(duration))
  on(cue,'click',()=>{stop();if(flat)go(steps[1]);else complete()})
  if(!rest)on(window,'scroll',scroll)
  else{
    // Stop drawing off screen without ever writing the page's scroll.
    const bounds=new IntersectionObserver(([e])=>{
      if(dead)return
      if(!e.isIntersecting){
        if(playing)stop()
        buttonsAt(now)
      }else render(now,true)
    })
    bounds.observe(stage)
    abort.signal.addEventListener('abort',()=>bounds.disconnect())
  }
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
  const first=resources.first().then(a=>{
    if(dead)return
    planes[0]=a
    render(now,true)
  })
  const film=!memory?work.extra?.().then(value=>{
    if(dead)return
    extra=value
    render(now,true)
  }):resources.training().then(data=>{
    if(dead)return
    points=data.points
    planes.splice(0,planes.length,...data.planes)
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
    if(work){prompt.remove();added.forEach(n=>n.remove());section.classList.remove('ns-work','ns-inplace','ns-finished','ns-landing')}
    if(oldId)question.id=oldId
    else question.removeAttribute('id')
    role?.style.removeProperty('opacity')
    section.style.height=oldHeight
  }}
}
