export * from './geometry.mjs'
import {defs} from './geometry.mjs'
let seq=0
export function stage(host,markup){
  const id='sk'+(++seq)
  const root=document.createElement('article')
  root.className='sk';root.innerHTML=markup;host.append(root)
  const one=q=>root.querySelector(q),all=q=>Array.from(root.querySelectorAll(q))
  const controller=new AbortController()
  const on=(el,t,fn)=>el.addEventListener(t,fn,{signal:controller.signal})
  const reduce=matchMedia('(prefers-reduced-motion: reduce)')
  function focus(key,source){
    const scope=source.closest('[data-figure]')||root
    for(const g of scope.querySelectorAll('[data-part]')){
      const names=g.dataset.part.split(' ')
      g.classList.toggle('sk-lit',!!key&&names.includes(key))
      g.classList.toggle('sk-faint',!!key&&!names.includes(key))
    }
  }
  // Keep the exact object within sight while the reader is down in the
  // derivation. Reuse the current vector geometry and paint definitions.
  const inset=document.createElement('aside')
  inset.className='sk-detail'
  inset.setAttribute('aria-hidden','true')
  inset.hidden=true
  root.append(inset)
  function answer(t){
    const scope=t.closest('[data-figure]')||root
    const plot=scope.querySelector('.sk-plot:has(.sk-lit)')
    inset.hidden=true
    if(!plot)return
    const box=plot.getBoundingClientRect()
    if(box.top>=0&&box.bottom<=innerHeight)return
    const caption=document.createElement('div')
    caption.textContent=t.getAttribute('aria-label')
    const echo=document.createElementNS('http://www.w3.org/2000/svg','svg')
    echo.setAttribute('viewBox',plot.getAttribute('viewBox'))
    echo.setAttribute('class','sk-plot')
    echo.innerHTML=plot.querySelector('.sk-layer').innerHTML
    inset.replaceChildren(caption,echo)
    const anchor=t.getBoundingClientRect()
    inset.hidden=false
    inset.style.left=Math.max(8,Math.min(innerWidth-inset.offsetWidth-8,anchor.left))+'px'
    inset.style.top=(anchor.top>innerHeight/2?anchor.top-inset.offsetHeight-14:anchor.bottom+14)+'px'
  }
  function link(event){
    const t=event.target.closest('[data-term]')
    if(t){focus(t.dataset.term,t);answer(t)}
  }
  function clear(event){
    const t=event.target.closest('[data-term]')
    if(t&&!t.contains(event.relatedTarget)){focus(null,t);inset.hidden=true}
  }
  on(root,'pointerover',link);on(root,'focusin',link);on(root,'pointerout',clear);on(root,'focusout',clear)
  on(root,'click',e=>{const t=e.target.closest('[data-term]');if(t){t.focus();link(e)}})
  function dismiss(){
    if(root.querySelector('.sk-lit')){inset.hidden=true;focus(null,root)}
  }
  on(window,'resize',dismiss)
  on(window,'scroll',()=>{if(!inset.hidden)dismiss()})
  on(root,'keydown',e=>{if(e.key==='Escape')dismiss()})
  function surface(selector,w,h){
    const svg=one(selector),uid=id+'-'+svg.dataset.surface
    svg.setAttribute('viewBox','0 0 '+w+' '+h)
    svg.innerHTML=defs(uid)+'<g class="sk-layer"></g>'
    const layer=svg.querySelector('.sk-layer')
    // Static relief is expensive to rebuild as the pointer moves.
    let moving=layer
    return {id:uid,svg,background(html){
      layer.innerHTML=html+'<g></g>'
      moving=layer.lastElementChild
    },set(html){
      moving.innerHTML=html
      const t=document.activeElement?.closest('[data-term]')
      if(t&&root.contains(t))focus(t.dataset.term,t)
    },point(e){
      const world=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse())
      return [world.x,world.y]
    }}
  }
  function drag(obj,down,move){
    const el=obj.svg
    let pointer=null
    on(el,'pointerdown',e=>{
      if(e.button!==0||!down(...obj.point(e),e))return
      pointer=e.pointerId;el.setPointerCapture(pointer);el.classList.add('sk-grabbing')
      move(...obj.point(e),e)
    })
    on(el,'pointermove',e=>{if(pointer===e.pointerId)move(...obj.point(e),e)})
    on(el,'lostpointercapture',()=>{pointer=null;el.classList.remove('sk-grabbing')})
  }
  // Still frames come from the identical renderer. There is no autoplay,
  // momentum or interpolation when the reader requests reduced motion.
  let raf=0
  function transition(duration,draw){
    cancelAnimationFrame(raf)
    if(reduce.matches)return draw(1)
    const start=performance.now()
    const tick=t=>{
      const u=reduce.matches?1:Math.min(1,Math.max(0,(t-start)/duration))
      draw(u*u*(3-2*u))
      if(u<1)raf=requestAnimationFrame(tick)
    }
    raf=requestAnimationFrame(tick)
  }
  function setRange(input,value,formatted){
    input.value=value
    input.style.setProperty('--sk-position',100*(value-input.min)/(input.max-input.min)+'%')
    input.setAttribute('aria-valuetext',formatted)
    input.closest('label').querySelector('output').textContent=formatted
  }
  return {id,one,all,on,surface,drag,transition,root,setRange,
    stop(){cancelAnimationFrame(raf)},
    dispose(){cancelAnimationFrame(raf);controller.abort();root.remove()}}
}
export const plot=(name,label,extra='')=>`<svg class="sk-plot" data-surface="${name}" role="img" aria-label="${label}" ${extra}></svg>`
export const term=(key,content,description)=>`<mrow data-term="${key}" tabindex="0" aria-label="${description}">${content}</mrow>`
export const math=(content,alt='')=>`<math xmlns="http://www.w3.org/1998/Math/MathML" ${alt?'aria-label="'+alt+'"':''}>${content}</math>`
export const equation=(content,alt)=>`<div class="sk-equation">${math(content,alt)}</div>`
export const i=s=>'<mi>'+s+'</mi>',n=s=>'<mn>'+s+'</mn>',op=s=>'<mo>'+s+'</mo>',row=s=>'<mrow>'+s+'</mrow>'
export const sub=(a,b)=>'<msub>'+a+'<mtext>'+b+'</mtext></msub>'
export const pow=(a,b)=>'<msup>'+row(a)+row(b)+'</msup>'
export const frac=(a,b)=>'<mfrac>'+row(a)+row(b)+'</mfrac>'
export const sqrt=x=>'<msqrt>'+x+'</msqrt>'
export const sq=x=>pow(x,n(2))
export const input=(key,title,attrs)=>`<label class="sk-range"><span>${title}</span><input data-input="${key}" type="range" ${attrs}><output data-value="${key}"></output></label>`
