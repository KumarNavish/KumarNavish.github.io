export * from './geometry.mjs'
import {defs} from './geometry.mjs'
let sequence=0
export const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x))
export const term=(key,html)=>`<span tabindex="-1" data-term="${key}">${html}</span>`
export const live=name=>`<span data-live="${name}"></span>`
export const toggle=label=>`<button type="button" role="switch" aria-checked="false"><i></i>${label}</button>`
export const rangeInput=(label,min,max,value,step=1)=>`<input aria-label="${label}" type="range" min="${min}" max="${max}" value="${value}" step="${step}">`
let sheet
function styles(){
  if(sheet)return sheet
  const url=new URL('./kit.css',import.meta.url).href
  const link=Array.from(document.styleSheets).find(s=>s.href===url)
  if(link)return Promise.resolve()
  sheet=new Promise((resolve,reject)=>{
    const css=document.createElement('link')
    css.rel='stylesheet';css.href=url
    css.onload=resolve;css.onerror=()=>reject(Error('Chapter styles unavailable'))
    document.head.append(css)
  })
  return sheet
}

// A chapter owns one viewport, one SVG and one interaction state.
// Offscreen changes invalidate the drawing without scheduling a frame.
export function stage(host,{slug,description,height=418,controls,formula,exact,after=''}){
  const ready=styles(),id='sk-'+(++sequence)
  const root=document.createElement('div')
  root.className='sk sk-'+slug
  root.innerHTML=`<svg class="sk-desk" viewBox="0 0 730 ${height}" role="img" aria-label="${description}"><g></g></svg>
    <div class="sk-tools">${controls}</div>
    <p class="sk-line" aria-live="polite" aria-atomic="true"></p>
    <div class="sk-formula">${formula}</div>
    ${after?'<p class="sk-after">'+after+'</p>':''}
    <div class="sk-foot"><details><summary>The exact statement</summary>${exact.map(p=>'<p>'+p+'</p>').join('')}</details><span>Constructed example, computed live.</span></div>`
  host.append(root)
  const one=q=>root.querySelector(q),all=q=>Array.from(root.querySelectorAll(q))
  const svg=one('svg'),layer=svg.firstElementChild
  const events=new AbortController(),reduce=matchMedia('(prefers-reduced-motion: reduce)')
  const on=(el,name,fn)=>el.addEventListener(name,fn,{signal:events.signal})
  const text=(el,value)=>{if(el.textContent!==value)el.textContent=value}
  const write=(name,value)=>text(one('[data-live="'+name+'"]'),value)
  const say=value=>text(one('.sk-line'),value)
  function focus(key){
    for(const el of all('[data-part]')){
      el.classList.toggle('sk-faint',!!key&&!el.dataset.part.split(' ').includes(key))
    }
  }
  for(const el of all('[data-term]')){
    for(const name of ['focus','pointerenter'])on(el,name,()=>focus(el.dataset.term))
    for(const name of ['blur','pointerleave'])on(el,name,()=>focus(null))
    on(el,'click',()=>el.focus({preventScroll:true}))
  }
  let visible=false,dirty=true,dead=false,paint,frame=0,finish
  function render(){
    if(!dirty||!visible||!paint||dead)return
    if(!svg.querySelector('defs'))svg.insertAdjacentHTML('afterbegin',defs(id))
    dirty=false
    layer.innerHTML=paint()
    const active=one('[data-term]:focus,[data-term]:hover')
    if(active)focus(active.dataset.term)
  }
  function redraw(){dirty=true;render()}
  function stop(){cancelAnimationFrame(frame);frame=0;finish=null}
  function settle(){const end=finish;stop();end?.(1)}
  function transition(ms,apply){
    stop()
    if(!visible||reduce.matches)return apply(1)
    finish=apply
    const start=performance.now()
    function tick(now){
      if(!visible||dead)return
      const t=clamp((now-start)/ms)
      apply(t*t*(3-2*t))
      if(t<1)frame=requestAnimationFrame(tick)
      else stop()
    }
    frame=requestAnimationFrame(tick)
  }
  let intersecting=false
  function visibility(){
    visible=intersecting&&!document.hidden
    if(!visible)settle()
    else render()
  }
  function check(){
    const r=root.getBoundingClientRect()
    intersecting=r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth
    visibility()
  }
  const observer=new IntersectionObserver(entries=>{
    intersecting=entries.at(-1).isIntersecting
    visibility()
  })
  observer.observe(root)
  on(document,'visibilitychange',visibility)
  on(reduce,'change',()=>{if(reduce.matches)settle()})
  function drag(begin,move){
    const point=e=>new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse())
    let pointer=null,anchor
    on(svg,'pointerdown',e=>{
      if(e.button!==0||pointer!==null)return
      const p=point(e)
      anchor=begin(p.x,p.y)
      if(anchor==null)return
      stop();pointer=e.pointerId;svg.setPointerCapture(pointer)
      svg.classList.add('sk-hold')
      move(p.x,p.y,anchor)
    })
    on(svg,'pointermove',e=>{
      if(pointer!==e.pointerId)return
      const p=point(e);move(p.x,p.y,anchor)
    })
    on(svg,'lostpointercapture',()=>{pointer=null;svg.classList.remove('sk-hold')})
  }
  function connect(input,change){
    on(input,'input',()=>{stop();change(+input.value)})
    return (value,label)=>{
      input.value=value
      input.setAttribute('aria-valuetext',label)
      input.style.setProperty('--at',100*(value-input.min)/(input.max-input.min)+'%')
    }
  }
  function start(draw){
    paint=draw
    if(one('.sk-after'))one('.sk-after').hidden=!!one('[role=switch]')
    check()
    return {ready,dispose(){
      dead=true;stop();observer.disconnect();events.abort();root.remove()
    }}
  }
  return {start,root,svg,one,all,id,connect,drag,redraw,on,write,say,transition}
}
