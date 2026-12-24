/* Medicine cups as a layer of the stage: clear glass, a little wider at the rim, with a mark at the right amount and syrup in it. Each is one square
 * turned to the camera, on which the way of the light through glass and syrup is reckoned exactly: how far through both decides the colour, so the glass
 * is darker where one looks along its wall, and the syrup deeper where it is thicker. The shadow on the floor is the same sum along the way to the lamp:
 * the light that comes through the syrup is coloured. state.glass = { cups: Cups, rails: Rails }. */
import { ROOM } from './stage.mjs';

export const HIGH = 30, // of a cup, in units of the floor
  WIDE = 11.4, // half its width at the rim
  FOOT = 8.4, // and at its foot
  BASE = 2.4; // so thick is its bottom
/** How full: the right amount, and the three wrong ones. */
export const FULL = 0.44,
  WRONG = [0.13, 0.7, 0.97];
/** The height of the syrup in a cup that is so full. */
export const level = (f) => BASE + f * (HIGH - BASE - 1.2);

class Rows {
  constructor(n, start) {
    this.keys = Object.keys(start);
    this.stride = 4 * Math.ceil(this.keys.length / 4);
    this.at = Object.fromEntries(this.keys.map((k, i) => [k, i]));
    this.n = n;
    this.data = new Float32Array(n * this.stride);
    for (let i = 0; i < n; i++) this.set(i, start);
  }
  set(i, o) {
    for (const k in o) this.data[i * this.stride + this.at[k]] = o[k];
  }
  get(i, k) {
    return this.data[i * this.stride + this.at[k]];
  }
}
const CUP = {
  x: 0, y: 0, z: 0, // the middle of its foot
  size: 1,
  full: 0, // 0 to 1
  red: 0, // 0 blue, 1 red
  tx: 0, ty: 0, // how the syrup leans, as a slope
  cross: 0, // the sign of the doctor on the glass
  alpha: 1,
  line: 1, // the mark at the right amount
  ring: 0, // a ring on the floor around it: below 0 red, above 0 blue
  from: 0, to: 0, // syrup that is being poured: between these heights over the foot
};
export class Cups extends Rows {
  constructor(n) {
    super(n, CUP);
  }
}
/** Things of the hand: a line from a to b, or (knob above 0) a round handle at a. */
const RAIL = { ax: 0, ay: 0, bx: 0, by: 0, r: 0.6, knob: 0, alpha: 1, tone: 2 }; // tone: 0 ink, 1 red, 2 blue, 3 pale blue
export class Rails extends Rows {
  constructor(n) {
    super(n, RAIL);
  }
}

const f = (v) => v.toFixed(3);
const GLASS = `
const float H=${f(HIGH)},RT=${f(WIDE)},RB=${f(FOOT)},BASE=${f(BASE)},WALL=1.05,K=${f((WIDE - FOOT) / HIGH)};
uniform vec2 uH;
// where a ray is inside a cone that is a + K z wide, between two heights; and t of a leaning plane
vec2 cone(vec3 o,vec3 d,float a,float lo,float hi){
 float R=a+K*o.z,A=max(dot(d.xy,d.xy)-K*K*d.z*d.z,1e-4),B=dot(o.xy,d.xy)-K*d.z*R,C=dot(o.xy,o.xy)-R*R,D=B*B-A*C;
 if(D<=0.)return vec2(1.,0.);D=sqrt(D);vec2 t=vec2(-B-D,-B+D)/A;
 float dz=abs(d.z)<1e-5?1e-5:d.z,p=(lo-o.z)/dz,q=(hi-o.z)/dz;
 return vec2(max(t.x,min(p,q)),min(t.y,max(p,q)));}
float len(vec2 t){return max(0.,t.y-t.x);}
vec2 syrup(vec3 o,vec3 d,float top,vec2 lean){
 vec2 t=cone(o,d,RB-WALL,BASE,H);
 float s=d.z-dot(lean,d.xy),h=top+dot(lean,o.xy)-o.z;s=abs(s)<1e-5?1e-5:s;
 float q=h/s;return s>0.?vec2(t.x,min(t.y,q)):vec2(max(t.x,q),t.y);}
// how much light is left after so much syrup and so much glass
vec3 through(float s,float g,float red){return exp(-s*mix(vec3(.170,.098,.022),vec3(.016,.135,.165),red)-g*vec3(.058,.044,.016));}
`;
const ATTR = 'layout(location=0)in vec4 i0;layout(location=1)in vec4 i1;layout(location=2)in vec4 i2;layout(location=3)in vec4 i3;';
const CUP_V = `#version 300 es
precision highp float;${ROOM}${ATTR}${GLASS}
flat out vec4 k0;flat out vec4 k1;flat out vec4 k2;flat out vec4 k3;
void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;k0=i0;k1=i1;k2=i2;k3=i3;
 float c=abs(uF.z),s=sqrt(1.-c*c),up=.5*H*s+RT*c,more=q.y<0.&&i3.y>i3.x?max(0.,i3.y-H)*s:0.;
 vec3 p=i0.xyz+vec3(0,0,.5*H*i0.w)+(uR*q.x*(RT+1.6+.35*H*abs(dot(i0.xyz-uE,uR)/dot(i0.xyz-uE,uF)))+uN*(q.y*(up+1.6)-more))*i0.w*1.05;
 gl_Position=i2.y<.004?vec4(2,2,2,1):see(p);}`;
const CUP_F = `#version 300 es
precision highp float;${ROOM}${GLASS}
flat in vec4 k0;flat in vec4 k1;flat in vec4 k2;flat in vec4 k3;out vec4 o;
vec4 over(vec4 a,vec3 c,float k){return vec4(a.rgb*(1.-k)+c*k,a.a*(1.-k)+k);}
float box(vec2 p,vec2 b,float r){vec2 d=abs(p)-b+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
vec4 look(vec2 at,float px){
 vec3 d=normalize(uF+((at.x-uC.x)*uR+(at.y-uC.y)*uN)/uC.z),e=(uE-k0.xyz)/k0.w;
 e+=d*max(0.,dot(-e,d)-60.); // close to the cup, so that the numbers stay small
 vec2 a=cone(e,d,RB,0.,H),b=cone(e,d,RB-WALL,BASE,H+1.);b.y=min(b.y,a.y);
 float full=k1.x,top=BASE+full*(H-BASE-1.2),in_=len(a),hole=min(len(b),in_);
 vec2 w=syrup(e,d,top,k1.zw);float wet=full>.002?len(w):0.;
 vec4 c=vec4(0);
 // the back of the mark, the syrup in front of it
 vec3 back=e+d*a.y;
 float zr=BASE+${f(FULL)}*(H-BASE-1.2),fine=.30+.5*px;
 float mark=k2.z*clamp((fine-abs(back.z-zr))/(px)+.5,0.,1.)*step(.01,in_)*step(a.y,900.);
 c=over(c,vec3(.247,.357,.753),mark*.38);
 vec3 T=through(wet,in_-hole,k1.y);float m=min(T.r,min(T.g,T.b));
 c=vec4(c.rgb*T+(T-m),1.-(1.-c.a)*m);
 // looking down on the syrup: its surface is lighter, and it climbs a little up the glass
 vec3 s=e+d*w.x;float R=RB-WALL+K*top,rr=length(s.xy)/R,
  on=wet>0.?smoothstep(.0,.5,min(wet,1.))*step(abs(s.z-top-dot(k1.zw,s.xy)),.02):0.;
 vec3 deep=mix(vec3(.33,.47,.90),vec3(.93,.34,.24),k1.y);
 c=over(c,deep,on*.62);
 c=over(c,vec3(1),on*.30*smoothstep(.2,1.,dot(s.xy/R,vec2(-.55,-.8))+.25));
 c=over(c,mix(vec3(.16,.25,.66),vec3(.66,.12,.05),k1.y),on*.75*smoothstep(.86-px*.05,.97,rr));
 // the front of the glass
 vec3 g=e+d*a.x;vec2 n=normalize(g.xy+1e-5);float side=dot(n,uR.xy),face=-dot(n,normalize(uF.xy+1e-6)),front=in_>0.&&g.z<H-.01&&face>0.?1.:0.;
 float ends=smoothstep(1.5,4.,g.z)*smoothstep(H-1.5,H-4.5,g.z),e2=.012+px*.05;
 c=over(c,vec3(.247,.357,.753),front*k2.z*.9*clamp((fine-abs(g.z-zr))/px+.5,0.,1.));
 c=over(c,vec3(1),front*ends*(.80*smoothstep(.075+e2,.075-e2,abs(side+.60))+.42*smoothstep(.03+e2,.03-e2,abs(side+.40))+.36*smoothstep(.05+e2,.05-e2,abs(side-.72))));
 if(k2.x>0.){float r=RB+K*g.z;vec2 q=vec2(asin(clamp(side,-1.,1.))*r,g.z-.47*H);float l=6.6*k2.x,t=2.05*k2.x;
  float x=min(box(q,vec2(l,t),.5),box(q,vec2(t,l),.5));c=over(c,vec3(.078,.094,.169),front*clamp(.5-x/px,0.,1.));}
 // the rim: a ring of glass that catches the light at the back left
 float tr=(H-e.z)/d.z;vec3 q=e+d*tr;float ql=length(q.xy),band=clamp(.5+(.62+.25*px-abs(ql-RT+.52))/px,0.,1.),lit=dot(q.xy/max(ql,1e-3),vec2(-.6,-.8));
 c=over(c,mix(vec3(.40,.50,.84),vec3(.80,.86,.98),smoothstep(-.2,.9,lit)),band*.78);
 c=over(c,vec3(1),clamp(.5+(.30-abs(ql-RT+.62))/px,0.,1.)*smoothstep(.72,.95,lit));
 // the foot: the thick glass at the bottom has a bright edge and a dark one
 c=over(c,vec3(.20,.29,.68),front*.55*clamp((.55+.4*px-g.z)/px+.5,0.,1.));
 c=over(c,vec3(1),front*.42*smoothstep(.2,1.,face)*clamp((.55-abs(g.z-BASE+.75))/px+.5,0.,1.));
 // what is poured
 if(k3.y>k3.x){vec2 u=normalize(vec2(-d.y,d.x)+1e-6);float off=dot(e.xy,u),r=.62;vec2 dd=normalize(d.xy);
  float tt=-dot(e.xy,dd)/max(length(d.xy),1e-3);float z=e.z+d.z*tt,thin=r*(1.-.25*smoothstep(H,H*2.4,z));
  float k=clamp(.5+(thin-abs(off))/px,0.,1.)*smoothstep(k3.x-.6,k3.x+.6,z)*smoothstep(k3.y+.8,k3.y-.8,z);
  vec3 col=mix(vec3(.20,.31,.78),vec3(.82,.19,.09),k1.y);col=mix(col,vec3(1),.45*smoothstep(.45,.1,abs(off/thin+.35)));c=over(c,col,k*.95);}
 return c;}
void main(){vec2 s=vec2(gl_FragCoord.x,uH.y-gl_FragCoord.y)/uS.z;
 float px=dot(k0.xyz-uE,uF)/uC.z/uS.z/k0.w,g=1./uS.z;
 vec4 c=vec4(0);
 int n=k0.w<.9?2:4; // looks of a pixel
 for(int i=0;i<n;i++){vec2 j=n==2?vec2(float(i)-.5):vec2(float(i&1),float(i>>1))-.5;c+=look(s+vec2(j.x*.5+j.y*.25,j.y*.5-j.x*.25)*g,px*.8);}
 o=c/float(n)*k2.y;}`;
const LAMP = 'vec3(-.34,-.46,1.)';
const SHADE_V = `#version 300 es
precision highp float;${ROOM}${ATTR}${GLASS}
flat out vec4 k0;flat out vec4 k1;flat out vec4 k2;out vec2 p;
void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);k0=i0;k1=i1;k2=i2;
 float up=i0.z+H*i0.w,g=18.*i0.w;vec2 L=vec2(.40,.53);
 p=mix(i0.xy-g,i0.xy+L*up+g,q);gl_Position=i2.y<.004?vec4(2,2,2,1):see(vec3(p,0));}`;
const SHADE_F = `#version 300 es
precision highp float;${ROOM}${GLASS}
flat in vec4 k0;flat in vec4 k1;flat in vec4 k2;in vec2 p;out vec4 o;
void main(){vec3 T=vec3(0);vec3 at=vec3(p-k0.xy,-k0.z)/k0.w;float top=BASE+k1.x*(H-BASE-1.2);
 vec2 way=vec2(.34,.46);float u=clamp(dot(at.xy+way*at.z,way)/dot(way,way),0.,H);
 if(length(at.xy+way*at.z-way*u)>RT+7.)discard; // far from the shadow
 int n=k0.w<.9?4:9; // small cups need fewer
 for(int i=0;i<n;i++){float a=2.39996*float(i),r=.085*sqrt((float(i)+.5)/float(n));
  vec3 d=normalize(${LAMP}+vec3(cos(a),sin(a),0)*r);
  vec2 g=cone(at,d,RB,0.,H),h=cone(at,d,RB-WALL,BASE,H+1.),w=syrup(at,d,top,k1.zw);g.x=max(g.x,0.);h=vec2(max(h.x,g.x),min(h.y,g.y));
  T+=through(k1.x>.002?len(vec2(max(w.x,0.),w.y)):0.,(len(g)-len(h))*.7,k1.y);}
 T/=float(n);float l=length(at.xy+vec2(-.6,-.8)),near=exp(-max(0.,k0.z)*.16);
 // light that is bundled by the round glass comes back in the middle of the shadow
 T=mix(vec3(1),T,.52);
 T*=1.-vec3(.26,.21,.09)*near*(1.-smoothstep(RB-1.,RB+3.6,l));
 float m=min(T.r,min(T.g,T.b));vec4 c=vec4(T-m,1.-m);
 float px=max(length(dFdx(p)),length(dFdy(p)))/k0.w,ring=clamp(.5+(max(.8,.9*px)-abs(length(at.xy)-RB-4.4))/px,0.,1.)*abs(k2.w);
 vec3 col=k2.w<0.?vec3(.812,.208,.09):vec3(.247,.357,.753);
 c=vec4(c.rgb*(1.-ring)+col*ring,c.a*(1.-ring)+ring);
 o=c*k2.y;}`;
const RAIL_V = `#version 300 es
precision highp float;${ROOM}
layout(location=0)in vec4 i0;layout(location=1)in vec4 i1;uniform int uK;flat out vec4 k0;flat out vec4 k1;out vec2 p;
void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);k0=i0;k1=i1;float g=i1.x*(i1.y>0.?2.2:1.)+3.;
 p=mix(min(i0.xy,i0.zw)-g,max(i0.xy,i0.zw)+g,q);gl_Position=i1.z<.004||(i1.y>0.)!=(uK==1)?vec4(2,2,2,1):see(vec3(p,0));}`;
const RAIL_F = `#version 300 es
precision highp float;${ROOM}
flat in vec4 k0;flat in vec4 k1;in vec2 p;out vec4 o;
void main(){vec2 v=k0.zw-k0.xy;float d=length(p-k0.xy-v*clamp(dot(p-k0.xy,v)/max(dot(v,v),1e-6),0.,1.)),r=k1.x,px=max(length(dFdx(p)),length(dFdy(p)));
 vec3 col=k1.w<.5?vec3(.078,.094,.169):k1.w<1.5?vec3(.812,.208,.09):k1.w<2.5?vec3(.247,.357,.753):vec3(.70,.77,.94);
 float a=clamp(.5+(r-d)/px,0.,1.);
 if(k1.y>0.){vec2 q=p-k0.xy;float s=.34*(1.-smoothstep(r*.5,r*1.75,length(q-vec2(.16,.22)*r)));vec4 c=vec4(vec3(.17,.25,.60)*s,s);
  col=mix(col,vec3(.42,.53,.92),smoothstep(.9*r,-.9*r,dot(q,vec2(.6,.8)))*.55);
  c=vec4(c.rgb*(1.-a)+col*a,c.a*(1.-a)+a);
  float g=0.;for(int i=-1;i<2;i++)g=max(g,clamp(.5+(.055*r-abs(q.x-float(i)*.26*r))/px,0.,1.)*clamp(.5+(.32*r-abs(q.y))/px,0.,1.));
  c=vec4(mix(c.rgb,vec3(1),g*.9),c.a);o=c*k1.z;return;}
 o=vec4(col*a,a)*k1.z;}`;

export class Glass {
  constructor(stage) {
    const { gl } = stage;
    this.order = 'top';
    this.pCup = stage.program(CUP_V, CUP_F);
    this.pShade = stage.program(SHADE_V, SHADE_F);
    this.pRail = stage.program(RAIL_V, RAIL_F);
    this.v = gl.createVertexArray();
    this.b = gl.createBuffer();
    gl.bindVertexArray(this.v);
    for (let i = 0; i < 4; i++) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribDivisor(i, 1);
    }
    gl.bindVertexArray(null);
  }
  /** Shadows and what lies on the floor first, then the cups from the farthest to the nearest. */
  draw(stage, lens, { glass, come = 1 }) {
    if (!glass || come < 0.004) return;
    const { gl } = stage,
      { cups, rails } = glass,
      send = (rows, list) => {
        const { stride: s, data } = rows,
          a = rows.at.alpha;
        if (!this.out || this.out.length < list.length * s) this.out = new Float32Array(list.length * s);
        list.forEach((i, k) => {
          this.out.set(data.subarray(i * s, (i + 1) * s), k * s);
          this.out[k * s + a] *= come;
        });
        gl.bindBuffer(gl.ARRAY_BUFFER, this.b);
        gl.bufferData(gl.ARRAY_BUFFER, this.out.subarray(0, list.length * s), gl.DYNAMIC_DRAW);
        for (let k = 0; k < 4; k++) {
          if (4 * k < s) gl.enableVertexAttribArray(k);
          else gl.disableVertexAttribArray(k);
          if (4 * k < s) gl.vertexAttribPointer(k, 4, gl.FLOAT, false, s * 4, k * 16);
        }
      };
    gl.bindVertexArray(this.v);
    if (rails) {
      const list = [...Array(rails.n).keys()].filter((i) => rails.get(i, 'alpha') > 0.004);
      if (list.length) {
        send(rails, list);
        stage.use(this.pRail, lens);
        for (const k of [0, 1]) {
          gl.uniform1i(this.pRail.at.uK, k);
          gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, list.length);
        }
      }
    }
    const { F, E, R } = lens,
      list = [];
    for (let i = 0; i < cups.n; i++) {
      if (cups.get(i, 'alpha') < 0.004) continue;
      const [x, y, z] = [cups.get(i, 'x') - E[0], cups.get(i, 'y') - E[1], cups.get(i, 'z') - E[2]],
        deep = x * F[0] + y * F[1] + z * F[2],
        side = Math.abs(x * R[0] + y * R[1]) / deep;
      if (deep > 0 && (side * lens.f < lens.w * 0.75)) list.push([deep, i]);
    }
    if (!list.length) return;
    list.sort((a, b) => b[0] - a[0]);
    send(cups, list.map((l) => l[1]));
    for (const p of [this.pShade, this.pCup]) {
      stage.use(p, lens);
      gl.uniform2f(p.at.uH, stage.canvas.width, stage.canvas.height);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, list.length);
    }
  }
}
