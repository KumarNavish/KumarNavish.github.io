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
uniform float fraction,trace,coils;
uniform highp sampler2D positions;
uniform vec2 current;
uniform bool plates;
out vec4 ink;
float lineAt(vec2 pos,float answer){
  vec2 q=pos-.5;
  vec2 p=q*vec2(${W}./${H}.,1.);
  float r=length(p);
  float theta=atan(p.y,p.x);
  float turn=r*coils-theta/6.28318530718;
  // A slight wandering of the burin, shared by both edges of the line.
  turn+=.019*sin(216.*p.x+sin(p.y*84.)) * sin(302.*p.y+sin(p.x*124.));
  float d=abs(fract(turn+.5)-.5);
  float hw=.46*pow(answer,.8);
  // Integrate both edges, including the gap on the next turn at phone scale.
  float aa=max(.001,fwidth(r)*coils);
  float stroke=clamp(.5+(hw-d)/aa,0.,1.)-clamp(.5+(-hw-d)/aa,0.,1.);
  stroke+=clamp(.5+(hw+d-1.)/aa,0.,1.);
  float rim=1.-smoothstep(.346,.51,length(q));
  rim*=1.-smoothstep(.44,.5,max(abs(q.x),abs(q.y)));
  float winding=floor(turn+.5)+theta/6.28318530718;
  float head=1.-smoothstep(trace*.52*coils-.13,trace*.52*coils,winding);
  return stroke*rim*head;
}
vec2 at(ivec2 c){return texelFetch(positions,c,0).xy;}
void main(){
  vec2 pos=uv+current;
  float a=texture(firstAnswer,pos).r;
  float b=texture(secondAnswer,pos).r;
  float cream=lineAt(pos,mix(a,b,fraction));
  float red=0.;
  if(plates){
    vec2 grid=uv*vec2(140.,160.);
    ivec2 i=ivec2(grid);
    vec2 f=fract(grid);
    vec2 old=mix(mix(at(i),at(i+ivec2(1,0)),f.x),
                 mix(at(i+ivec2(0,1)),at(i+ivec2(1)),f.x),f.y);
    float under=lineAt(old,texture(firstAnswer,old).r);
    // Trap discrepancies smaller than half one spiral interval.
    float error=length((old-pos)*vec2(.875,1.));
    float edge=1.-smoothstep(.40,.50,max(abs(uv.x-.5),abs(uv.y-.5)));
    red=under*(1.-cream)*smoothstep(.005,.010,error)*edge;
  }
  ink=vec4((vec3(246.,238.,220.)*cream+vec3(224.,69.,43.)*red)/255.,cream+red);
}`

// Interpolate answers before the width law. Only the registration film
// needs a further texture, containing positions rather than answers.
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
  const positions=gl.createTexture()
  gl.activeTexture(gl.TEXTURE2)
  gl.bindTexture(gl.TEXTURE_2D,positions)
  gl.uniform1i(location('positions'),2)
  for(const key of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])
    gl.texParameteri(gl.TEXTURE_2D,key,gl.NEAREST)
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RG32F,1,1,0,gl.RG,gl.FLOAT,null)
  const coils=location('coils'),plates=location('plates'),current=location('current')
  const loaded=[]
  return {
    draw(a,b,f,progress,warp,density=turns){
      // A square print can use this same context between film frames.
      gl.disable(gl.BLEND)
      gl.useProgram(program)
      for(const [i,t] of [...textures,positions].entries()){
        gl.activeTexture(gl.TEXTURE0+i)
        gl.bindTexture(gl.TEXTURE_2D,t)
      }
      gl.uniform1f(coils,density)
      gl.uniform1i(plates,warp?1:0)
      gl.uniform2fv(current,warp?warp.offset:[0,0])
      if(warp){
        gl.activeTexture(gl.TEXTURE2)
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RG32F,141,161,0,gl.RG,gl.FLOAT,warp.map)
      }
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
      gl.deleteTexture(positions)
      gl.deleteProgram(program)
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    }
  }
}

// The same stills without a graphics context. Sample the answers bilinearly
// into a still image only when a beat, a slider stop or the size changes.
function still(canvas){
  const ctx=canvas.getContext('2d')
  return {dispose(){},draw(a,b,f,progress,warp,turns=run.spacing){
    if(f)a=Float32Array.from(a,(p,i)=>p+(b[i]-p)*f)
    const {width:w,height:h}=canvas,image=ctx.createImageData(w,h),data=image.data
    function line(u,v){
      const ux=u*W/H,r=Math.hypot(ux,v)
      const rim=(1-span(Math.hypot(u,v),.346,.51))*(1-span(Math.max(Math.abs(u),Math.abs(v)),.44,.5))
      if(!rim)return 0
      const px=clamp(((u+.5)*W-.5)/(W-1))*(W-1),py=clamp(((v+.5)*H-.5)/(H-1))*(H-1)
      const i=Math.min(W-2,Math.floor(px)),j=Math.min(H-2,Math.floor(py)),dx=px-i,dy=py-j,k=j*W+i
      const p=((1-dx)*a[k]+dx*a[k+1])*(1-dy)+((1-dx)*a[k+W]+dx*a[k+1+W])*dy
      const turn=r*turns-Math.atan2(v,ux)/(2*Math.PI)+.019*Math.sin(216*ux+Math.sin(v*84))*Math.sin(302*v+Math.sin(ux*124))
      const d=Math.abs(turn-Math.round(turn)),hw=.46*(p/255)**.8
      const aa=Math.max(.001,turns/h*(Math.abs(ux)+Math.abs(v))/(r||1))
      return rim*(clamp(.5+(hw-d)/aa)-clamp(.5+(-hw-d)/aa)+clamp(.5+(hw+d-1)/aa))
    }
    const [dx,dy]=warp?.offset??[0,0]
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const u=(x+.5)/w-.5,v=(y+.5)/h-.5,l=4*(y*w+x)
      const cream=line(u+dx,v+dy)
      let red=0
      if(warp){
        const X=(u+.5)*140,Y=(v+.5)*160,i=Math.floor(X),j=Math.floor(Y)
        const k=2*(141*j+i),p=X-i,q=Y-j,m=warp.map
        const A=(1-p)*(1-q),B=p*(1-q),C=(1-p)*q,D=p*q
        const U=A*m[k]+B*m[k+2]+C*m[k+282]+D*m[k+284]-.5
        const V=A*m[k+1]+B*m[k+3]+C*m[k+283]+D*m[k+285]-.5
        const error=Math.hypot((U-u-dx)*.875,V-v-dy)
        red=line(U,V)*(1-cream)*span(error,.005,.01)*(1-span(Math.max(Math.abs(u),Math.abs(v)),.4,.5))
      }
      const sum=cream+red
      if(!sum)continue
      data[l]=(246*cream+224*red)/sum;data[l+1]=(238*cream+69*red)/sum
      data[l+2]=(220*cream+43*red)/sum;data[l+3]=255*sum
    }
    ctx.putImageData(image,0,0)
  }}
}

// One drawing buffer for the whole page. Each plate retains its last
// impression while another plate uses the press, even on the same frame.
let shared
export function surface(canvas,onLoss){
  if(!onLoss || typeof document==='undefined')return still(canvas)
  if(!shared){
    const sheet=document.createElement('canvas'),gpu=engrave(sheet)
    if(!gpu)return still(canvas)
    shared={sheet,gpu,users:0}
  }
  const pool=shared,{sheet,gpu}=pool,ctx=canvas.getContext('2d')
  pool.users++
  sheet.addEventListener('webglcontextlost',onLoss)
  function transfer(paint){
    if(sheet.width!==canvas.width)sheet.width=canvas.width
    if(sheet.height!==canvas.height)sheet.height=canvas.height
    paint()
    ctx.globalCompositeOperation='copy'
    ctx.drawImage(sheet,0,0)
    ctx.globalCompositeOperation='source-over'
  }
  return {
    live:true,
    draw(...args){transfer(()=>gpu.draw(...args))},
    print(factory,id,data,day){
      const diameter=day?238:224,r=diameter/2
      const press=(pool.press??=factory(sheet))
      transfer(()=>{
        press.begin(diameter,diameter)
        press.draw(id,data,{x:r,y:r,r,day})
      })
    },
    dispose(){
      sheet.removeEventListener('webglcontextlost',onLoss)
      if(--pool.users===0){
        shared=null
        pool.press?.dispose(false)
        gpu.dispose()
      }
    }
  }
}

export function pins(marks,points,pin){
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
}

export function portrait(field,pin,onLoss){
  const canvas=field.firstElementChild,marks=field.lastElementChild
  const renderer=surface(canvas,onLoss)
  let last='',lastPins=null
  return {
    flat:!renderer.live,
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
      if(s.pins&&points&&points!==lastPins){pins(marks,points,pin);lastPins=points}
      marks.style.opacity=s.pins
      const key=[s.key,s.a,s.b,s.f,progress].join()
      if(key===last)return
      renderer.draw(planes[s.a],planes[s.b],s.f,progress,s.warp)
      last=key
    },
    dispose(){
      renderer.dispose()
    }
  }
}
