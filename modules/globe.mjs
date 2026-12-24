// The globe as a layer of the stage, and clocks. state.globe is the sphere with its links, state.dials the clocks and watches, wherever
// they are: on the globe, in the air, on the floor. The globe hides what is behind it.
import { ROOM, clamp, mix, sweep } from './stage.mjs';

const RAD = Math.PI / 180;
/** The place of a longitude and latitude on a sphere of radius 1: x to 0 degrees, y to 90 east, z to the north pole. */
export const onGlobe = (lon, lat) => [Math.cos(lat * RAD) * Math.cos(lon * RAD), Math.cos(lat * RAD) * Math.sin(lon * RAD), Math.sin(lat * RAD)];
/** How the globe is turned so that lon, lat is on top (towards the camera) and north is up the page. Three rows. */
export function turned(lon, lat, roll = 0) {
  const [a, b, c, d] = [Math.cos(lon * RAD), Math.sin(lon * RAD), Math.cos(lat * RAD), Math.sin(lat * RAD)],
    east = [-b, a, 0],
    south = [d * a, d * b, -c],
    [p, q] = [Math.cos(roll * RAD), Math.sin(roll * RAD)];
  return [east.map((v, i) => v * p - south[i] * q), east.map((v, i) => v * q + south[i] * p), [c * a, c * b, d]];
}
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** Turns a point or a direction of the globe into the room. */
export const turn = (m, v) => [dot(m[0], v), dot(m[1], v), dot(m[2], v)];
const wrap = (d) => ((((d + 180) % 360) + 360) % 360) - 180;
/** The middle of the shortest way for a moving middle of the picture. */
export const between = ([a, b], [c, d], u) => [a + wrap(c - a) * u, mix(b, d, u)];

/** The way between two cities [lon, lat]: the shortest, but never over a pole, where north would spin. at(u): [lon, lat]. */
export function way([a, b], [c, d]) {
  const A = onGlobe(a, b),
    B = onGlobe(c, d),
    w = Math.acos(clamp(dot(A, B), -1, 1)),
    far = wrap(c - a),
    great = (u) => {
      const s = Math.sin(w),
        p = [0, 1, 2].map((i) => (A[i] * Math.sin((1 - u) * w) + B[i] * Math.sin(u * w)) / s);
      return [Math.atan2(p[1], p[0]) / RAD, Math.asin(clamp(p[2], -1, 1)) / RAD];
    };
  let high = 0;
  for (let i = 1; i < 20; i++) high = Math.max(high, Math.abs(great(i / 20)[1]));
  const at = high < 64 ? great : (u) => [a + far * u, mix(b, d, u) + Math.sign(b + d || 1) * (62 - Math.abs(b + d) / 2) * 0.62 * Math.sin(Math.PI * u)];
  return { at, long: (w * 180) / Math.PI, high: 0.03 + 0.13 * Math.min(1, w / 2.4) };
}
/** How high above the ground a link runs, as a part of the radius. */
export const height = (l, u) => 0.012 + l.high * Math.sin(Math.PI * u) ** 0.8;

/** The coast as distances, in degrees of the flat map: positive on land. */
function coast(world, W, H) {
  const c = new OffscreenCanvas(W, H).getContext('2d', { willReadFrequently: true });
  for (const l of world) {
    c.beginPath();
    for (let i = 0; i < l.length; i += 2) c.lineTo(((l[i] / 10 + 180) / 360) * W, ((90 - l[i + 1] / 10) / 180) * H);
    c.closePath();
    c.fill();
  }
  const a = c.getImageData(0, 0, W, H).data,
    out = new Float64Array(W * H),
    inn = new Float64Array(W * H),
    f = new Float64Array(W),
    v = new Uint16Array(W + 1),
    z = new Float64Array(W + 2);
  for (let i = 0; i < W * H; i++) {
    const q = a[4 * i + 3] / 255;
    out[i] = q === 1 ? 0 : q === 0 ? 1e9 : Math.max(0, 0.5 - q) ** 2;
    inn[i] = q === 1 ? 1e9 : q === 0 ? 0 : Math.max(0, q - 0.5) ** 2;
  }
  for (const d of [out, inn]) {
    for (let x = 0; x < W; x++) sweep(d, x, W, H, f, v, z);
    for (let y = 0; y < H; y++) sweep(d, y * W, 1, W, f, v, z);
  }
  const deg = 360 / W,
    bytes = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) bytes[i] = Math.round(255 * clamp(0.5 + ((Math.sqrt(inn[i]) - Math.sqrt(out[i])) * deg) / 8));
  return bytes;
}

const BALL = `uniform vec4 uG;
// 1 where the globe hides a point of the room
float hidden(vec3 p){if(uG.w<=0.)return 0.;vec3 d=p-uE;float L=length(d);d/=L;vec3 c=uG.xyz-uE;float b=dot(c,d),q=sqrt(max(dot(c,c)-b*b,0.)),px=L/uC.z/uS.z;
 if(b-sqrt(max(uG.w*uG.w-q*q,0.))>L-.006*uG.w)return 0.;return clamp(.5+(uG.w-q)/px,0.,1.);}
`;
const FULL_V = `#version 300 es
void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*4.-1.;gl_Position=vec4(q,0,1);}`;
const SPHERE_F = `#version 300 es
precision highp float;${ROOM}${BALL}
uniform vec2 uH;uniform mat3 uT;uniform float uA;uniform sampler2D uL;out vec4 o;
float land(vec2 g){return (texture(uL,vec2(g.x/360.+.5,.5-g.y/180.)).r-.5)*8.;}
void main(){
 vec2 s=vec2(gl_FragCoord.x,uH.y-gl_FragCoord.y)/uS.z;
 vec3 r=normalize(uF+((s.x-uC.x)*uR+(s.y-uC.y)*uN)/uC.z),c=uG.xyz-uE;
 float R=uG.w,b=dot(c,r),q=sqrt(max(dot(c,c)-b*b,0.)),px=b/uC.z/uS.z,lim=soft(uE+r*b);
 // its shadow on the floor
 vec4 sh=vec4(0);
 if(r.z<-1e-4){
  vec3 p=uE-r*uE.z/r.z;vec2 L=vec2(.34,.46);float k=length(L);L/=k;
  vec2 d=p.xy-uG.xy-L*k*uG.z;d=vec2(dot(d,L)/sqrt(1.+k*k),dot(d,vec2(-L.y,L.x)));
  float a=.15*(1.-smoothstep(.45,1.5,length(d)/R));sh=vec4(vec3(.17,.25,.60)*a,a);
 }
 float on=clamp(.5+(R-q)/(px*(1.+1.6*lim)),0.,1.);
 vec3 col=vec3(1);
 if(on>0.){
  float h=sqrt(max(R*R-q*q,0.));vec3 P=uE+r*(b-h),n=(P-uG.xyz)/R,g=n*uT;
  float face=max(dot(n,-r),.12),u=px/face/R*57.2958,bl=u*soft(P);
  vec2 at=vec2(atan(g.y,g.x),asin(clamp(g.z,-1.,1.)))*57.2958;
  float cl=max(cos(at.y/57.2958),.05);
  // dots on the sea, as on the floor
  float row=floor(at.y/5.+.5)*5.,m=max(1.,floor(72.*cos(row/57.2958)+.5)),dl=(fract(at.x/360.*m+.5)-.5)*360./m*cl;
  float dd=length(vec2(dl,at.y-row)),rr=.27,e=.7*u+bl*.5;
  float ink=clamp((rr+e-dd)/(2.*e),0.,1.);ink*=ink*(3.-2.*ink);ink*=min(1.,rr*rr*1.6/((rr+.55*bl)*(rr+.55*bl)))*smoothstep(.34,.12,u/5.);
  col=mix(col,vec3(.845,.868,.945),ink);
  float f=.35,d=land(at);
  vec2 gr=vec2(land(at+vec2(f,0))-land(at-vec2(f,0)),land(at+vec2(0,f))-land(at-vec2(0,f)))/(2.*f);
  float dist=d/max(length(vec2(gr.x/cl,gr.y)),.25);
  if(abs(d)>3.9)dist=sign(d)*8.;
  float w=.75*u+bl*.8;
  // the land lies a little higher than the sea: a soft edge of depth on the far side from the light
  float ds=land(at+vec2(-.9/cl,.9));
  col=mix(col,vec3(.80,.84,.95),.62*smoothstep(-1.1-bl,.5+bl*.5,ds)*(1.-clamp(.5+dist/(2.*w),0.,1.)));
  col=mix(col,vec3(.882,.906,.973),clamp(.5+dist/(2.*w),0.,1.));
  float line=.085+.35*u;col=mix(col,vec3(.42,.49,.74),clamp(.5+(line-abs(dist))/(2.*w),0.,1.)*min(1.,line/(line+bl*.8)));
  float lit=dot(n,normalize(vec3(-.34,-.46,1.)));
  col*=mix(vec3(.80,.845,.955),vec3(1),smoothstep(-.35,.75,lit));
  col=mix(col,vec3(.70,.76,.92),.55*pow(1.-dot(n,-r),3.));
 }
 vec4 ball=vec4(col*on,on);o=(ball+sh*(1.-on))*uA;
}`;
const LINK_V = `#version 300 es
precision highp float;${ROOM}${BALL}
layout(location=0)in vec4 a;layout(location=1)in vec4 b;layout(location=2)in float id;
uniform mat3 uT;uniform vec4 uK[80];uniform vec4 uPull;uniform vec2 uWho;out vec3 wp;out vec2 k;flat out vec4 col;flat out vec4 run;out float half_;
vec2 px(vec4 q){return vec2(q.x,-q.y)/q.w*uS.xy*.5;}
void main(){int i=int(id);col=uK[2*i];run=uK[2*i+1];
 float v=a.w+1./64.;vec3 p=uG.xyz+uG.w*(uT*a.xyz)*(1.+run.w*sin(3.14159*min(1.,a.w))),q=uG.xyz+uG.w*(uT*b.xyz)*(1.+run.w*sin(3.14159*min(1.,v)));
 if(id==uWho.x||id==uWho.y){p+=uPull.xyz*max(0.,min(a.w/uPull.w,(1.-a.w)/(1.-uPull.w)));q+=uPull.xyz*max(0.,min(v/uPull.w,(1.-v)/(1.-uPull.w)));}
 vec4 P=see(p),Q=see(q);vec2 d=px(Q)-px(P);float l=length(d);d=l>1e-4?d/l:vec2(1,0);
 float s=soft(p)/uS.z,h=run.z*.5+1.+s*1.4;vec2 n=vec2(-d.y,d.x)*b.w*h;
 P.xy+=vec2(n.x,-n.y)/uS.xy*2.*P.w;wp=p;k=vec2(a.w,b.w*h);half_=run.z*.5;gl_Position=P;}`;
const LINK_F = `#version 300 es
precision highp float;${ROOM}${BALL}
in vec3 wp;in vec2 k;flat in vec4 col;flat in vec4 run;in float half_;out vec4 o;
void main(){if(k.x<run.x||k.x>run.y)discard;float s=soft(wp)/uS.z,e=.5/uS.z+s*.8;
 float a=clamp(.5+(half_-abs(k.y))/(2.*e),0.,1.);a=a*a*(3.-2.*a)*min(1.,(half_+.3)/(half_+s*.55));a*=col.a*(1.-hidden(wp));o=vec4(col.rgb*a,a);}`;
/** What a clock has; anything not given is as here. */
const DIAL = {
  x: 0, y: 0, z: 0, r: 20,
  ax: 1, ay: 0, az: 0, // to three o'clock
  strap: 0, // how far its strap reaches, in radii; 0: a clock without one
  bx: 0, by: 1, bz: 0, // to six o'clock
  alpha: 1,
  hour: 10, // where the hour hand is, 0 to 12
  minute: 0, // and the minute hand, 0 to 1
  wrong: 0, // so many hours a watch is off: the red wedge
  off: 0, // and its minute hand, in turns
  up: 0, // how high it is over what it throws its shadow on
  shade: 1,
  dark: 0, // 1: dark face, white hands
  ring: 1, // strength of its outline
};
const KEYS = Object.keys(DIAL),
  STRIDE = KEYS.length,
  AT = Object.fromEntries(KEYS.map((k, i) => [k, i]));
export class Dials {
  constructor(n) {
    this.n = n;
    this.data = new Float32Array(n * STRIDE);
    for (let i = 0; i < n; i++) this.set(i, DIAL);
  }
  set(i, o) {
    for (const k in o) this.data[i * STRIDE + AT[k]] = o[k];
  }
  get(i, k) {
    return this.data[i * STRIDE + AT[k]];
  }
}
const DIAL_V = `#version 300 es
precision highp float;${ROOM}
layout(location=0)in vec4 i0;layout(location=1)in vec4 i1;layout(location=2)in vec4 i2;layout(location=3)in vec4 i3;layout(location=4)in vec4 i4;
uniform int uP;out vec2 p;out vec3 wp;flat out vec4 k0;flat out vec4 k1;flat out vec4 k2;flat out int part;
void main(){
 int v=gl_VertexID%6;part=uP+gl_VertexID/6;vec2 q=vec2(v==1||v==2||v==4,v==2||v==4||v==5)*2.-1.;
 float r=i0.w,h=i4.x;vec3 A=i1.xyz,B=i2.xyz,n=normalize(cross(A,B)),c=i0.xyz;
 vec2 e=vec2(1,max(1.,i1.w));float g=.06+1.4*soft(c)/uS.z*dot(c-uE,uF)/uC.z/r;
 if(part==0){vec3 L=vec3(.34,.46,0.);L-=n*dot(L,n);c+=-n*(h-.3)+L*h;g=.10+min(.5*h/r,3.);k2=vec4(h/r,i4.y,g,0);e+=g*1.6;}
 else{if(part==1)c-=n*r*.09;e+=g;}
 p=q*e;wp=c+(A*p.x+B*p.y)*r;k0=i3;k1=vec4(i1.w,i2.w,i4.z,i4.w);
 if(part>0)k2=vec4(0);
 gl_Position=see(wp);
}`;
const DIAL_F = `#version 300 es
precision highp float;${ROOM}${BALL}
in vec2 p;in vec3 wp;flat in vec4 k0;flat in vec4 k1;flat in vec4 k2;flat in int part;out vec4 o;
const vec3 INK=vec3(.078,.094,.169),RED=vec3(.812,.208,.09);const float PI=3.14159265;
float cov(float d,float e){return clamp(.5-d/(2.*e),0.,1.);}
float seg(vec2 q,vec2 a,vec2 b){vec2 v=b-a;return length(q-a-v*clamp(dot(q-a,v)/dot(v,v),0.,1.));}
float band(vec2 q){float w=.50-.07*smoothstep(.9,2.4,abs(q.y));vec2 d=abs(q)-vec2(w,k1.x)+.1;return length(max(d,0.))+min(max(d.x,d.y),0.)-.1;}
vec4 over(vec4 a,vec3 c,float k){return a*(1.-k)+vec4(c*k,k);}
uniform float uD;
vec4 face(vec2 q,float e,float fine){
 vec4 c=vec4(0);float l=length(q),dark=k1.z>.999?1.:k1.z<.001?0.:cov((1.-k1.z)*1.05-l,e); // the light face opens from the middle, never through grey
 float in_=cov(l-1.,e);if(in_<=0.)return c;
 vec3 pap=mix(vec3(1),INK,dark),ink=mix(INK,vec3(1),dark);
 vec4 f=vec4(pap,1);
 float th=atan(q.x,-q.y),w=k0.z*PI/6.,a0=k0.x*PI/6.;
 if(abs(k0.z)>1e-3){float x=th-a0-w*.5;x=abs(x-2.*PI*floor(x/(2.*PI)+.5))-abs(w)*.5;f=over(f,RED,cov(x*l,e)*cov(l-.86,e));}
 // the hours
 float s=floor(th/(PI/6.)+.5),t=s*PI/6.,big=step(.5,1.-mod(s,3.));vec2 u=vec2(sin(t),-cos(t));
 f=over(f,ink,cov(seg(q,u*mix(.79,.73,big),u*.85)-mix(.018,.034,big),e)*mix(fine,1.,big));
 f=over(f,mix(vec3(.23,.29,.525),INK,dark),cov(abs(l-.955)-.045,e)*k1.w);
 float m=k0.y*2.*PI;vec2 M=vec2(sin(m),-cos(m)),H=vec2(sin(a0),-cos(a0));
 f=over(f,ink,cov(seg(q,vec2(0),M*.70)-.036,e));
 if(abs(k0.w)>1e-3){float m2=(k0.y+k0.w)*2.*PI;f=over(f,RED,cov(seg(q,vec2(0),vec2(sin(m2),-cos(m2))*.70)-.036,e));}
 f=over(f,ink,cov(seg(q,vec2(0),H*.46)-.062,e));f=over(f,ink,cov(l-.085,e));
 return over(c,f.rgb,in_);
}
void main(){
 float see_=k1.y*(1.-hidden(wp));if(see_<=.003)discard;
 vec2 ax=dFdx(p),ay=dFdy(p);float px=max(length(ax),length(ay)),r=soft(wp);
 if(part==0){float d=min(length(p)-1.,k1.x>1.?band(p):9.),g=k2.z;float a=k2.y*mix(.36,.11,min(1.,k2.x*.6))*(1.-smoothstep(-g,g*1.5,d))*see_;o=vec4(vec3(.17,.25,.60)*a,a);return;}
 if(part==1){float e=.6*px*(1.+1.4*r);vec4 c=vec4(0);
  if(k1.x>1.){c=over(c,mix(vec3(.66,.725,.905),vec3(.79,.838,.955),cov(abs(p.x)-.36,e)),cov(band(p),e));c.rgb*=1.-.13*(1.-smoothstep(1.,1.3,length(p-vec2(.07,.1))));}
  c=over(c,mix(vec3(.52,.60,.84),vec3(.16,.19,.33),k1.z),cov(length(p)-1.,e));o=c*see_;return;}
 int n=r<.8?1:r<4.?12:20;float e=n==1?.6*px:max(.6,1.15*r/sqrt(float(n)))*px,fine=smoothstep(.075,.04,px);
 vec4 s=vec4(0);
 for(int i=0;i<n;i++){vec2 q=p;if(n>1){float a=2.39996*float(i),d=r*sqrt((float(i)+.5)/float(n));q+=ax*cos(a)*d+ay*sin(a)*d;}s+=face(q,e,fine);}
 o=s/float(n)*see_;
}`;

/** The layer. world: data/world.json. ways: [way, ...]; each is there twice, for the thread and for the red that lies on it, drawn as state.globe.links = [{ colour: [r, g, b], alpha, from, to, width, sway }, ...]
 * sway: so much of the radius its middle stands out as it swings. globe.pull: { k, u, by: [x, y, z] }: link k is pulled away by a hand at u of its way. */
const STEPS = 64;
export class Globe {
  constructor(stage, world, ways) {
    const links = [...ways, ...ways];
    const gl = stage.gl;
    this.order = 'floor';
    this.n = links.length;
    this.pBall = stage.program(FULL_V, SPHERE_F);
    this.pLink = stage.program(LINK_V, LINK_F);
    this.pDial = stage.program(DIAL_V, DIAL_F);
    this.empty = gl.createVertexArray();
    const W = 2048;
    this.map = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.map);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, W, W / 2, 0, gl.RED, gl.UNSIGNED_BYTE, coast(world, W, W / 2));
    for (const [k, v] of [['MIN_FILTER', 'LINEAR'], ['MAG_FILTER', 'LINEAR'], ['WRAP_S', 'REPEAT'], ['WRAP_T', 'CLAMP_TO_EDGE']]) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], gl[v]);
    const v = [];
    links.forEach((l, id) => {
      const P = Array.from({ length: STEPS + 2 }, (_, i) => onGlobe(...l.at(Math.min(1.02, i / STEPS))).map((q) => q * (1 + height(l, clamp(i / STEPS)))));
      for (let i = 0; i < STEPS; i++)
        for (const [j, s] of [[0, -1], [0, 1], [1, -1], [1, -1], [0, 1], [1, 1]]) v.push(...P[i + j], (i + j) / STEPS, ...P[i + j + 1], s, id);
    });
    this.vLink = gl.createVertexArray();
    gl.bindVertexArray(this.vLink);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
    [[0, 4, 0], [1, 4, 16], [2, 1, 32]].forEach(([i, n, at]) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, n, gl.FLOAT, false, 36, at);
    });
    this.vDial = gl.createVertexArray();
    this.bDial = gl.createBuffer();
    gl.bindVertexArray(this.vDial);
    for (let i = 0; i < 5; i++) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribDivisor(i, 1);
    }
    gl.bindVertexArray(null);
  }
  draw(stage, lens, { globe: g, dials, layer, come = 1 }) {
    if (layer !== this || come < 0.004) return; // another film is on the stage, or this one is not here yet
    this.come = come;
    if (come < 1) g = { ...g, alpha: g.alpha * come };
    const { gl } = stage,
      low = [],
      high = [];
    if (dials)
      for (let i = 0; i < dials.n; i++) {
        const o = i * STRIDE;
        if (dials.data[o + AT.alpha] < 0.004) continue;
        const z = dials.data[o + 2];
        z < 0.4 ? low.push([0, i]) : high.push([z, i]);
      }
    high.sort((a, b) => a[0] - b[0]);
    if (low.length) this.dials(stage, lens, g, dials, low, true);
    if (g?.alpha > 0.003) {
      const T = [0, 1, 2].flatMap((i) => [0, 1, 2].map((j) => g.turn[j][i])); // columns
      stage.use(this.pBall, lens);
      const a = this.pBall.at;
      gl.uniform4f(a.uG, g.x, g.y, g.z, g.r);
      gl.uniform2f(a.uH, stage.canvas.width, stage.canvas.height);
      gl.uniform1f(a.uA, g.alpha);
      gl.uniformMatrix3fv(a.uT, false, T);
      gl.uniform1i(a.uL, 0);
      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, this.map);
      gl.bindVertexArray(this.empty);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (g.links) {
        const K = new Float32Array(80 * 4);
        g.links.forEach((l, i) => K.set([...l.colour, l.alpha * g.alpha, l.from ?? 0, l.to ?? 1, l.width, l.sway ?? 0], 8 * i));
        stage.use(this.pLink, lens);
        const b = this.pLink.at;
        gl.uniform4f(b.uG, g.x, g.y, g.z, g.r);
        gl.uniformMatrix3fv(b.uT, false, T);
        gl.uniform4fv(b['uK[0]'], K);
        gl.uniform2f(b.uWho, ...(g.pull ? [g.pull.k, g.pull.k + this.n / 2] : [-1, -1]));
        gl.uniform4f(b.uPull, ...(g.pull ? [...g.pull.by, g.pull.u] : [0, 0, 0, 0.5]));
        gl.bindVertexArray(this.vLink);
        gl.drawArrays(gl.TRIANGLES, 0, this.n * STEPS * 6);
      }
    }
    if (high.length) this.dials(stage, lens, g, dials, high, false);
  }
  dials(stage, lens, g, { data }, list, flat) {
    const { gl } = stage,
      out = new Float32Array(list.length * STRIDE);
    list.forEach(([, i], k) => {
      out.set(data.subarray(i * STRIDE, (i + 1) * STRIDE), k * STRIDE);
      out[k * STRIDE + AT.alpha] *= this.come;
    });
    stage.use(this.pDial, lens);
    const a = this.pDial.at;
    gl.uniform4f(a.uG, g?.x ?? 0, g?.y ?? 0, g?.z ?? 0, g?.alpha > 0.5 ? g.r : 0);
    gl.bindVertexArray(this.vDial);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bDial);
    gl.bufferData(gl.ARRAY_BUFFER, out, gl.DYNAMIC_DRAW);
    for (let i = 0; i < 5; i++) gl.vertexAttribPointer(i, 4, gl.FLOAT, false, STRIDE * 4, i * 16);
    // on the floor all shadows come before all clocks
    for (const [from, n] of flat ? [[0, 6], [1, 12]] : [[0, 18]]) {
      gl.uniform1i(a.uP, from);
      gl.drawArraysInstanced(gl.TRIANGLES, 0, n, list.length);
    }
  }
}
