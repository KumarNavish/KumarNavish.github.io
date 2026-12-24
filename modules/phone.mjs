/* A phone that lies on the table or is held over it: a dark slab with round corners and a white screen. A layer of the stage; it draws state.phone:
 * { x, y, z: the middle of its underside; w, h; spin; alpha; view: null or [x, y, w, h]: a part of the screen, from the middle of the phone, that shows
 *   what lies under it, as a camera does; under: true if the photos lie on it, else it is over them }.
 * PHONE.thick: how high its face lies over z. */
import { ROOM } from './stage.mjs';

export const PHONE = { thick: 7, rim: 4.4 };
const SLICES = 14, // the slab is a pile of thin sheets
  VS = `#version 300 es
precision highp float;${ROOM}
uniform vec4 uP;uniform vec4 uQ;uniform float uK;out vec2 q;out vec3 wp;
void main(){vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;float r=uK<.5?3.2*uQ.w+8.:3.;
 q=c*(.5*uP.zw+r);float C=cos(uQ.x),S=sin(uQ.x);wp=vec3(uP.xy+vec2(C*q.x-S*q.y,S*q.x+C*q.y),uQ.y);gl_Position=see(wp);}`,
  FS = `#version 300 es
precision highp float;${ROOM}
in vec2 q;in vec3 wp;uniform vec4 uP;uniform vec4 uQ;uniform vec4 uV;uniform float uK,uA;out vec4 o;
float box(vec2 p,vec2 h,float r){vec2 d=abs(p)-h+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
void main(){
 vec2 h=.5*uP.zw,v=.5*uV.zw;float R=uQ.z,px=length(fwidth(q))*.7071;
 float hole=uV.z>0.?box(q-uV.xy,v,3.5)-(uK>1.999?0.:11.):1e3; // no walls are seen in it: it is flat, like a screen
 if(uK<.5){float s=uQ.w,d=box(q,h,R),a=.34*(1.-smoothstep(-1.2*s,1.5*s,d))*max(step(8.,hole),step(-12.,d));a*=uA;o=vec4(vec3(.17,.25,.60)*a,a);return;}
 float e=(.6+soft(wp))*px,u=uK-1.; // u: how far up the slab, 0 to 1; the last sheet is its face
 float in_=.36*pow(abs(2.*u-1.),3.)*3.,d=box(q,h-in_,R-in_),a=clamp(.5-d/(2.*e),0.,1.);
 vec2 n=normalize(q/h+1e-5);
 vec3 c=mix(vec3(.078,.094,.169),vec3(.40,.47,.72),.55*u*clamp(.35-.5*(n.x+n.y),0.,1.)+.10*u);
 if(uK>1.999){
  float line=clamp(1.-abs(d+1.)/max(.9,1.2*px),0.,1.);c=mix(vec3(.078,.094,.169),vec3(.46,.53,.78),.6*line*clamp(.55-.6*(n.x+n.y),0.,1.));
  float s=box(q,h-${PHONE.rim.toFixed(1)},R-${PHONE.rim.toFixed(1)});
  // the eye of its camera, in the rim's middle
  vec2 end=h.x>h.y?vec2(-h.x+8.2,0.):vec2(0.,-h.y+8.2),l=h.x>h.y?vec2(1.5,7.):vec2(7.,1.5);
  float pill=box(q-end,l,1.5);
  vec3 face=mix(vec3(1),vec3(.955,.968,1.),smoothstep(-.2,.9,dot(q/h,vec2(.6,.8))));
  c=mix(c,face,clamp(.5-s/(2.*e),0.,1.));c=mix(c,vec3(.078,.094,.169),clamp(.5-pill/(2.*e),0.,1.));
 }
 a*=clamp(.5+hole/(2.*e),0.,1.);
 a*=uA;o=vec4(c*a,a);}`;

export class Phone {
  constructor(stage) {
    this.program = stage.program(VS, FS);
    this.none = stage.gl.createVertexArray();
    for (const order of ['floor', 'top']) stage.add({ order, draw: (s, lens, { phone, come = 1 }) => phone && !!phone.under === (order === 'floor') && this.draw(s, lens, phone, come) });
  }
  draw(stage, lens, { x, y, z = 0, w, h, spin = 0, alpha = 1, view, r = 15 }, come) {
    const { gl } = stage,
      { at } = this.program,
      a = alpha * come;
    if (a < 0.004) return;
    stage.use(this.program, lens);
    gl.bindVertexArray(this.none);
    gl.uniform4f(at.uV, ...(view ?? [0, 0, 0, 0]));
    gl.uniform1f(at.uA, a);
    const high = z + PHONE.thick / 2,
      sheet = (k, X, Y, Z, soft = 0) => {
        gl.uniform1f(at.uK, k);
        gl.uniform4f(at.uP, X, Y, w, h);
        gl.uniform4f(at.uQ, spin, Z, r, soft);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      };
    sheet(0, x + 0.34 * high, y + 0.46 * high, 0, 3 + 0.5 * high);
    for (let i = 0; i <= SLICES; i++) sheet(1 + i / SLICES, x, y, z + (PHONE.thick * i) / SLICES);
  }
}
