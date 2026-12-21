import run from './exposures.mjs'
import {first,training,arrows} from './resources.mjs'
import {span,clamp,torn,recovered} from './recollection.mjs'
import {witness,register,alignment,truth,seam} from './states.mjs'

const {width:W,height:H}=run
const ink=[23,24,44],pin=[224,69,43]

// Cache the cuts, not the tone. A changed answer widens the same spiral.
function cuts(w,h,turns){
  const n=w*h,edge=new Float32Array(n),scale=new Float32Array(n),rim=new Float32Array(n)
  const index=new Uint16Array(n),mixX=new Float32Array(n),mixY=new Float32Array(n)
  for(let i=0;i<n;i++){
    const u=(i%w+.5)/w-.5,v=(Math.floor(i/w)+.5)/h-.5,x=u*W/H,r=Math.hypot(x,v)
    rim[i]=(1-span(Math.hypot(u,v),.347,.506))*(1-span(Math.max(Math.abs(u),Math.abs(v)),.45,.5))
    if(!rim[i])continue
    const t=r*turns-Math.atan2(v,x)/(2*Math.PI)+.019*Math.sin(216*x+Math.sin(v*84))*Math.sin(302*v+Math.sin(x*124))
    edge[i]=Math.abs(t-Math.round(t))
    scale[i]=h/turns*r/(Math.abs(x)+Math.abs(v)||1)
    const px=clamp(((u+.5)*W-.5)/(W-1))*(W-1),py=clamp(((v+.5)*H-.5)/(H-1))*(H-1)
    const a=Math.min(W-2,Math.floor(px)),b=Math.min(H-2,Math.floor(py))
    index[i]=a+b*W;mixX[i]=px-a;mixY[i]=py-b
  }
  const widths=Float32Array.from({length:1025},(_,i)=>.46*(1-i/1024)**.8)
  return (image,face,color)=>{
    const data=image.data
    for(let i=0;i<n;i++){
      if(!rim[i])continue
      const j=index[i],f=mixX[i],g=mixY[i]
      const p=(1-g)*((1-f)*face[j]+f*face[j+1])+g*((1-f)*face[j+W]+f*face[j+W+1])
      const width=widths[Math.round(p*(1024/255))],d=edge[i],k=scale[i]
      const coverage=clamp(.5+(width-d)*k)-clamp(.5-(width+d)*k)+clamp(.5+(width+d-1)*k)
      const l=i*4
      data[l]=color[0];data[l+1]=color[1];data[l+2]=color[2]
      data[l+3]=255*rim[i]*coverage
    }
    return image
  }
}

function paper(canvas){
  const copy=canvas.ownerDocument.createElement('canvas')
  copy.width=canvas.width;copy.height=canvas.height
  return copy
}

// Map stored coordinates to the stationary, upright view of the current face.
function overprint(ctx,plate,fit,w,h){
  const [a,b,c,d,u,v]=fit,[A,B,C,D,U,V]=truth
  const k=(1+A)*(1+D)-B*C
  ctx.save()
  ctx.translate(w/2,h/2)
  ctx.transform(((1+D)*(1+a)-B*c)/k,((1+A)*c-C*(1+a))/k,
                ((1+D)*b-B*(1+d))/k,((1+A)*(1+d)-C*b)/k,
                h*((1+D)*(u-U)-B*(v-V))/k,h*((1+A)*(v-V)-C*(u-U))/k)
  ctx.globalAlpha=alignment(fit)
  ctx.drawImage(plate,-w/2,-h/2)
  ctx.restore()
  // Vignette the displaced plate before it reaches the paper edge.
  ctx.save()
  ctx.globalCompositeOperation='destination-in'
  for(const [x,y] of [[w,0],[0,h]]){
    const fade=ctx.createLinearGradient(0,0,x,y)
    for(const [at,color] of [[0,'transparent'],[.13,'black'],[.87,'black'],[1,'transparent']])
      fade.addColorStop(at,color)
    ctx.fillStyle=fade
    ctx.fillRect(0,0,w,h)
  }
  ctx.restore()
}

export function press(canvas,slug,source,cssWidth){
  const {width:w,height:h}=canvas,ctx=canvas.getContext('2d')
  const turns=Math.min(94,Math.max(30,Math.round(cssWidth/3.8)))
  const draw=cuts(w,h,turns),image=ctx.createImageData(w,h)
  let red,black
  if(slug==='signed-drift'){
    red=paper(canvas);black=paper(canvas)
    red.getContext('2d').putImageData(draw(image,source.face,pin),0,0)
    black.getContext('2d').putImageData(draw(image,source.face,ink),0,0)
  }
  if(slug==='silent-memory'){
    red=paper(canvas)
    const g=red.getContext('2d'),pts=source.points
    g.fillStyle='#e0452b'
    for(let i=0;i<pts.length;i+=3){
      const u=(pts[i]+.5)/W,v=(pts[i+1]+.5)/H
      g.globalAlpha=1-span(Math.hypot(u-.5,v-.5),.36,.50)
      g.beginPath();g.arc(u*w,v*h,h/456,0,Math.PI*2);g.fill()
    }
  }
  return t=>{
    if(slug==='signed-drift'){
      ctx.clearRect(0,0,w,h)
      overprint(ctx,red,register(source.samples,t),w,h)
      ctx.drawImage(black,0,0)
    }else if(slug==='silent-memory'){
      const d=t*recovered,i=Math.floor(d),a=source.planes[torn+i],b=source.planes[torn+Math.ceil(d)]
      const face=Float32Array.from(a,(v,j)=>v+(b[j]-v)*(d-i))
      ctx.putImageData(draw(image,face,ink),0,0)
      ctx.globalAlpha=1-span(t,.05,.87)
      ctx.drawImage(red,0,0)
      ctx.globalAlpha=1
    }else{
      const face=slug==='majority'?witness(source.face,t):seam(source.face,.65+.35*t)
      ctx.putImageData(draw(image,face,ink),0,0)
    }
  }
}

export function mountPrint(element,slug){
  const original=element.querySelector('img')
  const canvas=document.createElement('canvas')
  canvas.setAttribute('role','img')
  canvas.setAttribute('aria-label',original.alt)
  const reduced=matchMedia('(prefers-reduced-motion: reduce)')
  let dead=false,visible=false,source,draw,frame=0,last=0,t=0,target=0,width=0
  function resize(){
    const css=element.clientWidth
    const w=Math.min(840,Math.round(css*Math.min(devicePixelRatio,2)))
    if(!source||!visible||!w||dead||width===css&&canvas.width===w)return
    width=css
    canvas.width=w;canvas.height=Math.round(w*H/W)
    draw=press(canvas,slug,source,css)
    draw(span(t,0,1))
    if(original.parentNode===element)original.replaceWith(canvas)
  }
  function tick(ms){
    frame=0
    if(!visible||dead||!draw)return
    const step=last?(ms-last)/1200:0
    last=ms
    t=reduced.matches?target:t<target?Math.min(target,t+step):Math.max(target,t-step)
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
      source=draw=null
    }
  }
}
