import {
  lossOf,pull,pullBounds,prediction,incoming,training,sectionOf,
  settle,cost,storedPrice,viewPrice,crossing,speeds,betaAfter,flipBeta,flipCount,flipGap,
  dialPoint,advantage,betaAtAdvantage,gap,unseen,gapOf,optimum
} from './figure-models.mjs'

const clamp=(x,min=0,max=1)=>Math.max(min,Math.min(x,max))
const fixed=(x,n=3)=>Number.isFinite(x)?x.toFixed(n):'∞'
const pos=(x,y)=>[x,y]
const curve=(points,style='')=>'<path class="'+style+'" d="M'+points.map(([x,y])=>x+','+y).join('L')+'"/>'
const line=(x,y,u,v,style='')=>curve([[x,y],[u,v]],style)
const dot=(x,y,r,style='')=>'<circle class="'+style+'" cx="'+x+'" cy="'+y+'" r="'+r+'"/>'
const text=(x,y,label,style='',anchor='middle')=>
  '<text class="'+style+'" x="'+x+'" y="'+y+'" text-anchor="'+anchor+'">'+label+'</text>'
const label=(x,y,t,style='',anchor='middle')=>text(x,y,t,'name '+style,anchor)
const series=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n))
function arrow([x,y],[a,b],style){
  const d=Math.hypot(a-x,b-y)
  if(!d)return ''
  const t=Math.min(10,d*.45)/d,u=(a-x)*t,v=(b-y)*t
  return line(x,y,a-u*.55,b-v*.55,style+' vector')+
    curve([[a-u-v*.36,b-v+u*.36],[a,b],[a-u+v*.36,b-v-u*.36]],style+' solid')
}
function hatch(id){
  return '<defs><pattern id="'+id+'" width="9" height="9" patternUnits="userSpaceOnUse">'+
    '<path class="engraving" d="M-1 1L1 -1 M0 9L9 0 M8 10L10 8"/></pattern></defs>'
}
function bracket(x,a,b,style=''){
  return line(x,a,x,b,style)+line(x-4,a,x+4,a,style)+line(x-4,b,x+4,b,style)
}
const coordinates=(a,b,start,end)=>v=>start+(end-start)*(v-a)/(b-a)
function moveHandle(handle,x,y,value,description){
  handle.style.left=x+'px'
  handle.style.top=y+'px'
  handle.setAttribute('aria-valuenow',value)
  handle.setAttribute('aria-valuetext',description)
}

function voice(ui){
  let p=training(0),started=false,x0,top,side,height
  const {on,control,drag,draw,stop}=ui
  const handle=control('Stored prediction. Up and down change loss. Left and right move along equal loss.',0,1)
  handle.setAttribute('aria-orientation','vertical')
  const project=v=>pos(x0+(v[2]-v[1])*side/2,top+(1-v[0])*height)
  function choose(depth,offset){
    started=true
    stop()
    ui.output.removeAttribute('aria-busy')
    p=prediction(depth,offset)
    draw()
  }
  on(handle,'keydown',e=>{
    const d=1-p[0],x=p[2]-p[1],step=e.shiftKey?.01:.05
    const next={ArrowLeft:[d,x-step],ArrowRight:[d,x+step],ArrowUp:[d-step,x],
      ArrowDown:[d+step,x],Home:[1,0],End:[0,0]}[e.key]
    if(!next)return
    e.preventDefault()
    choose(...next.map(v=>Math.round(v*1e12)/1e12))
  })
  function point([x,y]){
    choose((y-top)/height,2*(x-x0)/side)
  }
  drag(handle,point)
  function enter(){
    if(started)return
    started=true
    ui.output.setAttribute('aria-busy','true')
    ui.animate(0,1,3100,t=>{
      p=training(t)
      draw()
      if(t===1)ui.output.removeAttribute('aria-busy')
    },450)
  }
  function render(w,small){
    side=Math.min(w*.86,small?340:478)
    height=side*Math.sqrt(3)/2
    top=small?57:45
    x0=w/2
    const base=top+height,L=x0-side/2,R=x0+side/2
    const a=[x0,top],b=[L,base],q=project(p),f=project(incoming)
    const [l,m,r]=sectionOf(p).map(project)
    const loss=lossOf(p,0),actual=pull(p,0),[,hi]=pullBounds(loss,3)
    const value='loss '+fixed(loss)+' · pull at most '+fixed(hi)+' · actual '+fixed(actual)
    moveHandle(handle,...q,p[0],value+', probabilities '+p.map(v=>fixed(v)).join(', '))
    const pad=small?4:Math.max(12,L-46)
    let ink=curve([a,b,[R,base],a],'axis')
    if(r[0]-l[0]>2){
      if(Math.abs(q[0]-m[0])>12){
        const corner=x0+(q[0]<x0?7:-7)
        ink+=line(...a,...m,'guide')+curve([[corner,m[1]],[corner,m[1]-7],[x0,m[1]-7]],'hair')
      }
      ink+=line(...l,...r,'section')+line(m[0],m[1]-5,m[0],m[1]+5,'axis')
      for(const [x,y] of [l,r])ink+=dot(x,y,2.6,'solid')
      const y=clamp(q[1]-20,top+23,top+height*.48)
      ink+=line(...r,w-pad-6,y,'hair')+text(w-pad,y-6,'Same loss','knock','end')
    }
    const iy=f[1]-16
    ink+=line(pad+8,iy,...f,'new hair')+label(pad,iy-6,'Incoming','new knock','start')
    ink+=arrow(f,b,'new')+dot(...f,5.6,'new bead')
    ink+=arrow(q,a,'kept')
    ink+=label(x0,top-21,'Stored label','kept')+
      label(Math.max(1,L-10),base+29,'Incoming label','new','start')+
      label(Math.min(w-1,R+10),base+29,'Other label','','end')
    ink+=dot(...q,7,'kept bead')+dot(...q,11,'kept ring')
    ui.show(base+41,ink,value)
  }
  return {render,enter}
}

function price(ui){
  const {on,draw}=ui
  const row=document.createElement('label')
  row.className='ha-strength'
  row.innerHTML='<span>View strength</span><input type="range" min="0.1" max="12" step="0.01" value="1.5"><span></span>'
  ui.tools.append(row)
  const slider=row.querySelector('input')
  slider.setAttribute('aria-label','View strength')
  on(slider,'input',draw)
  function render(w,small){
    const s=slider.valueAsNumber,b=settle(s),c=cost(s),cross=crossing(s)
    const base=storedPrice(b),level=viewPrice(s)
    const left=small?82:120,right=w-16,top=small?81:62,bottom=top+(small?222:clamp(w*.36,230,330))
    const x=coordinates(0,1,left,right),y=coordinates(0,1.10,bottom,top)
    const edge=x(cross??1),start=x(b),ax=left-9
    const id=ui.id+'-band'
    let ink=hatch(id)+'<rect x="'+start+'" y="'+y(level)+'" width="'+(edge-start)+'" height="'+(bottom-y(level))+'" fill="url(#'+id+')"/>'
    ink+=line(left,top,left,bottom,'axis')+line(left,bottom,right,bottom,'axis')
    ink+=text(left-3,bottom+21,'0','','end')+text(right+3,bottom+21,'1','','start')
    ink+=line(start,y(base),start,bottom,'guide')+line(left,y(base),start,y(base),'new dash')
    ink+=bracket(ax,y(0),y(base),'new')+bracket(ax,y(base),y(level),'new')
    const settleY=Math.min(bottom-11,(y(0)+y(base))/2)
    const costY=Math.min(settleY-45,(y(base)+y(level))/2)
    for(const [t,n,v] of [['Cost',c,costY],['Settles at',base,settleY]]){
      ink+=text(ax-10,v-3,t,'new','end')+label(ax-10,v+16,fixed(n),'new','end')
    }
    // The quadratic control point keeps beta linear along the path.
    ink+='<path class="kept graph" d="M'+left+','+y(storedPrice(0))+
      ' Q'+x(.5)+','+y(storedPrice(0))+' '+right+','+y(storedPrice(1))+'"/>'+
      line(left,y(level),right,y(level),'new graph')
    ink+=dot(start,y(base),3.4,'bead')
    ink+=label(left+8,y(level)-10,'New view','new knock','start')
    const u=small?.45:.52
    ink+=label(x(u),y(storedPrice(u))+27,'Stored copy','kept knock','start')
    if(cross!==null){
      ink+=line(edge,top-7,edge,bottom,'guide')+dot(edge,y(level),5,'bead')
      ink+=line(left,top-12,right,top-12,'hair')+line(edge,top-18,edge,top-6)
      const centre=(edge+right)/2
      if(small){
        ink+=line(centre,top-42,centre,top-12,'hair')
        ink+=text(left,top-23,'Stored copy wins','','start')+text(right,top-49,'New view wins','','end')
      }else{
        ink+=text((left+edge)/2,top-26,'Stored copy wins')
        ink+=text(Math.min(centre,right-49),top-26,'New view wins')
        if(right-edge<98)ink+=line(centre,top-21,centre,top-12,'hair')
      }
    }else{
      ink+=label(left,top-24,'Stored copy always wins','','start')
    }
    // Bracket the interval itself, even when it is only a few pixels wide.
    const centre=(start+edge)/2
    ink+=curve([[start,bottom+4],[start,bottom+12],[edge,bottom+12],[edge,bottom+4]],'axis')
    ink+=line(centre,bottom+12,centre,bottom+30,'hair')+
      text(clamp(centre,82,w-82),bottom+46,'Overfit, still wins')
    ink+=label(w/2,bottom+83,small?'Accident memorised, β':'How much of the accident is memorised, β')
    row.lastElementChild.textContent=fixed(s,2)
    slider.setAttribute('aria-valuetext',fixed(s,2)+', settles at '+fixed(base)+', cost '+fixed(c))
    ui.show(bottom+94,ink,'β₀ = '+fixed(b)+(cross===null?' · New view never wins':' · β* = '+fixed(cross)))
  }
  return {render}
}

// Sample in the shared parameter, including the exact zero and both ends of
// each count window. A logarithmic tail also resolves the approach to 1.
const samples=[
  ...series(360,t=>(1+998*t)/1000),
  ...series(56,t=>Math.exp(-7-28*t)),
  ...series(72,t=>-Math.expm1(-7-28*t)),
  flipBeta,...speeds.flatMap(k=>[betaAfter(1,k),betaAfter(200,k)])
].filter(b=>b>0&&b<1).sort((a,b)=>a-b)
function dial(ui){
  let progress=Number(ui.reduced),chosen=progress
  const switcher=document.createElement('div')
  switcher.className='ha-switch'
  switcher.setAttribute('role','group')
  switcher.setAttribute('aria-label','Horizontal axis')
  ui.tools.append(switcher)
  function select(which){
    if(which===chosen)return
    chosen=which
    buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===which)))
    ui.animate(progress,which,2100*Math.abs(progress-which),t=>{
      progress=t
      ui.draw()
    })
  }
  const buttons=['Replay count (log)','Loss gap'].map((name,i)=>{
    const b=document.createElement('button')
    b.type='button'
    b.textContent=name
    b.setAttribute('aria-pressed',String(i===chosen))
    switcher.append(b)
    ui.on(b,'click',()=>select(i))
    ui.on(b,'keydown',e=>{
      if(!['ArrowLeft','ArrowRight','Home','End'].includes(e.key))return
      e.preventDefault()
      const j=Number(e.key==='ArrowRight'||e.key==='End')
      select(j)
      buttons[j].focus({preventScroll:true})
    })
    return b
  })
  function render(w,small){
    const left=small?41:52,right=w-18,top=48,bottom=top+(small?296:clamp(w*.41,260,352))
    const x=coordinates(0,1,left,right),y=coordinates(.5,-.6,top,bottom)
    const zero=y(0),merged=progress===1,still=merged||progress===0
    const id=ui.id+'-window'
    let ink='<defs><clipPath id="'+id+'"><rect x="'+left+'" y="'+top+'" width="'+(right-left)+'" height="'+(bottom-top)+'"/></clipPath></defs>'
    ink+=label(left,22,'Stored copy’s advantage','','start')
    ink+=line(left,top,left,bottom,'axis')+line(left,bottom,right,bottom,'axis')+line(left,zero,right,zero,'axis')
    for(const v of [.4,0,-.5]){
      ink+=line(left-5,y(v),left,y(v))+text(left-10,y(v),v===0?'0':v>0?'+0.4':'−0.5','','end')
    }
    ink+=text(right,top+18,'Stored copy wins','','end')+text(left+10,bottom-14,'New view wins','','start')
    const clocks=merged?[1]:speeds
    ink+='<g clip-path="url(#'+id+')">'
    for(const k of clocks){
      const path=samples.map(beta=>{
        const point=dialPoint(beta,k,progress)
        return [x(point.x),y(point.y)]
      })
      // Outside the open probability interval both limits are horizontal.
      ink+=curve([[left-2,y(advantage(0))],...path,[right+2,y(advantage(1))]],'graph')
    }
    ink+='</g>'
    if(still){
      const ticks=merged?[0,.3,.6,.9,1.3]:small?[1,5,10,20,50,200]:[1,2,5,10,20,50,100,200]
      for(const n of ticks){
        const a=x(merged?n/gap(1):Math.log(n)/Math.log(200))
        ink+=line(a,bottom,a,bottom+5)+text(a,bottom+24,n)
      }
    }
    clocks.forEach((k,i)=>{
      const a=x(dialPoint(flipBeta,k,progress).x)
      if(!still){ink+=dot(a,zero,5.3,'bead');return}
      const first=!merged&&i===0
      const middle=!merged&&i===1
      const dir=first?-1:1
      // Keep the middle label in the channel between the first two curves.
      const channel=dy=>{
        const beta=betaAtAdvantage(dy/(zero-y(1)))
        return (x(dialPoint(beta,speeds[0],0).x)+x(dialPoint(beta,speeds[1],0).x))/2
      }
      const tx=middle?channel(46):a+dir*(small?10:19)
      const ty=zero-dir*31
      const anchor=middle?'middle':first?'end':'start'
      ink+=line(a,zero,tx,ty,'hair')+dot(a,zero,5.3,'bead')
      ink+=label(tx,ty+(first?20:-8),merged?fixed(flipGap):fixed(flipCount(k),2),'',anchor)
      ink+=text(middle?channel(64):tx,ty+(first?40:-28),merged?'All speeds':'k = '+k,'',anchor)
    })
    const note=chosen?'All three speeds switch at a gap of '+fixed(flipGap):
      'Fitting speed k × replays at the switch ≈ '+fixed(flipCount(1),2)
    ui.output.style.visibility=still?'visible':'hidden'
    ui.show(bottom+33,ink,still?note:null)
  }
  return {render}
}

function trigger(ui){
  const {control,on,drag,draw}=ui
  const handle=control('View strength',0,4)
  let s=2.7,left,right
  function set(v){
    s=clamp(Math.round(v*100)/100,0,4)
    draw()
  }
  on(handle,'keydown',e=>{
    const step=e.shiftKey?.01:.1
    const next={ArrowLeft:s-step,ArrowDown:s-step,ArrowUp:s+step,ArrowRight:s+step,Home:0,End:4}[e.key]
    if(next==null)return
    e.preventDefault()
    set(next)
  })
  drag(handle,([x])=>set(4*(x-left)/(right-left)))
  function render(w,small){
    left=small?39:51;right=w-25
    const top=32,bottom=top+(small?310:clamp(w*.41,250,352))
    const x=coordinates(0,4,left,right),y=coordinates(0,1.7,bottom,top)
    const mark=x(s),low=x(optimum),floor=y(unseen(optimum))
    const strengths=series(400,t=>t*4)
    const losses=strengths.map(v=>pos(x(v),y(unseen(v))))
    const rise=losses.slice(strengths.indexOf(optimum))
    const id=ui.id+'-rise'
    let ink=hatch(id)
    ink+=line(left,top,left,bottom,'axis')+line(left,bottom,right,bottom,'axis')
    for(const v of [0,.4,.8,1.2,1.6]){
      ink+=line(left-4,y(v),left,y(v))+text(left-9,y(v),v,'','end')
    }
    for(const n of [0,1,2,3,4]){
      ink+=line(x(n),bottom,x(n),bottom+5)+text(x(n),bottom+25,n)
    }
    ink+='<path style="fill:url(#'+id+');stroke:none" d="M'+rise.map(p=>p.join(',')).join('L')+'L'+right+','+floor+'Z"/>'
    ink+=line(low,floor,right,floor,'guide')+line(low,floor,low,bottom,'guide')
    if(Math.abs(mark-(low+right)/2)<81){
      ink+=line(mark,y(unseen(s)),mark,y(.79)-17,'cursor')+line(mark,y(.79)+28,mark,bottom,'cursor')
    }else ink+=line(mark,y(unseen(s)),mark,bottom,'cursor')
    ink+=curve(strengths.map(v=>pos(x(v),y(gapOf(v)))),'graph')+curve(losses,'new graph')
    ink+=dot(low,floor,5.2,'new ring')+label(low,floor-24,'Minimum','new knock')
    ink+=label(right,y(unseen(4))-19,'Unseen loss','new knock','end')
    ink+=label(x(.67),y(gapOf(.67))+25,'Gap','knock','end')
    const cx=(low+right)/2
    ink+=text(cx,y(.79),'gap still falling,','knock')+text(cx,y(.79)+20,'learner getting worse','knock')
    ink+=dot(mark,y(unseen(s)),s===0?8:5,'new bead')+dot(mark,y(gapOf(s)),5,'bead')
    ink+=curve([[mark,bottom-1],[mark-7,bottom+10],[mark+7,bottom+10]],'solid')
    ink+=label((left+right)/2,bottom+57,'View strength, s')
    const values='Unseen loss '+fixed(unseen(s))+' · Gap '+fixed(gapOf(s))
    moveHandle(handle,mark,bottom,s,'Strength '+fixed(s,2)+', '+values)
    ui.show(bottom+68,ink,'s = '+fixed(s,2)+' · '+values)
  }
  return {render}
}

const diagrams={voice,price,dial,trigger}
export const argumentKinds=Object.freeze(Object.keys(diagrams))
let serial=0
export function mountArgument(figure){
  const kind=figure.dataset.figure
  const root=document.createElement('div')
  root.className='ha ha-'+kind
  const stage=document.createElement('div'),tools=document.createElement('div')
  stage.className='ha-stage'
  tools.className='ha-tools'
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
  svg.setAttribute('role','img')
  svg.setAttribute('aria-label',{
    voice:'Predictions at equal loss lie on a segment. The shortest pull is at its middle and the longest at either end. The incoming prediction stays fixed.',
    price:'The stored copy wins until the rising curve meets the new view. Hatching marks where the stored copy still wins after passing the settling point.',
    dial:'Replays at zero advantage by fitting speed. '+
      speeds.map(k=>k+' switches at '+fixed(flipCount(k),2)).join(', ')+
      '. On a loss gap axis all three coincide at '+fixed(flipGap)+'.',
    trigger:'Unseen loss is lowest at strength one. Beyond it, unseen loss rises while the gap keeps falling.'
  }[kind])
  stage.append(svg)
  const output=document.createElement('output')
  output.setAttribute('aria-live','polite')
  root.append(stage,tools,output)
  figure.prepend(root)
  const listeners=new AbortController()
  const on=(el,event,fn)=>el.addEventListener(event,fn,{signal:listeners.signal})
  function control(label,min,max){
    const b=document.createElement('button')
    b.type='button'
    b.setAttribute('role','slider')
    b.setAttribute('aria-label',label)
    b.setAttribute('aria-valuemin',min)
    b.setAttribute('aria-valuemax',max)
    stage.append(b)
    return b
  }
  function drag(handle,apply){
    let id=null
    function read(e){
      const rect=stage.getBoundingClientRect()
      apply([e.clientX-rect.left,e.clientY-rect.top])
    }
    on(stage,'pointerdown',e=>{
      if(id!==null||!e.isPrimary||e.button!==0)return
      e.preventDefault()
      id=e.pointerId
      stage.setPointerCapture(id)
      handle.focus({preventScroll:true})
      read(e)
    })
    on(stage,'pointermove',e=>{if(e.pointerId===id)read(e)})
    on(stage,'lostpointercapture',()=>{id=null})
    on(stage,'pointercancel',()=>{id=null})
  }
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  let frame=0,job=null,visible=false,dead=false
  function stop(){
    cancelAnimationFrame(frame)
    frame=0
    job=null
  }
  function tick(now){
    frame=0
    if(!job||dead||!visible||document.hidden)return
    if(job.last!==null)job.elapsed+=now-job.last
    job.last=now
    const {from,to,duration,step,elapsed}=job
    if(elapsed>=duration){stop();step(to);return}
    if(elapsed>=0){
      const t=elapsed/duration
      step(from+(to-from)*t*t*(3-2*t))
    }
    frame=requestAnimationFrame(tick)
  }
  function schedule(){
    if(!job)return
    if(motion.matches){
      const {step,to}=job
      stop()
      step(to)
    }else if(!visible||document.hidden){
      cancelAnimationFrame(frame)
      frame=0
      job.last=null
    }else if(!frame)frame=requestAnimationFrame(tick)
  }
  function animate(from,to,duration,step,delay=0){
    stop()
    job={from,to,step,duration,elapsed:-delay,last:null}
    schedule()
  }
  function show(height,marks,value){
    svg.setAttribute('height',height)
    svg.innerHTML=marks
    if(value!==null&&output.textContent!==value)output.textContent=value
  }
  function draw(){
    if(dead)return
    const w=root.getBoundingClientRect().width
    if(w>0)diagram.render(w,w<540)
  }
  const diagram=diagrams[kind]({id:'ha'+(++serial),reduced:motion.matches,draw,show,on,animate,stop,output,tools,control,drag})
  draw()
  if(motion.matches)diagram.enter?.()
  const resize=new ResizeObserver(draw)
  resize.observe(root)
  const observer=new IntersectionObserver(entries=>{
    if(dead)return
    const entry=entries.at(-1)
    visible=entry.isIntersecting&&entry.intersectionRatio>0
    if(entry.intersectionRatio>=.35)diagram.enter?.()
    schedule()
  },{threshold:[0,.01,.35]})
  observer.observe(stage)
  on(motion,'change',()=>{if(motion.matches)diagram.enter?.();schedule()})
  on(document,'visibilitychange',schedule)
  return {ready:document.fonts.ready.then(draw),dispose(){
    if(dead)return
    dead=true
    stop()
    resize.disconnect()
    observer.disconnect()
    listeners.abort()
    root.remove()
  }}
}
