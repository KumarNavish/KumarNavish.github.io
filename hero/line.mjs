import {layout,duration} from './line-layout.mjs'
import {engrave} from './engraving.mjs'
import {sequence} from './burin.mjs'
import {clamp,span} from './recollection.mjs'

const visit='profile-drawn'
export function mountLine(section){
  const plate=section.querySelector('.ln-plate')
  const canvas=document.createElement('canvas')
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const compact=matchMedia('(max-width:1000px)')
  const wide=matchMedia('(min-aspect-ratio:5/3)')
  const links=[...section.querySelectorAll('.ln-works [data-work]')]
  const places=[...section.querySelectorAll('[data-place]')]
  const levels=sequence.map(()=>0),targets=new Set()
  const abort=new AbortController()
  const on=(node,key,fn)=>node.addEventListener(key,fn,{signal:abort.signal,passive:true})
  let page,art,frame=0,start,last,still=true,dead=false,dim=0,visible=true
  let first=true
  try{first=!localStorage.getItem(visit)}catch{}
  function paint(time){
    frame=0
    if(dead||!art||reduced.matches||!visible)return
    const delta=last==null?0:Math.min(240,time-last)
    last=time
    start??=time
    const t=first?clamp((time-start)/3500):1
    if(t===1)first=false
    const move=(v,target,d)=>target?Math.min(1,v+d):Math.max(0,v-d)
    dim=move(dim,targets.size,delta/260)
    let moving=first||dim!==+!!targets.size
    sequence.forEach((id,i)=>{
      const focus=targets.has(id)
      levels[i]=move(levels[i],focus,delta/(i>=7?870:245))
      if(levels[i]!==+focus)moving=true
    })
    art.draw(page,t*duration,levels.map(v=>span(v,0,1)),span(dim,0,1),targets)
    if(still){
      still=false
      plate.append(canvas);plate.setAttribute('data-drawn','')
      try{localStorage.setItem(visit,'1')}catch{}
    }
    if(moving)wake()
    else last=null
  }
  function wake(){
    if(!frame&&art&&visible&&!dead&&!reduced.matches)frame=requestAnimationFrame(paint)
  }
  function finish(){
    if(!first)return
    first=false
    if(art&&!still&&visible)art.draw(page)
    wake()
  }
  function fallback(){
    cancelAnimationFrame(frame);frame=0
    canvas.remove();still=true;plate.removeAttribute('data-drawn')
  }
  function size(){
    page=layout(compact.matches?'phone':wide.matches?'wide':'desk')
    const d=Math.min(2,devicePixelRatio,4096/plate.clientHeight,4096/plate.clientWidth)
    const w=Math.round(plate.clientWidth*d),h=Math.round(plate.clientHeight*d)
    if(!w||!h)return
    if(canvas.width!==w||canvas.height!==h){
      canvas.width=w;canvas.height=h
    }
    wake()
  }
  function light(ids){
    if(dead)return
    finish()
    targets.clear()
    for(const id of ids||[])targets.add(id)
    links.forEach(el=>el.toggleAttribute('data-bright',targets.has(el.dataset.work)))
    places.forEach(el=>el.toggleAttribute('data-bright',targets.has(el.dataset.place)))
    wake()
  }
  let focus,hover,near
  const active=()=>light(hover||focus)
  for(const link of [...links,...section.querySelectorAll('[data-light]')]){
    const ids=(link.dataset.light||link.dataset.work).split(/\s+/)
    on(link,'pointerenter',e=>{if(e.pointerType!=='touch'){hover=ids;active()}})
    on(link,'pointerleave',()=>{hover=null;active()})
    on(link,'focus',()=>{focus=ids;active()})
    on(link,'blur',()=>{focus=null;active()})
  }
  on(section,'pointermove',e=>{
    if(hover||focus||e.pointerType==='touch')return
    const box=plate.getBoundingClientRect()
    const nearest=page.knots.find(k=>Math.hypot(e.clientX-box.left-k.x*box.width/page.W,e.clientY-box.top-k.y*box.height/page.H)<18)
    if(nearest&&!targets.has(nearest.id)){near=nearest.id;light([near])}
    else if(!nearest&&near){near=null;light(null)}
  })
  on(section,'pointerleave',()=>{if(near){near=null;active()}})
  for(const event of ['pointerdown','pointermove','keydown','wheel','scroll','touchstart'])on(window,event,finish)
  const observer=new ResizeObserver(size)
  observer.observe(plate)
  const bounds=new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting
    if(visible)wake()
    else{cancelAnimationFrame(frame);frame=0}
  })
  bounds.observe(plate)
  on(canvas,'webglcontextlost',()=>{art=null;fallback()})
  on(wide,'change',size);on(compact,'change',size)
  async function load(){
    if(reduced.matches){first=false;fallback();return}
    if(!art){
      const result=await engrave(canvas)
      if(dead){result?.dispose();return}
      art=result
    }
    size()
  }
  on(reduced,'change',()=>{load().catch(fallback)})
  size()
  const ready=load().catch(fallback)
  return {ready,light,dispose(){
    if(dead)return
    dead=true;abort.abort();bounds.disconnect();observer.disconnect()
    fallback();art?.dispose()
    for(const el of [...links,...places])el.removeAttribute('data-bright')
  }}
}
