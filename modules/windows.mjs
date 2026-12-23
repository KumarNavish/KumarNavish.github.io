// Windows that lie in the floor like pictures, each with its own weather behind the glass: roofs, sky, sun, and rain at three distances.
// What is behind moves against the frame when the camera moves. In the state of a film: windows: { n, data, clock }, data: eight
// numbers for each: x, y, z, chance of rain, its own number, daylight 0 to 1, strength, size.
import { ROOM } from './stage.mjs';

export const PANE = { w: 88, h: 66, rim: 4.2 };
const VS = `#version 300 es
precision highp float;${ROOM}
layout(location=0)in vec4 a;layout(location=1)in vec4 b;out vec2 q;out vec3 wp;flat out vec4 k;
void main(){vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;q=c*vec2(${PANE.w / 2 - PANE.rim},${PANE.h / 2 - PANE.rim});wp=vec3(a.xy+q*b.w,a.z+1.9);k=vec4(a.w,b.xyz);gl_Position=see(wp);}`;
const FS = `#version 300 es
precision highp float;${ROOM}
in vec2 q;in vec3 wp;flat in vec4 k;uniform float uT,uA;out vec4 o;
const vec2 H=vec2(${PANE.w / 2 - PANE.rim},${PANE.h / 2 - PANE.rim});
const vec3 BLUE=vec3(.247,.357,.753),INK=vec3(.078,.094,.169),DUSK=vec3(.227,.29,.525);
float h1(float x){return fract(sin(x*127.1+k.y*311.7)*43758.5453);}
vec3 blue(float a){return mix(vec3(1),BLUE,a);}
void main(){
 vec3 r=wp-uE;vec2 slip=r.xy/-r.z;                       // how far the eye slides for every unit it looks deeper
 float px=max(length(dFdx(q)),length(dFdy(q))),e=px*(.6+.75*soft(wp));
 float p=k.x,day=k.z,wet=clamp((p-.5)*2.,0.,1.),rain=smoothstep(.4985,.5015,p);
 // sky and sun, far away
 float s=mix(.10+.16*p,.60+.40*wet,rain);s=mix(s,mix(.14,.62,rain),day);vec3 c=blue(s);
 vec2 f=q+slip*26.;
 vec2 sun=vec2((h1(1.)-.5)*1.1*H.x,-H.y*(.75-.45*h1(2.)));
 c=mix(c,vec3(1),(1.-rain)*clamp(.5+(H.y*.24-length(f-sun))/(2.*e),0.,1.));
 // the houses across the street, two rows
 for(int j=0;j<2;j++){
  float d=j==0?15.:9.,w=H.x*(j==0?.46:.62);vec2 g=q+slip*d;
  float u=g.x/w+h1(9.+float(j))*7.,n=floor(u),v=fract(u)-.5,b=h1(n*3.1+float(j)*17.+40.),t=h1(n*5.3+float(j)*11.+70.);
  float top=H.y*(j==0?.42-.34*b:.72-.30*b);
  if(t>.55)top-=max(0.,.5-abs(v))*w*.5;                  // some have a gable
  float a=clamp(.5+(g.y-top)/(2.*e),0.,1.);
  vec3 wall=mix(blue(.46),DUSK*(1.-.25*wet),rain);wall=mix(wall,blue(.34+.5*rain),day);if(j==0)wall=mix(wall,c,.42);
  // a few lit rooms in the evening
  vec2 m=vec2(v*w,g.y-top-7.),i=floor(m/vec2(6.,7.));vec2 l=abs(fract(m/vec2(6.,7.))-.5)*vec2(6.,7.)-vec2(1.35,1.8);
  float lit=step(.74,h1(i.x*1.7+i.y*9.1+n*23.+float(j)*3.+5.))*step(0.,i.y)*step(abs(m.x),w*.5-4.)*clamp(.5-max(l.x,l.y)/(2.*e),0.,1.);
  wall=mix(wall,vec3(1),lit*.85*(1.-day)*rain*smoothstep(2.6,.9,e));
  c=mix(c,wall,a);
 }
 // rain: thin, straight, nearer drops longer and faster
 if(rain>0.)for(int j=0;j<3;j++){
  float d=j==0?12.:j==1?7.:2.5,z=j==0?.62:j==1?.8:1.15,len=(8.+6.*wet)*z,every=mix(46.,24.,wet)*z;
  vec2 g=q+slip*d;g.x+=g.y*.13;
  float cw=3.1*z,i=floor(g.x/cw),R=h1(i*1.37+float(j)*51.),y=(g.y-uT*(72.+34.*R)*z)/every+R*17.,n=floor(y);
  float x0=(h1(i*2.1+n*7.7+float(j)*13.)-.5)*cw*.55,dx=abs(g.x-(i+.5)*cw-x0),yy=fract(y)*every;
  float w=max(.34*z,.5*px),on=step(h1(i*4.3+n*2.9+float(j)*29.),mix(.42,.95,wet));
  float a=clamp(.5+(w+.0-dx)/(1.6*e),0.,1.)*min(1.,w*2.6/(e+.0001))*clamp(yy/(e+len*.35),0.,1.)*clamp((len-yy)/e,0.,1.);
  c=mix(c,vec3(1),a*on*rain*(.62+.13*float(j)));
 }
 // drops on the glass itself: they hang, then run down and leave a wet way; only seen from near
 float close=rain*smoothstep(.45,.22,e);
 if(close>0.)for(int j=0;j<2;j++){
  float cw=j==0?11.:7.,shift=float(j)*.37,i=floor((q.x+H.x)/cw+shift),R=h1(i*3.7+float(j)*61.+5.),R2=h1(i*6.1+float(j)*23.+8.);
  float T=uT*(.10+.10*R)+R2*9.,n=floor(T),u=T-n,run=.35*u+.25*smoothstep(.3,.42,u)+.4*smoothstep(.62,.82,u);
  float y=mix(-H.y*1.05,H.y*1.12,run),x=(i+.5-shift+(h1(i+n*4.3)-.5)*.5)*cw-H.x+.5*sin(q.y*.33+R*20.);
  float rr=(j==0?1.25:.85)*(.8+.5*R2);vec2 b=vec2(q.x-x,(q.y-y)*(q.y<y?.72:1.));float l=length(b);
  float way=clamp(.5+(rr*.42-abs(b.x))/(1.6*e),0.,1.)*step(q.y,y)*smoothstep(26.,0.,y-q.y);
  c=mix(c,vec3(1),.42*way*close);
  c=mix(c,mix(mix(DUSK,BLUE,.55),vec3(1),smoothstep(-.7,.45,b.y/rr)),clamp(.5+(rr-l)/(1.6*e),0.,1.)*close); // a drop shows the world upside down: light below
 }
 // the frame: its inner side where we look at it aslant, the cross of the window, its edge
 vec2 deep=abs(q+slip*4.5)-H;float in_=clamp(.5+max(deep.x,deep.y)/(2.*e),0.,1.);c=mix(c,vec3(.80,.845,.955),in_);
 vec2 bar=vec2(abs(q.x)-1.5,abs(q.y+H.y*.16)-1.5);
 vec2 bs=vec2(abs(q.x+slip.x*4.5)-1.5,abs(q.y+slip.y*4.5+H.y*.16)-1.5);
 c=mix(c,vec3(.80,.845,.955),clamp(.5-min(bs.x,bs.y)/(2.*e),0.,1.));
 c=mix(c,vec3(1),clamp(.5-min(bar.x,bar.y)/(2.*e),0.,1.));
 vec2 rim=H-abs(q);float a=clamp(.5+min(rim.x,rim.y)/(2.*e),0.,1.)*k.w*uA;
 o=vec4(c*a,a);}`;

export function windows(stage) {
  const { gl } = stage,
    prog = stage.program(VS, FS),
    vao = gl.createVertexArray(),
    buf = gl.createBuffer();
  gl.bindVertexArray(vao);
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  for (const [k, n, at] of [[0, 4, 0], [1, 4, 16]]) {
    gl.enableVertexAttribArray(k);
    gl.vertexAttribPointer(k, n, gl.FLOAT, false, 32, at);
    gl.vertexAttribDivisor(k, 1);
  }
  gl.bindVertexArray(null);
  stage.add({
    order: 'top',
    draw(_, lens, { windows: w, come = 1 }) {
      if (!w) return;
      stage.use(prog, lens);
      gl.uniform1f(prog.at.uT, w.clock % 3600);
      gl.uniform1f(prog.at.uA, come);
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, w.data, gl.DYNAMIC_DRAW);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, w.n);
    },
  });
}
