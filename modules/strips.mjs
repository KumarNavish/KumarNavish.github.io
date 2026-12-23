/* Strips of paper on the floor, white or red: thick, with soft shadows, lifted at one end, and cut across into as many equal pieces as one likes.
 * A layer of the stage. It draws state.strips, a list of { s: [strip, ...], w: [word, ...] }, one group on the other: first the shadows, then the
 * paper, then the words on it (as those of the stage).
 *
 * A strip: { x, y: the middle of its first end; spin; len, wid;
 *   z: how high it lies; touch: so far from its first end it touches the floor, from there on it bends up with the radius `round` to the angle `up`;
 *   colour: 'white' 'red' 'ink' 'blue' 'line' 'open' (a place that is not filled yet, with a red edge); alpha; shade: strength of its shadow; ends: how round its corners are (1: a disc);
 *   cut: how long one of its pieces is, along it (0: it is whole) }
 *
 * From a few pieces to thousands of hairs nothing jumps: single cuts are drawn as long as there is room for them on the screen; what is finer becomes
 * silk: hairs in bundles, and bundles of bundles, each twice as wide as the last. Only those are seen that are a few pixels wide, and they
 * come and go gently. So there are always lines, never a pattern that is not there. */
import { ROOM } from './stage.mjs';

const N = 48, // pieces along a strip, so that it can bend
  F = 20, // numbers to a strip
  KIND = { white: 0, red: 1, ink: 2, blue: 3, line: 4, open: 5 };

const VERT = `#version 300 es
precision highp float;${ROOM}
layout(location=0)in vec3 m;layout(location=1)in vec4 a;layout(location=2)in vec4 b;layout(location=3)in vec4 c;layout(location=4)in vec4 d;layout(location=5)in vec4 e;
uniform float uT;out vec2 q;out float hi;out vec3 wp;out float lit;flat out vec4 k;flat out vec4 g;flat out float face;out float ang;
// a: x y z spin; b: len wid touch round; c: up kind alpha shade; d: cut ends thick -
void main(){
 float part=m.z,th=d.z,over=0.;
 vec3 mid=vec3(a.xy,a.z);float px=dot(mid-uE,uF)/uC.z,rim=part>1.5?1.5*px+2.5*soft(mid)/uS.z*px:0.;
 float s=m.x*b.x,v=m.y*b.y*.5;
 float w=max(0.,s-b.z),bent=min(w/b.w,c.x),rest=max(0.,w-c.x*b.w);
 float X=min(s,b.z)+b.w*sin(bent)+rest*cos(bent),Z=a.z+b.w*(1.-cos(bent))+rest*sin(bent);
 vec2 n=vec2(-sin(bent),cos(bent));
 lit=1.;ang=bent;hi=Z;face=part;
 if(part<.5){ // the shadow: wider and paler the higher
  float blur=.9*th+.34*Z+1.1*px;s=mix(-2.4*blur,b.x+2.4*blur,m.x);
  float sc=clamp(s,0.,b.x);w=max(0.,sc-b.z);bent=min(w/b.w,c.x);rest=max(0.,w-c.x*b.w);
  X=min(sc,b.z)+b.w*sin(bent)+rest*cos(bent)+(s-sc);Z=a.z+b.w*(1.-cos(bent))+rest*sin(bent);
  blur=.9*th+.34*Z+1.1*px;vec2 z0=vec2(.34,.46)*(Z+.5*th);
  v=m.y*(.5*b.y+2.4*blur);q=vec2(s,v);hi=blur;lit=Z;
  float C=cos(a.w),D=sin(a.w);wp=vec3(a.xy+vec2(C*X-D*v,D*X+C*v)+z0,0.);
 }else{
  if(part>1.5){s=mix(-rim,b.x+rim,m.x);v=m.y*(.5*b.y+rim);X+=(s-m.x*b.x)*cos(bent);}
  q=vec2(s,v);vec2 o=vec2(X,Z)+(part>1.5?n*th:m.y>0.?n*th:vec2(0));
  if(part<1.5){ // the walls: the long one in front, seen when the camera is low
   v=.5*b.y*uT;q.y=v;lit=.74;}
  float C=cos(a.w),D=sin(a.w);wp=vec3(a.xy+vec2(C*o.x-D*v,D*o.x+C*v),o.y);
  if(part>1.5)lit=1.-.16*sin(bent)*(bent<1.57?1.:1.-.4*(bent-1.57));
 }
 k=vec4(b.xy,c.y,c.z);g=vec4(d.x,d.y,c.w,d.w);gl_Position=see(wp);
}`;
const FRAG = `#version 300 es
precision highp float;${ROOM}
in vec2 q;in float hi;in vec3 wp;in float lit;in float ang;flat in vec4 k;flat in vec4 g;flat in float face;out vec4 o;
float hash(float n){return fract(sin(n*12.9898+4.1)*43758.5453);}
float bell(float x){float s=sign(x),a=abs(x);x=1.+(.278393+(.230389+.078108*(a*a))*a)*a;x*=x;return s-s/(x*x);}
float box(vec2 p,vec2 h,float r){vec2 d=abs(p)-h+r;return length(max(d,0.))+min(max(d.x,d.y),0.)-r;}
void main(){
 vec2 h=.5*k.xy,p=vec2(q.x-h.x,q.y);
 float r=max(min(1.6,.5*min(h.x,h.y)),g.y*min(h.x,h.y));
 if(face<.5){
  float b=hi*1.1;float a;
  if(g.y>.5)a=1.-smoothstep(-b,b*1.6,box(p,h,r));
  else a=.25*(bell((p.x+h.x)/b)-bell((p.x-h.x)/b))*(bell((p.y+h.y)/b)-bell((p.y-h.y)/b));
  a*=g.z*k.w*mix(.40,.13,clamp(lit/90.,0.,1.));o=vec4(vec3(.17,.25,.60)*a,a);return;}
 vec2 dx=dFdx(q),dy=dFdy(q);float px=max(length(dx),length(dy)),blur=soft(wp),e=(.55+blur)*px;
 vec3 c=k.z<.5?vec3(1):k.z<1.5?vec3(.835,.213,.092):k.z<2.5?vec3(.078,.094,.169):k.z<3.5?vec3(.247,.357,.753):k.z<4.5?vec3(.70,.77,.94):vec3(1.,.915,.89);
 float a=1.,cut=g.x;bool pale=k.z<.5;
 if(ang>1.571&&k.z>.5&&k.z<1.5)c=vec3(.93,.52,.42); // the back of the red paper
 if(cut>0.){
  float P=cut/px, // how many pixels a piece has
   one=smoothstep(2.6,7.,P),u=q.x/cut,f=fract(u),n=floor(u+1e-4),gap=min(3.,.085*cut),near=min(f,1.-f)*cut;
  if(near==f*cut&&q.x<.5*cut)near=1e6;
  float open=1.-clamp(.5+(near-.5*gap)/(2.*e),0.,1.);
  if(k.x-q.x<.5*cut)open=f>.5?0.:open;
  float tone=(hash(n)-.5)*.05;
  // the edge towards the light shines, the other one is in the shade
  float w=min(1.5*px+.6,.12*cut),lite=clamp(1.-abs(f*cut-.5*gap-w)/(1.2*w),0.,1.),dark=clamp(1.-abs((1.-f)*cut-.5*gap-w)/(1.4*w),0.,1.);
  vec3 piece=c*(1.+tone-.05*(q.y/k.y))+(pale?vec3(-.03,-.02,0.)*dark:vec3(.10,.07,.05)*lite-vec3(.10,.03,.02)*dark);
  // silk: hairs that swing a little, in bundles; a bright band where the light meets them
  float t=0.,L=log2(max(P,1e-7)),first=max(1.,floor(1.2-L)),y=q.y/k.y,s=q.x+2.6*sin(3.1*y+.021*q.x)*(1.-one);
  for(float i=0.;i<4.;i++){
   float m=first+i,at=L+m,wt=smoothstep(.8,2.,at)*(1.-smoothstep(3.2,5.2,at));if(wt<=0.)continue;
   float U=s/cut*exp2(-m),id=floor(U),z=U-id;
   t+=wt*(mix(hash(id+91.7*m),hash(id+1.+91.7*m),z*z*(3.-2.*z))-.5+.22*cos(6.2832*z));}
  float S=q.x/max(k.y,1.),way=y+.13+.05*sin(1.9*S+.6)+.028*sin(4.7*S)+.03*t;
  float shine=exp(-way*way/.016)+.3*exp(-pow(way-.40,2.)/.006),turn_=smoothstep(.28,.5,abs(y));
  vec3 silk=pale?mix(vec3(1),vec3(.70,.78,.95),clamp(.32-.30*t+.16*turn_-.20*shine,0.,1.)):c*(1.+.15*t-.15*turn_)+vec3(.12,.12,.10)*shine*(1.+.7*t);
  c=mix(silk,piece,one);
  a*=1.-open*one;
  // hairs are never all equally long
  h.y-=(1.-one)*min(2.4,.02*k.y)*(pale?.6-.7*t:.8-1.1*t);r*=one;
 }
 float d=box(p,vec2(h.x,max(h.y,.42*px)),min(r,h.y));
 a*=clamp(.5-d/(2.*e),0.,1.);
 if(face<1.5){if(g.y>.5)discard;c=pale?vec3(.74,.80,.93):c*.72;a=1.;}
 else{
  if(k.z<1.5&&cut<=0.){ // the rim of the paper
   float w=max(1.1*px,.7),line=clamp(1.-abs(d+w*.6)/w,0.,1.);
   if(!pale)c*=1.02-.07*(q.y/k.y);
   c=pale?mix(c,vec3(.74,.795,.925),line*.9):c+vec3(.09,.05,.04)*line*step(p.x+p.y*2.,0.)-vec3(.09,.02,.01)*line*step(0.,p.x+p.y*2.);}
  if(k.z>4.5)c=mix(c,vec3(.835,.213,.092),clamp(1.-(abs(d+1.4*px)-.7*px)/px,0.,1.));
  c*=mix(vec3(1),vec3(lit,lit*1.01,min(1.,lit*1.05)),1.);}
 a*=k.w;o=vec4(c*a,a);
}`;

export class Strips {
  constructor(stage) {
    const { gl } = (this.stage = stage);
    this.program = stage.program(VERT, FRAG);
    this.vao = gl.createVertexArray();
    gl.bindVertexArray(this.vao);
    // along 0 to 1, across -1 to 1, the part: 0 shadow, 1 the wall in front, 2 the top
    const v = [],
      ix = [];
    this.parts = [0, 1, 2].map((part) => {
      const at = v.length / 3,
        from = ix.length;
      for (let i = 0; i <= N; i++) v.push(i / N, -1, part, i / N, 1, part);
      for (let i = 0; i < N; i++) ix.push(at + 2 * i, at + 2 * i + 1, at + 2 * i + 2, at + 2 * i + 2, at + 2 * i + 1, at + 2 * i + 3);
      return [2 * from, ix.length - from];
    });
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 0, 0);
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(ix), gl.STATIC_DRAW);
    this.buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
    for (let k = 0; k < F / 4; k++) {
      gl.enableVertexAttribArray(1 + k);
      gl.vertexAttribPointer(1 + k, 4, gl.FLOAT, false, F * 4, 16 * k);
      gl.vertexAttribDivisor(1 + k, 1);
    }
    gl.bindVertexArray(null);
    stage.add({ order: 'floor', draw: (stage, lens, state) => state.strips && this.draw(stage, lens, state.strips, state.come ?? 1) });
  }
  draw(stage, lens, groups, come) {
    const { gl } = stage;
    for (const { s, w } of groups) {
      const all = s.filter((o) => (o.alpha ?? 1) * come > 0.004 && o.len > 0 && o.wid > 0),
        data = new Float32Array(all.length * F);
      all.forEach((o, i) => {
        const { x, y, z = 0, spin = 0, len, wid, touch = 1e6, round = 100, up = 0, colour = 'white', alpha = 1, shade = 1, cut = 0, ends = 0, thick = 1.8 } = o;
        data.set([x, y, z, spin, len, wid, Math.min(touch, len), round, up, KIND[colour], alpha * come, shade, cut, ends, thick, 0], i * F);
      });
      if (all.length) {
        stage.use(this.program, lens);
        gl.uniform1f(this.program.at.uT, 1);
        gl.bindVertexArray(this.vao);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.buffer);
        gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
        for (const [at, n] of this.parts) gl.drawElementsInstanced(gl.TRIANGLES, n, gl.UNSIGNED_SHORT, at, all.length);
      }
      if (w?.length) stage.words(come < 1 ? w.map((o) => ({ ...o, alpha: (o.alpha ?? 1) * come })) : w, lens);
    }
  }
}
