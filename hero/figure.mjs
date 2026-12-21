import {argumentKinds,mountArgument} from './arguments.mjs'
import {mountInstrument} from './instruments.mjs'
import {backdrop} from './field.mjs'
import {span,mesh,thread} from './score.mjs'
import {white,stroke,dot,flare,xy} from './drawing.mjs'
import {memoryAt,memoryStops} from './memory.mjs'

function pulse(q,age,phone){
  let marks=''
  for(let i=0;i<3;i++){
    const u=(age-i*.24)/1.75
    if(u<0||u>=1)continue
    const r=6+(phone?36:65)*u
    marks+=dot(q,r,'opacity="'+(.83*(1-u))+'"')
  }
  return marks
}
// A fixed view of the last line, with space for the antlers above it.
function projection(w,h){
  const phone=w<h,angle=.04,ox=710,oy=470,cx=w*.5,cy=h*.495
  const scale=Math.min(w/1150,h/1000)
  const a=scale*Math.cos(angle),b=scale*Math.sin(angle)
  const point=({x,y})=>({x:cx+(x-ox)*a-(y-oy)*b,y:cy+(x-ox)*b+(y-oy)*a})
  const trace=stroke(thread(10),mesh,mesh.at(-1).t,point)
  return {point,trace,w,h,phone,angle,ox,oy,cx,cy,scale}
}

function memory(){
  let hit,handle,drag,shift=0,lens
  function setShift(amount){
    shift=Math.max(-100,Math.min(50,amount))
    handle.setAttribute('aria-valuenow',Math.round(-shift))
  }
  function bind(ui){
    const {on,redraw}=ui
    hit=ui.hit
    handle=document.createElement('button')
    handle.type='button'
    handle.setAttribute('role','slider')
    handle.setAttribute('aria-label','Move the middle companion up or down')
    handle.setAttribute('aria-orientation','vertical')
    handle.setAttribute('aria-valuemin','-50')
    handle.setAttribute('aria-valuemax','100')
    setShift(0)
    hit.append(handle)
    function move(amount){
      setShift(amount)
      redraw()
    }
    on(handle,'keydown',e=>{
      const step={ArrowUp:-8,ArrowRight:-8,ArrowDown:8,ArrowLeft:8,Home:50-shift,End:-100-shift}[e.key]
      if(step==null)return
      e.preventDefault()
      move(shift+step)
    })
    on(handle,'pointerdown',e=>{
      if(drag||e.button!==0)return
      handle.setPointerCapture(e.pointerId)
      drag={id:e.pointerId,y:e.clientY,initial:shift}
      redraw()
    })
    on(handle,'pointermove',e=>{
      if(drag?.id===e.pointerId)move(drag.initial+(e.clientY-drag.y)/(lens.scale*Math.cos(lens.angle)))
    })
    on(handle,'pointercancel',()=>{if(drag)move(drag.initial)})
    on(handle,'lostpointercapture',()=>{drag=null})
  }
  function draw(root,view,t,pin,flat){
    lens=view
    const {point,phone}=lens
    const {at,knots,targets}=memoryAt(t,shift)
    const width=phone?1.65:1.85
    const path=stroke(at,knots,knots.at(-1).t,point)
    let marks='',rays='',waves=''
    hit.hidden=t<memoryStops.at(-1)
    targets.forEach((p,i)=>{
      const q=point(p),onLine=point(at(p.t))
      if(Math.hypot(q.x-onLine.x,q.y-onLine.y)>.01){
        rays+='<path d="M'+xy(q)+'L'+xy(onLine)+'"/>'+dot(onLine,2.2,'fill="'+white+'"')
      }
      if(i<3){
        waves+=pulse(q,t-.13-i*.79,phone)+pulse(q,t-[6.64,8.18,7.41][i],phone)
        const r=phone?4.35:5.2
        marks+=dot(q,r+1.7,'fill="#16192d"')+dot(q,r,'fill="'+pin+'" stroke="'+white+'" stroke-width="1.4"')
      }else{
        const age=t-9.85-(i-3)*.41
        const u=span(age,0,.72)
        marks+=flare(q,u*(phone?8:12))+dot(q,u*(phone?2.65:3.4))
        if(i===4){
          if(!flat&&!drag&&!shift&&t<15)waves+=pulse(q,t-12.73,phone)
          const active=span(t,13.54,14.2)
          if(active)waves+=dot(q,11,'opacity="'+.74*active+'"')
          handle.style.left=q.x+'px'
          handle.style.top=q.y+'px'
        }
      }
    })
    root.innerHTML='<g stroke="'+white+'" fill="none" stroke-linecap="round" stroke-linejoin="round">'+
      '<path opacity="'+(.46*span(t,10.3,12.3))+'" stroke-width="1.1" d="'+view.trace+'"/>'+
      '<path stroke-width="'+width+'" d="'+path+'"/>'+
      '<g stroke-width=".83">'+waves+'</g><g stroke-width="2" stroke-dasharray=".45 4">'+rays+'</g></g>'+
      '<g fill="'+white+'">'+marks+'</g>'
  }
  return {bind,draw,reset(){setShift(0)}}
}

const end=memoryStops.at(-1)
const examples=[2.25,4.55,9.5,end]
const labels=['Repeat','Correction','No change','Companions']
const captionText=[
  'So show it the three it kept, again and again.',
  'Each one corrects it only as far as it is still wrong.',
  'It gets all three right, so repeating them changes nothing.',
  'Seen from a slightly different place, they teach again.'
]

export const figureKinds=Object.freeze(['memory','pointers','light','majority',...argumentKinds])

export function mountFigure(el){
  if(argumentKinds.includes(el.dataset.figure))return mountArgument(el)
  if(el.dataset.figure!=='memory')return mountInstrument(el)
  const originalCaption=el.querySelector('figcaption')
  const caption=originalCaption||document.createElement('figcaption')
  if(!originalCaption){
    for(const text of captionText){
      const sentence=document.createElement('span')
      sentence.dataset.beat=''
      sentence.textContent=text
      caption.append(sentence)
    }
    el.append(caption)
  }
  const sentences=Array.from(caption.querySelectorAll('[data-beat]'))
  if(sentences.length!==4)throw new Error('Memory needs four caption sentences')
  const abort=new AbortController()
  const on=(target,type,fn)=>target.addEventListener(type,fn,{signal:abort.signal})
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  const picture=document.createElement('div'),controls=document.createElement('div')
  picture.className='nf-image'
  const file=suffix=>new URL('./figures/memory'+suffix+'.webp',import.meta.url).href
  picture.innerHTML='<picture><source media="(max-width:560px)"><img alt=""></picture>'+
    '<div class="nf-stars" aria-hidden="true"><canvas></canvas></div>'+
    '<svg aria-hidden="true"></svg><div class="ns-drag" hidden></div>'
  picture.querySelector('source').srcset=file('-phone')
  const img=picture.querySelector('img')
  img.src=file('')
  const canvas=picture.querySelector('canvas'),ink=picture.querySelector('svg')
  const hit=picture.querySelector('.ns-drag')
  controls.className='nf-controls'
  controls.innerHTML='<div role="group" aria-label="Choose a step"></div><button type="button"><svg viewBox="0 0 20 20" aria-hidden="true"><path/></svg><span></span></button>'
  const [dashes,play]=controls.children
  const path=play.querySelector('path'),label=play.querySelector('span')
  el.classList.add('nf-live')
  el.insertBefore(picture,caption)
  el.append(controls)
  const art=memory()
  const pin=getComputedStyle(el).getPropertyValue('--pin').trim()||'#e0452b'
  let sky,view,dead=false,visible=false,inView=false,started=false,flat=motion.matches
  let time=flat?end:0,frame=0,previous=null,playing=false,painted=-1,active=-1
  const buttons=labels.map((name,i)=>{
    const b=document.createElement('button')
    b.type='button'
    b.setAttribute('aria-label',name)
    dashes.append(b)
    on(b,'click',()=>seek(i))
    on(b,'keydown',e=>{
      const move={ArrowLeft:-1,ArrowRight:1,Home:-4,End:4}[e.key]
      if(!move)return
      e.preventDefault()
      const index=Math.max(0,Math.min(3,i+move))
      seek(index)
      buttons[index].focus({preventScroll:true})
    })
    return b
  })
  function update(){
    const step=memoryStops.findIndex(stop=>time<=stop)
    if(active!==step){
      active=step
      sentences.forEach((line,i)=>line.toggleAttribute('data-current',i===step))
      buttons.forEach((b,i)=>{
        b.tabIndex=i===step?0:-1
        b.setAttribute('aria-current',i===step?'step':'false')
        b.toggleAttribute('data-lit',i<=step)
      })
    }
    const name=playing?'Pause':time===end?'Replay':'Play'
    if(label.textContent!==name){
      label.textContent=name
      path.setAttribute('d',playing?'M6 4V16M14 4V16':time===end?'M3 3V10H10M3 10A7 7 0 1 1 6 16':'M4 3L16 10L4 17Z')
    }
    play.hidden=flat
  }
  function cancel(){
    cancelAnimationFrame(frame)
    frame=0
    previous=null
  }
  function still(){
    cancel()
    playing=false
    flat=true
    time=end
    painted=-1
    update()
  }
  function lost(){
    sky?.dispose()
    sky=null
    still()
    paint()
  }
  function paint(force=false){
    if(dead||!visible||document.hidden||!view)return
    if(!flat&&!sky){
      sky=backdrop(canvas,lost)
      if(sky.still){sky.dispose();sky=null;still()}else canvas.hidden=false
    }
    const t=Math.round(time*24)/24
    if(t===painted&&!force)return
    painted=t
    if(sky)sky.draw(view)
    art.draw(ink,view,t,pin,flat)
  }
  function seek(i){
    cancel()
    started=true
    playing=false
    time=examples[i]
    update()
    paint(true)
  }
  function tick(ms){
    frame=0
    if(!playing||!visible||dead||document.hidden)return
    if(previous!==null)time=Math.min(end,time+(ms-previous)/1000)
    previous=ms
    if(time===end)playing=false
    update()
    paint()
    if(playing)frame=requestAnimationFrame(tick)
  }
  function resume(){
    if(!visible||document.hidden||dead)return
    if(!started&&inView&&!flat){
      started=true
      playing=true
    }
    update()
    paint()
    if(playing&&!frame)frame=requestAnimationFrame(tick)
  }
  function size(){
    if(!visible||dead||document.hidden)return
    const w=picture.clientWidth,h=picture.clientHeight
    if(!w||!h)return
    if(view?.w!==w||view?.h!==h){
      view=projection(w,h)
      painted=-1
    }
    resume()
  }
  art.bind({hit,on,redraw:()=>paint(true)})
  on(play,'click',()=>{
    cancel()
    started=true
    if(time===end){time=0;art.reset()}
    playing=!playing
    resume()
  })
  on(document,'visibilitychange',()=>document.hidden?cancel():size())
  on(motion,'change',()=>{
    if(motion.matches){
      sky?.dispose()
      sky=null
      canvas.hidden=true
      still()
    }else flat=false
    size()
  })
  const resize=new ResizeObserver(size)
  resize.observe(picture)
  const observer=new IntersectionObserver(entries=>{
    const item=entries.at(-1)
    visible=item.isIntersecting&&item.intersectionRatio>0
    inView=item.intersectionRatio>=.4
    if(!visible){cancel();return}
    size()
  },{threshold:[0,.01,.4]})
  observer.observe(picture)
  update()
  const ready=Promise.all([img.decode().catch(()=>{}),document.fonts.ready]).then(size)
  return {ready,dispose(){
    if(dead)return
    dead=true
    cancel()
    abort.abort()
    observer.disconnect()
    resize.disconnect()
    sky?.dispose()
    picture.remove()
    controls.remove()
    el.classList.remove('nf-live')
    sentences.forEach(s=>s.removeAttribute('data-current'))
    if(!originalCaption)caption.remove()
  }}
}
