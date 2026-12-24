// One room for the whole site: a white floor with dots, cards that lie, lift and turn on it, words on the floor, and one camera.
// The floor is z = 0; x runs to the right, y towards the viewer (down the page), z up to the camera. Seen straight from above
// at zoom 1, one unit is one CSS pixel. README-stage.md says how a film uses it.

import { SHADE as SHADOWS } from './nature.mjs';
export const LENS = 26; // degrees, over the height of the window
const TAN = Math.tan((LENS * Math.PI) / 360);
export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mix = (a, b, u) => a + (b - a) * u;

/* ---------- the camera ---------- */
/** x, y, z: what stands in the middle of the free part of the window; zoom: pixels to a unit there; pitch: 0 from above, 90 along
 * the floor; yaw: to the left or right; focus: the point that is sharp (none: the middle); blur: how soft the rest is, 0 for all sharp. */
export const camera = (c) => ({ x: 0, y: 0, z: 0, zoom: 1, pitch: 0, yaw: 0, roll: 0, blur: 0, focus: null, ...c });
/** Between two cameras, as one steady move: the picture grows by equal factors, and one point of it stays where it is. */
export function travel(a, b, u) {
  if (u <= 0) return a;
  if (u >= 1) return b;
  const zoom = a.zoom * (b.zoom / a.zoom) ** u,
    r = b.zoom / a.zoom,
    v = Math.abs(r - 1) < 1e-3 ? u : (1 / zoom - 1 / a.zoom) / (1 / b.zoom - 1 / a.zoom),
    o = { zoom };
  for (const k of ['x', 'y', 'z']) o[k] = mix(a[k], b[k], v);
  for (const k of ['pitch', 'yaw', 'roll', 'blur']) o[k] = mix(a[k], b[k], u);
  const f = a.focus ?? [a.x, a.y, a.z],
    g = b.focus ?? [b.x, b.y, b.z];
  o.focus = [0, 1, 2].map((k) => mix(f[k], g[k], v));
  return o;
}
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** What a camera sees in a window of w x h whose free part is [x, y, w, h]: places on the screen, and back. */
export function lens(cam, w, h, free = [0, 0, w, h]) {
  cam = camera(cam);
  const f = h / 2 / TAN,
    D = f / cam.zoom,
    p = (cam.pitch * Math.PI) / 180,
    s = (cam.yaw * Math.PI) / 180,
    t = ((cam.roll || 0) * Math.PI) / 180,
    turn = ([x, y, z]) => [x * Math.cos(s) - y * Math.sin(s), x * Math.sin(s) + y * Math.cos(s), z],
    r0 = turn([1, 0, 0]),
    d0 = turn([0, Math.cos(p), -Math.sin(p)]),
    R = r0.map((v, i) => v * Math.cos(t) + d0[i] * Math.sin(t)),
    N = d0.map((v, i) => v * Math.cos(t) - r0[i] * Math.sin(t)),
    F = turn([0, -Math.sin(p), -Math.cos(p)]),
    E = [cam.x - D * F[0], cam.y - D * F[1], (cam.z || 0) - D * F[2]],
    c = [free[0] + free[2] / 2, free[1] + free[3] / 2],
    focus = cam.focus ?? [cam.x, cam.y, cam.z || 0],
    deep = (q) => dot([q[0] - E[0], q[1] - E[1], q[2] - E[2]], F);
  return {
    R, N, F, E, D, f, c, w, h,
    sharp: deep(focus),
    blur: (cam.blur * h) / 900,
    /** [x, y] on the screen and how many pixels a unit is there. */
    see(x, y, z = 0) {
      const q = [x - E[0], y - E[1], z - E[2]],
        d = dot(q, F);
      return [c[0] + (dot(q, R) / d) * f, c[1] + (dot(q, N) / d) * f, f / d];
    },
    /** The point at height z that is seen at a place of the screen. */
    touch(px, py, z = 0) {
      const a = (px - c[0]) / f,
        b = (py - c[1]) / f,
        q = [0, 1, 2].map((i) => F[i] + a * R[i] + b * N[i]),
        k = (z - E[2]) / q[2];
      return [E[0] + k * q[0], E[1] + k * q[1], z];
    },
    /** The point that is seen at a place of the screen at a given size (pixels to a unit): how to hold something up to the camera. */
    hold(px, py, zoom) {
      const d = f / zoom,
        a = ((px - c[0]) / f) * d,
        b = ((py - c[1]) / f) * d;
      return [0, 1, 2].map((i) => E[i] + d * F[i] + a * R[i] + b * N[i]);
    },
  };
}
/** The zoom at which a w x h piece of the floor fills the free part of the window. */
export const fill = ([, , fw, fh], w, h) => Math.min(fw / w, fh / h);

/* ---------- cards ---------- */
/** What every card has; anything not given is as here. */
const CARD = {
  x: 0, y: 0, z: 0, // its middle
  w: 88, h: 66, // its size
  spin: 0, // turned on the floor, in radians
  axis: 0, // the line in the card it turns over around: 0 upright, PI / 2 level
  turn: 0, // how far it has turned over; at PI its back is up
  bend: 0, // how much it bends while it turns: about -0.6 to 0.6
  front: -1, // pictures: set * 1024 + layer, or -1 for white
  back: -1,
  ink: 1, // print strength of the front: exactly this share of the colour
  wash: 0, // red
  alpha: 1,
  cut: 0, // how much of the picture outside the view has gone
  frame: 0, // the blue line around the view
  vx: 0, vy: 0, vw: 1, vh: 1, // the view: a part of the picture
  pw: 1, ph: 1, // the part of the card that the picture covers; pw below 0: the picture is mirrored
  shade: 1, // strength of its shadow
  edge: 1, // strength of its edge
  curl: 0, len: 0.5, // paper that is lifted at one edge: the angle of that edge, and how much of the width curls (below 0: from the left)
  rough: 0, // 0 to 1: how unevenly the picture comes or goes just now; the mean strength stays `ink`. 0 at rest
  own: 0, // any number: every print develops in its own way
  film: 0, // 1: where the picture has not come yet one sees the pale blue film, not white; `ink` is the share between the two
  red: 0, // the same picture printed in red under the colours: with ink p and red 1 it is seen in its colours by p and in red by 1 - p
};
const KEYS = Object.keys(CARD);
export const STRIDE = 4 * Math.ceil(KEYS.length / 4); // the graphics card takes four at a time
const AT = Object.fromEntries(KEYS.map((k, i) => [k, i]));
export const ALPHA = AT.alpha,
  SHADE = AT.shade;
/** A pile of n cards. set() writes only what is given; read() gives one card back. */
export class Cards {
  constructor(n) {
    this.n = n;
    this.data = new Float32Array(n * STRIDE);
    for (let i = 0; i < n; i++) this.set(i, CARD);
  }
  set(i, o) {
    const at = i * STRIDE;
    for (const k in o) this.data[at + AT[k]] = o[k];
  }
  get(i, k) {
    return this.data[i * STRIDE + AT[k]];
  }
  read(i) {
    return Object.fromEntries(KEYS.map((k, j) => [k, this.data[i * STRIDE + j]]));
  }
}
export const picture = (set, layer) => set * 1024 + layer;
/** A card that turns over around its upright line, u from 0 to 1, `turns` half turns (2: back to the same side). It lifts as far
 * as it must, and a little more; it bends against the air while it is fast. */
export function flip(u, w = 88, turns = 2, hop = 0.16) {
  u = clamp(u);
  const e = u * u * u * (u * (6 * u - 15) + 10),
    speed = 30 * u * u * (u - 1) * (u - 1),
    turn = Math.PI * turns * e;
  return { turn, z: (w / 2) * Math.abs(Math.sin(turn)) + w * hop * Math.sin(Math.PI * u) ** 2, bend: -0.24 * speed * Math.sin(Math.PI * u) };
}

/* ---------- shaders ---------- */
/** For layers of a page: place a point of the room on the screen, and how many pixels soft it is. */
export const ROOM = `
uniform vec3 uR,uN,uF,uE;uniform vec4 uC;uniform vec3 uS;uniform vec2 uB;
vec4 see(vec3 p){vec3 q=p-uE;float d=dot(q,uF);vec2 s=uC.xy+vec2(dot(q,uR),dot(q,uN))*uC.z/d;return vec4((s.x/uS.x*2.-1.)*d,(1.-s.y/uS.y*2.)*d,0.,d);}
float soft(vec3 p){float d=dot(p-uE,uF);return min(uB.x*abs(d-uB.y)/max(d,1.),48.)*uS.z;}
`;
const FLOOR_V = `#version 300 es
void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.;gl_Position=vec4(q,0,1);}`;
const FLOOR_F = `#version 300 es
precision highp float;${ROOM}
uniform vec2 uH;uniform float uA;uniform vec4 uD;out vec4 o;
void main(){
 vec2 s=vec2(gl_FragCoord.x,uH.y-gl_FragCoord.y)/uS.z;
 vec3 r=uF+((s.x-uC.x)*uR+(s.y-uC.y)*uN)/uC.z;
 float ink=0.;
 if(r.z<-1e-4){
  float k=-uE.z/r.z;vec3 p=uE+k*r;
  vec2 a=dFdx(p.xy),b=dFdy(p.xy);
  float px=max(length(a),length(b)),blur=soft(p)*.5*(length(a)+length(b));
  vec2 g=(fract((p.xy-uD.xy)/uD.z+.5)-.5)*uD.z;
  float e=.7*px+blur,d=length(g),rr=uD.w;
  ink=clamp((rr+e-d)/(2.*e),0.,1.);ink*=ink*(3.-2.*ink);
  ink*=min(1.,rr*rr*1.6/((rr+.55*blur)*(rr+.55*blur)));
  ink*=smoothstep(.13,.06,px/uD.z)*smoothstep(.4,.16,(px+blur*.6)/uD.z);
 }
 vec3 c=mix(vec3(1),vec3(.859,.878,.949),ink);o=vec4(c*uA,uA);
}`;

/* White along the edges of the window, where words of the page stand: the scene fades into it. */
const EDGE_F = `#version 300 es
precision highp float;uniform vec4 uW;uniform vec4 uZ;out vec4 o;
void main(){vec2 s=vec2(gl_FragCoord.x,uZ.y-gl_FragCoord.y)/uZ.z,z=vec2(uZ.x,uZ.y)/uZ.z;
 vec4 d=vec4(uW.x-s.x,uW.y-s.y,s.x-z.x+uW.z,s.y-z.y+uW.w)*step(.5,uW)-uZ.w*step(uW,vec4(.5))*2.;
 vec4 a=smoothstep(-uZ.w,0.,d);float k=max(max(a.x,a.y),max(a.z,a.w));o=vec4(k);}`;

// Corners of the mesh: xy in the card from -1 to 1, the way out at the rim, and the part: 0 shadow, 1 rim, 2 back, 3 front.
const SEG = 12;
function mesh() {
  const v = [],
    ix = [],
    quad = (a, b, c, d) => ix.push(a, b, c, c, b, d);
  const sheet = (part, n) => {
    const at = v.length / 5;
    for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) v.push((2 * i) / n - 1, (2 * j) / n - 1, 0, 0, part);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) quad(at + j * (n + 1) + i, at + j * (n + 1) + i + 1, at + (j + 1) * (n + 1) + i, at + (j + 1) * (n + 1) + i + 1);
  };
  sheet(0, 1);
  const shadow = ix.length,
    ring = [],
    ways = [[1, -1], [1, 1], [-1, 1], [-1, -1]];
  ways.forEach(([x, y], k) => {
    const [X, Y] = ways[(k + 3) % 4];
    for (let s = 1; s < SEG; s++) ring.push([mix(X, x, s / SEG), mix(Y, y, s / SEG), ...[[0, -1], [1, 0], [0, 1], [-1, 0]][k]]);
    for (let s = 0; s <= 4; s++) {
      const a = (k - 1 + s / 4) * (Math.PI / 2);
      ring.push([x, y, Math.cos(a), Math.sin(a)]);
    }
  });
  const at = v.length / 5;
  for (const [x, y, nx, ny] of ring) v.push(x, y, nx, ny, 1, x, y, nx, ny, 1.5);
  ring.forEach((_, i) => {
    const a = at + 2 * i,
      b = at + 2 * ((i + 1) % ring.length);
    quad(a, a + 1, b, b + 1);
  });
  sheet(2, SEG);
  sheet(3, SEG);
  return { v: new Float32Array(v), ix: new Uint16Array(ix), shadow };
}
const FILM = 4, // sets of pictures for a film,
  SETS = FILM + 9; // and one for every work on the home page
const LIGHT = '-.34,-.46'; // where the light comes from, for every unit of height
const CARD_V = `#version 300 es
precision highp float;${ROOM}
layout(location=0)in vec2 a;layout(location=1)in vec3 e;
layout(location=2)in vec4 i0;layout(location=3)in vec4 i1;layout(location=4)in vec4 i2;layout(location=5)in vec4 i3;layout(location=6)in vec4 i4;layout(location=7)in vec4 i5;layout(location=8)in vec4 i6;layout(location=9)in vec4 i7;
out vec2 p;out vec3 wp;flat out vec4 k0;flat out vec4 k1;flat out vec4 k2;flat out vec4 k3;flat out vec4 k4;flat out float part;out vec3 nrm;flat out vec2 so;flat out vec4 k5;
mat2 rot(float t){float c=cos(t),s=sin(t);return mat2(c,s,-s,c);}
// across and up, and its angle there: the same as shape() in nature.mjs
vec3 shape(float q,float h,float bend){
 float kk=bend/h,th=kk*q;vec2 w=abs(kk)<1e-5?vec2(q,0.):vec2(sin(th)/kk,(1.-cos(th))/kk-(1.-cos(bend))/kk*.33);
 float d=sign(i6.y),L=2.*h*abs(i6.y),s=max(0.,d*q-h+L),a=i6.x*s/L;
 if(abs(a)>1e-5){w+=vec2(d*(sin(a)*s/a-s),(1.-cos(a))*s/a);th+=d*a;}
 return vec3(w,th);}
void main(){
 vec3 at=i0.xyz;vec2 half_=vec2(i0.w,i1.x)*.5;float spin=i1.y,axis=i1.z,turn=i1.w,bend=i2.x;
 float front=i2.y,back=i2.z,ink=i2.w,wash=i3.x,alpha=i3.y,cut=i3.z,frame=i3.w;vec4 view=i4;vec2 pic=i5.xy;float shade=i5.z,edge=i5.w;
 part=e.z;float t=.009*min(i0.w,100.),r=.028*min(i0.w,100.);
 k0=vec4(half_,r,ink);k1=view;k2=vec4(pic,cut,frame);k3=vec4(front,back,wash,alpha);k4=vec4(0);so=vec2(0);k5=vec4(i6.zw,i7.xy);
 mat2 A=rot(axis),S=rot(spin);float c=cos(turn),s=sin(turn),hu=dot(abs(A[0]),half_),hv=dot(abs(A[1]),half_);
 if(part<.5){
  // the shadow: the middles of its four edges as the light sees them. Where an edge touches the floor it closes; the higher, the softer
  vec2 L=-vec2(${LIGHT}),P[4];float up[4];
  for(int i=0;i<4;i++){vec2 q=(i<2?vec2(float(2*i-1)*half_.x,0):vec2(0,float(2*i-5)*half_.y))*A;vec3 e=shape(q.x,hu,bend);
   up[i]=max(0.,at.z-s*e.x+c*e.y);P[i]=S*(A*vec2(c*e.x+s*e.y,q.y))+L*up[i];}
  vec2 U=.5*(P[1]-P[0]),V=.5*(P[3]-P[2]);
  float over=max(abs(U.x*V.y-U.y*V.x),.03*half_.x*half_.y),z=.25*(up[0]+up[1]+up[2]+up[3]),dx=.5*(up[1]-up[0]),dy=.5*(up[3]-up[2]);
  k1=vec4(z,dx,dy,.017*min(i0.w,100.));k4=vec4(min(9./(.19*i0.w),length(V)/over),min(9./(.19*i0.w),length(U)/over),0,0);
  p=a*(1.+2.6*(k1.w+.19*max(0.,z+abs(dx)+abs(dy)))*k4.xy);
  wp=vec3(at.xy+.25*(P[0]+P[1]+P[2]+P[3])+U*p.x+V*p.y,0);so=vec2(shade*alpha,2./i0.w);nrm=vec3(0,0,1);
  gl_Position=see(wp);return;
 }
 vec2 l;float up=.5;
 if(part<1.75){l=a*(half_-r)+e.xy*r;up=part<1.25?.5:-.5;part=1.;}
 else{float b=soft(at)/uS.z;float g=1.5+b*1.25;l=a*(half_+g*dot(at-uE,uF)/uC.z*1.4);up=part<2.5?-.5:.5;}
 vec2 q=l*A;              // along and across the line it turns around
 vec3 b3=shape(q.x,hu,bend);vec2 w=b3.xy;float th=b3.z;
 vec2 n=vec2(-sin(th),cos(th));
 w+=n*(up*t);
 vec2 f=(part<1.5?vec2(cos(th),sin(th))*dot(e.xy,A*vec2(1,0)):n*sign(up));
 vec3 o=vec3(c*w.x+s*w.y,q.y,-s*w.x+c*w.y),N=vec3(c*f.x+s*f.y,part<1.5?dot(e.xy,A*vec2(0,1)):0.,-s*f.x+c*f.y);
 o.xy=S*(A*o.xy);N.xy=S*(A*N.xy);
 wp=at+o+vec3(0,0,t*.5);nrm=N;p=l;k4.xy=vec2(edge,axis);
 gl_Position=see(wp);
}`;
const CARD_F = `#version 300 es
precision highp float;precision highp sampler2DArray;${ROOM}
in vec2 p;in vec3 wp;flat in vec4 k0;flat in vec4 k1;flat in vec4 k2;flat in vec4 k3;flat in vec4 k4;flat in float part;in vec3 nrm;flat in vec2 so;flat in vec4 k5;
uniform sampler2DArray ${Array.from({ length: SETS }, (_, k) => 't' + k).join()};out vec4 o;
float bell(float x){float s=sign(x),a=abs(x);x=1.+(.278393+(.230389+.078108*(a*a))*a)*a;x*=x;return s-s/(x*x);}
// how a print develops: the same as inkAt() in nature.mjs, where it says why the mean stays exact
float spots(vec2 p,float o){return(cos(6.2831853*p.x+2.1*sin(3.1*p.y+o)+1.7*o)+cos(6.2831853*p.y+1.8*sin(4.3*p.x+2.3*o)+2.9*o)+.6*cos(12.5663706*p.x-5.2*p.y+1.3*sin(6.1*p.y+o)+4.1*o))/2.6;}
float box(vec2 q,vec2 h,float r){vec2 d=abs(q)-h+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
vec4 pic(int set,vec3 uv,float px){
${Array.from({ length: SETS }, (_, k) => ` if(set==${k})return textureLod(t${k},uv,log2(max(px*float(textureSize(t${k},0).x),1.)));`).join('')}
 return vec4(1);}
void main(){
 if(part<.5){vec2 m=clamp(p,-1.,1.);float h=k1.x+k1.y*m.x+k1.z*m.y; // how high the card is over this place
  vec4 e=1.42*(k1.w+.19*max(vec4(0),k1.x+vec4(k1.z*m.y+k1.y*vec2(-1,1),k1.y*m.x+k1.z*vec2(-1,1))))*k4.xxyy;
  float a=.25*(bell((p.x+1.)/e.x)-bell((p.x-1.)/e.y))*(bell((p.y+1.)/e.z)-bell((p.y-1.)/e.w));
  a*=so.x*mix(.46,.105,clamp(h*so.y,0.,1.));o=vec4(vec3(.17,.25,.60)*a,a);return;}
 vec3 N=normalize(nrm);float lit=dot(N,normalize(vec3(${LIGHT},1.)))/ .868;
 float alpha=k3.w;
 if(part<1.5){float a=alpha*k4.x*(1.-smoothstep(.6,2.6,soft(wp)));vec3 c=mix(vec3(.66,.72,.90),vec3(.90,.925,.985),clamp(.5+.5*lit,0.,1.));o=vec4(c*a,a);return;}
 bool isBack=part<2.5;
 if(dot(N,uE-wp)<0.)discard;
 vec2 hs=k0.xy,ax=dFdx(p),ay=dFdy(p);
 float px=max(length(ax),length(ay)),m=min(length(ax),length(ay)),r=soft(wp);
 float who=isBack?k3.y:k3.x,ink=isBack?1.:k0.w;
 vec2 ph=isBack?hs:hs*abs(k2.xy);
 int n=r<.8?1:r<4.?12:r<14.?20:28,set=int(who/1024.);
 float layer=mod(max(who,0.),1024.),e=n==1?.55*px:max(.55,1.15*r/sqrt(float(n)))*px,lod=n==1?m:max(m,r*m*1.5/sqrt(float(n)));
 vec2 V=(k1.xy*2.-1.)*ph,W=(k1.zw*2.)*ph;
 vec4 sum=vec4(0);
 const vec3 LUM=vec3(.299,.587,.114);float mean=0.,room=0.;
 bool wet=!isBack&&who>=0.&&k5.x>0.&&ink>0.&&ink<1.;
 if(wet){mean=dot(pic(set,vec3(.5,.5,layer),1.).rgb,LUM);room=k5.x*pow(pow(ink,-3.)+pow(1.-ink,-3.),-1./3.);}
 for(int i=0;i<n;i++){
  vec2 q=p;
  if(n>1){float a=2.39996*float(i),d=r*sqrt((float(i)+.5)/float(n));q+=ax*cos(a)*d+ay*sin(a)*d;}
  float in_=clamp(.5-box(q,hs,k0.z)/(2.*e),0.,1.);
  if(in_<=0.)continue;
  vec3 c=vec3(1);
  if(who>=0.){
   float on=isBack?1.:clamp(.5-box(q,ph,k0.z*.55)/(2.*e),0.,1.);
   vec2 uv=q/ph*.5+.5;if(isBack)uv=abs(cos(k4.y))>.7?vec2(1.-uv.x,uv.y):vec2(uv.x,1.-uv.y);else if(k2.x<0.)uv.x=1.-uv.x;
   vec2 d2=max(V-q,q-V-W);float inside=clamp(.5-max(d2.x,d2.y)/(2.*e),0.,1.);
   vec3 tx=pic(set,vec3(clamp(uv,0.,1.),layer),lod/(2.*max(ph.x,.01))).rgb;
   float at_=ink;if(wet)at_+=room*(${SHADOWS}*(mean-dot(tx,LUM))/max(mean,1.-mean)+${(1 - SHADOWS).toFixed(4)}*spots(uv,k5.y));
   if(!isBack){c=mix(c,vec3(.93,.95,.985),on*k5.z);
    c=mix(c,mix(vec3(.78,.16,.06),vec3(1,.80,.73),dot(tx,LUM)*dot(tx,LUM)),on*k5.w*(1.-k2.z*(1.-inside)));}
   c=mix(c,tx,on*at_*(1.-(isBack?0.:k2.z)*(1.-inside)));
  }
  if(!isBack&&k2.w>0.){
   vec2 mid=V+W*.5,hw=W*.5;vec2 d2=abs(q-mid)-hw;float d=length(max(d2,0.))+min(max(d2.x,d2.y),0.);
   float w=max(min(.0104*hs.x,1.6*uS.z*px),.62*px),arm=.17*min(W.x,W.y);
   vec2 far=hw-abs(q-mid);float corner=step(far.x,arm)*step(far.y,arm);
   float line=clamp(.5+(w*mix(.62,1.5,corner)-abs(d))/(2.*e),0.,1.),halo=clamp(.5+(w*mix(1.7,2.7,corner)-abs(d))/(2.*e),0.,1.);
   c=mix(c,vec3(1),halo*k2.w*.75);c=mix(c,vec3(.247,.357,.753),line*k2.w);
  }
  sum+=vec4(c*in_,in_);
 }
 sum/=float(n);
 vec3 c=sum.rgb;c*=mix(vec3(1),vec3(.812,.208,.09)*.72+.28,k3.z);
 float dark=clamp(1.-lit,0.,1.);c*=mix(vec3(1),vec3(.80,.845,.955),dark);
 o=vec4(c*alpha,sum.a*alpha);
}`;
const WORD_V = `#version 300 es
precision highp float;${ROOM}
layout(location=0)in vec4 i0;layout(location=1)in vec4 i1;layout(location=2)in vec4 i2;layout(location=3)in vec4 i3;
out vec2 u;out vec3 wp;flat out vec4 k;flat out float unit;
void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);vec2 l=(i1.xy+q*i1.zw)*i0.w;float c=cos(i3.w),s=sin(i3.w);
 wp=i0.xyz+(i3.y>.5?uR*l.x+uN*l.y:vec3(c*l.x-s*l.y,s*l.x+c*l.y,0));u=mix(i2.xy,i2.zw,q);k=vec4(i3.xyz,1);k.a=i3.z;k.rgb=i3.x<.5?vec3(.078,.094,.169):i3.x<1.5?vec3(.812,.208,.09):i3.x<2.5?vec3(.247,.357,.753):i3.x<3.5?vec3(.231,.294,.525):vec3(1);unit=i0.w;gl_Position=see(wp);}`;
const WORD_F = `#version 300 es
precision highp float;${ROOM}
in vec2 u;in vec3 wp;flat in vec4 k;flat in float unit;uniform sampler2D t;out vec4 o;
void main(){vec2 g=fwidth(u)*vec2(textureSize(t,0));float px=max(max(g.x,g.y),1e-4)/ ${(2 * 14).toFixed(1)};float d=texture(t,u).r-.5,e=min(px*(.62+soft(wp)),.42);
 float a=clamp(.5+d/(2.*e),0.,1.);a=a*a*(3.-2.*a);o=vec4(k.rgb*a*k.a,a*k.a);}`;

/* ---------- letters as distances to their outline, so that they are crisp at any size ---------- */
const EM = 84,
  REACH = 14,
  SHEET = 2048,
  FAR = 1e9;
export function sweep(g, at, step, n, f, v, z) {
  let k = 0;
  v[0] = 0;
  z[0] = -FAR;
  z[1] = FAR;
  for (let q = 0; q < n; q++) f[q] = g[at + q * step];
  for (let q = 1; q < n; q++) {
    let s;
    do s = (f[q] - f[v[k]] + q * q - v[k] * v[k]) / (2 * (q - v[k]));
    while (s <= z[k] && --k > -1);
    v[++k] = q;
    z[k] = s;
    z[k + 1] = FAR;
  }
  for (let q = 0, j = 0; q < n; q++) {
    while (z[j + 1] < q) j++;
    g[at + q * step] = f[v[j]] + (q - v[j]) ** 2;
  }
}
class Letters {
  constructor(gl, font) {
    this.gl = gl;
    this.font = font;
    this.seen = new Map();
    this.x = this.y = this.row = 0;
    this.c = new OffscreenCanvas(256, 256).getContext('2d', { willReadFrequently: true });
    this.c.font = `${EM}px ${font}`;
    this.c.textBaseline = 'alphabetic';
    this.tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.R8, SHEET, SHEET);
    for (const [k, v] of [['MIN_FILTER', 'LINEAR'], ['MAG_FILTER', 'LINEAR'], ['WRAP_S', 'CLAMP_TO_EDGE'], ['WRAP_T', 'CLAMP_TO_EDGE']]) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], gl[v]);
  }
  glyph(ch) {
    let g = this.seen.get(ch);
    if (g) return g;
    const { c, gl } = this,
      m = c.measureText(ch),
      l = Math.ceil(m.actualBoundingBoxLeft) + REACH,
      t = Math.ceil(m.actualBoundingBoxAscent) + REACH,
      w = Math.min(256, l + Math.ceil(m.actualBoundingBoxRight) + REACH),
      h = Math.min(256, t + Math.ceil(m.actualBoundingBoxDescent) + REACH);
    g = { go: m.width / EM };
    this.seen.set(ch, g);
    if (!ch.trim() || w <= 2 * REACH) return g;
    c.clearRect(0, 0, 256, 256);
    c.fillText(ch, l, t);
    const a = c.getImageData(0, 0, w, h).data,
      out = new Float64Array(w * h),
      inn = new Float64Array(w * h),
      n = Math.max(w, h),
      f = new Float64Array(n),
      v = new Uint16Array(n + 1),
      z = new Float64Array(n + 2);
    for (let i = 0; i < w * h; i++) {
      const q = a[4 * i + 3] / 255;
      out[i] = q === 1 ? 0 : q === 0 ? FAR : Math.max(0, 0.5 - q) ** 2;
      inn[i] = q === 1 ? FAR : q === 0 ? 0 : Math.max(0, q - 0.5) ** 2;
    }
    for (const d of [out, inn]) {
      for (let x = 0; x < w; x++) sweep(d, x, w, h, f, v, z);
      for (let y = 0; y < h; y++) sweep(d, y * w, 1, w, f, v, z);
    }
    const bytes = new Uint8Array(w * h);
    for (let i = 0; i < w * h; i++) bytes[i] = Math.round(clamp(0.5 - (Math.sqrt(out[i]) - Math.sqrt(inn[i])) / (2 * REACH)) * 255);
    if (this.x + w > SHEET) {
      this.x = 0;
      this.y += this.row;
      this.row = 0;
    }
    if (this.y + h > SHEET) return g; // the sheet is full: no picture of this letter
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, this.x, this.y, w, h, gl.RED, gl.UNSIGNED_BYTE, bytes);
    Object.assign(g, { x: -l / EM, y: -t / EM, w: w / EM, h: h / EM, u: this.x / SHEET, v: this.y / SHEET, U: (this.x + w) / SHEET, V: (this.y + h) / SHEET });
    this.x += w;
    this.row = Math.max(this.row, h);
    return g;
  }
  width(s) {
    let x = 0;
    for (const ch of s) x += this.glyph(ch).go;
    return x;
  }
}
const COLOURS = { ink: 0, red: 1, blue: 2, ink2: 3, white: 4 };

/* ---------- a slow computer ---------- */
const FINE = [[1, 1], [0.75, 0.75], [0.55, 0.5], [0.45, 0.25]]; // how many pixels, and how much of the blur
/** Decides how fine the pictures are: if they take longer than 22 ms for a second, one step down, and after a longer good time one up again.
 * If two steps have not helped, the pictures are not what is slow, and it stays fine. When nothing moves the picture is as fine as it can be. */
export class Pace {
  constructor() {
    Object.assign(this, { level: 0, rest: false, mean: 0.016, slow: 0, good: 0, wait: 6, first: 0, long: false, off: false });
  }
  /** What is in force now: [pixels, blur]. */
  get now() {
    return FINE[this.rest ? 0 : this.level];
  }
  /** A picture came `s` seconds after the one before (0: it is the first after a rest). True if now has changed. */
  step(s) {
    const was = this.now;
    this.rest = false;
    if (s > 0 && !this.off) {
      const long = s > 0.1;
      s = long && !this.long ? 0.1 : Math.min(s, 1); // one long wait is not a slow computer, two in a row are
      this.long = long;
      this.mean += (s - this.mean) * Math.min(1, s * 5);
      this.slow = this.mean > 0.022 ? this.slow + s : 0;
      this.good = this.mean < 0.018 ? this.good + s : 0;
      if (this.slow >= 1) {
        this.slow = 0;
        if (this.level === 0) this.first = this.mean;
        if (this.level === 2 && this.mean > 0.9 * this.first) Object.assign(this, { off: true, level: 0 });
        else if (this.level < FINE.length - 1) {
          if (this.tried) this.wait = Math.min(60, this.wait * 2); // it was too fine: the next try comes later
          this.level++;
        }
        this.tried = false;
      } else if (this.good >= this.wait && this.level > 0) {
        this.good = 0;
        this.level--;
        this.tried = true;
      }
    }
    return this.now !== was;
  }
  /** Nothing moves any more. */
  quiet() {
    const was = this.now;
    this.rest = true;
    return this.now !== was;
  }
}
const pace = new Pace();
/** Told with every picture by whoever draws them: seconds since the one before, or null when nothing moves. True if it must be drawn again. */
export function keepUp(s) {
  if (!(s === null ? pace.quiet() : pace.step(s))) return false;
  const all = stage();
  [all.fine, all.soft] = pace.now;
  all.size(all.w, all.h);
  return true;
}

/* ---------- the stage ---------- */
export class Stage {
  constructor() {
    this.canvas = document.createElement('canvas');
    this.layers = [];
    this.floor = { on: 1, x: 0, y: 0, step: 24, size: 1 };
    this.dpr = 1;
    const gl = (this.gl = this.canvas.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true, depth: false }));
    if (!gl) return;
    this.make();
    this.canvas.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.lost = true;
    });
  }
  program(vs, fs) {
    const gl = this.gl,
      p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, fs]]) {
      const o = gl.createShader(t);
      gl.shaderSource(o, s);
      gl.compileShader(o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o));
      gl.attachShader(p, o);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
    const at = {},
      n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
    for (let i = 0; i < n; i++) {
      const u = gl.getActiveUniform(p, i).name;
      at[u] = gl.getUniformLocation(p, u);
    }
    return { p, at };
  }
  make() {
    const gl = this.gl;
    this.pFloor = this.program(FLOOR_V, FLOOR_F);
    this.pCard = this.program(CARD_V, CARD_F);
    this.pWord = this.program(WORD_V, WORD_F);
    this.pEdge = this.program(FLOOR_V, EDGE_F);
    gl.useProgram(this.pCard.p);
    for (let i = 0; i < SETS; i++) gl.uniform1i(this.pCard.at['t' + i], i);
    const m = (this.mesh = mesh());
    this.vCard = gl.createVertexArray();
    gl.bindVertexArray(this.vCard);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, m.v, gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 20, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 20, 8);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, m.ix, gl.STATIC_DRAW);
    this.bCard = gl.createBuffer();
    for (let k = 0; k < STRIDE / 4; k++) {
      gl.enableVertexAttribArray(2 + k);
      gl.vertexAttribDivisor(2 + k, 1);
    }
    this.vWord = gl.createVertexArray();
    this.bWord = gl.createBuffer();
    gl.bindVertexArray(this.vWord);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bWord);
    for (let k = 0; k < 4; k++) {
      gl.enableVertexAttribArray(k);
      gl.vertexAttribPointer(k, 4, gl.FLOAT, false, 64, 16 * k);
      gl.vertexAttribDivisor(k, 1);
    }
    this.empty = gl.createVertexArray();
    this.sets = [];
    this.blank = this.sheets(1, 1, 1);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
  sheets(w, h, count) {
    const gl = this.gl,
      tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, Math.floor(Math.log2(Math.max(w, h))) + 1, gl.RGBA8, w, h, count);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D_ARRAY, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return tex;
  }
  /** A set of pictures of one size, `count` of them; up to four sets. set(layer, image) puts one in, ready() ends a batch. */
  pictures(k, { width, height = width, count }) {
    const gl = this.gl,
      tex = this.sheets(width, height, count),
      c = new OffscreenCanvas(width, height).getContext('2d', { alpha: false });
    if (this.sets[k]) gl.deleteTexture(this.sets[k]);
    this.sets[k] = tex;
    return {
      at: (layer) => picture(k, layer),
      set(layer, image) {
        c.imageSmoothingQuality = 'high';
        c.fillStyle = '#fff';
        c.fillRect(0, 0, width, height);
        typeof image === 'function' ? image(c, width, height) : c.drawImage(image, 0, 0, width, height);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex);
        gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, layer, width, height, 1, gl.RGBA, gl.UNSIGNED_BYTE, c.canvas);
      },
      ready() {
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D_ARRAY, tex);
        gl.generateMipmap(gl.TEXTURE_2D_ARRAY);
      },
    };
  }
  /** The room for one film: what it adds and its pictures are its own, and are there while it is the guest. */
  own() {
    return Object.assign(Object.create(this), { layers: [], sets: [] });
  }
  /** A page's own things: { order: 'floor' (on it, under the cards) or 'top', draw(stage, lens, state) }. Returns how to take it away. */
  add(layer) {
    this.layers.push(layer);
    return () => (this.layers = this.layers.filter((l) => l !== layer));
  }
  size(w, h, dpr = Math.min(devicePixelRatio || 1, 2) * (this.fine ?? 1)) {
    Object.assign(this, { w, h, dpr });
    const W = Math.round(w * dpr),
      H = Math.round(h * dpr),
      c = this.canvas;
    if (c.width !== W || c.height !== H) {
      c.width = W;
      c.height = H;
      c.style.width = w + 'px';
      c.style.height = h + 'px';
    }
  }
  /** The numbers every program needs that looks through this camera. */
  use(program, l) {
    const { gl, dpr } = this,
      a = program.at;
    gl.useProgram(program.p);
    gl.uniform3fv(a.uR, l.R);
    gl.uniform3fv(a.uN, l.N);
    gl.uniform3fv(a.uF, l.F);
    gl.uniform3fv(a.uE, l.E);
    gl.uniform4f(a.uC, l.c[0], l.c[1], l.f, 0);
    gl.uniform3f(a.uS, l.w, l.h, dpr);
    gl.uniform2f(a.uB, l.blur, l.sharp);
  }
  /** Draws a state: { cam, cards: a Cards or a list of them, words: [{ s, x, y, z, size, align, colour, alpha, spin }], floor: 0 to 1 }
   * with the free part of the window in `free`. white: { left, top, right, bottom, soft, clear }: so many pixels along the edges are
   * white for the words there, and over `soft` more the scene fades into them; clear: the page behind is seen instead of white; or a list of such.
   * Returns the lens, for finding things on the screen. */
  show(state, free) {
    const { gl } = this,
      l = lens(state.cam, this.w, this.h, free ?? [0, 0, this.w, this.h]);
    l.blur *= this.soft ?? 1;
    this.lens = l;
    if (!gl || this.lost) return l;
    gl.viewport(0, 0, this.canvas.width, this.canvas.height);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    const on = state.floor ?? 1;
    if (on > 0) {
      this.use(this.pFloor, l);
      gl.uniform2f(this.pFloor.at.uH, this.canvas.width, this.canvas.height);
      gl.uniform1f(this.pFloor.at.uA, on);
      gl.uniform4f(this.pFloor.at.uD, this.floor.x, this.floor.y, this.floor.step, this.floor.size);
      gl.bindVertexArray(this.empty);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    }
    const layers = [...this.layers, ...(this.guest?.layers ?? [])];
    for (const y of layers) if (y.order === 'floor') y.draw(this, l, state);
    const flat = (state.words ?? []).filter((w) => !w.top),
      top = (state.words ?? []).filter((w) => w.top);
    if (flat.length) this.words(flat, l);
    for (const c of [state.cards ?? []].flat()) this.cards(c, l);
    for (const y of layers) if (y.order !== 'floor') y.draw(this, l, state);
    if (top.length) this.words(top, l);
    for (const w of [state.white].flat(2)) if (w) this.edges(w);
    gl.bindVertexArray(null);
    return l;
  }
  edges({ left = 0, top = 0, right = 0, bottom = 0, soft = 40, clear }) {
    const { gl, pEdge } = this;
    gl.useProgram(pEdge.p);
    gl.uniform4f(pEdge.at.uW, left, top, right, bottom);
    gl.uniform4f(pEdge.at.uZ, this.canvas.width, this.canvas.height, this.dpr, soft);
    if (clear) gl.blendFunc(gl.ZERO, gl.ONE_MINUS_SRC_ALPHA);
    gl.bindVertexArray(this.empty);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  }
  /** Cards that lie are drawn first, all shadows before all cards; what is lifted comes after, the lowest first, each on its shadow. */
  cards({ data, n }, l) {
    const { gl } = this,
      low = [],
      high = [];
    for (let i = 0; i < n; i++) {
      const o = i * STRIDE;
      if (data[o + AT.alpha] < 0.004) continue;
      if (data[o + 2] < 0.4) low.push(i);
      else high.push([data[o + 2] - 1e-3 * ((data[o] - l.E[0]) * l.F[0] + (data[o + 1] - l.E[1]) * l.F[1]), i]);
    }
    high.sort((a, b) => a[0] - b[0]);
    const all = [...low, ...high.map((h) => h[1])],
      N = all.length;
    if (!N) return;
    if (!this.sorted || this.sorted.length < N * STRIDE) this.sorted = new Float32Array(N * STRIDE);
    all.forEach((i, k) => this.sorted.set(data.subarray(i * STRIDE, (i + 1) * STRIDE), k * STRIDE));
    this.use(this.pCard, l);
    for (let k = SETS - 1; k >= 0; k--) {
      gl.activeTexture(gl.TEXTURE0 + k);
      gl.bindTexture(gl.TEXTURE_2D_ARRAY, (k < FILM && this.guest ? this.guest : this).sets[k] ?? this.blank);
    }
    gl.bindVertexArray(this.vCard);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bCard);
    gl.bufferData(gl.ARRAY_BUFFER, this.sorted.subarray(0, N * STRIDE), gl.DYNAMIC_DRAW);
    const from = (first) => {
        for (let k = 0; k < STRIDE / 4; k++) gl.vertexAttribPointer(2 + k, 4, gl.FLOAT, false, STRIDE * 4, (first * STRIDE + 4 * k) * 4);
      },
      { shadow, ix } = this.mesh;
    if (low.length) {
      from(0);
      gl.drawElementsInstanced(gl.TRIANGLES, shadow, gl.UNSIGNED_SHORT, 0, low.length);
      gl.drawElementsInstanced(gl.TRIANGLES, ix.length - shadow, gl.UNSIGNED_SHORT, shadow * 2, low.length);
    }
    if (high.length) {
      from(low.length);
      gl.drawElementsInstanced(gl.TRIANGLES, ix.length, gl.UNSIGNED_SHORT, 0, high.length);
    }
  }
  /** Loads the letters; call it once the font is there. */
  type(font) {
    this.letters = this.gl && new Letters(this.gl, font);
  }
  words(list, l) {
    const { gl, letters } = this;
    if (!letters) return;
    const out = [];
    for (const { s, x, y, z = 0, size, align = 0, colour = 'ink', alpha = 1, spin = 0, stand = false } of list) {
      if (alpha < 0.004) continue;
      let at = -align * letters.width(s);
      for (const ch of s) {
        const g = letters.glyph(ch);
        if (g.w) out.push(x, y, z, size, at + g.x, g.y, g.w, g.h, g.u, g.v, g.U, g.V, COLOURS[colour], +stand, alpha, spin);
        at += g.go;
      }
    }
    if (!out.length) return;
    this.use(this.pWord, l);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, letters.tex);
    gl.bindVertexArray(this.vWord);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bWord);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(out), gl.DYNAMIC_DRAW);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, out.length / 16);
  }
}
let one;
/** The one stage of the site. stage().gl is null where the browser cannot draw it. */
export const stage = () => (one ??= new Stage());
