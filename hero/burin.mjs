import {first,training,arrows} from './resources.mjs'
import {seam,cool,witness} from './states.mjs'
import {torn,recovered,span} from './recollection.mjs'
import {warp,neighbourhood} from './register.mjs'

export const portraits=['silent-memory','signed-drift','sparse-cache','majority']
export const sequence=['interaction-dynamics','spectral-bounds','gain-graphs','urban-microregions','natural-gradient','safepin','cl-plo',...portraits]
const files=new Map()
export async function plate(id){
  if(!portraits.includes(id)){
    if(!files.has(id)){
      const img=new Image()
      img.src=new URL('tones/'+id+'.png',import.meta.url)
      files.set(id,img.decode().then(()=>img))
    }
    const image=await files.get(id)
    return ()=>({image})
  }
  const image=await first()
  const data=id==='silent-memory'?await training():id==='signed-drift'?{samples:await arrows()}:{}
  return exposure(id,image,data)
}

export function exposure(id,image,{planes,points,samples}={}){
  if(id==='silent-memory'){
    return t=>{
      const u=t*recovered,k=Math.floor(u),a=planes[torn+k],b=planes[torn+Math.ceil(u)]
      return {image:u===k?a:Uint8Array.from(a,(v,i)=>Math.round(v+(b[i]-v)*(u-k))),points,red:1-span(t,.05,.87)}
    }
  }
  if(id==='signed-drift'){
    const table=neighbourhood(samples)
    return t=>({image,map:warp(table(t),1,1,1).map})
  }
  return t=>({image:id==='majority'?witness(image,.56+.44*t):seam(image,cool+(1-cool)*t)})
}
const common=`#version 300 es
precision highp float;
uniform vec2 size;
uniform vec4 box;
uniform vec3 paperInk;
uniform float pitch,origin,split,spin,reveal,alpha,zoom;
uniform bool day,face,drift;
`
const vertex=common+`
out vec2 local;
void main(){
  local=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
  gl_Position=vec4(((box.xy+local*box.z*zoom)/size*2.-1.)*vec2(1,-1),0,1);
}`
const fragment=common+`
in vec2 local;
uniform sampler2D plane;
uniform highp sampler2D field;
out vec4 colour;
const float pi=3.141592654;
vec2 at(ivec2 i){return texelFetch(field,i,0).xy;}
vec2 previous(vec2 p){
  vec2 uv=clamp(p*vec2(140,160),vec2(0),vec2(139.999,159.999));
  ivec2 i=ivec2(uv);vec2 f=fract(uv);
  return mix(mix(at(i),at(i+ivec2(1,0)),f.x),mix(at(i+ivec2(0,1)),at(i+ivec2(1)),f.x),f.y);
}
// One signed radius, from -R through the origin to R. The second
// half has the opposite phase. Interleaving the halves halves the pitch.
float stroke(vec2 p,float light){
  float r=length(p);
  float R=box.z/pitch;
  float angle=spin*(atan(p.y,p.x)-origin)/pi;
  // Match the connector tangents at the two ports, then return
  // to diametrically opposed arms over the first two revolutions.
  if(abs(split-1.)>.0001){
    float a=mod(angle,2.);
    float port=a<split?a/split:1.+(a-split)/(2.-split);
    angle=mix(port,a+.5*(1.-split),smoothstep(0.,3.5,(1.-r)*R));
  }
  float phase=(1.-r)*R-angle;
  float index=floor(phase+.5);
  float arm=index+angle;
  float d=abs(phase-index);
  float tone=day?1.-light:light;
  float w=.038+.433*pow(clamp(tone,0.,1.),.86);
  w=mix(.166,w,smoothstep(0.,1.05,arm));
  float u=clamp(arm/R,0.,1.);
  float s=.5*(1.-(1.-u)*(1.-u));
  if(mod(index,2.)>.5)s=1.-s;
  float aa=max(.001,fwidth(r)*R);
  float coverage=clamp((w-d)/aa+.5,0.,1.)-clamp((-w-d)/aa+.5,0.,1.);
  coverage+=clamp((w+d-1.)/aa+.5,0.,1.);
  if(arm<-.002||s>reveal)coverage=0.;
  if(reveal>=.5)coverage=max(coverage,1.-smoothstep(.10,.28,r*R));
  return coverage;
}
void main(){
  float radius=length(local);
  vec2 uv=local*.5+.5;
  if(face)uv=(uv-.5)*vec2(1.08,.945)+.5;
  float a=stroke(local,texture(plane,uv).r);
  float red=0.;
  if(drift){
    vec2 old=previous(uv);
    float b=stroke((old-.5)*vec2(2./1.08,2./.945),texture(plane,old).r);
    red=b*(1.-a)*smoothstep(.005,.010,length((old-uv)*vec2(.875,1.)))*(1.-smoothstep(.84,.995,radius));
  }
  if(radius>1.)discard;
  vec3 ink=day?paperInk:vec3(246,238,220)/255.;
  if(day)red*=.47;
  colour=vec4(ink*a+(day?ink:vec3(224,69,43)/255.)*red,a+red)*alpha;
}`
const markVertex=common+`
in vec3 point;
out float fade;
void main(){
  vec2 p=((point.xy+.5)/vec2(140,160)-.5)*vec2(2./1.08,2./.945);
  fade=1.-smoothstep(.74,.96,length(p));
  gl_Position=vec4(((box.xy+p*box.z*zoom)/size*2.-1.)*vec2(1,-1),0,1);
  gl_PointSize=max(1.,box.w*zoom);
}`
const markFragment=common+`
in float fade;
out vec4 colour;
void main(){
  colour=vec4(day?paperInk:vec3(224,69,43)/255.,1.)*(1.-smoothstep(.25,.5,length(gl_PointCoord-.5)))*fade*alpha;
}`

export function burin(canvas){
  const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,depth:false,preserveDrawingBuffer:true})
  if(!gl)return null
  function program(v,f){
    const p=gl.createProgram()
    for(const [type,code] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){
      const s=gl.createShader(type)
      gl.shaderSource(s,code);gl.compileShader(s)
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
      gl.attachShader(p,s);gl.deleteShader(s)
    }
    gl.bindAttribLocation(p,0,'point')
    gl.linkProgram(p)
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p))
    const loc={}
    for(let i=0;i<gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS);i++){
      const {name}=gl.getActiveUniform(p,i)
      loc[name]=gl.getUniformLocation(p,name)
    }
    return {p,loc}
  }
  const coil=program(vertex,fragment),dots=program(markVertex,markFragment)
  const buffer=gl.createBuffer()
  gl.pixelStorei(gl.UNPACK_ALIGNMENT,1)
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL,gl.NONE)
  gl.enable(gl.BLEND)
  gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
  const textures=new Map()
  function texture(name,source,unit){
    gl.activeTexture(gl.TEXTURE0+unit)
    if(!textures.has(name))textures.set(name,{tex:gl.createTexture()})
    const slot=textures.get(name)
    gl.bindTexture(gl.TEXTURE_2D,slot.tex)
    if(source===slot.prev)return
    slot.prev=source
    const filter=unit?gl.NEAREST:gl.LINEAR
    for(const k of [gl.TEXTURE_MIN_FILTER,gl.TEXTURE_MAG_FILTER])gl.texParameteri(gl.TEXTURE_2D,k,filter)
    for(const k of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,k,gl.CLAMP_TO_EDGE)
    if(unit)gl.texImage2D(gl.TEXTURE_2D,0,gl.RG32F,source?141:1,source?161:1,0,gl.RG,gl.FLOAT,source)
    else if(source instanceof Uint8Array)gl.texImage2D(gl.TEXTURE_2D,0,gl.R8,140,160,0,gl.RED,gl.UNSIGNED_BYTE,source)
    else gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source)
  }
  let W,H,lastPoints
  function begin(w,h){
    W=w;H=h
    gl.enable(gl.BLEND)
    gl.viewport(0,0,canvas.width,canvas.height)
    gl.clear(gl.COLOR_BUFFER_BIT)
  }
  function draw(id,data,{x,y,r,day=false,angle=-90,exit=90,spin=1,alpha=1,reveal=1,pitch=2.8,zoom=1}){
    const {image,map,points,red}=data
    function setup({p,loc:l},opacity){
      gl.useProgram(p)
      gl.uniform2f(l.size,W,H);gl.uniform4f(l.box,x,y,r,Math.max(1,r*.0105)*canvas.width/W)
      gl.uniform1i(l.day,day);gl.uniform1f(l.alpha,opacity);gl.uniform1f(l.zoom,zoom)
      gl.uniform3f(l.paperInk,23/255,24/255,44/255)
      return l
    }
    const l=setup(coil,alpha)
    gl.uniform1f(l.origin,angle*Math.PI/180);gl.uniform1f(l.spin,spin)
    gl.uniform1f(l.split,((spin*(exit-angle)/180)%2+2)%2);gl.uniform1f(l.reveal,reveal);gl.uniform1f(l.pitch,pitch)
    gl.uniform1i(l.face,portraits.includes(id));gl.uniform1i(l.drift,!!map)
    texture(id,image,0);texture('field',map||null,1)
    gl.uniform1i(l.plane,0);gl.uniform1i(l.field,1)
    gl.drawArrays(gl.TRIANGLE_STRIP,0,4)
    if(points&&red&&reveal>.5){
      setup(dots,alpha*red*Math.min(1,(reveal-.5)*2))
      gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
      if(points!==lastPoints)gl.bufferData(gl.ARRAY_BUFFER,points,gl.STATIC_DRAW)
      lastPoints=points
      gl.enableVertexAttribArray(0)
      gl.vertexAttribPointer(0,3,gl.UNSIGNED_BYTE,false,0,0)
      gl.drawArrays(gl.POINTS,0,points.length/3)
      gl.disableVertexAttribArray(0)
    }
  }
  return {gl,begin,draw,dispose(release=true){
    gl.deleteProgram(coil.p);gl.deleteProgram(dots.p);gl.deleteBuffer(buffer)
    textures.forEach(({tex})=>gl.deleteTexture(tex))
    if(release)gl.getExtension('WEBGL_lose_context')?.loseContext()
  }}
}
