import {burin,plate,sequence} from './burin.mjs'
import {cubic,duration} from './line-layout.mjs'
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
  return (page,time,quiet)=>{
    const {W,H,phone,paths,knots}=page
    const vertices=[]
    function strip(n,fn,r,shade){
      let a=fn(0)
      for(let k=1;k<=n;k++){
        const b=fn(k/n),l=Math.hypot(b[0]-a[0],b[1]-a[1])||1
        const u=(b[1]-a[1])*r/l,v=(a[0]-b[0])*r/l
        for(const [x,y,s] of [[...a,1],[...b,1],[...b,-1],[...a,1],[...b,-1],[...a,-1]])
          vertices.push((x+s*u)*2/W-1,1-(y+s*v)*2/H,shade(k/n),1)
        a=b
      }
    }
    paths.forEach((curve,i)=>{
      const n=clamp(time-2*i)
      if(!n)return
      const shade=t=>i<5?0:i>5?1:phone?span(n*t,.42,.59):span(n*t,.18,.52)
      strip(80,t=>cubic(curve,t*n),phone?.68:.8,shade)
    })
    knots.forEach(({x,y,i,t},j)=>{
      if(time<2*i+t)return
      strip(32,s=>[x+3.3*Math.cos(s*2*Math.PI),y+3.3*Math.sin(s*2*Math.PI)],1.45,()=>i<5?0:i===5?span(t,.6,.85):1)
    })
    gl.useProgram(p);gl.uniform1f(fade,quiet)
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer)
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(vertices),gl.DYNAMIC_DRAW)
    gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,4,gl.FLOAT,false,0,0)
    gl.drawArrays(gl.TRIANGLES,0,vertices.length/4);gl.disableVertexAttribArray(0)
  }
}
export async function engrave(canvas){
  const art=await Promise.all(sequence.map(plate))
  const tool=burin(canvas)
  if(!tool)return null
  const link=thread(tool.gl)
  const states=art.map(fn=>({data:fn(0),t:0}))
  return {
    draw(page,time=duration,levels=[],dim=0){
      const {W,H,coils}=page
      tool.begin(W,H)
      link(page,time,1-.5*dim)
      coils.forEach((c,i)=>{
        const t=levels[i]||0,s=states[i],reveal=clamp(time-2*i-1)
        if(!reveal)return
        if(s.t!==t){s.data=art[i](t);s.t=t}
        tool.draw(c.id,s.data,{...c,reveal,alpha:1-.45*dim*(1-t),zoom:1+.075*t,pitch:2.7})
      })
    },dispose:tool.dispose
  }
}
