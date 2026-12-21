import run from './exposures.mjs'
import {first,training,arrows} from './resources.mjs'
import {span,torn,recovered} from './recollection.mjs'
import {witness,seam,cool} from './states.mjs'
import {neighbourhood,warp} from './register.mjs'
import {surface,pins} from './spiral.mjs'

const {width:W,height:H}=run

// The same four exposures as the films, cut a little coarser for small type.
export function press(canvas,slug,source,cssWidth,renderer=surface(canvas)){
  const turns=Math.min(run.spacing,Math.max(30,Math.round(cssWidth/3.8)))
  const {face,planes,points}=source
  const ctx=canvas.getContext('2d')
  const table=slug==='signed-drift'&&neighbourhood(source.samples)
  let marks
  if(slug==='silent-memory'){
    marks=canvas.ownerDocument.createElement('canvas')
    marks.width=canvas.width;marks.height=canvas.height
    pins(marks,points,'#e0452b')
  }
  return t=>{
    if(slug==='silent-memory'){
      const d=t*recovered,i=Math.floor(d)
      renderer.draw(planes[torn+i],planes[torn+Math.ceil(d)],d-i,1,null,turns)
      ctx.globalAlpha=1-span(t,.05,.87)
      ctx.drawImage(marks,0,0)
      ctx.globalAlpha=1
    }else if(table){
      renderer.draw(face,face,0,1,warp(table(t),1,1,1),turns)
    }else{
      const plane=slug==='majority'?witness(face,.56+.44*t):seam(face,cool+(1-cool)*t)
      renderer.draw(plane,plane,0,1,null,turns)
    }
  }
}

export function mountPrint(element,slug){
  const original=element.querySelector('img')
  const canvas=document.createElement('canvas')
  canvas.setAttribute('role','img')
  canvas.setAttribute('aria-label',original.alt)
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let renderer,dead=false,visible=false,source,draw,frame=0,last=0,t=0,target=0,width=0
  function lost(){
    renderer.dispose()
    renderer=surface(canvas)
    width=0
    resume()
  }
  function resize(){
    const css=(canvas.parentNode?canvas:original).clientWidth
    const w=Math.min(840,Math.round(css*Math.min(devicePixelRatio,2)))
    if(!source||!visible||!w||dead||width===css&&canvas.width===w)return
    width=css
    canvas.width=w;canvas.height=Math.round(w*H/W)
    renderer??=surface(canvas,lost)
    draw=press(canvas,slug,source,css,renderer)
    draw(span(t,0,1))
    if(original.parentNode===element)original.replaceWith(canvas)
  }
  function tick(ms){
    frame=0
    if(!visible||dead||!draw)return
    const step=last?(ms-last)/1200:0
    last=ms
    t=reduced.matches||!renderer.live?target:t<target?Math.min(target,t+step):Math.max(target,t-step)
    draw(span(t,0,1))
    if(t!==target)frame=requestAnimationFrame(tick)
    else last=0
  }
  function resume(){
    resize()
    if(draw&&visible&&t!==target&&!frame)frame=requestAnimationFrame(tick)
  }
  const observer=new IntersectionObserver(([entry])=>{
    visible=entry.isIntersecting
    if(!visible){cancelAnimationFrame(frame);frame=last=0;return}
    resume()
  })
  observer.observe(element)
  const sizes=new ResizeObserver(resize)
  sizes.observe(element)
  const ready=slug==='silent-memory'?training():
    Promise.all([first(),slug==='signed-drift'?arrows():null]).then(([face,samples])=>({face,samples}))
  ready.then(data=>{if(!dead){source=data;resume()}}).catch(()=>{/* Keep the static print. */})
  return {
    resolve(on){if(dead)return;target=+!!on;resume()},
    dispose(){
      dead=true;observer.disconnect();sizes.disconnect();cancelAnimationFrame(frame)
      if(canvas.parentNode===element)canvas.replaceWith(original)
      renderer?.dispose()
      source=draw=null
    }
  }
}
