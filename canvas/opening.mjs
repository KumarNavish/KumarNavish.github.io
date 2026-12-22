import {walker,stride} from './gait.mjs'
import {ease,mix} from './paper.mjs'

const numbers='Zero One Two Three Four Five Six Seven Eight Nine Ten Eleven Twelve Thirteen'.split(' ')
const joints=['Head',...['shoulder','elbow','wrist','hip','knee','ankle'].flatMap(part=>['Right '+part,'Left '+part])]
export function mountOpening(section){
  const count=section.querySelector('[data-count]'),old=count.textContent
  const field=document.createElement('div'),cloth=document.createElement('canvas')
  field.className='dc-walk'
  field.setAttribute('role','group');field.setAttribute('aria-label','Walking figure')
  cloth.setAttribute('aria-hidden','true')
  field.append(cloth)
  const ctx=cloth.getContext('2d')
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  const abort=new AbortController(),on=(node,event,fn)=>node.addEventListener(event,fn,{signal:abort.signal})
  const removed=new Set(),positions=[],restore=document.createElement('button')
  const note=document.createElement('div')
  note.className='dc-note'
  const help=document.createElement('span')
  restore.type='button'
  restore.textContent='Put them back'
  note.append(help,restore)
  let width,height,scale,cx,ground,ox,oy,dpr,visible=false,hold=null,last=0,frame=0,clock=0,elapsed=0,paused=false
  const dots=joints.map((joint,i)=>{
    const b=document.createElement('button')
    b.type='button';b.className='dc-drop'
    b.setAttribute('aria-label','Remove '+joint.toLowerCase()+' dot')
    b.style.setProperty('--tilt',(i*137%180)+'deg')
    field.append(b)
    on(b,'click',e=>{if(e.detail===0)remove(i,true)})
    return b
  })
  field.append(note);section.append(field)
  count.setAttribute('aria-live','polite')
  function sync(){
    const n=13-removed.size
    count.textContent=numbers[n]+(n===1?' dot':' dots')+(n<=5?'. Is anyone there?':', and you see someone walking.')
    restore.hidden=n===13
    help.textContent=removed.size?'':motion.matches?'Choose a dot to remove it.':'Hold to pause. Tap a dot to take it away.'
    dots.forEach((b,i)=>{b.hidden=removed.has(i)})
    draw()
  }
  function remove(i,key){
    removed.add(i);sync()
    if(key)(dots.slice(i+1).find(b=>!b.hidden)||restore).focus({preventScroll:true})
  }
  on(restore,'click',()=>{removed.clear();sync()})
  function size(){
    const box=field.getBoundingClientRect()
    width=box.width;height=box.height
    ox=12-box.left-scrollX;oy=12-box.top-scrollY
    dpr=Math.min(devicePixelRatio,2)
    cloth.width=Math.round(width*dpr);cloth.height=Math.round(height*dpr)
    ctx.setTransform(dpr,0,0,dpr,0,0)
    scale=Math.min((height-70)/.96,width*1.56,innerWidth>950?innerWidth*.49:670)
    cx=width*.51;ground=height*.5+scale*.47-12
    field.style.setProperty('--drop',Math.min(25,Math.max(14,scale*.034))+'px')
    draw()
  }
  function draw(){
    if(!width)return
    const still=motion.matches,u=still?1:ease(elapsed,1.12,1.98)
    const phase=.055+clock/1.135
    const pose=walker(phase)
    const grid=(x,o)=>Math.round((x-o)/24)*24+o
    const used=new Set()
    pose.forEach(([px,py],i)=>{
      const x=cx+px*scale,y=ground+py*scale
      let a=grid(x,ox),b=grid(y,oy)
      while(used.has(a+','+b))a+=24
      used.add(a+','+b)
      const grow=still?1:ease(elapsed,.05+.017*i,.59+.017*i)
      const dx=mix(a,x,u),dy=mix(b,y,u)
      positions[i]=[dx,dy]
      dots[i].style.transform='translate3d('+dx+'px,'+dy+'px,0) translate(-50%,-50%)'
      dots[i].style.setProperty('--grow',.09+.91*grow+.035*Math.sin(grow*Math.PI)*grow)
    })
    ctx.clearRect(0,0,width,height)
    const offset=(clock*scale*stride*Math.cos(25*Math.PI/180)/1.135)%24
    ctx.fillStyle='#cdd3ea'
    ctx.beginPath()
    for(let y=oy%24;y<height+2;y+=24){
      // The ground follows the support foot. The rest moves one
      // interval per stride, keeping the field quiet around the head.
      const groundRow=y>ground-.052*scale&&y<ground+.012*scale
      const drift=groundRow?offset:clock*19%24
      for(let x=ox%24-24+drift;x<width+2;x+=24){
        let dx=0,dy=0
        for(let i=0;i<13;i++){
          if(removed.has(i))continue
          const a=x-positions[i][0],b=y-positions[i][1]
          if(Math.abs(a)>42||Math.abs(b)>42)continue
          const d=Math.hypot(a,b)||1,f=.38*(1-ease(d,0,42))
          dx+=a*f;dy+=b*f
        }
        ctx.moveTo(x+dx+1,y+dy);ctx.arc(x+dx,y+dy,1,0,Math.PI*2)
      }
    }
    ctx.fill()
  }
  function tick(ms){
    frame=0
    const dt=last?Math.min(.08,(ms-last)/1000):0
    elapsed+=dt
    if(elapsed>1.98)clock+=dt
    last=ms;draw();wake()
  }
  function wake(){
    if(!visible||document.hidden||hold||paused||motion.matches||section.inert||document.querySelector('.dc-stage[open]')){
      cancelAnimationFrame(frame);last=frame=0;return
    }
    if(!frame)frame=requestAnimationFrame(tick)
  }
  on(field,'pointerdown',e=>{
    if(note.contains(e.target)||e.button!==0||hold)return
    const i=dots.indexOf(e.target)
    hold={id:e.pointerId,i,x:e.clientX,y:e.clientY,time:e.timeStamp}
    field.setPointerCapture(e.pointerId);wake()
  })
  function release(e){
    if(e.pointerId!==hold?.id)return
    const {i,time,x,y}=hold
    hold=null
    if(i>=0&&e.type==='pointerup'&&e.timeStamp-time<320&&Math.hypot(x-e.clientX,y-e.clientY)<14)remove(i)
    wake()
  }
  for(const event of ['pointerup','pointercancel','lostpointercapture'])on(field,event,release)
  on(field,'keydown',e=>{
    if(e.key===' '&&dots.includes(e.target)){e.preventDefault();if(!e.repeat){paused=!paused;wake()}}
  })
  on(document,'visibilitychange',wake)
  on(document,'canvas-story',wake)
  on(motion,'change',()=>{sync();wake()})
  const bounds=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;wake()})
  const sizes=new ResizeObserver(size)
  bounds.observe(field);sizes.observe(field);sizes.observe(section)
  size();sync()
  return {ready:document.fonts.ready,dispose(){
    abort.abort();bounds.disconnect();sizes.disconnect();cancelAnimationFrame(frame)
    field.remove();count.textContent=old;count.removeAttribute('aria-live')
  }}
}
