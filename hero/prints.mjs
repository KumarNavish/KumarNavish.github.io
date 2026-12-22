import {burin,plate,portraits,sequence} from './burin.mjs'
import {span} from './recollection.mjs'
import {surface} from './spiral.mjs'

// Leave the fallback in charge until a reader actually approaches a print.
// The daytime ports stay fixed even as the portrait inside the line changes.
export function mountPrint(element,slug,{day=false}={}){
  if(!sequence.includes(slug))throw new RangeError('Unknown print')
  const img=element.querySelector('img'),original=img.getAttribute('src')
  const path=suffix=>new URL('figures/print-'+slug+suffix+'.webp',import.meta.url).href
  const src=path(day?'-day':''),wasDay=element.classList.contains('ns-day')
  if(img.src!==src)img.src=src
  element.classList.toggle('ns-day',day)
  if(day&&slug==='spectral-bounds')element.classList.add('ns-turn')
  const canvas=document.createElement('canvas')
  canvas.setAttribute('role','img')
  canvas.setAttribute('aria-label',img.alt)
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  const face=portraits.includes(slug)
  let renderer,dead=false,visible=false,art,pending=false,frame=0,last=0,t=0,target=0,flat=false
  function fallback(){
    flat=true
    if(!day&&face)img.src=target?path('-resolved'):src
    if(canvas.parentNode)canvas.replaceWith(img)
    renderer?.dispose()
    renderer=null
  }
  function tick(ms){
    frame=0
    if(dead||!visible)return
    if(flat||reduced.matches){fallback();return}
    if(!art){
      if(!pending&&target){
        pending=true
        plate(slug).then(fn=>{if(!dead){art=fn;wake()}}).catch(()=>{if(!dead)fallback()})
      }
      return
    }
    const step=last?(ms-last)/950:0
    t=target?Math.min(1,t+step):Math.max(0,t-step)
    last=ms
    if(!t&&!target){
      last=0
      if(canvas.parentNode)canvas.replaceWith(img)
      return
    }
    renderer??=surface(canvas,fallback)
    if(!renderer.live){fallback();return}
    const w=Math.min(700,Math.max(1,Math.round((canvas.parentNode?canvas:img).clientWidth*devicePixelRatio)))
    if(canvas.width!==w||canvas.height!==w)canvas.width=canvas.height=w
    renderer.print(burin,slug,art(span(t,0,1)),day)
    if(img.parentNode)img.replaceWith(canvas)
    if(t!==target)wake()
    else last=0
  }
  function wake(){
    if(dead||!visible||frame||!face)return
    if(target||t||canvas.parentNode||flat)frame=requestAnimationFrame(tick)
  }
  const bounds=new IntersectionObserver(([e])=>{
    visible=e.isIntersecting
    if(visible)wake()
    else{cancelAnimationFrame(frame);last=frame=0}
  })
  bounds.observe(element)
  const sizes=new ResizeObserver(wake)
  sizes.observe(element)
  reduced.addEventListener('change',wake)
  return {resolve(on){
    if(dead)return
    target=+!!on
    element.toggleAttribute('data-resolved',!!on)
    wake()
  },dispose(){
    if(dead)return
    dead=true
    bounds.disconnect();sizes.disconnect();cancelAnimationFrame(frame)
    reduced.removeEventListener('change',wake)
    renderer?.dispose()
    if(canvas.parentNode)canvas.replaceWith(img)
    if(img.getAttribute('src')!==original)img.setAttribute('src',original)
    element.classList.toggle('ns-day',wasDay)
    if(day&&slug==='spectral-bounds')element.classList.remove('ns-turn')
    element.removeAttribute('data-resolved')
  }}
}
