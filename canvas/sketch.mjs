import {stories} from './catalog.mjs'
import {paint,paper,sizeCanvas,ease} from './paper.mjs'

export const snapshots=new WeakMap()
export function sketchFrame(slug,t){
  const scene=paper(false,true),s=stories[slug]
  const u=ease(t,.05,.45)-ease(t,.55,.95)
  if(s.sketch)s.sketch(scene,u,t)
  else if(slug==='majority')s.draw(scene,6,1,5*u)
  else s.draw(scene,6,1,1-.5*u)
  return scene
}
export function mountSketch(element,slug){
  if(!stories[slug])throw new RangeError('Unknown sketch')
  const canvas=document.createElement('canvas')
  canvas.setAttribute('aria-hidden','true')
  const motion=matchMedia('(prefers-reduced-motion: reduce)')
  const abort=new AbortController()
  const on=(node,id,fn)=>node.addEventListener(id,fn,{signal:abort.signal})
  let visible=false,frame=0,time=0,last=0,lean=0,hover=false,dead=false
  function draw(){
    const scene=sketchFrame(slug,motion.matches?.5:time/7800)
    snapshots.set(element,scene)
    paint(canvas,scene,null,1,1+lean*.044)
    element.setAttribute('data-painted','')
  }
  function tick(ms){
    frame=0
    const delta=last?Math.min(90,ms-last):0
    last=ms;time=(time+delta)%7800
    lean+=(+hover-lean)*(1-Math.exp(-delta/140))
    draw();wake()
  }
  function wake(){
    if(dead||!visible||document.hidden||document.querySelector('.dc-stage[open]')){
      last=0;cancelAnimationFrame(frame);frame=0;return
    }
    if(motion.matches){cancelAnimationFrame(frame);frame=last=lean=0;draw()}
    else if(!frame)frame=requestAnimationFrame(tick)
  }
  const sizes=new ResizeObserver(()=>{sizeCanvas(canvas);wake()})
  const bounds=new IntersectionObserver(([e])=>{visible=e.isIntersecting;wake()})
  element.append(canvas);sizeCanvas(canvas);sizes.observe(element);bounds.observe(element)
  on(element,'pointerenter',()=>{hover=true});on(element,'pointerleave',()=>{hover=false})
  on(document,'visibilitychange',wake);on(document,'canvas-story',wake);on(motion,'change',wake)
  return {dispose(){
    dead=true;wake();abort.abort();bounds.disconnect();sizes.disconnect()
    snapshots.delete(element);canvas.remove();element.removeAttribute('data-painted')
  }}
}
