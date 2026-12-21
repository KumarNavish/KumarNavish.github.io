// A repeatable sky. Fine stipple and the few diffraction crosses turn
// together. Keep the ink hatching on the hill completely still.
function catalogue(){
  let seed=76495
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)
  const normal=()=>rand()+rand()+rand()+rand()-2
  const points=[]
  const add=(x,y,size,light)=>points.push(x,y,size,light)
  for(let i=0;i<12700;i++){
    add(rand()*1820-190,rand()*1450-300,.73+2.6*rand()**5,.45+.55*rand())
  }
  // Break the Milky Way into drifts with a dark lane off the central spine.
  for(let j=0;j<240;j++){
    const x=rand()*1570-40,y=988-.62*x+64*Math.sin(.0039*x)+normal()*68
    const spread=20+rand()*107
    for(let i=0;i<66;i++){
      const dx=spread*normal()
      add(x+dx,y-.66*dx+normal()*spread*.53,.85+rand()**2*1.85,.45+.49*rand())
    }
  }
  for(const [x,y,s] of [[431,358,16],[490,557,13],[635,621,10],[845,720,16],[870,230,9],[965,25,21],[1027,97,26],[1169,365,19],[1160,23,16],[1050,438,8],[1188,630,8],[600,23,7]]){
    add(x,y,-s,1)
  }
  return new Float32Array(points)
}
const vertex=`#version 300 es
in vec4 star;
uniform vec4 lens;
uniform vec4 view;
uniform vec2 rotation;
out float glow;
out float flare;
void main(){
  vec2 p=mat2(rotation.x,rotation.y,-rotation.y,rotation.x)*(star.xy-lens.xy);
  vec2 q=(lens.zw+p*view.z)/view.xy;
  float rim=smoothstep(0.,.14,q.x+0.12);
  glow=star.w*rim*mix(.73,1.,smoothstep(.36,.67,view.z));
  flare=float(star.z<0.);
  float d=abs(star.z)*max(view.z,.47)*view.w;
  float minSize=flare>0.?10.:1.27;
  glow*=min(1.,pow(d/minSize,.68));
  gl_PointSize=max(d,minSize);
  gl_Position=vec4(2.*q.x-1.,1.-2.*q.y,0.,1.);
}`
const fragment=`#version 300 es
precision mediump float;
in float glow;
in float flare;
out vec4 outColor;
void main(){
  vec2 d=abs(gl_PointCoord-.5)*2.;
  float r=length(d);
  float value=1.-smoothstep(.36,1.,r);
  if(flare>.5)value=max((1.-smoothstep(.09,.30,r)),(1.-smoothstep(.0,.055,d.x*d.y))*(1.-smoothstep(.14,1.,r)));
  outColor=vec4(vec3(1.,.944,.83),1.)*value*glow;
}`
function firmament(canvas){
  const points=catalogue()
  const gl=canvas.getContext('webgl2',{alpha:true,depth:false,antialias:false,preserveDrawingBuffer:true})
  if(!gl)return null
  const program=gl.createProgram()
  for(const [type,src] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
    const s=gl.createShader(type)
    gl.shaderSource(s,src);gl.compileShader(s)
    gl.attachShader(program,s);gl.deleteShader(s)
  }
  gl.linkProgram(program)
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)){
    gl.deleteProgram(program)
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return null
  }
  gl.useProgram(program)
  const buffer=gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
  gl.bufferData(gl.ARRAY_BUFFER,points,gl.STATIC_DRAW)
  const a=gl.getAttribLocation(program,'star')
  gl.enableVertexAttribArray(a)
  gl.vertexAttribPointer(a,4,gl.FLOAT,false,0,0)
  gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA)
  const [lens,view,rotation]=['lens','view','rotation'].map(k=>gl.getUniformLocation(program,k))
  let last
  return {
    draw({w,h,scale,cx,cy,angle,ox,oy}){
      const d=Math.min(devicePixelRatio,2,2200/w,2250/h)
      const key=[w,h,d,scale,cx,cy,angle].join()
      if(key===last)return
      last=key
      const W=Math.round(w*d),H=Math.round(h*d)
      if(canvas.width!==W||canvas.height!==H){
        canvas.width=W;canvas.height=H;gl.viewport(0,0,W,H)
      }
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.uniform4f(view,w,h,scale,d)
      gl.uniform4f(lens,ox,oy,cx,cy)
      gl.uniform2f(rotation,Math.cos(angle),Math.sin(angle))
      gl.drawArrays(gl.POINTS,0,points.length/4)
    },
    dispose(){
      gl.deleteBuffer(buffer);gl.deleteProgram(program)
      gl.getExtension('WEBGL_lose_context')?.loseContext()
    }
  }
}

// No secondary context. Batch the still field into a few paths.
export function paperStars(canvas,points=catalogue()){
  const svg=document.createElementNS('http://www.w3.org/2000/svg','svg')
  const paths=['','','','']
  for(let i=0;i<points.length;i+=4){
    const x=Math.round(points[i]),y=Math.round(points[i+1]),s=points[i+2]
    const j=s<0?3:s>1.8?2:s>1?1:0
    paths[j]+='M'+x+' '+y+'h.1'
    if(s<0)paths[j]+='m0 -6v12m-6 -6h12'
  }
  svg.innerHTML='<g stroke="#ffefd6" stroke-linecap="round">'+paths.map((d,i)=>'<path d="'+d+'" stroke-width="'+[.85,1.32,2.2,1.55][i]+'" opacity="'+[.36,.53,.74,1][i]+'"/>').join('')+'</g>'
  canvas.after(svg)
  canvas.hidden=true
  return {still:true,draw({scale,cx,cy,angle,ox,oy}){
    svg.firstChild.setAttribute('transform','translate('+cx+' '+cy+') rotate('+angle*180/Math.PI+') scale('+scale+') translate('+(-ox)+' '+(-oy)+')')
  },dispose:()=>svg.remove()}
}

// A single WebGL surface prints the sky onto each stage. The retained copies
// let two partially visible sections coexist through a page transition.
let press
export function backdrop(canvas,onLoss){
  if(!press){
    const surface=document.createElement('canvas')
    const renderer=firmament(surface)
    if(!renderer)return paperStars(canvas)
    const readers=new Set()
    surface.addEventListener('webglcontextlost',()=>{
      for(const lost of [...readers])lost()
    })
    press={surface,renderer,readers}
  }
  const {surface,renderer,readers}=press
  readers.add(onLoss)
  const copy=canvas.getContext('2d')
  let last
  return {
    draw(lens){
      const {w,h,scale,cx,cy,angle}=lens
      const key=[w,h,scale,cx,cy,angle,devicePixelRatio].join()
      if(key===last)return
      renderer.draw(lens)
      if(canvas.width!==surface.width)canvas.width=surface.width
      if(canvas.height!==surface.height)canvas.height=surface.height
      copy.globalCompositeOperation='copy'
      copy.drawImage(surface,0,0)
      last=key
    },
    dispose(){
      readers.delete(onLoss)
      if(!readers.size){renderer.dispose();press=null}
    }
  }
}
