/* People as small wooden figures, and what hangs: round rods, threads and balls. Each figure is one square turned to the camera, on which the way of the
 * light to a head and a body is reckoned exactly, so that a figure is as round from far as from near. Nothing here knows what they mean.
 * state.folk: { still: rows that never change (the same array each time), all: [[x, y, z, size, red, green, blue, alpha], ...],
 * rods: [[x, y, z, X, Y, Z, half its width, red, green, blue, alpha], ...] (both ends the same: a ball) }. */
import { ROOM } from './stage.mjs';

export const TALL = 70; // a figure of size 1
const f = (v) => v.toFixed(2),
  FOOT = 16.5,
  NECK = 9,
  CHEST = 36,
  HEAD = 11.5,
  FACE = TALL - HEAD; // the height of the middle of its head
const BODY_V = `#version 300 es
precision highp float;${ROOM}
layout(location=0)in vec4 i0;layout(location=1)in vec4 i1;flat out vec4 k0;flat out vec4 k1;out vec3 wp;
void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;k0=i0;k1=i1;
 wp=i0.xyz+vec3(0,0,${f(TALL / 2)}*i0.w)+(uR*q.x*21.+uN*q.y*43.)*i0.w;gl_Position=i1.a<.004?vec4(2,2,2,1):see(wp);}`;
const BODY_F = `#version 300 es
precision highp float;${ROOM}
flat in vec4 k0;flat in vec4 k1;in vec3 wp;out vec4 o;
const float A=${f(FOOT)},B=${f(NECK)},H=${f(CHEST)},R=${f(HEAD)},Z=${f(FACE)};
// a cone with a round foot and round shoulders: how far away, and which way it looks there
vec4 body(vec3 p,vec3 d){vec3 q=p-vec3(0,0,H);float rr=A-B,m0=H*H,m1=H*p.z,m2=H*d.z,m3=dot(d,p),m5=dot(p,p),m6=dot(d,q),m7=dot(q,q),
 d2=m0-rr*rr,k2=d2-m2*m2,k1_=d2*m3-m1*m2+m2*rr*A,k0_=d2*m5-m1*m1+m1*rr*A*2.-m0*A*A,h=k1_*k1_-k0_*k2;
 if(h<0.)return vec4(1e9);float t=(-sqrt(h)-k1_)/k2,y=m1-A*rr+t*m2;
 if(y>0.&&y<d2)return vec4(t,normalize(d2*(p+t*d)-vec3(0,0,H)*y));
 float h1=m3*m3-m5+A*A,h2=m6*m6-m7+B*B;vec4 r=vec4(1e9);
 if(h1>0.){t=-m3-sqrt(h1);r=vec4(t,(p+t*d)/A);}
 if(h2>0.){t=-m6-sqrt(h2);if(t<r.x)r=vec4(t,(q+t*d)/B);}
 return r;}
vec4 look(vec3 at){
 vec3 d=normalize(at-uE),e=(at-k0.xyz)/k0.w-d*90.;
 vec4 r=body(e,d);if(r.x<1e8&&e.z+d.z*r.x<0.)r.x=1e9; // under the floor
 bool head=false;vec3 q=e-vec3(0,0,Z);float b=dot(q,d),h=b*b-dot(q,q)+R*R;
 if(h>0.){float t=-b-sqrt(h);if(t<r.x){r=vec4(t,(q+t*d)/R);head=true;}}
 if(r.x>1e8)return vec4(0);
 vec3 p=e+d*r.x,n=r.yzw,c=k1.rgb;
 float l=.5+.5*dot(n,normalize(vec3(-.50,-.12,.80))),rim=pow(1.-max(0.,-dot(n,d)),3.);
 // the head keeps the light from the shoulders, the floor from the foot
 float ao=head?mix(.80,1.,smoothstep(-.95,-.2,n.z)):mix(.66,1.,smoothstep(1.,15.,Z-R+3.-p.z+.55*length(p.xy)))*mix(.80,1.,smoothstep(0.,14.,p.z));
 vec3 dark=c*c*vec3(.74,.70,.82),lit=mix(c,vec3(1),.30);
 vec3 s=mix(dark,c,smoothstep(.12,.62,l));s=mix(s,lit,smoothstep(.62,1.,l));
 s=mix(s,vec3(1),.32*smoothstep(.965,.995,l)+.13*rim*smoothstep(.3,.8,l));
 return vec4(s*ao,1.);}
void main(){vec3 x=dFdx(wp),y=dFdy(wp);vec4 c=vec4(0);
 for(int i=0;i<4;i++){vec2 j=vec2(float(i&1),float(i>>1))-.5;c+=look(wp+x*(j.x*.5+j.y*.25)+y*(j.y*.5-j.x*.25));}
 o=c*.25*k1.a;}`;
const SHADE_V = `#version 300 es
precision highp float;${ROOM}
layout(location=0)in vec4 i0;layout(location=1)in vec4 i1;out vec2 q;flat out float a;
void main(){q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;float s=i0.w,up=max(0.,i0.z);a=i1.a/(1.+.03*up);
 // a short soft shadow away from the lamp
 vec2 w=normalize(vec2(.62,.34)),v=vec2(-w.y,w.x);
 vec3 p=vec3(i0.xy+w*(13.*s+.5*up)+(w*q.x*46.+v*q.y*32.)*s*(1.+.01*up),0);gl_Position=i1.a<.004?vec4(2,2,2,1):see(p);}`;
const SHADE_F = `#version 300 es
precision highp float;in vec2 q;flat in float a;out vec4 o;
void main(){float r=min(1.,length(q)),k=a*.40*pow(1.-r*r,2.);o=vec4(vec3(.17,.25,.60)*k,k);}`;
const ROD_V = `#version 300 es
precision highp float;${ROOM}
layout(location=0)in vec4 i0;layout(location=1)in vec4 i1;layout(location=2)in vec4 i2;out vec2 q;flat out vec2 b;flat out float r;flat out vec4 k;flat out vec2 u;
void main(){vec2 c=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;vec4 a=see(i0.xyz),e=see(vec3(i0.w,i1.xy));
 vec2 A=(a.xy/a.w*vec2(.5,-.5)+.5)*uS.xy*uS.z,B=(e.xy/e.w*vec2(.5,-.5)+.5)*uS.xy*uS.z,l=B-A;float n=length(l);l=n>1e-3?l/n:vec2(1,0);
 r=max(i1.z*uC.z/a.w,.42)*uS.z;b=vec2(n,0);k=vec4(i1.w,i2.xy,i2.z);u=l;
 float m=r+1.5;q=vec2(c.x<0.?-m:n+m,c.y*m);vec2 s=A+l*q.x+vec2(-l.y,l.x)*q.y;
 gl_Position=vec4(s.x/(uS.x*uS.z)*2.-1.,1.-s.y/(uS.y*uS.z)*2.,0,1);}`;
const ROD_F = `#version 300 es
precision highp float;in vec2 q;flat in vec2 b;flat in float r;flat in vec4 k;flat in vec2 u;out vec4 o;
void main(){vec2 p=q-vec2(clamp(q.x,0.,b.x),0.);float d=length(p),a=clamp(r-d+.5,0.,1.)*k.a;
 vec2 n=(u*p.x+vec2(-u.y,u.x)*p.y)/r;float z=sqrt(max(0.,1.-dot(n,n))),l=.5+.5*dot(vec3(n,z),normalize(vec3(-.45,-.62,.64)));
 vec3 c=k.rgb,s=mix(c*c*vec3(.74,.70,.82),c,smoothstep(.15,.7,l));s=mix(s,vec3(1),.34*smoothstep(.7,1.,l));
 if(r<2.)s=c;o=vec4(s*a,a);}`;

/** Gives two layers: the shadows and what hangs lie under the cards, the figures stand before them. of: which part of the state they draw;
 * behind: the figures stand behind the cards. A film that needs them so asks for its own. */
export function folk(stage, { of = 'folk', behind = false } = {}) {
  const { gl } = stage,
    pBody = stage.program(BODY_V, BODY_F),
    pShade = stage.program(SHADE_V, SHADE_F),
    pRod = stage.program(ROD_V, ROD_F),
    vao = gl.createVertexArray(),
    moving = gl.createBuffer(),
    kept = gl.createBuffer();
  let known = null;
  const bind = (buffer, vecs) => {
      gl.bindVertexArray(vao);
      gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
      for (let i = 0; i < 3; i++) {
        if (i >= vecs) gl.disableVertexAttribArray(i);
        else {
          gl.enableVertexAttribArray(i);
          gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 16 * vecs, 16 * i);
          gl.vertexAttribDivisor(i, 1);
        }
      }
    },
    send = (rows) => gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(rows.flat()), gl.DYNAMIC_DRAW),
    /** far ones first */
    sorted = (rows) => [...rows].sort((a, b) => a[1] - b[1]),
    draw = (program, lens, { still, all }, come) => {
      stage.use(program, lens);
      if (still && come > 0.996) {
        bind(kept, 2);
        if (known !== still) send(sorted((known = still)));
        gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, still.length);
      }
      if (!all?.length) return;
      bind(moving, 2);
      send(sorted(all).map((p) => (come < 1 ? [...p.slice(0, 7), p[7] * come] : p)));
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, all.length);
    };
  stage.add({
    order: 'floor',
    draw(_, lens, { [of]: s, come = 1 }) {
      if (!s || come < 0.004) return;
      draw(pShade, lens, s, come);
      if (!s.rods?.length) return;
      stage.use(pRod, lens);
      bind(moving, 3);
      send(s.rods.map((r) => [...r.slice(0, 10), r[10] * come, 0]));
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, s.rods.length);
    },
  });
  stage.add({ order: behind ? 'floor' : 'top', draw: (_, lens, { [of]: s, come = 1 }) => s && come > 0.004 && draw(pBody, lens, s, come) });
}
