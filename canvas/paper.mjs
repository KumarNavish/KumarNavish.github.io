export const ink='#14182b',red='#e0452b',blue='#cdd3ea'
export const mix=(a,b,t)=>a+(b-a)*t
export const clamp=x=>Math.min(1,Math.max(0,x))
export const ease=(x,a=0,b=1)=>{const t=clamp((x-a)/(b-a));return t*t*(3-2*t)}
export const spring=t=>1-(1+7*t)*Math.exp(-7*t)+.041*Math.sin(t*Math.PI)*t

export function paper(small=false,sketch=false){
  const items=new Map()
  return {items,w:small?600:960,h:small?550:480,small,sketch,
    dot(id,x,y,r=10,c=ink,fill=1,opacity=1){items.set(id,{x,y,r,c,fill,opacity})},
    text(id,value,x,y,size=19,align='center',serif=false){
      if(!sketch)items.set(id,{value:String(value),x,y,size,align,serif,opacity:1})
    },
    stroke(id,x,y,X,Y,c=ink,arrow=false){items.set(id,{x,y,X,Y,c,arrow,opacity:1})}
  }
}
export function sizeCanvas(canvas){
  const d=Math.min(2,window.devicePixelRatio||1),w=canvas.clientWidth,h=canvas.clientHeight
  if(canvas.width!==Math.round(w*d)||canvas.height!==Math.round(h*d)){
    canvas.width=Math.round(w*d);canvas.height=Math.round(h*d)
  }
}
const rgb={'#14182b':[20,24,43],'#e0452b':[224,69,43],'#cdd3ea':[205,211,234]}
function colour(a,b,t){
  if(a===b||t<=0)return a
  if(t>=1)return b
  return 'rgb('+rgb[a].map((v,i)=>Math.round(mix(v,rgb[b][i],t))).join(',')+')'
}
export function paint(canvas,scene,before=null,progress=1,zoom=1){
  const ctx=canvas.getContext('2d'),w=canvas.clientWidth,h=canvas.clientHeight
  if(!w||!h)return
  const scale=Math.min(w/scene.w,h/scene.h)*zoom
  const ox=(w-scene.w*scale)/2,oy=(h-scene.h*scale)/2
  ctx.setTransform(1,0,0,1,0,0)
  ctx.clearRect(0,0,canvas.width,canvas.height)
  ctx.scale(canvas.width/w,canvas.height/h)
  ctx.translate(ox,oy);ctx.scale(scale,scale)
  ctx.textBaseline='middle';ctx.lineCap='round'
  const old=before?.items,items=scene.items,rect=canvas.getBoundingClientRect()
  const grid=(v,a)=>((Math.round((v*scale+a-12)/24)*24+12)-a)/scale
  const source=d=>({...d,x:grid(d.x,rect.left+ox),y:grid(d.y,rect.top+oy),r:1/scale,c:blue,fill:1,opacity:0})
  function text(d,a){
    if(!a||!d.value)return
    ctx.globalAlpha=a*d.opacity;ctx.fillStyle=ink
    ctx.font='400 '+d.size+'px '+(d.serif?'Fraunces,serif':'"DM Sans",sans-serif')
    ctx.textAlign=d.align;ctx.fillText(d.value,d.x,d.y)
  }
  let n=0
  function mark(id,a,b){
    if(!b&&!a)return
    const step=old?clamp((progress-(n++%11)*.013)/.87):1
    const t=ease(step)
    if(a?.value!=null||b?.value!=null){
      if(a&&b&&a.value===b.value)text({...b,x:mix(a.x,b.x,t),y:mix(a.y,b.y,t)},1)
      else{if(a)text(a,1-ease(t,0,.46));if(b)text(b,ease(t,.5,1))}
      return
    }
    const m=b||a
    if(m.X!=null){
      const k=!a?t:!b?1-t:1
      a??=m;b??=m
      const x=mix(a.x,b.x,t),y=mix(a.y,b.y,t),X=mix(x,mix(a.X,b.X,t),k),Y=mix(y,mix(a.Y,b.Y,t),k)
      ctx.globalAlpha=k;ctx.strokeStyle=m.c;ctx.lineWidth=2.1
      ctx.beginPath();ctx.moveTo(x,y);ctx.quadraticCurveTo((x+X)/2+1,(y+Y)/2-1,X,Y)
      if(m.arrow){
        const angle=Math.atan2(Y-y,X-x)
        for(const side of [-.5,.5]){ctx.moveTo(X,Y);ctx.lineTo(X-10*Math.cos(angle+side),Y-10*Math.sin(angle+side))}
      }
      ctx.stroke();return
    }
    a??=old?source(b):b;b??=source(a)
    const u=t+.02*Math.sin(t*Math.PI*2)*-t
    const x=mix(a.x,b.x,u),y=mix(a.y,b.y,u)
    const r=mix(a.r,b.r,u),f=mix(a.fill,b.fill,t)
    if(r<=0)return
    ctx.globalAlpha=mix(a.opacity,b.opacity,t)
    ctx.fillStyle=ctx.strokeStyle=colour(a.c,b.c,t)
    ctx.beginPath();ctx.ellipse(x,y,r,r*.987,(x+y)*.023,0,Math.PI*2)
    if(f>=.9999){ctx.fill();return}
    ctx.lineWidth=Math.min(r*.21,2.8)
    if(f>0){
      // A circular segment with area f times the area of a full dot.
      let l=0,h=Math.PI
      for(let k=0;k<14;k++){const q=(l+h)/2;if(q-Math.sin(2*q)/2<f*Math.PI)l=q;else h=q}
      ctx.save();ctx.clip()
      const top=y+r*Math.cos(l)
      ctx.fillRect(x-r,top,2*r,2*r);ctx.restore()
    }
    ctx.stroke()
  }
  if(old)for(const [id,a] of old)if(!items.has(id))mark(id,a,null)
  for(const [id,b] of items)mark(id,old?.get(id),b)
  ctx.globalAlpha=1
}
