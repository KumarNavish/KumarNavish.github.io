import {burin,plate,sequence} from './burin.mjs'
import {cubic,duration,connect} from './line-layout.mjs'
import {clamp,span} from './recollection.mjs'

function thread(gl){
  const p=gl.createProgram()
  for(const [kind,source] of [[gl.VERTEX_SHADER,`in vec4 point;
    out float light;
    void main(){light=point.z;gl_Position=vec4(point.xy,0,1);}`],
    [gl.FRAGMENT_SHADER,`precision highp float;in float light;uniform float fade;out vec4 colour;
    void main(){colour=vec4(mix(vec3(23,24,44),vec3(246,238,220),light)/255.,1.)*fade;}`]]){
    const shader=gl.createShader(kind)
    gl.shaderSource(shader,'#version 300 es\n'+source)
    gl.compileShader(shader);gl.attachShader(p,shader);gl.deleteShader(shader)
  }
  gl.bindAttribLocation(p,0,'point');gl.linkProgram(p)
  const buffer=gl.createBuffer(),fade=gl.getUniformLocation(p,'fade')
  const mesh=new Float32Array((sequence.length+3)*80*6*4)
  return (page,time,quiet,targets)=>{
    const {W,H,phone,paths,knots}=page
    let count=0
    function strip(n,fn,r,shade){
      let a=fn(0)
      for(let k=1;k<=n;k++){
        const b=fn(k/n),l=Math.hypot(b[0]-a[0],b[1]-a[1])||1
        const u=(b[1]-a[1])*r/l,v=(a[0]-b[0])*r/l
        const tone=shade(k/n)
        function emit(p,s){
          mesh[count++]=(p[0]+s*u)*2/W-1
          mesh[count++]=1-(p[1]+s*v)*2/H
          mesh[count++]=tone
          mesh[count++]=1
        }
        emit(a,1);emit(b,1);emit(b,-1)
        emit(a,1);emit(b,-1);emit(a,-1)
        a=b
      }
    }
    paths.forEach((curve,i)=>{
      const n=clamp(time-2*i)
      if(!n)return
      const shade=t=>i<5?0:i>5?1:phone?span(n*t,.42,.59):span(n*t,.18,.52)
      strip(80,t=>cubic(curve,t*n),phone?.68:.8,shade)
    })
    knots.forEach(({id,i,t})=>{
      if(time<2*i+t)return
      const [x,y]=cubic(paths[i],t)
      const r=targets?.has(id)?5.25:3.3
      strip(32,s=>[x+r*Math.cos(s*2*Math.PI),y+r*Math.sin(s*2*Math.PI)],1.45,()=>0)
    })
    gl.useProgram(p);gl.uniform1f(fade,quiet)
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
    gl.bufferData(gl.ARRAY_BUFFER,mesh.subarray(0,count),gl.DYNAMIC_DRAW)
    gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0)
    gl.drawArrays(gl.TRIANGLES,0,count/4);gl.disableVertexAttribArray(0)
  }
}
export async function engrave(canvas){
  const art=await Promise.all(sequence.map(plate))
  const tool=burin(canvas)
  if(!tool)return null
  const gl=tool.gl,link=thread(gl)
  let lastPage,lastTime,lastDim,lastLevels=[]
  const states=art.map(fn=>({data:fn(0),t:0}))
  return {
    draw(page,time=duration,levels=[],dim=0,targets){
      const base=page
      // The drawing buffer retains its last impression. During the initial
      // trace and the long part of a focus transition, clear only the region
      // spanned by the moving coil and its two joining arcs.
      let clip
      if(lastPage===page&&dim===lastDim){
        const boxes=[]
        for(let i=0;i<page.coils.length;i++){
          const a=2*i
          if((time>lastTime&&a<=time&&a+3>=lastTime)||levels[i]!==lastLevels[i]){
            const c=page.coils[i],m=c.r*1.1+4
            boxes.push([c.x-m,c.y-m],[c.x+m,c.y+m],...page.paths[i],...page.paths[i+1])
            for(const other of [page.coils[i-1],page.coils[i+1]]){
              if(other)boxes.push([other.x-other.r,other.y-other.r],[other.x+other.r,other.y+other.r])
            }
          }
        }
        if(boxes.length){
          const x=boxes.map(b=>b[0]),y=boxes.map(b=>b[1])
          const sx=canvas.width/page.W,sy=canvas.height/page.H
          const l=Math.min(...x)-12,r=Math.max(...x)+12,t=Math.min(...y)-12,b=Math.max(...y)+12
          gl.enable(gl.SCISSOR_TEST)
          gl.scissor(Math.floor(l*sx),Math.floor(canvas.height-b*sy),Math.ceil((r-l)*sx)+2,Math.ceil((b-t)*sy)+2)
          clip=c=>c.x+c.r<l||c.x-c.r>r||c.y+c.r<t||c.y-c.r>b
        }
      }
      lastPage=base;lastTime=time;lastDim=dim;lastLevels=levels
      // Recompute the two tangent points on every changing rim. Moving
      // the picture alone would break both joins as soon as it grew.
      if(levels.some(Boolean)){
        const coils=page.coils.map((c,i)=>({...c,r:c.r*(1+.075*levels[i])}))
        page={...page,coils,paths:connect(coils,page.paths[0][0],page.paths.at(-1)[3],page.phone)}
      }
      const {W,H,coils}=page
      tool.begin(W,H)
      link(page,time,1-.42*dim,targets)
      coils.forEach((c,i)=>{
        const t=levels[i]||0,s=states[i],reveal=clamp(time-2*i-1)
        if(!reveal||clip?.(c))return
        if(s.t!==t){s.data=art[i](t);s.t=t}
        tool.draw(c.id,s.data,{...c,reveal,alpha:1-.45*dim*(1-t),pitch:2.7})
      })
      if(clip)gl.disable(gl.SCISSOR_TEST)
    },dispose:tool.dispose
  }
}
