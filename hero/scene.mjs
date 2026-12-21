import {mountStage} from './hero.mjs'
import {span,boat,sail} from './score.mjs'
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
function memory(){
  let plate,hit,handle,drag,shift=0,lens
  function bind(ui){
    const {on,redraw}=ui
    plate=ui.plate
    hit=ui.hit
    handle=document.createElement('button')
    handle.type='button'
    handle.setAttribute('role','slider')
    handle.setAttribute('aria-label','Move the middle companion up or down')
    handle.setAttribute('aria-orientation','vertical')
    handle.setAttribute('aria-valuemin','-50')
    handle.setAttribute('aria-valuemax','100')
    hit.append(handle)
    function move(amount){
      shift=Math.max(-100,Math.min(50,amount))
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
    if(flat&&t===memoryStops[1])t=4.625
    lens=view
    const {point,phone}=lens
    const {at,knots,targets}=memoryAt(t,shift)
    const width=phone?1.23:1.57
    const boatAt=({x,y})=>point({x:694+(x-505)*Math.cos(.152)+(y-700)*Math.sin(.152),
                                y:689-(x-505)*Math.sin(.152)+(y-700)*Math.cos(.152)})
    const skiff=stroke(sail,boat,boat.at(-1).t,boatAt)
    const path=stroke(at,knots,knots.at(-1).t,point)
    let marks='',rays='',waves=''
    hit.hidden=t<13.85
    targets.forEach((p,i)=>{
      const q=point(p),onLine=point(at(p.t))
      if(Math.hypot(q.x-onLine.x,q.y-onLine.y)>.01){
        rays+='<path d="M'+xy(q)+'L'+xy(onLine)+'"/>'+dot(onLine,1.6,'fill="'+white+'"')
      }
      if(i<3){
        waves+=pulse(q,t-.13-i*.79,phone)+pulse(q,t-[6.64,8.18,7.41][i],phone)
        const r=phone?4.8:5.45
        marks+=dot(q,r+1.7,'fill="#16192d"')+dot(q,r,'fill="'+pin+'" stroke="'+white+'" stroke-width="1.4"')
      }else{
        const age=t-9.85-(i-3)*.41
        const u=span(age,0,.72)
        marks+=flare(q,u*(phone?8:12))+dot(q,u*(phone?2.65:3.4))
        if(i===4){
          if(!flat&&!drag&&!shift)waves+=pulse(q,t-13.16,phone)
          const active=span(t,13.54,14.2)
          if(active)waves+=dot(q,11,'opacity="'+.74*active+'"')
          handle.style.left=plate.offsetLeft+q.x+'px'
          handle.style.top=q.y+'px'
          handle.setAttribute('aria-valuenow',Math.round(-shift))
        }
      }
    })
    root.innerHTML='<g stroke="'+white+'" fill="none" stroke-linecap="round" stroke-linejoin="round">'+
      '<path opacity=".23" stroke-width="'+width*.58+'" d="'+skiff+'"/>'+
      '<path stroke-width="'+width+'" d="'+path+'"/>'+
      '<g stroke-width=".83">'+waves+'</g><g stroke-width="1" stroke-dasharray="1 3">'+rays+'</g></g>'+
      '<g fill="'+white+'">'+marks+'</g>'
  }
  return {stops:memoryStops,labels:['Show again','Correction','No change','Companions'],
    legend:'<span>pattern</span><span>kept</span>',bind,draw,reset(){shift=0}}
}

export function mountScene(section){
  if(section.dataset.scene!=='memory')throw new RangeError('Unknown sky scene')
  return mountStage(section,memory())
}
