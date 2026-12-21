import {weights,restShare,charted,kept,tailSize,mass} from './figure-models.mjs'

const cream='#fff1db'
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v))
const step=(x,lo,hi)=>clamp(Math.round(x*100)/100,lo,hi)
const distance=(a,b)=>Math.hypot(b.x-a.x,b.y-a.y)
function place(el,p){
  el.style.left=p.x+'px'
  el.style.top=p.y+'px'
}
function brush(g){
  function dot({x,y},r,alpha=1,color=cream){
    g.globalAlpha=alpha
    g.beginPath();g.arc(x,y,r,0,2*Math.PI)
    g.fillStyle=color;g.fill()
  }
  function ring({x,y},r,alpha=1,width=1.3,dash=[]){
    g.globalAlpha=alpha
    g.beginPath();g.arc(x,y,r,0,2*Math.PI)
    g.strokeStyle=cream;g.setLineDash(dash);g.lineWidth=width;g.stroke()
  }
  function line(points,alpha=1,width=1,dash=[]){
    g.beginPath()
    for(const p of points)g.lineTo(p.x,p.y)
    g.strokeStyle=cream;g.globalAlpha=alpha;g.lineWidth=width;g.setLineDash(dash);g.stroke()
  }
  function halo({x,y},r,alpha){
    const fill=g.createRadialGradient(x,y,0,x,y,r)
    fill.addColorStop(0,'#fff5e3')
    fill.addColorStop(.25,'#ffe2ad70')
    fill.addColorStop(1,'#ffe2ad00')
    g.globalAlpha=alpha;g.fillStyle=fill
    g.fillRect(x-r,y-r,2*r,2*r)
  }
  function star(p,r,alpha=1){
    halo(p,r*2.25,.45*alpha)
    g.save();g.translate(p.x,p.y);g.scale(r,r)
    g.beginPath();g.moveTo(1,0)
    g.quadraticCurveTo(.14,.11,0,1);g.quadraticCurveTo(-.14,.11,-1,0)
    g.quadraticCurveTo(-.14,-.11,0,-1);g.quadraticCurveTo(.14,-.11,1,0)
    g.globalAlpha=alpha;g.fillStyle=cream;g.fill()
    g.restore()
    dot(p,r*.21,alpha)
  }
  return {dot,ring,line,halo,star}
}

function pointers(ui){
  let q=2,lift=.14,drag
  const {on,slider,update,output,caption,stage}=ui
  const prediction=slider('Prediction position',-1,2)
  const left=slider('Raise or lower the first star',-14,14,true)
  const lever='Beyond them the weights still sum to one, but one is negative: an average has become a lever.'
  caption.parentElement.dataset.reserve=lever
  const format=x=>x<0?'−'+(-x).toFixed(2):x.toFixed(2)
  const point=t=>{
    const [u,v]=weights(t)
    return {x:ui.w*(.32*u+.55*v),y:ui.h*(.435-lift*u)}
  }
  function set(value,raising){
    if(raising)lift=step(value,-.14,.14)
    else q=step(value,-1,2)
    update()
  }
  for(const button of [prediction,left]){
    const raising=button===left
    on(button,'keydown',e=>{
      const n=raising?lift:q
      const jump=raising?.01:.05
      const move={ArrowLeft:n-jump,ArrowRight:n+jump,ArrowUp:n+jump,ArrowDown:n-jump,Home:-1,End:2}[e.key]
      if(move==null)return
      e.preventDefault()
      set(move,raising)
    })
  }
  ui.drag(stage,{
    start(p){
      const a=distance(p,point(0)),b=distance(p,point(q))
      if(Math.min(a,b)>26)return false
      drag={p,q,lift,raising:a<b,choose:a<22&&b<22}
      if(!drag.choose)(drag.raising?left:prediction).focus({preventScroll:true})
    },
    move(p){
      const dx=p.x-drag.p.x,dy=p.y-drag.p.y
      // When the ring surrounds A, either gesture is still available.
      if(drag.choose){
        if(Math.hypot(dx,dy)<3)return
        drag.raising=Math.abs(dy)>Math.abs(dx)
        drag.choose=false
      }
      set(drag.raising?drag.lift-dy/ui.h:drag.q+dx/(ui.w*.23),drag.raising)
    },
    cancel(){q=drag.q;lift=drag.lift;update()}
  })
  let last
  function paint(){
    const {line,star,ring,h,w}=ui
    const r=clamp(w*.023,8,15),a=point(0),b=point(1),p=point(q)
    const old={x:a.x,y:.575*h},ghost={x:p.x,y:h*(.435+.14*(1-q))}
    const extent=t=>({x:point(t).x,y:h*(.435+.14*(1-t))})
    const lo=Math.min(0,q),hi=Math.max(1,q)
    if(lift>-.13){
      line([extent(lo),extent(hi)],.58,1.15,[2,5])
      star(old,r*.67,.65)
      ring(ghost,r*.63,.56,1.1)
      for(const [from,to] of [[old,a],[ghost,p]]){
        const s=Math.sign(to.y-from.y)
        if(distance(from,to)<r*2.4)continue
        line([from,to],.54,1.08,[.7,4])
        const y=to.y-s*r*1.48
        line([{x:to.x-3,y:y-4*s},{x:to.x,y},{x:to.x+3,y:y-4*s}],.8,1.2)
      }
    }
    // A faint continuation exposes the ring's full range on both sides.
    if(lo>-1)line([point(-1),point(lo)],.36,1,[1,4])
    if(hi<2)line([point(hi),point(2)],.36,1,[1,4])
    line([point(lo),point(hi)],.96,1.45)
    star(a,r);star(b,r)
    ring(p,r*.7+3,1,1.85)
  }
  function sync(){
    const p=point(q)
    place(prediction,p);place(left,point(0))
    ui.hint(p)
    left.setAttribute('aria-valuenow',Math.round(lift*100))
    prediction.setAttribute('aria-valuenow',q)
    if(last===q)return
    last=q
    const pair=weights(q)
    const markup=x=>x<0?'<strong>'+format(x)+'</strong>':format(x)
    output.innerHTML='weights '+pair.map(markup).join(' and ')
    caption.textContent=q>=0&&q<=1?'Between the two stars, the prediction is an average.':lever
    prediction.setAttribute('aria-valuetext',q.toFixed(2)+', '+output.textContent)
  }
  return {sync,paint}
}

// The same dust positions on every exposure. A narrow luminous core with faded edges.
function dust(){
  let seed=873
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296)
  return Array.from({length:tailSize},()=>({
    x:random()+random()-1,y:(random()+random()+random()-1.5)*.21
  }))
}
const percent=x=>Number((100*x).toFixed(x>0&&x<.001?Math.ceil(-Math.log10(x*100))+1:2))+'%'
function light(ui){
  let power=1,start,last,bounds
  const {stage,update,output,caption,slider,on}=ui
  const control=slider('Contrast. Drag vertically or use Up and Down. Home restores the stored light.',.5,3,true)
  control.classList.add('ni-sky')
  const cloud=dust()
  function set(x){
    power=step(x,.5,3)
    update()
  }
  on(control,'keydown',e=>{
    const next={ArrowUp:power+.1,ArrowDown:power-.1,ArrowLeft:power-.1,ArrowRight:power+.1,
      Home:1,End:3,PageDown:.5,PageUp:3}[e.key]
    if(next==null)return
    e.preventDefault()
    set(next)
  })
  ui.drag(stage,{
    start(p){start={y:p.y,power};control.focus({preventScroll:true})},
    move(p){
      const a=start.power+(start.y-p.y)*4.8/ui.h
      set(Math.abs(a-1)<.065?1:a)
    },
    cancel(){set(start.power)}
  })
  function paint(){
    const {even,packed}=bounds
    const {g,w,h,dot,ring,star,halo}=ui
    const tall=w<h,mid={x:w*.5,y:h*.42}
    const k=kept.map(x=>x**power),S=k.reduce((x,y)=>x+y)
    const f=clamp(Math.abs(power-1)/.32,0,1)
    const open=f*f*(3-2*f)
    const L=Math.min(.37*w,.35*h)*(1-open*(tall?.27:.32))
    const size=clamp(w*.011,4,7.2)
    function sky(sign,share){
      const x=mid.x+(tall?0:sign*w*.22*open)
      const y=mid.y+(tall?sign*h*.176*open:0)
      const angle=tall?-.36:-.79
      const c=Math.cos(angle),s=Math.sin(angle)
      const pos=(u,v)=>({x:x+L*(u*c-v*s),y:y+L*(v*c+u*s)})
      const glow=Math.sqrt(share/mass)
      const fade=sign<0?1:open
      g.save();g.translate(x,y);g.rotate(angle);g.scale(1,.245)
      halo({x:0,y:0},L*1.18,Math.min(.98,.91*glow)*(sign<0?1-.67*open:open*(1-open)))
      g.restore()
      if(sign<0){
        for(const p of cloud)dot(pos(p.x,p.y),.39+size*.063,Math.min(.75,.31*glow))
      }else{
        for(let j=0;j<6;j++){
          const p=pos([-.86,-.54,-.22,.13,.47,.84][j],[.01,-.05,.045,-.015,.04,-.03][j])
          star(p,(size+3.4)*glow**.32,Math.min(1,glow*4.5)*open)
        }
      }
      const spread=tall?.42:.64
      for(const [i,[u,v]] of [[-.72,-spread],[.63,-spread],[.04,spread]].entries()){
        const p=pos(u,v)
        const r=size*Math.sqrt(k[i]/S*(1-share)/kept[0])
        halo(p,r*3.8,.22*fade)
        ring(p,Math.max(.8,r)+.9,.96*fade,1.1)
        dot(p,Math.max(.45,r),fade,ui.pin)
      }
    }
    sky(-1,even)
    if(open)sky(1,packed)
  }
  function sync(){
    ui.hint({x:ui.w*.5,y:ui.h*.42})
    if(last===power)return
    last=power
    bounds=restShare(power)
    const {lower,upper}=bounds
    caption.textContent='Contrast '+power.toFixed(2)+' · Drag up or down.'
    output.textContent='the rest holds '+(power===1?'exactly '+percent(mass):
      'between '+percent(lower)+' and '+percent(upper))+' of the light'
    control.setAttribute('aria-valuenow',power)
    control.setAttribute('aria-valuetext','Contrast '+power.toFixed(2)+', '+output.textContent)
  }
  return {sync,paint}
}

// The two engravings frame the same three silhouettes differently. Trace the
// sky-facing edges relative to each head so the light follows the actual sitter.
const observerProfiles=[
  'M-34 46 L-28 31 Q-30 28 -25 24 L-15 11 L-6 7 C-15 -4 -1 -12 4 -9 L10 -1 L10 5 Q16 6 16 12 L22 23 L25 35',
  'M-28 50 L-9 15 Q-6 11 -1 9 C-16 2 -3 -12 2 -9 L9 -1 L8 6 L16 2 L36 -16 L43 -20 L39 -16 Q44 -10 37 -10 L26 7 L16 14 L30 44',
  'M-38 44 L-30 29 Q-34 21 -19 21 L-13 13 L-5 7 C-15 2 -4 -14 4 -8 Q12 -2 6 7 L13 11 Q20 22 22 38'
]

function lightObserver({g,w,h,halo},observer,profile){
  const phone=w<h
  const [x,y]=phone?[[349,693],[393,692],[465,688]][observer]:
    [[535,528],[584,527],[661,524]][observer]
  g.save()
  g.scale(w/(phone?640:1008),h/(phone?800:631))
  g.translate(x,y)
  halo({x:0,y:-6},46,.92)
  const light=g.createLinearGradient(0,0,0,42)
  light.addColorStop(0,cream)
  light.addColorStop(1,cream+'00')
  g.fillStyle=g.strokeStyle=light
  g.globalAlpha=.56
  g.fill(profile)
  g.globalAlpha=1
  g.lineWidth=2.3
  g.lineJoin='round'
  g.setLineDash([])
  g.stroke(profile)
  g.restore()
}

function majority(ui){
  const profiles=observerProfiles.map(d=>new Path2D(d))
  const rows=[[0,1,2,4,5,6],[0,1,2,3,5,7],[0,1,3,4,8,9]]
  const {button,stage,output,caption,on,update}=ui
  caption.textContent='Move a dot to another star. Two sightings earn a ring.'
  const pattern=[[.22,.25],[.46,.205],[.76,.245],[.135,.51],[.36,.445],
    [.59,.385],[.854,.46],[.285,.705],[.54,.64],[.745,.695]]
  let stars=[],picked=null,target=null,cursor=null,start=null,active=5
  const controls=rows.flatMap((row,observer)=>row.map((_,slot)=>{
    const el=button('Sighting')
    el.className='ni-dot'
    return {el,observer,slot,get index(){return row[slot]}}
  }))
  const available=()=>stars.map((_,i)=>i).filter(i=>!rows[picked.observer].includes(i))
  function nearest(p,list){
    return list.reduce((a,b)=>distance(a.p,p)<distance(b.p,p)?a:b)
  }
  function destination(p){
    const best=nearest(p,stars.map((p,i)=>({p,i})))
    return distance(p,best.p)<Math.max(28,ui.w*.065)&&available().includes(best.i)?best.i:null
  }
  function clear(){
    picked=target=cursor=start=null
    update()
  }
  function commit(){
    if(target!=null&&available().includes(target))rows[picked.observer][picked.slot]=target
    clear()
  }
  function focus(i){
    controls[active].el.tabIndex=-1
    active=(i+controls.length)%controls.length
    controls[active].el.tabIndex=0
    controls[active].el.focus({preventScroll:true})
  }
  function pick(item){
    picked=item
    target=cursor=null
    focus(controls.indexOf(item))
    update()
  }
  ui.drag(stage,{
    start(p){
      if(picked){
        target=destination(p)
        if(target!=null){commit();return false}
      }
      if(!stars.length)return false
      const item=nearest(p,controls)
      if(distance(item.p,p)>23||item===picked){clear();return false}
      start=p
      pick(item)
    },
    move(p){
      if(!picked||!start||distance(start,p)<4&&!cursor)return
      cursor=p
      const next=destination(p)
      if(next===target){ui.requestPaint();return}
      target=next
      update()
    },
    end(p){
      if(start&&(cursor||distance(start,p)>=4)){
        target=destination(p)
        commit()
      }
      start=null
    },
    cancel:clear
  })
  controls.forEach((item,i)=>{
    item.el.tabIndex=i===active?0:-1
    on(item.el,'click',e=>{
      if(e.detail!==0)return
      if(!picked)pick(item)
      else if(target===null){target=available()[0];update()}
      else commit()
    })
    on(item.el,'keydown',e=>{
      if(e.key==='Escape'){clear();return}
      if(e.key==='Tab'){clear();return}
      const delta={ArrowRight:1,ArrowLeft:-1,ArrowUp:-1,ArrowDown:1}[e.key]
      if(!delta)return
      e.preventDefault()
      if(!picked){focus(i+delta);return}
      const choices=available()
      const index=target===null?(delta===1?-1:0):choices.indexOf(target)
      target=choices[(index+delta+choices.length)%choices.length]
      update()
    })
  })
  on(stage,'focusout',e=>{
    if(!stage.contains(e.relatedTarget)&&!start)clear()
  })
  let r,gap
  function slot(i,j){
    // Keep the full 29px hit area on the plate even in narrow columns.
    return {x:stars[i].x+(j-1)*gap,y:Math.max(15,stars[i].y-r-9-(j===1?3:0))}
  }
  function sync(){
    const {w,h}=ui
    r=clamp(Math.min(w*.032,h*.042),8,15)
    gap=clamp(w*.052,15,23)
    stars=pattern.map(([x,y])=>({x:w*x,y:h*y}))
    for(const item of controls){
      const {el,observer,index}=item
      const p=slot(index,observer)
      item.p=p
      place(el,p)
      el.style.width=gap+'px'
      el.setAttribute('aria-pressed',String(item===picked))
      const name='Observer '+(observer+1)+', star '+(index+1)
      el.setAttribute('aria-label',name+(item===picked?
        (target===null?'. Choose a new star with the arrows.':'. Move to star '+(target+1)+', seen by '+rows.filter(r=>r.includes(target)).length+'. Enter to confirm.'):
        ', seen by '+rows.filter(r=>r.includes(index)).length+'. Arrows choose a dot. Enter to pick up.'))
    }
    ui.hint(controls[5].p)
    const text='charted: '+charted(rows)+' of 10 (4 to 9 possible)'
    if(output.textContent!==text)output.textContent=text
  }
  function paint(){
    const {star,ring,dot,line,w,halo}=ui
    if(picked)lightObserver(ui,picked.observer,profiles[picked.observer])
    stars.forEach((p,i)=>{
      const count=rows.filter(row=>row.includes(i)).length
      const valid=picked&&available().includes(i)
      if(valid){
        if(target===i)halo(p,r*2.7,.53)
        ring(p,r+5,target===i?1:.65,1.2,[1,4])
      }
      if(count>=2)ring(p,r,picked ? .58 : .98,1.35)
      star(p,r*.76,picked ? .7 : 1)
      for(let j=0;j<3;j++)dot(slot(i,j),1.23,.23)
    })
    const radius=clamp(w*.008,2.75,4.15)
    for(const item of controls){
      const {observer,p}=item
      if(!picked){dot(p,radius);continue}
      if(observer!==picked.observer){dot(p,radius,.28);continue}
      // Move the sixth light with the dot. Its empty origin remains a ring.
      const to=item===picked ? (target!==null?slot(target,observer):cursor) : null
      if(to)line([p,to],.78,1.2,[1,4])
      if(item===picked)ring(p,radius+4,.95,1)
      halo(to||p,radius*5,.95)
      dot(to||p,radius*1.42)
    }
  }
  return {sync,paint}
}

const instruments={pointers,light,majority}
export function mountInstrument(figure){
  const slug=figure.dataset.figure
  if(!Object.hasOwn(instruments,slug))throw new RangeError('Unknown figure')
  const plate={pointers:'memory',light:'dark',majority:'watchers'}[slug]
  const file=suffix=>new URL('./figures/'+plate+suffix+'.webp',import.meta.url).href
  const fallback=[...figure.childNodes]
  const stage=document.createElement('div')
  stage.className='nf-image ni-stage'
  stage.innerHTML='<picture><source media="(max-width:560px)"><img alt=""></picture>'+
    '<canvas aria-hidden="true"></canvas><i aria-hidden="true"></i>'
  stage.querySelector('source').srcset=file('-phone')
  const img=stage.querySelector('img')
  img.src=file('')
  const pulse=stage.querySelector('i')
  const line=document.createElement('figcaption')
  const output=document.createElement('output'),caption=document.createElement('span')
  output.setAttribute('aria-live','polite')
  line.append(caption,output)
  const canvas=stage.querySelector('canvas'),g=canvas.getContext('2d')
  const abort=new AbortController()
  const on=(el,type,fn)=>el.addEventListener(type,fn,{signal:abort.signal})
  let frame=0,visible=false,dead=false,hinted=false,ratio=0
  function quiet(){hinted=true;pulse.remove()}
  function button(label){
    const el=document.createElement('button')
    el.type='button'
    el.setAttribute('aria-label',label)
    stage.append(el)
    return el
  }
  function slider(label,min,max,vertical=false){
    const el=button(label)
    el.setAttribute('role','slider')
    el.setAttribute('aria-valuemin',min)
    el.setAttribute('aria-valuemax',max)
    el.setAttribute('aria-orientation',vertical?'vertical':'horizontal')
    return el
  }
  function drag(el,handler){
    let id=null
    function local(e){
      const rect=stage.getBoundingClientRect()
      return {x:e.clientX-rect.left,y:e.clientY-rect.top}
    }
    on(el,'pointerdown',e=>{
      if(id!==null||e.button!==0||!e.isPrimary)return
      quiet()
      // Capturing a touch can leave :focus-visible on the moved dot. Keep
      // keyboard focus, but never let its outline read as a charted star.
      stage.classList.add('ni-pointing')
      if(handler.start(local(e),e)===false)return
      e.preventDefault()
      id=e.pointerId
      el.setPointerCapture(id)
    })
    on(el,'pointermove',e=>{if(id===e.pointerId)handler.move(local(e))})
    on(el,'pointerup',e=>{
      if(id!==e.pointerId)return
      id=null
      handler.end?.(local(e))
    })
    function cancel(e){
      if(id!==e.pointerId)return
      id=null
      handler.cancel()
    }
    on(el,'pointercancel',cancel)
    on(el,'lostpointercapture',cancel)
  }
  const ui={...brush(g),g,stage,button,slider,output,caption,on,drag,update,requestPaint,
    pin:getComputedStyle(figure).getPropertyValue('--pin').trim()||'#e0452b',
    hint(p){
      if(hinted)return
      place(pulse,p)
      if(ratio>=.4){
        hinted=true
        pulse.classList.add('ni-show')
      }
    }
  }
  const instrument=instruments[slug](ui)
  figure.classList.add('ni-live')
  figure.replaceChildren(stage,line)
  // Keyboard input, geometry and the accessible state must not depend on
  // intersection or a future animation frame. Only the canvas can wait.
  function update(){
    if(dead)return
    instrument.sync()
    requestPaint()
  }
  function resizeStage(){
    if(dead)return
    const {width,height}=stage.getBoundingClientRect()
    ui.w=width
    ui.h=height
    update()
  }
  function paint(){
    frame=0
    const {w,h}=ui
    if(!visible||dead||document.hidden||!w||!h)return
    const d=Math.min(3,window.devicePixelRatio||1)
    if(canvas.width!==Math.round(w*d))canvas.width=Math.round(w*d)
    if(canvas.height!==Math.round(h*d))canvas.height=Math.round(h*d)
    g.setTransform(d,0,0,d,0,0)
    g.lineCap='round'
    g.clearRect(0,0,w,h)
    instrument.paint()
  }
  function requestPaint(){
    if(!visible||dead||document.hidden){
      if(hinted)pulse.remove()
      cancelAnimationFrame(frame)
      frame=0
    }else if(!frame)frame=requestAnimationFrame(paint)
  }
  const observer=new IntersectionObserver(entries=>{
    ratio=entries.at(-1).intersectionRatio
    visible=ratio>0
    update()
  },{threshold:[0,.01,.4]})
  resizeStage()
  const resize=new ResizeObserver(resizeStage)
  resize.observe(stage)
  observer.observe(stage)
  on(document,'visibilitychange',requestPaint)
  on(document,'keydown',()=>stage.classList.remove('ni-pointing'))
  on(stage,'keydown',quiet)
  const ready=Promise.all([img.decode().catch(()=>{}),document.fonts.ready]).then(resizeStage)
  return {ready,dispose(){
    if(dead)return
    dead=true
    abort.abort()
    observer.disconnect()
    resize.disconnect()
    cancelAnimationFrame(frame)
    figure.classList.remove('ni-live')
    figure.replaceChildren(...fallback)
  }}
}
