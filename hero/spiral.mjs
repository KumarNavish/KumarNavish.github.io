import run from './exposures.mjs'
import {clamp,span} from './recollection.mjs'

const {width:W,height:H,spacing:turns}=run
const vert=`#version 300 es
out vec2 uv;
void main(){
  vec2 a=vec2(gl_VertexID&1,gl_VertexID>>1);
  uv=vec2(a.x,1.-a.y);
  gl_Position=vec4(a*2.-1.,0.,1.);
}`
const frag=`#version 300 es
precision highp float;
in vec2 uv;
uniform sampler2D firstAnswer,secondAnswer;
uniform float fraction,trace;
out vec4 ink;
void main(){
  vec2 q=uv-.5;
  vec2 p=q*vec2(${W}./${H}.,1.);
  float r=length(p);
  float theta=atan(p.y,p.x);
  float a=texture(firstAnswer,uv).r;
  float b=texture(secondAnswer,uv).r;
  float answer=mix(a,b,fraction);
  float turn=r*${turns}.-theta/6.28318530718;
  // A slight wandering of the burin, shared by both edges of the line.
  turn+=.019*sin(216.*p.x+sin(p.y*84.)) * sin(302.*p.y+sin(p.x*124.));
  float d=abs(fract(turn+.5)-.5);
  float hw=.46*pow(answer,.8);
  // Integrate both edges, including the gap on the next turn at phone scale.
  float aa=max(.001,fwidth(r)*${turns}.);
  float stroke=clamp(.5+(hw-d)/aa,0.,1.)-clamp(.5+(-hw-d)/aa,0.,1.);
  stroke+=clamp(.5+(hw+d-1.)/aa,0.,1.);
  float rim=1.-smoothstep(.346,.51,length(q));
  rim*=1.-smoothstep(.44,.5,max(abs(q.x),abs(q.y)));
  float winding=floor(turn+.5)+theta/6.28318530718;
  float head=1.-smoothstep(trace*.52*${turns}.-.13,trace*.52*${turns}.,winding);
  float alpha=stroke*rim*head;
  ink=vec4(vec3(246.,238.,220.)/255.,1.)*alpha;
}`

// Allocate just two single-channel textures. Interpolation precedes the
// width law. There is never a pair of composited portraits.
function engrave(canvas){
  const gl=canvas.getContext('webgl2',{alpha:true,depth:false,antialias:false,preserveDrawingBuffer:true})
  if(!gl)return
  const program=gl.createProgram()
  for(const [type,source] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]]){
    const shader=gl.createShader(type)
    gl.shaderSource(shader,source)
    gl.compileShader(shader)
    gl.attachShader(program,shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)){
    gl.deleteProgram(program)
    return
  }
  gl.useProgram(program)
  gl.pixelStorei(gl.UNPACK_ALIGNMENT,1)
  const location=name=>gl.getUniformLocation(program,name)
  const fraction=location('fraction'),trace=location('trace')
  const textures=['firstAnswer','secondAnswer'].map((name,i)=>{
    const texture=gl.createTexture()
    gl.activeTexture(gl.TEXTURE0+i)
    gl.bindTexture(gl.TEXTURE_2D,texture)
    gl.texStorage2D(gl.TEXTURE_2D,1,gl.R8,W,H)
    for(const key of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])
      gl.texParameteri(gl.TEXTURE_2D,key,gl.LINEAR)
    for(const key of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])
      gl.texParameteri(gl.TEXTURE_2D,key,gl.CLAMP_TO_EDGE)
    gl.uniform1i(location(name),i)
    return texture
  })
  const loaded=[]
  return {
    draw(a,b,f,progress){
      for(const [i,data] of [[0,a],[1,b]]){
        if(data===loaded[i])continue
        loaded[i]=data
        gl.activeTexture(gl.TEXTURE0+i)
        gl.texSubImage2D(gl.TEXTURE_2D,0,0,0,W,H,gl.RED,gl.UNSIGNED_BYTE,data)
      }
      gl.viewport(0,0,canvas.width,canvas.height)
      gl.uniform1f(fraction,f)
      gl.uniform1f(trace,progress)
      gl.drawArrays(gl.TRIANGLE_STRIP,0,4)
    },
    dispose(){
      textures.forEach(t=>gl.deleteTexture(t))
      gl.deleteProgram(program)
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    }
  }
}

// The same stills without a graphics context. Sample the answers bilinearly
// into a still image only when a beat, a slider stop or the size changes.
function still(canvas){
  const ctx=canvas.getContext('2d')
  return {dispose(){},draw(a){
    const {width:w,height:h}=canvas,image=ctx.createImageData(w,h),data=image.data
    for(let y=0;y<h;y++){
      const v=(y+.5)/h-.5,py=clamp(((v+.5)*H-.5)/(H-1))*(H-1)
      const j=Math.min(H-2,Math.floor(py)),dy=py-j
      for(let x=0;x<w;x++){
        const u=(x+.5)/w-.5,ux=u*W/H,r=Math.sqrt(ux*ux+v*v)
        const rim=(1-span(Math.sqrt(u*u+v*v),.346,.51))*(1-span(Math.max(Math.abs(u),Math.abs(v)),.44,.5))
        if(!rim)continue
        const px=clamp(((u+.5)*W-.5)/(W-1))*(W-1)
        const i=Math.min(W-2,Math.floor(px)),dx=px-i,k=j*W+i
        const p=((1-dx)*a[k]+dx*a[k+1])*(1-dy)+((1-dx)*a[k+W]+dx*a[k+1+W])*dy
        const turn=r*turns-Math.atan2(v,ux)/(2*Math.PI)+.019*Math.sin(216*ux+Math.sin(v*84))*Math.sin(302*v+Math.sin(ux*124))
        const d=Math.abs(turn-Math.round(turn)),hw=.46*(p/255)**.8
        const aa=Math.max(.001,turns/h*(Math.abs(ux)+Math.abs(v))/(r||1))
        const alpha=clamp(.5+(hw-d)/aa)-clamp(.5+(-hw-d)/aa)+clamp(.5+(hw+d-1)/aa)
        const l=4*(y*w+x)
        data[l]=246;data[l+1]=238;data[l+2]=220;data[l+3]=255*rim*alpha
      }
    }
    ctx.putImageData(image,0,0)
  }}
}

export function portrait(field,pin,onLoss){
  let canvas=field.firstElementChild
  const marks=field.lastElementChild
  let renderer=onLoss&&engrave(canvas),flat=!renderer,last='',lastPins=null
  if(!renderer){
    const copy=document.createElement('canvas')
    canvas.replaceWith(copy)
    canvas=copy
    renderer=still(canvas)
  }
  const lost=()=>onLoss?.()
  canvas.addEventListener('webglcontextlost',lost)
  function pins(points){
    const w=marks.width,h=marks.height,g=marks.getContext('2d')
    g.clearRect(0,0,w,h)
    g.fillStyle=pin
    const radius=h/434
    for(let i=0;i<points.length;i+=3){
      const u=(points[i]+.5)/W,v=(points[i+1]+.5)/H
      g.globalAlpha=1-span(Math.hypot(u-.5,v-.5),.36,.502)
      g.beginPath()
      g.arc(u*w,v*h,radius,0,Math.PI*2)
      g.fill()
    }
    lastPins=points
  }
  return {
    flat,
    draw(s,planes,points,progress){
      const d=devicePixelRatio
      const w=Math.round(field.clientWidth*d),h=Math.round(field.clientHeight*d)
      if(!w||!h)return
      if(canvas.width!==w||canvas.height!==h){
        canvas.width=marks.width=w
        canvas.height=marks.height=h
        lastPins=null
        last=''
      }
      if(s.pins&&points&&points!==lastPins)pins(points)
      marks.style.opacity=s.pins
      const key=[s.key,s.a,s.b,s.f,progress].join()
      if(key===last)return
      renderer.draw(planes[s.a],planes[s.b],s.f,progress)
      last=key
    },
    dispose(){
      canvas.removeEventListener('webglcontextlost',lost)
      renderer.dispose()
    }
  }
}
