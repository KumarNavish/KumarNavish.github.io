import {hatch} from './camera.mjs'
export function stills(canvas,palette){
  const ctx=canvas.getContext('2d')
  function draw(f,l){
    const {w,h,project,phone,paper,s}=l,r=canvas.width/w
    ctx.setTransform(r,0,0,r,0,0)
    ctx.fillStyle=palette.stock;ctx.fillRect(0,0,w,h)
    function line(points,color,width){
      ctx.strokeStyle=color;ctx.lineWidth=width;ctx.beginPath()
      for(const p of points){const q=project(p);ctx.lineTo(q.x,q.y)}
      ctx.stroke()
    }
    if(paper){
      for(let i=-20;i<=40;i++){
        line([{x:-500,y:119+i*30},{x:1500,y:119+i*30}],'#5341761c',1)
        line([{x:i*30,y:-500},{x:i*30,y:900}],'#53417615',1)
      }
      line(f.trace,'#686080',1.4)
      for(let pair of hatch(f))line(pair,'#54436b77',.8)
    }
    ctx.lineJoin='round';ctx.lineCap='round'
    ctx.shadowColor='#77360855';ctx.shadowBlur=paper?0:4*r;ctx.shadowOffsetY=paper?0:3*r
    line(f.pts,palette.ink,l.radius*2*s)
    for(const {p,red} of f.pins){
      const q=project(p)
      ctx.fillStyle=red>=0?palette.pin:'#746152'
      ctx.beginPath();ctx.arc(q.x,q.y,(red>=0?6.35:2.6)*s*(phone?1.13:1),0,7);ctx.fill()
    }
    ctx.shadowColor='transparent'
  }
  return {draw,ready:Promise.resolve(),dispose(){}}
}
