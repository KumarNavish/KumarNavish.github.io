import {hatch} from './camera.mjs'
// WebGL2. Paper in the XY plane, Z up. Swept yarn with three helical plies,
// tapered flyaways and projected soft shadows. Glass uses sphere impostors.
const common=`
precision highp float;
precision highp int;
uniform vec4 lens, pose, sheet;
uniform vec4 stage, grading;
#define closing grading.x
#define wide grading.y
#define gesture grading.z
uniform vec3 baseTone, pinTone, inkTone;
#define size lens.xy
#define ratio lens.z
#define centerY lens.w
#define dist sheet.w
#define scale sheet.z
#define paper stage.x
#define radius stage.y
#define dof stage.z
#define mobile stage.w
vec3 eye(vec3 p){
  vec2 q=p.xy-sheet.xy;
  vec2 v=mat2(pose.x,pose.y,-pose.y,pose.x)*q;
  return vec3(v.x, v.y*pose.z-p.z*pose.w,v.y*pose.w+p.z*pose.z);
}
vec4 proj(vec3 v){
  float f=1.-v.z/dist;
  return vec4(v.xy*scale*vec2(2.,-2.)/size + vec2(0.,1.-2.*centerY/size.y)*f,-.42*v.z/dist,f);
}
`
const quad=`
vec2 quad(int id){return vec2((id==1||id==2||id==4)?1.:-1.,(id==2||id==4||id==5)?1.:-1.);}
`
const plane=quad+`
out vec2 uv;
void main(){vec2 q=quad(gl_VertexID);uv=.5+.5*q; gl_Position=vec4(q,0.,1.);}`
const stock=`
in vec2 uv;
uniform sampler2D tex;
out vec4 color;
void main(){
  vec2 px=vec2(uv.x-.5,1.-uv.y-centerY/size.y)*size/scale;
  float v=px.y/(pose.z+px.y*pose.w/dist);
  vec2 xy=mat2(pose.x,-pose.y,pose.y,pose.x)*vec2(px.x*(1.-v*pose.w/dist),v)+sheet.xy;
  float pulp=texture(tex,xy/310.).r-.5;
  float grain=texture(tex,xy/852.).r-.5;
  // Broad radial key on the same stock as the surrounding page.
  vec2 off=(uv-vec2(.49,.52))*vec2(1.,.98);
  float key=1.-smoothstep(.1,.464,length(off));
  vec3 ivory=baseTone+key*(vec3(.018,.011,.003)+(pulp*.098+grain*.052)*vec3(.78,.9,1.));
  vec2 g=abs(fract((xy-vec2(0.,119.))/30.+.5)-.5)*30./fwidth(xy);
  vec2 g5=abs(fract((xy-vec2(0.,119.))/150.+.5)-.5)*150./fwidth(xy);
  float mask=1.-smoothstep(.18,.53,length((uv-vec2(.5,1.-centerY/size.y))*vec2(.82,1.43)));
  float rule=(1.-smoothstep(0.,1.1,min(g.x,g.y)))*.128+(1.-smoothstep(0.,1.3,min(g5.x,g5.y)))*.094;
  ivory-=paper*mask*rule*vec3(1.,.68,.28);
  float maskEdge=1.-smoothstep(.35,.51,length(uv-.5));
  color=vec4(mix(baseTone,ivory,maskEdge*(1.-closing)),1.);
}`
const resolve=`
in vec2 uv;
uniform sampler2D tex;
out vec4 color;
void main(){
  float blur=dof*ratio*min(7.,pow(abs(1.-uv.y-centerY/size.y+.015)*6.,2.15));
  vec3 rgb=textureLod(tex,uv,max(0.,log2(max(blur,1.)))).rgb;
  color=vec4(rgb,1.);
}`
const yarnV=`
layout(location=0) in vec4 path;
layout(location=1) in vec2 tangent;
uniform int mode;
uniform float opacity;
out vec4 fiber;
out vec2 dir;
void main(){
  float t=path.z, side=path.w;
  vec2 n=vec2(-tangent.y,tangent.x);
  vec3 p=vec3(path.xy,0.);
  float r=radius*(1.+.029*sin(t*.75)+.021*cos(t*1.74));
  float fade=opacity;
  if(mode==0){p.xy+=vec2(.79,1.07)*r+n*side*r*3.1;}
  else if(mode==1){
    p.z=r*(1.+.13*sin(t*.025));
    p.xy+=n*r*side*1.12;
  }else if(mode==2||mode==3){
    p.xy+=n*side*(mode==2?1.05:.42);
  }else{
    float k=float(mode);
    float s=sin(.202*t+k*3.)+.35*sin(.59*t+k*5.);
    float a=pow(.5+.5*sin(.091*t+k*9.),6.);
    p.xy+=n*(sign(s)*(.82+.17*abs(s)+a*.74)*r+side*.135);
    p.z=r*(1.1+.7*cos(t*.2+k)); fade*=.42;
  }
  dir=tangent;fiber=vec4(side,t,fade,p.z);
  gl_Position=proj(eye(p));
}`
const yarnF=`
in vec4 fiber;
in vec2 dir;
uniform int mode;
out vec4 color;
void main(){
  float u=fiber.x, t=fiber.y, a=fiber.z;
  if(mode==0) {color=vec4(.22,.088,.043,a*exp(-5.*u*u)*(.405-.38*paper)*(1.-.54*wide)*(1.-closing));return;}
  if(mode!=1){color=vec4(.294,.392,.702,a);return;}
  float w=u*1.12;
  float aa=max(fwidth(w)*.66,.008);
  float theta=asin(clamp(w,-.999,.999));
  float phase=theta*3.+t*1.06+.32*sin(t*.145);
  float ridges=cos(phase);
  float edge=1.-.064*(1.-ridges);
  float alpha=1.-smoothstep(edge-aa,edge+aa,abs(w));
  float small=1.-smoothstep(.21,.68,aa);
  float twist=theta+.48*sin(phase)*small;
  vec3 n=vec3(normalize(vec2(-dir.y,dir.x))*sin(twist),cos(twist));
  float key=clamp(dot(n,normalize(vec3(-.56,-.62,.66))),0.,1.);
  float fuzz=(sin(phase*5.+sin(t*.56))+sin(phase*8.-.7*t)+sin(phase*11.+t*.44))*.038;
  float shade=.56*key+.22+.22*ridges*small +fuzz*small;
  shade*=1.-.42*smoothstep(.72,1.,-ridges)*small;
  vec3 ink=mix(vec3(.023,.029,.097),vec3(.237,.298,.501),shade);
  ink+=vec3(.13,.104,.095)*pow(key,14.)*small*(.6+.4*ridges);
  color=vec4(mix(ink,inkTone+vec3(-.015,.018,.079),.85*paper),a*alpha);
}`
const pinV=quad+`
layout(location=0) in vec4 pin;
layout(location=1) in float seed;
uniform int mode;
out vec4 data;
out vec2 uv;
void main(){
  vec2 q=quad(gl_VertexID%6);
  float red=pin.z, lift=pin.w;
  float cue=seed<0.?gesture:0.;
  float r=mix(mix(2.44,1.64,wide),6.5+1.4*cue,red)*(1.+mobile*.13);
  float height=mix((11.+2.4*sin(abs(seed)*324.))*(1.-.54*wide),15.,red)*(1.-paper*.95);
  vec3 base=vec3(pin.xy,0.),head=base+vec3(vec2(sin(abs(seed)*33.),cos(abs(seed)*67.))*height*.115,height);
  vec3 dz=vec3(1.,-2.,55.)*lift;
  float fade=(1.-lift)*(1.-smoothstep(.06,.89,closing))*(1.-(1.-red)*(.36*wide+.62*paper));
  if(mode<2)fade*=1.-wide*(.86-.38*red);
  float f=.5+.5*q.y;
  vec3 v;
  if(mode==0){
    vec2 s=vec2(.8,1.09)*head.z;
    v=eye(base+vec3(q*r*(2.8+lift*3.)+s,0.));
  }else if(mode==1){
    v=eye(base+vec3(vec2(.8,1.09)*height*f+normalize(vec2(-1.09,.8))*q.x*3.2,0.));
  }else if(mode==2){
    v=mix(eye(base+dz),eye(head+dz),f);
    v.xy+=normalize(vec2((eye(head)-eye(base)).y+.001,-(eye(head)-eye(base)).x))*q.x*mix(.5,.34,wide);
  }else{
    v=eye(head+dz);
    v.y-=cue*(mobile>.5?18.:12.);v.xy+=q*r*1.09;
    v.z+=r;
  }
  uv=q; data=vec4(red,fade,seed,r); gl_Position=proj(v);
}`
const pinF=`
in vec4 data;
in vec2 uv;
uniform int mode;
out vec4 color;
void main(){
  float red=data.x,a=data.y;
  if(mode==0){color=vec4(.256,.109,.041,.44*exp(-5.6*dot(uv,uv))*a*(1.-.8*paper));return;}
  if(mode==1){color=vec4(.23,.127,.066,.42*exp(-4.9*uv.x*uv.x)*a*(1.-paper));return;}
  if(mode==2){
    vec3 metal=mix(vec3(.10,.069,.087),vec3(1.,.87,.65),exp(-7.*pow(abs(uv.x-.27),2.)));
    color=vec4(metal,a);return;
  }
  vec2 q=uv*1.09;
  float r=length(q),aa=max(.008,fwidth(r)*.68);
  float z=sqrt(max(0.,1.-r*r));
  vec3 glass=mix(vec3(.075,.088,.299),vec3(.58,.804,1.),.49+.31*q.y+.18*q.x);
  glass+=vec3(.29,.39,.6)*smoothstep(.12,.6,q.y)*z;
  glass=mix(glass,vec3(.038,.079,.255),smoothstep(.55,.94,r)*.92);
  vec3 dye=mix(vec3(.47,.029,.009),vec3(1.,.257,.049),clamp(.79+q.y*.52+q.x*.3,0.,1.));
  dye=mix(dye,vec3(.45,.034,.006),smoothstep(.67,1.,r)*.72);
  vec3 c=mix(glass,dye,red);
  c+=vec3(1.,.82,.56)*.47*exp(-69.*pow(abs(r-.77),2.))*smoothstep(.13,.67,q.y+.23*q.x);
  vec2 d=q-vec2(-.31,-.4);
  c+=vec3(1.,.97,.83)*(.89*exp(-dot(d,d)*24.)+.26*exp(-dot(d,d)*4.5));
  c+=.66*exp(-170.*dot(q+vec2(.02,.53),q+vec2(.02,.53)));
  c=mix(c,mix(vec3(.106,.124,.255),pinTone,red),.91*paper);
  color=vec4(c,a*(1.-smoothstep(1.-aa,1.+aa,r)));
}`
export function studio(canvas,gl,palette){
  function rgb(css){
    const raw=css.trim().replace(/^#/,'')
    const hex=raw.length===3?raw.replace(/./g,'$&$&'):raw
    if(!/^[0-9a-f]{6}$/i.test(hex))throw TypeError('Expected a hex theme colour')
    return [0,2,4].map(i=>parseInt(hex.slice(i,i+2),16)/255)
  }
  const base=rgb(palette.stock),pin=rgb(palette.pin),ink=rgb(palette.ink)
  const programs=[]
  function program(v,f){
    let p=gl.createProgram()
    for(let [type,src] of [[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){
      let s=gl.createShader(type)
      gl.shaderSource(s,'#version 300 es\n'+common+src)
      gl.compileShader(s)
      if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s))
      gl.attachShader(p,s);gl.deleteShader(s)
    }
    gl.linkProgram(p)
    if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(p))
    programs.push(p)
    return Object.fromEntries(['lens','pose','sheet','stage','mode','opacity','baseTone','pinTone','inkTone','grading'].map(k=>[k,gl.getUniformLocation(p,k)]).concat([['p',p]]))
  }
  const planeP=program(plane,stock),post=program(plane,resolve),rope=program(yarnV,yarnF),glass=program(pinV,pinF)
  let stockTex=gl.createTexture(),target=gl.createTexture(),fb=gl.createFramebuffer()
  const load=new Image()
  load.src=new URL('pulp.webp',import.meta.url)
  const ready=load.decode().then(()=>{
    gl.bindTexture(gl.TEXTURE_2D,stockTex)
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,load)
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
    gl.generateMipmap(gl.TEXTURE_2D)
  })
  const strand=new Float32Array(12*6300),beads=new Float32Array(5*180)
  const buffer=gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
  gl.enable(gl.BLEND);gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
  let W=0,H=0
  function draw(f,lens){
    let {x,y,c,d,cp,sp,s,D,w,h,cy,focus,paper,phone,radius}=lens
    let r=canvas.width/w
    let blur=focus>.04
    if(blur&&(W!==canvas.width||H!==canvas.height)){
      W=canvas.width; H=canvas.height
      gl.bindTexture(gl.TEXTURE_2D,target)
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,W,H,0,gl.RGBA,gl.UNSIGNED_BYTE,null)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)
      gl.bindFramebuffer(gl.FRAMEBUFFER,fb)
      gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,target,0)
    }
    gl.bindFramebuffer(gl.FRAMEBUFFER,blur?fb:null)
    gl.viewport(0,0,canvas.width,canvas.height)
    function use(p){
      gl.useProgram(p.p)
      gl.uniform3fv(p.baseTone,base);gl.uniform3fv(p.pinTone,pin);gl.uniform3fv(p.inkTone,ink)
      gl.uniform4f(p.grading,f.finish,f.distance,f.invite,0)
      gl.uniform4f(p.lens,w,h,r,cy);gl.uniform4f(p.pose,c,d,cp,sp)
      gl.uniform4f(p.sheet,x,y,s,D);gl.uniform4f(p.stage,paper,radius,focus,phone?1:0)
    }
    use(planeP)
    gl.bindTexture(gl.TEXTURE_2D,stockTex)
    gl.drawArrays(gl.TRIANGLES,0,6)
    use(rope)
    function attribute(i,n,stride,offset,div=0){
      gl.enableVertexAttribArray(i)
      gl.vertexAttribPointer(i,n,gl.FLOAT,false,stride*4,offset*4)
      gl.vertexAttribDivisor(i,div)
    }
    attribute(0,4,6,0);attribute(1,2,6,4)
    function upload(list){
      let j=0,t=0
      for(let i=0;i<list.length;i++){
        const a=list[i-1]||list[i],b=list[i+1]||list[i],p=list[i]
        let dx=b.x-a.x,dy=b.y-a.y,n=Math.hypot(dx,dy)||1
        t+=Math.hypot(p.x-a.x,p.y-a.y)
        for(let sign=-1;sign<=1;sign+=2){
          strand[j++]=p.x;strand[j++]=p.y;strand[j++]=t;strand[j++]=sign;strand[j++]=dx/n;strand[j++]=dy/n
        }
      }
      gl.bufferData(gl.ARRAY_BUFFER,strand.subarray(0,j),gl.STREAM_DRAW)
    }
    function sweep(mode,a,n){
      gl.uniform1i(rope.mode,mode);gl.uniform1f(rope.opacity,a)
      gl.drawArrays(gl.TRIANGLE_STRIP,0,n*2)
    }
    if(f.afterglow>0&&f.echo.length>1){
      // Only the released portion lingers. The plot is still withheld.
      upload(f.echo);sweep(2,f.afterglow*.46,f.echo.length)
    }
    if(paper>0){
      upload(f.trace);sweep(2,paper*.45,f.trace.length)
      let j=0
      for(let [a,b] of hatch(f)){
        for(let p of [a,a,b,a,b,b]){
          let sign=[-1,1,-1,1,-1,1][(j/6)%6]
          strand[j++]=p.x;strand[j++]=p.y;strand[j++]=0;strand[j++]=sign;strand[j++]=-.495;strand[j++]=.869
        }
      }
      gl.bufferData(gl.ARRAY_BUFFER,strand.subarray(0,j),gl.STREAM_DRAW)
      gl.uniform1i(rope.mode,3);gl.uniform1f(rope.opacity,.41*paper)
      gl.drawArrays(gl.TRIANGLES,0,j/6)
    }
    upload(f.pts);sweep(0,1,f.pts.length);sweep(1,1,f.pts.length)
    if(s>1.55)for(let m=4;m<10;m++)sweep(m,Math.min(1,(s-1.55)*1.25),f.pts.length)
    use(glass)
    let n=0
    for(let {p,red,up,warmth} of f.pins){
      beads[n++]=p.x;beads[n++]=p.y;beads[n++]=warmth;beads[n++]=up;beads[n++]=red===1?-p.t:p.t
    }
    gl.bufferData(gl.ARRAY_BUFFER,beads.subarray(0,n),gl.STREAM_DRAW)
    attribute(0,4,5,0,1);attribute(1,1,5,4,1)
    for(let i=paper===1?3:0;i<4&&f.finish<.89;i++){
      gl.uniform1i(glass.mode,i)
      gl.drawArraysInstanced(gl.TRIANGLES,0,6,n/5)
    }
    gl.disableVertexAttribArray(0);gl.disableVertexAttribArray(1)
    if(blur){
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.bindTexture(gl.TEXTURE_2D,target)
      gl.generateMipmap(gl.TEXTURE_2D);use(post);gl.drawArrays(gl.TRIANGLES,0,6)
    }
  }
  return {draw,ready,dispose(){programs.forEach(p=>gl.deleteProgram(p));gl.deleteBuffer(buffer);gl.deleteTexture(target);gl.deleteTexture(stockTex);gl.deleteFramebuffer(fb)}}
}
