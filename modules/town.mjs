/* A small table in real time, that becomes a photograph as soon as it rests. WebGL2, no library.
 * On it: blocks (a hundred thousand and more), strips of paper, glass marbles, panes of glass, prints on the paper of the table.
 * Rest: each frame has light from ONE direction, with one true shadow map; a third of them from the sun's disc, half from the sky, the others up from the white
 * paper. Pixel and lens move a little each time. The mean of them is the picture. Six frames are one round: after each round the paper is exactly white.
 * Motion: eight fixed directions at once, with soft edges. The weights are the same, so the two pictures are alike, and one goes over into the other.
 * Units: a letter on a strip is about one high. x right, y away from the visitor, z up.
 *
 * THE TABLE
 *   town = new Town(canvas); town.resize(w, h) in pixels of the canvas; town.frame(scene, moving) draws one frame and is true while more frames make it better
 *   group = town.blocks({ at, size, look, near, fine, cast })   any number of times; four numbers for each block:
 *       at    x, y, turn, seed (0 to 1)
 *       size  half width, half depth, A, B      A and B: two states of its height, or two scores
 *       look  red, green, blue (linear light), and what it is: 0 stone, 1 wood, 2 and 3 wood with blue or red ink on top, 4 a photo on top of a white card,
 *             5 a paper that stands, with its picture on the front
 *       near  only the first so many can be lifted, bear a word (the first 48) or a photo: group.lift holds x, y, z to add, and the number of its photo
 *       fine  the first so many have round edges (all near ones, if left out); cast: only the first so many throw a shadow (all, if left out)
 *     group.sizes may be changed; then group.scored() sends it
 *   scene {
 *     cam     { at: [x, y, z], far, yaw, pitch, lens (degrees), shift: moves the picture, in halves of the window }
 *     blocks  [{ of: group, t, late, wood, words, swap, photos, grid, shift, grow, pour, only }]    all but `of` and `t` may be left out
 *         t      [0, 0, 0, u]: heights go straight from A (u = 0) to B (u = 1), in units
 *                [1 / setting, worth A, worth B, u]: scores: height x ground = wood x worth x exp(score / setting)
 *         late   the same as t, a moment ago: every block follows between the two at its own pace, so that no two move as one
 *         words  a sheet of 8 x 12 words (town.ink); photos: a texture (town.photos) with grid: [columns, rows] of square photos; paler: 0 to 1
 *         shift  [x, y, z] of the whole group; grow: 0 to 1, all heights; pour: [x, y, u, n]: all but the first n flow to one place; only: the first so many are there
 *     strips  [{ at: [x, y, turn, z], size: [length, width, curl, curl], text, seed, bare }]      bare: 0 to 1, so much of it, from the left, has no ink yet
 *     meshes  [{ shape: town.mesh(...), at: [x, y, turn, z] }]
 *     balls   [{ at: [x, y, z], r, glass: [r, g, b], roll: 3 x 3 }]      at most six
 *     panes   [{ at: [x, y, z of its foot, turn], half: [w, d, h / 2], glass: [r, g, b] }]
 *     faint: 0 to 1, how far the print on the table has gone
 *     print, printAt, line, ink, away, crowd, blur, edge: see town-words.mjs
 *   }
 * THE FILM on it: town-film.mjs. There is the player, the hand that turns the table, and what a film has to have. */

export const ROUND = 6,
  REST = 96; // frames until it is a photograph
const BLUE = [0.05, 0.2, 0.86], // glass
  STILL = [1, 0, 0, 0, 1, 0, 0, 0, 1];
const LAYERS = 8,
  KIND = [0, 1, 1, 0, 1, 2]; // the directions of one round: sun, sky, or up from the paper
// The light. Sun and sky together are white on the paper, so paper in the open is 255.
const SUN = [0.455, 0.41, 0.29],
  SKY = SUN.map((v) => 1 - v),
  PAPER = [0.7, 0.68, 0.66], // what comes back from the paper
  NEAR = [0.31, 0.29, 0.31], // and from the things that stand in the way of the sky
  PALE = [0.44, 0.53, 0.82], // on paper: so its shadows are blue violet, never grey
  AIM = unit([0.64, -0.42, 0.62]);

function unit(v) {
  const l = Math.hypot(...v);
  return v.map((x) => x / l);
}
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
/** a times b, both in columns. */
function times(a, b) {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[4 * c + r] += a[4 * k + r] * b[4 * c + k];
  return o;
}
/** Evenly strewn numbers: the i-th of them in base b. */
function strewn(i, b) {
  let f = 1,
    r = 0;
  for (i++; i > 0; i = Math.floor(i / b)) r += (f /= b) * (i % b);
  return r;
}
/** The direction to the light in frame i, and its kind. */
export function ray(i) {
  const k = KIND[i % ROUND],
    n = Math.floor(i / ROUND) * KIND.filter((v) => v === k).length + KIND.slice(0, i % ROUND).filter((v) => v === k).length,
    u = strewn(n, 2),
    v = strewn(n, 3) * 2 * Math.PI;
  if (k === 0) {
    const s = unit(cross(AIM, [0, 0, 1])),
      t = cross(s, AIM),
      r = 0.05 * Math.sqrt(u);
    return { k, d: unit(AIM.map((a, j) => a + r * (Math.cos(v) * s[j] + Math.sin(v) * t[j]))) };
  }
  const z = Math.sqrt(0.03 + 0.97 * u),
    q = Math.sqrt(1 - z * z);
  return { k, d: [q * Math.cos(v), q * Math.sin(v), k === 2 ? -z : z] };
}
/** The eight directions of a moving picture: { d, k, w: weight, soft: how wide its edge is }. */
const FIXED = [
  ...[-0.035, 0.035].map((a) => ({ k: 0, w: 1 / 2, soft: 0.05, d: unit([AIM[0] + a, AIM[1] - a, AIM[2]]) })),
  { k: 1, w: 1 / 5, soft: 0.3, d: unit([0.12, 0.1, 1]) },
  ...[0.4, 1.97, 3.54, 5.11].map((a) => ({ k: 1, w: 1 / 5, soft: 0.42, d: unit([0.78 * Math.cos(a), 0.78 * Math.sin(a), 0.62]) })),
  { k: 2, w: 1, soft: 0.5, d: unit([0.2, -0.75, -0.6]) },
];
const tint = (k) => [SUN, SKY, PAPER][k];

/* ---------- shaders ---------- */
const HEAD = `#version 300 es
precision highp float;precision highp int;precision highp sampler2DShadow;precision highp sampler2DArrayShadow;precision highp sampler2DArray;
`;
const LIGHT = `
uniform vec3 uNear,uPale;uniform vec4 uBalls[6];uniform vec3 uGlasses[6];uniform int uCount;
#ifdef MOVE
uniform sampler2DArrayShadow uShadow;uniform mat4 uLM[8];uniform vec3 uL[8];uniform vec3 uW[8];uniform float uSoft[8];uniform int uK[8];
#else
uniform sampler2DShadow uShadow;uniform mat4 uLM;uniform vec3 uL;uniform vec3 uW;uniform int uK;
#endif
// a glass ball is a lens: its shadow is blue, with a bright spot in it
vec3 through(vec3 p,vec3 l,float soft){
  vec3 o=vec3(1);
  for(int i=0;i<uCount;i++){vec3 c=uBalls[i].xyz-p;float t=dot(c,l);if(t<0.)continue;
    float d=length(c-t*l)/uBalls[i].w;if(d>3.)continue;
    vec3 g=uGlasses[i];o*=mix(g*.75,vec3(1),smoothstep(1.-soft,1.+soft,d))+g*vec3(1.9,1.8,1.5)*exp(-d*d*(8.-6.*soft));}
  return o;
}
vec3 lit(vec3 p,vec3 n,vec3 eye,float gloss,bool clear,vec3 near,out vec3 shine){
  vec3 sum=vec3(0);shine=vec3(0);
#ifdef MOVE
  float turn=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))*1.57;
  for(int i=0;i<8;i++){vec3 l=uL[i],w=uW[i];
#else
  {vec3 l=uL,w=uW;
#endif
    float c=dot(n,l);
#ifdef MOVE
    if(uK[i]==2)c=1.-n.z;
#endif
    if(c>.001){
      
#ifdef MOVE
      vec3 q=p+n*(clear&&p.z<.005?.012:.045);
      vec4 s=uLM[i]*vec4(q,1);float v=0.;vec2 r=uSoft[i]*vec2(length(vec3(uLM[i][0][0],uLM[i][1][0],uLM[i][2][0])),length(vec3(uLM[i][0][1],uLM[i][1][1],uLM[i][2][1])));
      for(int k=0;k<7;k++){float a=turn+float(k)*2.39996,e=sqrt((float(k)+.5)/7.);v+=texture(uShadow,vec4(s.xy+r*e*vec2(cos(a),sin(a)),float(i),s.z-(clear&&p.z<.005?.0005:.0016)-.0022*step(.1,uSoft[i])));}
      v/=7.;int kind=uK[i];float soft=uSoft[i];
#else
      vec3 q=p+n*.016;
      vec4 s=uLM*vec4(q,1);float v=texture(uShadow,vec3(s.xy,s.z-.0004));int kind=uK;float soft=.06;
#endif
      if(any(greaterThan(abs(s.xy-.5),vec2(.5))))v=1.;
      vec3 y=vec3(v);
      if(clear&&kind<2)y*=through(p,l,min(soft*2.,.9));
      float f=c/abs(l.z);
#ifdef MOVE
      if(kind==2)f=.5*(1.-n.z);else if(kind==1)f*=1.+.6*(1.-abs(n.z));// few directions stand for all
#endif
      sum+=w*f*(y+(1.-v)*near*float(kind>0));
      if(kind<2){vec3 h=normalize(l+eye);float e=mix(12.,90.,gloss);
        shine+=w*y*f*pow(max(dot(n,h),0.),e)*(e+8.)*.04*gloss*(.35+.65*pow(1.-max(dot(h,eye),0.),3.));}
    }
  }
  return sum;
}`;
const FADE = `
uniform vec4 uCrowd;// the small blocks throw no shadow while all moves: how dark the paper between them is. middle, where they begin, how much
vec3 crowd(vec3 p){float w=7.+.75*(p.y-7.),k=smoothstep(uCrowd.y,uCrowd.y+3.,p.y)*(1.-smoothstep(w-.6,w+.4,abs(p.x-uCrowd.x)))*uCrowd.z;return mix(vec3(1),vec3(.62,.67,.86),k);}
uniform vec4 uAway;// where the table goes over into the page: centre, half width, depth
float away(vec3 p){vec2 d=vec2((p.x-uAway.x)/uAway.z,(p.y-uAway.y)/(p.y>uAway.y?uAway.w:uAway.w*1.5));float r=dot(d,d);return smoothstep(.42,1.,r);}`;
const BLOCK = `
layout(location=0) in vec3 aS;layout(location=1) in vec3 aN;layout(location=2) in vec4 i0;layout(location=3) in vec4 i1;layout(location=4) in vec4 i2;layout(location=5) in vec4 i3;
uniform vec4 uT,uLate,uPour;// 1/setting (0: heights as they are), what one is worth in the first state and in the second, how far from the first to the second; the same a moment ago
uniform vec3 uShift,uTo;uniform float uK_,uGrow,uFine,uBear;
struct Block{vec3 p;vec3 n;vec3 local;vec3 half_;};
float high(vec4 t){return t.x==0.?mix(i1.z,i1.w,t.w):mix(t.y*exp(i1.z*t.x),t.z*exp(i1.w*t.x),t.w)*uK_/(4.*i1.x*i1.y);}
Block block(){Block b;
  float own=fract(i0.w*7.13),h=max(mix(high(uT),high(uLate),own*own)*uGrow,.0022);
  vec3 half3=vec3(i1.xy,h*.5),at=vec3(i0.xy+i3.xy,half3.z+i3.z);
  if(uPour.z>0.&&!(uBear>.5&&float(gl_InstanceID)<uPour.w)){// every one starts at its own moment, the nearest first, and comes in a low bow
    float far=length(at.xy-uPour.xy),u=clamp(uPour.z*1.9-min(far/34.,.7)-.2*own,0.,1.),e=u*u*(3.-2.*u);
    at.xy=mix(at.xy,uPour.xy+(fract(i0.w*vec2(31.7,57.3))-.5)*vec2(2.6,1.2),e);half3*=mix(1.,min(1.,.16/half3.x),e)*(1.-smoothstep(.86,1.,u));at.z=mix(at.z,.5,e)+sin(3.1416*e)*(.5+.05*far)*own;}
  float c=cos(i0.z),s=sin(i0.z);mat2 m=mat2(c,s,-s,c);at+=uShift;
  vec3 q;
  if(uFine>.5){float r=min(min(.045,.16*min(half3.x,half3.y)),h*.45);q=(half3-r)*aS+r*aN;b.n=aN;}
  else{// only the three sides that can be seen from there
    vec3 to=uTo-at;if(to.z<0.)to=-to;// from below: the other three
    vec2 side=vec2(dot(m[0],to.xy),dot(m[1],to.xy));side=vec2(side.x<0.?-1.:1.,side.y<0.?-1.:1.);
    q=half3*aS*vec3(side,1);b.n=aN*vec3(side,1);}
  b.local=q;b.half_=half3;
  b.p=vec3(m*q.xy,q.z)+at;b.n=vec3(m*b.n.xy,b.n.z);return b;}`;
const STRIP = `
layout(location=0) in vec2 aU;
uniform vec4 uAt,uSize;// x, y, turn, z; length, width, curl at the open end, curl at the other
vec3 lie(vec2 u){float x=(u.x-.5)*uSize.x,y=(u.y-.5)*uSize.y;
  float e=max(0.,x-uSize.x*.5+3.2)/3.2,f=max(0.,-x-uSize.x*.5+2.2)/2.2;
  float z=uSize.z*e*e*(1.+.25*(u.y-.5))+uSize.w*f*f+.006*sin(x*1.3+uAt.y)+.006;
  float c=cos(uAt.z),s=sin(uAt.z);return vec3(uAt.x+c*x-s*y,uAt.y+s*x+c*y,uAt.w+z);}`;
const OUT = `layout(location=0) out vec4 oC;uniform vec3 uEye;`;

const programs = {
  block: [
    `${BLOCK}${FADE}
uniform mat4 uM;out vec3 vP,vN,vL;flat out vec3 vH,vF;flat out vec4 vC,vX;
void main(){Block b=block();vP=b.p;vN=vF=b.n;vL=b.local;vH=b.half_;vC=i2;vX=vec4(i0.w,i3.w,gl_InstanceID,0);gl_Position=uM*vec4(b.p,1);if(away(b.p)>.995)gl_Position=vec4(2,2,2,1);}`,
    `in vec3 vP,vN,vL;flat in vec3 vH,vF;flat in vec4 vC,vX;${OUT}${FADE}${LIGHT}
uniform sampler2D uWords;uniform sampler2DArray uStuff;uniform sampler2D uPhotos;uniform vec2 uGrid;uniform float uSwap,uFine,uBear,uPaler;uniform vec3 uInk;
void main(){
  vec3 n=normalize(uFine>.5?vN:vF),e=normalize(uEye-vP),a=vC.rgb;float gloss=.12;
  float seed=vX.x;
  if(vC.a>4.5){// a paper that stands: its picture is on the front, as wide as it is
    if(abs(vF.z)<.5&&abs(vL.y)>vH.y*.5&&vH.x>vH.y){float k=floor(vX.y+.5);vec2 t=vec2(.5+vL.x/vH.x*.5*(vL.y<0.?1.:-1.),.5-vL.z/vH.z*.5);
      a=pow(texture(uPhotos,(vec2(mod(k,uGrid.x),floor(k/uGrid.x))+clamp(t,.01,.99))/uGrid,-.4).rgb,vec3(2.2));}
  }else if(vC.a>3.5){// a photo on a card
    a=mix(a,vec3(.93,.95,1.),uPaler*.85);
    if(n.z>.9){vec2 t=vL.xy/(2.*min(vH.x,vH.y))/.92+.5;if(t.x>0.&&t.x<1.&&t.y>0.&&t.y<1.){float k=floor(vX.y+.5);t.y=1.-t.y;
      a=pow(texture(uPhotos,(vec2(mod(k,uGrid.x),floor(k/uGrid.x))+clamp(t,.01,.99))/uGrid,-.4).rgb,vec3(2.2));a=mix(a,vec3(.93,.95,1.),uPaler);gloss=.45;}}
  }else if(vC.a>.5){// wood, or painted wood
    vec3 w=abs(n);vec2 uv;float end=0.;
    vec3 l=vL+seed*17.;
    if(w.z>.7)uv=l.xy*vec2(.16,.45);else if(w.y>w.x)uv=vec2(l.x*.16,(vP.z+l.y)*.45);else{uv=vec2(l.y,vP.z+l.x)*.4;end=1.;}
    vec3 g=texture(uStuff,vec3(uv,end)).rgb;
    vec3 wood=a*mix(vec3(.62,.52,.42),vec3(1.16),g.r);
    // edges are worn: a little lighter
    float worn=1.-smoothstep(.80,.99,max(w.x,max(w.y,w.z)));
    if(vC.a>1.5&&vL.z>vH.z-.5*min(vH.x,.24)*(.7+.6*g.g)){float hold=smoothstep(.16,.3,g.g+.2-worn*.42);wood=mix(wood,vC.a>2.5?vec3(.50,.05,.025):vec3(.030,.066,.30),hold);gloss=.35;}
    else wood*=1.+.22*worn;
    a=wood;
    // the word: on the top, and on the front near the top
    float cw=min(2.*vH.x*.9,4.*vH.y*.9);
    float front=smoothstep(.36,.46,2.*vH.z/cw);// it stands on the front if that is high enough, otherwise on top
    if(uBear>.5&&vX.z<48.&&(w.z>.9||(w.y>.9&&vL.y<0.))){
      vec2 t=w.z>.9?vL.xy/cw:vec2(vL.x,vL.z-vH.z+cw*.25+.05)/cw;
      float room=w.z>.9?1.-front:front;
      t=vec2(t.x+.5,.5-t.y*2.);
      if(t.x>0.&&t.x<1.&&t.y>0.&&t.y<1.){
        float col=mod(vX.z,8.),row=floor(vX.z/8.);
        vec2 at=(vec2(col,row)+t)/vec2(8.,12.);
        float k=(texture(uWords,at,-.4).r*(1.-smoothstep(0.,.45,uSwap))+texture(uWords,at+vec2(0,.5),-.4).r*smoothstep(.55,1.,uSwap))*room;
        k*=smoothstep(.12,.34,g.b+.16);// ink does not take everywhere
        a=mix(a,vC.a>1.5&&w.z>.9?vec3(.93,.87,.74):uInk,k);
      }}
  }else{a=mix(vec3(.70,.77,.95),a,smoothstep(.02,.3,vH.z/vH.x));}
  vec3 s,c=a*lit(vP,n,e,gloss,false,vC.a>.5?uNear:uPale,s);
#ifdef MOVE
  if(vC.a<.5)c*=mix(vec3(1),crowd(vP),.6);
#endif
  c+=s;oC=vec4(mix(c,vec3(1),away(vP)),1);}`,
  ],
  ground: [
    `layout(location=0) in vec2 aU;uniform mat4 uM;out vec3 vP;void main(){vP=vec3((aU-.5)*220.,0);gl_Position=uM*vec4(vP,1);}`,
    `in vec3 vP;${OUT}${FADE}${LIGHT}
uniform sampler2D uPrint;uniform vec4 uPrintAt;uniform vec4 uLine;uniform vec3 uInk;uniform float uFaint;uniform sampler2DArray uStuff;
void main(){
  vec3 n=vec3(0,0,1),e=normalize(uEye-vP),a=vec3(1);
  float f=away(vP);if(f>.997){oC=vec4(1);return;}
  vec2 g=abs(fract(vP.xy+.5)-.5);float w=fwidth(vP.x)*.7;
  a=mix(a,vec3(.60,.68,.93),1.-smoothstep(.034-w*.5,.034+w,length(g)));
  // the line is a groove in the paper
  vec2 q=vP.xy-uLine.xy;float x=clamp(q.x,0.,uLine.z);float d=length(vec2(q.x-x,q.y)),b=uLine.w;
  if(d<b*1.6){float up=(1.-smoothstep(b*.55,b*1.35,d));float s=d<b*1.5?sin(min(d/b,1.5)/1.5*3.1416):0.;vec2 dir=(vec2(q.x-x,q.y))/max(d,1e-4);
    n=normalize(vec3(-dir*s*.62,1));a=mix(a,vec3(.78,.84,.985),up);}
  vec2 t=(vP.xy-uPrintAt.xy)/uPrintAt.zw;
  if(t.x>0.&&t.x<1.&&t.y>0.&&t.y<1.)a=mix(a,uInk,pow(texture(uPrint,vec2(t.x,1.-t.y),-.5).r,.7)*.96*(1.-uFaint));
  vec3 s,c=a*lit(vP,n,e,0.,true,uPale,s);
#ifdef MOVE
  c*=crowd(vP);
#endif
  oC=vec4(mix(c,vec3(1),f),1);}`,
  ],
  strip: [
    `${STRIP}uniform mat4 uM;out vec3 vP,vN;out vec2 vU;void main(){vec3 p=lie(aU),x=lie(aU+vec2(.004,0))-p,y=lie(aU+vec2(0,.02))-p;vP=p;vN=normalize(cross(x,y));vU=aU;gl_Position=uM*vec4(p,1);}`,
    `in vec3 vP,vN;in vec2 vU;${OUT}${FADE}${LIGHT}
uniform vec4 uSize;uniform sampler2D uText;uniform sampler2DArray uStuff;uniform vec3 uInk;uniform float uSeed,uBare;
void main(){
  float x=(1.-vU.x)*uSize.x;vec3 g=texture(uStuff,vec3(vec2(vU.x*uSize.x,vU.y*uSize.y)*.45+uSeed,2)).rgb;
  float edge=.02+.42*(texture(uStuff,vec3(vU.y*.055+uSeed,.37,2)).g-.3)+.09*texture(uStuff,vec3(vU.y*.6,uSeed,2)).b;// torn off here
  if(x<edge)discard;
  vec3 a=vec3(.985,.955,.885)*(.965+.05*g.r);
  a=mix(a,vec3(1.,.985,.95),1.-smoothstep(0.,.05,x-edge-.03*g.g));
  a=mix(a,uInk,texture(uText,vec2(vU.x,1.-vU.y),-.5).r*smoothstep(.1,.3,g.b+.17)*step(uBare,vU.x));
  vec3 n=normalize(vN);n.xy+=(g.rg-.5)*.03;n=normalize(n);
  vec3 e=normalize(uEye-vP),s,c=a*lit(vP,n,e,0.,true,uPale,s);oC=vec4(mix(c,vec3(1),away(vP)),1);}`,
  ],
  mesh: [
    `layout(location=0) in vec3 aS;layout(location=1) in vec3 aN;layout(location=2) in vec4 aC;uniform vec4 uAt;uniform mat4 uM;out vec3 vP,vN,vL;out vec4 vC;
void main(){float c=cos(uAt.z),s=sin(uAt.z);mat2 m=mat2(c,s,-s,c);vP=vec3(m*aS.xy+uAt.xy,aS.z+uAt.w);vN=vec3(m*aN.xy,aN.z);vC=aC;vL=aS;gl_Position=uM*vec4(vP,1);}`,
    `in vec3 vP,vN,vL;in vec4 vC;${OUT}${FADE}${LIGHT}uniform sampler2DArray uStuff;
void main(){vec3 n=normalize(vN),e=normalize(uEye-vP),a=vC.rgb,s;
  float wood=step(vC.a,.35);a*=mix(1.,.62+.6*texture(uStuff,vec3(vL.xy*vec2(.13,.5),0)).r,wood);
  vec3 c=a*lit(vP,n,e,vC.a,false,uNear,s);
  if(vC.a>.9){if(vC.a>.97){vec2 q=texture(uStuff,vec3(vL.xy*vec2(.04,.9),0)).rg;c*=.6+.5*q.x;n.xy+=(q-.5)*.16;n=normalize(n);}// brushed
    vec3 r=reflect(-e,n);c=mix(c,mix(vec3(.55,.60,.72),vec3(1.1,1.12,1.15)*(vC.a>.97?.5+.45*smoothstep(-.9,.9,r.x+.35*vL.x):1.),smoothstep(-.5,.7,r.z))*(.35+.65*smoothstep(-.1,.25,abs(r.z-.35)))*mix(vec3(1),vC.rgb/max(vC.r,max(vC.g,vC.b)),.85),.7);}
  c+=s*(vC.a>.5?2.5:1.);oC=vec4(mix(c,vec3(1),away(vP)),1);}`,
  ],
  pane: [
    `layout(location=0) in vec3 aS;layout(location=1) in vec3 aN;uniform mat4 uM;uniform vec4 uAt;uniform vec3 uHalf,uTo;uniform float uFar;flat out vec3 vN;out vec3 vL;
void main(){float c=cos(uAt.w),s=sin(uAt.w);mat2 m=mat2(c,s,-s,c);vec3 to=uTo-uAt.xyz;vec2 q=vec2(dot(m[0],to.xy),dot(m[1],to.xy));
  vec3 side=vec3(q.x<0.?-1.:1.,q.y<0.?-1.:1.,1)*uFar;vec3 l=aS*side*uHalf;vL=l;vN=abs(aN);gl_Position=uM*vec4(m*l.xy+uAt.xy,l.z+uHalf.z+uAt.z,1);}`,
    `flat in vec3 vN;in vec3 vL;${OUT}uniform vec3 uGlass,uHalf;
void main(){vec3 d=(uHalf-abs(vL))+vN*9.;float e=min(d.x,min(d.y,d.z));float k=.34+.5*(1.-smoothstep(.0,.05,e));oC=vec4(mix(vec3(1),uGlass,k),1);}`,
  ],
  ball: [
    `layout(location=0) in vec3 aS;uniform vec4 uBall;uniform mat4 uM;out vec3 vP;void main(){vP=uBall.xyz+aS*uBall.w;gl_Position=uM*vec4(vP,1);}`,
    `in vec3 vP;${OUT}uniform vec4 uBall;uniform vec3 uGlass,uSun;uniform mat3 uRoll;uniform vec4 uLine;uniform sampler2DArray uStuff;
vec3 room(vec3 d){// what lies around: the white table, the bright sky, a window
  float z=d.z;vec3 c=z<0.?vec3(.93,.95,1.):mix(vec3(.86,.91,1.),vec3(.50,.64,.97),smoothstep(0.,.9,z));
  float w=smoothstep(.965,.985,dot(d,uSun));
  vec3 a=normalize(cross(uSun,vec3(0,0,1))),b=cross(a,uSun);vec2 q=vec2(dot(d,a),dot(d,b))/max(dot(d,uSun),.01);
  float pane=(1.-smoothstep(.27,.30,abs(q.x)))*(1.-smoothstep(.34,.37,abs(q.y)))*smoothstep(.012,.03,abs(q.x))*step(0.,dot(d,uSun));
  return c+pane*vec3(5.2,5.,4.6);}
void main(){
  vec3 n=normalize(vP-uBall.xyz),v=normalize(vP-uEye);float c=max(dot(-v,n),0.);
  float f=.04+.96*pow(1.-c,5.);
  vec3 r=refract(v,n,1./1.5);float len=-2.*dot(r,n);vec3 q=n+r*len;vec3 o=refract(r,-q,1.5);if(dot(o,o)<.1)o=reflect(r,-q);
  // through the glass one sees the paper upside down
  vec3 back;vec3 p=uBall.xyz+q*uBall.w;
  if(o.z<-.02){vec2 g=p.xy-o.xy*(p.z/o.z);float d=length(g-uBall.xy)/uBall.w;back=mix(vec3(.62,.70,.95),vec3(1),smoothstep(.2,2.2,d));back+=vec3(.9,.95,1.)*exp(-pow(length(g-uBall.xy+uSun.xy*uBall.w*1.1)/uBall.w,2.)*3.);}
  else back=room(o);
  // a coloured band turns inside it
  float ink=0.;for(int k=0;k<9;k++){vec3 m=transpose(uRoll)*mix(n,q,(float(k)+.5)/9.);float a=atan(m.y,m.z)+m.x*2.6;float s=abs(sin(a*1.5));ink+=(1.-smoothstep(.05,.17,s*length(m.yz)+.10*abs(m.x)))*smoothstep(1.,.6,length(m));}
  ink=1.-exp(-ink*.5);
  vec3 body=back*exp(-(vec3(1.)-uGlass)*len*1.05);
  body=mix(body,vec3(.93,.95,1.)*(.55+.4*back.b),ink*.3);
  oC=vec4(mix(body,room(reflect(v,n)),f),1);}`,
  ],
};
const DEPTHS = {
  block: `${BLOCK}uniform mat4 uM;void main(){gl_Position=uM*vec4(block().p,1);}`,
  strip: `${STRIP}uniform mat4 uM;void main(){gl_Position=uM*vec4(lie(aU),1);}`,
  mesh: `layout(location=0) in vec3 aS;uniform vec4 uAt;uniform mat4 uM;void main(){float c=cos(uAt.z),s=sin(uAt.z);gl_Position=uM*vec4(mat2(c,s,-s,c)*aS.xy+uAt.xy,aS.z+uAt.w,1);}`,
};
const QUAD = `out vec2 vU;void main(){vU=vec2(gl_VertexID&1,gl_VertexID>>1)*2.;gl_Position=vec4(vU*2.-1.,0,1);}`;

/* ---------- shapes ---------- */
/** A box with rounded edges: for each corner of a triangle the corner of the box it belongs to (three signs), and the way out. */
function rounded() {
  const s = [],
    n = [],
    axis = [0, 1, 2],
    put = (corner, out) => (s.push(...corner), n.push(...out)),
    e = (k, v) => axis.map((a) => (a === k ? v : 0));
  for (const k of axis)
    for (const v of [-1, 1]) {
      if (k === 2 && v < 0) continue; // nobody sees the bottom
      const [a, b] = axis.filter((x) => x !== k),
        at = (p, q) => axis.map((x) => (x === k ? v : x === a ? p : q));
      for (const [p, q] of [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]]) put(at(p, q), e(k, v)); // prettier-ignore
    }
  // edges: a quarter round in two steps
  const mid = (a, b) => unit(a.map((x, i) => x + b[i]));
  for (const k of axis) {
    const [a, b] = axis.filter((x) => x !== k);
    for (const p of [-1, 1])
      for (const q of [-1, 1]) {
        if (k !== 2 && (a === 2 ? p : q) < 0) continue;
        const at = (r) => axis.map((x) => (x === k ? r : x === a ? p : q)),
          A = e(a, p),
          B = e(b, q),
          M = mid(A, B);
        for (const [u, w] of [[A, M], [M, B]]) for (const [r, m] of [[-1, u], [1, u], [1, w], [-1, u], [1, w], [-1, w]]) put(at(r), m); // prettier-ignore
      }
  }
  for (const x of [-1, 1])
    for (const y of [-1, 1]) {
      const c = [x, y, 1],
        A = e(0, x),
        B = e(1, y),
        C = e(2, 1),
        ab = mid(A, B),
        bc = mid(B, C),
        ca = mid(C, A);
      for (const m of [A, ab, ca, ab, B, bc, ca, bc, C, ab, bc, ca]) put(c, m);
    }
  return [s, n];
}
/** The seven corners of a box that can be seen from anywhere above, and its three sides. The last corner of each triangle belongs to one side only: it knows
 * the way out of it. */
const CORNERS = [
    [[1, 1, 1], [0, 0, 1]], [[1, 1, -1], [1, 0, 0]], [[1, -1, 1], [1, 0, 0]], [[-1, 1, 1], [0, 1, 0]],
    [[1, -1, -1], [1, 0, 0]], [[-1, 1, -1], [0, 1, 0]], [[-1, -1, 1], [0, 0, 1]],
  ], // prettier-ignore
  SIDES = [0, 1, 4, 2, 0, 4, 0, 1, 5, 3, 0, 5, 0, 2, 6, 3, 0, 6];
function grid(nx, ny) {
  const o = [];
  for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) o.push((i + a) / nx, (j + b) / ny); // prettier-ignore
  return o;
}
function sphere(n) {
  const g = grid(2 * n, n),
    o = [];
  for (let i = 0; i < g.length; i += 2) {
    const a = g[i] * 2 * Math.PI,
      b = g[i + 1] * Math.PI;
    o.push(Math.sin(b) * Math.cos(a), Math.sin(b) * Math.sin(a), Math.cos(b));
  }
  return o;
}
/** Wood along the grain, wood across, and paper: 512 x 512 each, without a seam. r: the look, g and b: where ink takes. */
function stuff() {
  const N = 512,
    o = new Uint8Array(3 * N * N * 4),
    lattice = new Float32Array(65536);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
  for (let i = 0; i < 65536; i++) lattice[i] = rnd();
  const noise = (x, y, px, py, k) => {
      const i = Math.floor(x),
        j = Math.floor(y),
        s = (v) => v * v * (3 - 2 * v),
        u = s(x - i),
        v = s(y - j),
        at = (a, b) => lattice[(((a % px) + px) % px) * 7 + (((b % py) + py) % py) * 1031 + k * 3571 & 65535]; // prettier-ignore
      return (at(i, j) * (1 - u) + at(i + 1, j) * u) * (1 - v) + (at(i, j + 1) * (1 - u) + at(i + 1, j + 1) * u) * v;
    },
    sum = (x, y, px, py, k, n = 4) => {
      let a = 0,
        w = 0.5;
      for (let q = 0; q < n; q++, w /= 2) a += w * noise(x * px * 2 ** q, y * py * 2 ** q, px * 2 ** q, py * 2 ** q, k + q);
      return a / (1 - w * 2);
    };
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const u = x / N,
        v = y / N,
        bend = sum(u, v, 2, 3, 1),
        years = 0.5 + 0.5 * Math.sin(2 * Math.PI * (9 * v + 2.6 * bend)),
        hair = sum(u, v, 6, 128, 9, 2),
        pore = sum(u, v, 14, 150, 13, 1) > 0.86 ? 0.55 : 1,
        blot = sum(u, v, 24, 24, 21, 4),
        ring = 0.5 + 0.5 * Math.sin(2 * Math.PI * (7 * v + 1.4 * Math.sin(2 * Math.PI * (u + 0.1)) + 0.8 * sum(u, v, 3, 3, 33))),
        dust = sum(u, v, 96, 96, 41, 2),
        fibre = sum(u, v, 40, 18, 51, 4),
        look = [(0.42 + 0.3 * years ** 0.6 + 0.34 * hair) * pore, 0.3 + 0.28 * ring + 0.38 * dust, fibre];
      for (let k = 0; k < 3; k++) {
        const i = 4 * ((k * N + y) * N + x);
        o[i] = 255 * Math.min(1, look[k]);
        o[i + 1] = 255 * blot;
        o[i + 2] = 255 * (0.5 * blot + 0.5 * dust);
        o[i + 3] = 255;
      }
    }
  return { N, o };
}

/* ---------- the table ---------- */
export class Town {
  constructor(canvas) {
    const gl = (this.gl = canvas.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: true, powerPreference: 'high-performance' }));
    if (!gl) throw Error('no WebGL2');
    this.canvas = canvas;
    // Many tables may be drawn on one canvas, one after the other: a browser gives a page only few surfaces of the graphics card and takes the oldest away
    // without a word. What is the same for all of them lies in `common`; each has its own blocks and pictures.
    const own = !canvas.common,
      common = (this.common = canvas.common ??= { programs: new Map() });
    gl.getExtension('EXT_color_buffer_float') || gl.getExtension('EXT_color_buffer_half_float');
    this.sum32 = !!gl.getExtension('EXT_float_blend') && !!gl.getExtension('EXT_color_buffer_float');
    this.aniso = gl.getExtension('EXT_texture_filter_anisotropic');
    this.programs = {};
    for (const [name, [v, f]] of Object.entries(programs)) {
      this.programs[name] = this.program(v, f);
      this.programs[name + '~'] = this.program(v, f, '#define MOVE\n');
    }
    for (const [name, v] of Object.entries(DEPTHS)) this.programs[name + '_'] = this.program(v, 'void main(){}');
    this.add = this.program(QUAD, 'in vec2 vU;uniform sampler2D uA;out vec4 o;void main(){o=vec4(texture(uA,vU).rgb,1);}');
    // to the screen: from light to the numbers of a screen; the ends of the window are white
    this.shown = this.program(
      QUAD,
      `in vec2 vU;uniform sampler2D uA,uB;uniform float uMix;uniform vec4 uEdge;out vec4 o;
vec3 s(vec3 c){c=max(c,0.);return mix(c*12.92,1.055*pow(c,vec3(1./2.4))-.055,step(.0031308,c));}
void main(){vec4 a=texture(uA,vU);vec3 c=mix(texture(uB,vU).rgb,a.rgb/max(a.a,1.),uMix);
 vec2 e=smoothstep(vec2(0),uEdge.xy,vU)*smoothstep(vec2(0),uEdge.zw,1.-vU);
 o=vec4(s(mix(vec3(1),min(c,vec3(1)),e.x*e.y)),1);}`,
    );
    this.i = 0; // frames of rest so far
    this.rest = REST;
    this.box = [-15, 17, -7, 27, 9]; // what throws a shadow lies in here
    this.groups = [];
    const same = ['shadow', 'shadows', 'fine', 'plain', 'none', 'shapes', 'stuff'];
    if (!own) {
      for (const k of same) this[k] = common[k];
      return;
    }
    this.shadow = this.depth(2048, 1);
    this.shadows = this.depth(1024, LAYERS);
    const fine = rounded();
    this.fine = { n: fine[0].length / 3, a: fine.map((x) => this.buffer(x)) };
    this.plain = { n: SIDES.length, a: [0, 1].map((k) => this.buffer(CORNERS.flatMap((c) => c[k]))), sides: gl.createBuffer() };
    this.none = this.ink(Object.assign(document.createElement('canvas'), { width: 4, height: 4 }));
    this.shapes = { flat: this.shape(grid(1, 1), 2), strip: this.shape(grid(60, 4), 2), ball: this.shape(sphere(28), 3) };
    this.shapes.box = this.sided();
    const { N, o } = stuff();
    this.stuff = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, this.stuff);
    gl.texImage3D(gl.TEXTURE_2D_ARRAY, 0, gl.RGBA8, N, N, 3, 0, gl.RGBA, gl.UNSIGNED_BYTE, o);
    this.smooth(gl.TEXTURE_2D_ARRAY, gl.REPEAT);
    for (const k of same) common[k] = this[k];
  }
  /** Compiled once for each canvas. */
  program(v, f, more = '') {
    const { programs } = this.common,
      key = v + f + more;
    if (!programs.has(key)) programs.set(key, this.compile(v, f, more));
    return programs.get(key);
  }
  compile(v, f, more) {
    const gl = this.gl,
      p = gl.createProgram();
    for (const [kind, text] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { // prettier-ignore
      const s = gl.createShader(kind);
      gl.shaderSource(s, HEAD + more + text);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(s) + '\n' + text.slice(0, 200));
      gl.attachShader(p, s);
    }
    gl.linkProgram(p);
    if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(p));
    const at = {};
    for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
      const u = gl.getActiveUniform(p, i);
      at[u.name.replace('[0]', '')] = { at: gl.getUniformLocation(p, u.name), type: u.type };
    }
    return { p, at };
  }
  /** Gives a program its values by name; what it does not know is left out. */
  use(prog, values) {
    const gl = this.gl;
    gl.useProgram(prog.p);
    let unit = 0;
    for (const [name, u] of Object.entries(prog.at)) {
      const v = values[name];
      if (v === undefined) throw Error('no value for ' + name);
      if ([gl.SAMPLER_2D, gl.SAMPLER_2D_SHADOW, gl.SAMPLER_2D_ARRAY, gl.SAMPLER_2D_ARRAY_SHADOW].includes(u.type)) {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(u.type === gl.SAMPLER_2D_ARRAY || u.type === gl.SAMPLER_2D_ARRAY_SHADOW ? gl.TEXTURE_2D_ARRAY : gl.TEXTURE_2D, v);
        gl.uniform1i(u.at, unit++);
      } else if (u.type === gl.FLOAT) v.length ? gl.uniform1fv(u.at, v) : gl.uniform1f(u.at, v);
      else if (u.type === gl.INT) v.length ? gl.uniform1iv(u.at, v) : gl.uniform1i(u.at, v);
      else if (u.type === gl.FLOAT_VEC2) gl.uniform2fv(u.at, v);
      else if (u.type === gl.FLOAT_VEC3) gl.uniform3fv(u.at, v);
      else if (u.type === gl.FLOAT_VEC4) gl.uniform4fv(u.at, v);
      else if (u.type === gl.FLOAT_MAT3) gl.uniformMatrix3fv(u.at, false, v);
      else if (u.type === gl.FLOAT_MAT4) gl.uniformMatrix4fv(u.at, false, v);
    }
  }
  buffer(data) {
    const gl = this.gl,
      b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.STATIC_DRAW);
    return b;
  }
  shape(data, size) {
    const gl = this.gl,
      v = gl.createVertexArray();
    gl.bindVertexArray(v);
    this.buffer(data);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, size, gl.FLOAT, false, 0, 0);
    return { v, n: data.length / size };
  }
  /** The three sides of a box that one sees. */
  sided() {
    const gl = this.gl,
      v = gl.createVertexArray();
    gl.bindVertexArray(v);
    this.plain.a.forEach((x, k) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, x);
      gl.enableVertexAttribArray(k);
      gl.vertexAttribPointer(k, 3, gl.FLOAT, false, 0, 0);
    });
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, this.plain.sides);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(SIDES), gl.STATIC_DRAW);
    return { v, n: SIDES.length, count: 1, sides: true };
  }
  /** Any other thing: triangles with place, way out, colour and gloss, ten numbers for each corner. */
  mesh(data) {
    const gl = this.gl,
      v = gl.createVertexArray();
    gl.bindVertexArray(v);
    this.buffer(data);
    [3, 3, 4].forEach((n, i) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, n, gl.FLOAT, false, 40, [0, 12, 24][i]);
    });
    return { v, n: data.length / 10 };
  }
  smooth(kind, wrap) {
    const gl = this.gl;
    gl.generateMipmap(kind);
    gl.texParameteri(kind, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(kind, gl.TEXTURE_WRAP_S, wrap);
    gl.texParameteri(kind, gl.TEXTURE_WRAP_T, wrap);
    if (this.aniso) gl.texParameterf(kind, this.aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  }
  /** A canvas with black ink on nothing becomes a texture of ink. */
  ink(canvas, old) {
    const gl = this.gl,
      t = old ?? gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, canvas);
    this.smooth(gl.TEXTURE_2D, gl.CLAMP_TO_EDGE);
    return t;
  }
  depth(size, layers) {
    const gl = this.gl,
      kind = layers > 1 ? gl.TEXTURE_2D_ARRAY : gl.TEXTURE_2D,
      t = gl.createTexture();
    gl.bindTexture(kind, t);
    layers > 1 ? gl.texStorage3D(kind, 1, gl.DEPTH_COMPONENT24, size, size, layers) : gl.texStorage2D(kind, 1, gl.DEPTH_COMPONENT24, size, size);
    gl.texParameteri(kind, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE);
    for (const f of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(kind, f, gl.LINEAR);
    for (const w of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(kind, w, gl.CLAMP_TO_EDGE);
    const frames = Array.from({ length: layers }, (_, i) => {
      const f = gl.createFramebuffer();
      gl.bindFramebuffer(gl.FRAMEBUFFER, f);
      layers > 1 ? gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, t, 0, i) : gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, kind, t, 0);
      gl.drawBuffers([gl.NONE]);
      return f;
    });
    return { t, size, frames };
  }
  target(w, h, format, deep) {
    const gl = this.gl,
      t = gl.createTexture(),
      f = gl.createFramebuffer();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texStorage2D(gl.TEXTURE_2D, 1, format, w, h);
    for (const m of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, m, format === gl.RGBA32F ? gl.NEAREST : gl.LINEAR);
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0);
    let d = null;
    if (deep) {
      d = gl.createRenderbuffer();
      gl.bindRenderbuffer(gl.RENDERBUFFER, d);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT24, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, d);
    }
    return { t, f, d };
  }
  resize(w, h) {
    const { gl, common } = this,
      sheets = ['one', 'many', 'soft', 'multi'],
      take = () => sheets.forEach((k) => (this[k] = common[k]));
    // another table had the canvas: its picture is not ours
    if (common.table !== this) Object.assign(this, { i: 0, drawn: false });
    common.table = this;
    if (common.w === w && common.h === h) {
      if (this.w !== w || this.h !== h) Object.assign(this, { w, h, i: 0, drawn: false });
      return take();
    }
    Object.assign(this, { w, h, i: 0 });
    Object.assign(common, { w, h });
    this.canvas.width = w;
    this.canvas.height = h;
    take();
    for (const o of [this.one, this.many, this.soft]) if (o) (gl.deleteTexture(o.t), gl.deleteFramebuffer(o.f), o.d && gl.deleteRenderbuffer(o.d));
    if (this.multi) (gl.deleteFramebuffer(this.multi.f), this.multi.b.forEach((b) => gl.deleteRenderbuffer(b)));
    this.one = this.target(w, h, gl.RGBA16F, true);
    this.many = this.target(w, h, this.sum32 ? gl.RGBA32F : gl.RGBA16F);
    this.soft = this.target(w, h, gl.RGBA16F);
    // four samples for each pixel while it moves
    const f = gl.createFramebuffer(),
      b = [gl.createRenderbuffer(), gl.createRenderbuffer()],
      n = Math.min(4, gl.getParameter(gl.MAX_SAMPLES));
    gl.bindFramebuffer(gl.FRAMEBUFFER, f);
    [[gl.RGBA16F, gl.COLOR_ATTACHMENT0], [gl.DEPTH_COMPONENT24, gl.DEPTH_ATTACHMENT]].forEach(([format, at], k) => { // prettier-ignore
      gl.bindRenderbuffer(gl.RENDERBUFFER, b[k]);
      gl.renderbufferStorageMultisample(gl.RENDERBUFFER, n, format, w, h);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, at, gl.RENDERBUFFER, b[k]);
    });
    this.multi = { f, b };
    for (const k of sheets) common[k] = this[k];
  }
  /** A group of blocks; what it takes is said at the head of this file. */
  blocks({ at, size, look, near = 0, fine = near, cast = Infinity }) {
    const gl = this.gl,
      n = at.length / 4,
      parts = [at, size, look].map((x) => this.buffer(x)),
      lift = new Float32Array(4 * near),
      lifts = this.buffer(lift),
      { plain } = this,
      set = (shape, from, count, lifted) => {
        if (count < 1) return null;
        const v = gl.createVertexArray();
        gl.bindVertexArray(v);
        shape.a.forEach((x, k) => {
          gl.bindBuffer(gl.ARRAY_BUFFER, x);
          gl.enableVertexAttribArray(k);
          gl.vertexAttribPointer(k, 3, gl.FLOAT, false, 0, 0);
        });
        if (shape.sides) {
          gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, shape.sides);
          gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint8Array(SIDES), gl.STATIC_DRAW);
        }
        [...parts, ...(lifted ? [lifts] : [])].forEach((x, k) => {
          gl.bindBuffer(gl.ARRAY_BUFFER, x);
          gl.enableVertexAttribArray(2 + k);
          gl.vertexAttribPointer(2 + k, 4, gl.FLOAT, false, 0, 16 * from);
          gl.vertexAttribDivisor(2 + k, 1);
        });
        return { v, n: shape.n, count, sides: !!shape.sides, bear: +(from === 0) };
      },
      c = Math.min(n, cast),
      group = {
        near, count: n, at, sizes: size, look, lift,
        /** New heights or scores, after `sizes` was changed. */
        scored: () => {
          gl.bindBuffer(gl.ARRAY_BUFFER, parts[1]);
          gl.bufferData(gl.ARRAY_BUFFER, size, gl.STATIC_DRAW);
        },
        /** New places or turns, after `at` was changed. */
        placed: () => {
          gl.bindBuffer(gl.ARRAY_BUFFER, parts[0]);
          gl.bufferData(gl.ARRAY_BUFFER, at instanceof Float32Array ? at : new Float32Array(at), gl.STATIC_DRAW);
        },
        send: () => {
          gl.bindBuffer(gl.ARRAY_BUFFER, lifts);
          gl.bufferSubData(gl.ARRAY_BUFFER, 0, lift);
        },
        seen: [set(this.fine, 0, fine, true), set(plain, fine, near - fine, true), set(plain, near, n - near, false)].filter(Boolean),
        // a shadow does not know round edges
        few: [set(plain, 0, near, true)].filter(Boolean),
        all: [set(plain, 0, near, true), set(plain, near, c - near, false)].filter(Boolean),
      }; // prettier-ignore
    this.groups.push(group);
    return group;
  }
  /** What the shaders have to know of a group. */
  told(b) {
    return {
      uT: b.t, uLate: b.late ?? b.t, uK_: b.wood ?? 1, uGrow: b.grow ?? 1, uShift: b.shift ?? [0, 0, 0], uPour: b.pour ?? [0, 0, 0, 0], uSwap: b.swap ?? 0,
      uWords: b.words ?? this.none, uPhotos: b.photos ?? this.none, uGrid: b.grid ?? [1, 1], uPaler: b.paler ?? 0,
    }; // prettier-ignore
  }
  /** A canvas or a picture with many photos becomes a texture. */
  photos(picture) {
    const gl = this.gl,
      t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, picture);
    this.smooth(gl.TEXTURE_2D, gl.CLAMP_TO_EDGE);
    return t;
  }
  /** The camera: { at: what it looks at, far, yaw, pitch (degrees), lens: how wide, shift: moves the picture, in halves of the window }. */
  view(cam, jitter = [0, 0], lens = [0, 0]) {
    const a = (cam.yaw * Math.PI) / 180,
      b = (cam.pitch * Math.PI) / 180,
      back = [Math.sin(a) * Math.cos(b), -Math.cos(a) * Math.cos(b), Math.sin(b)],
      right = [Math.cos(a), Math.sin(a), 0],
      up = cross(back, right),
      eye = cam.at.map((v, i) => v + back[i] * cam.far + right[i] * lens[0] + up[i] * lens[1]),
      f = 1 / Math.tan((cam.lens * Math.PI) / 360),
      fx = (f * this.h) / this.w,
      n = cam.far * 0.4,
      z = cam.far * 4,
      V = [right[0], up[0], back[0], 0, right[1], up[1], back[1], 0, right[2], up[2], back[2], 0, -dot(right, eye), -dot(up, eye), -dot(back, eye), 1],
      s = cam.shift ?? [0, 0],
      P = [fx, 0, 0, 0, 0, f, 0, 0, -(jitter[0] + s[0] + (fx * lens[0]) / cam.far), -(jitter[1] + s[1] + (f * lens[1]) / cam.far), (n + z) / (n - z), -1, 0, 0, (2 * n * z) / (n - z), 0];
    return { m: times(P, V), eye, back, right, up };
  }
  /** Where a point of the table is in the picture, from 0 to 1. */
  place(cam, p) {
    const { m } = this.view(cam),
      v = [0, 1, 3].map((r) => m[r] * p[0] + m[4 + r] * p[1] + m[8 + r] * p[2] + m[12 + r]);
    return [0.5 + v[0] / v[2] / 2, 0.5 - v[1] / v[2] / 2];
  }
  /** The ray through a point of the picture. */
  ray(cam, x, y) {
    const { eye, back, right, up } = this.view(cam),
      f = Math.tan((cam.lens * Math.PI) / 360),
      s = cam.shift ?? [0, 0],
      a = (2 * x - 1 - s[0]) * f * (this.w / this.h),
      b = (1 - 2 * y - s[1]) * f;
    return { eye, d: unit(back.map((v, i) => -v + right[i] * a + up[i] * b)) };
  }
  light(d) {
    const s = unit(cross(d, Math.abs(d[2]) > 0.99 ? [0, 1, 0] : [0, 0, 1])),
      t = cross(s, d),
      [x0, x1, y0, y1, z1] = this.box,
      lo = [1e9, 1e9, 1e9],
      hi = [-1e9, -1e9, -1e9];
    for (const x of [x0, x1])
      for (const y of [y0, y1])
        for (const z of [0, z1])
          [s, t, d].forEach((e, i) => {
            const v = dot(e, [x, y, z]);
            lo[i] = Math.min(lo[i], v);
            hi[i] = Math.max(hi[i], v);
          });
    lo[2] -= 0.5;
    const row = (e, i, k) => [...e.map((v) => (k * 2 * v) / (hi[i] - lo[i])), (-k * (hi[i] + lo[i])) / (hi[i] - lo[i])],
      r = [row(s, 0, 1), row(t, 1, 1), row(d, 2, -1), [0, 0, 0, 1]],
      m = new Float32Array(16);
    for (let c = 0; c < 4; c++) for (let q = 0; q < 4; q++) m[4 * c + q] = r[q][c];
    const half = new Float32Array([0.5, 0, 0, 0, 0, 0.5, 0, 0, 0, 0, 0.5, 0, 0.5, 0.5, 0.5, 1]);
    return { m, look: times(half, m) };
  }
  cast(to, frame, m, d, all) {
    const gl = this.gl;
    gl.bindFramebuffer(gl.FRAMEBUFFER, to.frames[frame]);
    gl.viewport(0, 0, to.size, to.size);
    gl.clear(gl.DEPTH_BUFFER_BIT);
    for (const b of this.scene.blocks) {
      for (const s of this.some(b, all ? b.of.all : b.of.few)) {
        this.use(this.programs.block_, { ...this.told(b), uM: m, uTo: d.map((v) => v * 1e6), uFine: 0, uBear: s.bear });
        this.draw(s);
      }
    }
    for (const s of this.scene.strips) {
      this.use(this.programs.strip_, { uAt: s.at, uSize: s.size, uM: m });
      this.draw(this.shapes.strip);
    }
    for (const s of this.scene.meshes) {
      this.use(this.programs.mesh_, { uAt: s.at, uM: m });
      this.draw(s.shape);
    }
  }
  /** With `only` a group shows no more than its first so many. */
  some({ only }, sets) {
    return only ? [{ ...sets[0], count: Math.min(only, sets[0].count) }] : sets;
  }
  draw(s) {
    const gl = this.gl;
    gl.bindVertexArray(s.v);
    if (s.sides) gl.drawElementsInstanced(gl.TRIANGLES, s.n, gl.UNSIGNED_BYTE, 0, s.count);
    else s.count ? gl.drawArraysInstanced(gl.TRIANGLES, 0, s.n, s.count) : gl.drawArrays(gl.TRIANGLES, 0, s.n);
    this.cost.triangles += (s.n / 3) * (s.count ?? 1);
    this.cost.corners += (s.sides ? 7 : s.n) * (s.count ?? 1);
  }
  things(view, more, moving) {
    const gl = this.gl,
      { scene } = this,
      k = moving ? '~' : '',
      v = { ...this.values, uM: view.m, uEye: view.eye, ...more };
    gl.viewport(0, 0, this.w, this.h);
    gl.clearColor(1, 1, 1, 1);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    for (const b of scene.blocks)
      for (const s of this.some(b, b.of.seen)) {
        this.use(this.programs['block' + k], { ...v, ...this.told(b), uTo: view.eye, uFine: +!s.sides, uBear: s.bear });
        this.draw(s);
      }
    for (const s of scene.strips) {
      this.use(this.programs['strip' + k], { ...v, uAt: s.at, uSize: s.size, uText: s.text, uSeed: s.seed, uBare: s.bare ?? 0 });
      this.draw(this.shapes.strip);
    }
    for (const s of scene.meshes) {
      this.use(this.programs['mesh' + k], { ...v, uAt: s.at });
      this.draw(s.shape);
    }
    for (const b of scene.balls ?? []) {
      this.use(this.programs['ball' + k], { ...v, uBall: [...b.at, b.r], uGlass: b.glass ?? BLUE, uRoll: b.roll ?? STILL });
      this.draw(this.shapes.ball);
    }
    gl.enable(gl.POLYGON_OFFSET_FILL);
    gl.polygonOffset(1, 2);
    this.use(this.programs['ground' + k], v);
    this.draw(this.shapes.flat);
    gl.disable(gl.POLYGON_OFFSET_FILL);
    if (!scene.panes?.length) return;
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.DST_COLOR, gl.ZERO);
    gl.depthMask(false);
    for (const p of scene.panes)
      for (const far of [-1, 1]) {
        this.use(this.programs['pane' + k], { uM: view.m, uAt: p.at, uHalf: p.half, uTo: view.eye, uFar: far, uGlass: p.glass ?? [0.32, 0.5, 0.95], uEye: view.eye });
        this.draw(this.shapes.box);
      }
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  }
  /** One frame of a scene; `moving`: something is not where it was in the last frame. Returns true if more frames make it better. */
  frame(scene, moving) {
    const gl = this.gl,
      balls = scene.balls ?? [],
      six = Array.from({ length: 6 }, (_, i) => balls[i]);
    this.scene = scene;
    this.cost = { triangles: 0, corners: 0 };
    this.values = {
      uStuff: this.stuff, uPrint: scene.print ?? this.none, uPrintAt: scene.printAt ?? [1e3, 0, 1, 1], uFaint: scene.faint ?? 0, uLine: scene.line ?? [1e3, 0, 0, 0.1],
      uBalls: six.flatMap((b) => (b ? [...b.at, b.r] : [0, 0, 0, 0])), uGlasses: six.flatMap((b) => b?.glass ?? BLUE), uCount: balls.length,
      uSun: AIM, uInk: scene.ink ?? [0.012, 0.026, 0.13], uAway: scene.away, uCrowd: scene.crowd ?? [0, 0, 0, 0], uNear: NEAR, uPale: PALE,
    }; // prettier-ignore
    for (const b of scene.blocks) if (b.of.near) b.of.send();
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);
    if (moving || !this.drawn) {
      this.i = 0;
      this.drawn = true;
      const lights = FIXED.map((f, i) => {
        const l = this.light(f.d);
        this.cast(this.shadows, i, l.m, f.d, false);
        return l;
      });
      gl.bindFramebuffer(gl.FRAMEBUFFER, this.multi.f);
      this.things(
        this.view(scene.cam),
        {
          uShadow: this.shadows.t,
          uLM: lights.reduce((o, l, i) => (o.set(l.look, 16 * i), o), new Float32Array(16 * LAYERS)),
          uL: FIXED.flatMap((f) => f.d),
          uW: FIXED.flatMap((f) => tint(f.k).map((v) => v * f.w)),
          uSoft: FIXED.map((f) => f.soft),
          uK: FIXED.map((f) => f.k),
        },
        true,
      );
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, this.multi.f);
      gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, this.soft.f);
      gl.blitFramebuffer(0, 0, this.w, this.h, 0, 0, this.w, this.h, gl.COLOR_BUFFER_BIT, gl.NEAREST);
      this.show(0);
      return true;
    }
    if (this.i >= this.rest) return false;
    const i = this.i++,
      { k, d } = ray(i),
      l = this.light(d),
      often = ROUND / KIND.filter((v) => v === k).length,
      u = 2 * Math.PI * strewn(i, 7),
      r = (scene.blur ?? 0) * Math.sqrt(strewn(i, 5));
    this.cast(this.shadow, 0, l.m, d, true);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.one.f);
    this.things(this.view(scene.cam, [(2.4 * strewn(i, 2) - 1.2) / this.w, (2.4 * strewn(i, 3) - 1.2) / this.h], [r * Math.cos(u), r * Math.sin(u)]), {
      uShadow: this.shadow.t,
      uLM: l.look,
      uL: d,
      uW: tint(k).map((v) => v * often),
      uK: k,
    });
    gl.disable(gl.DEPTH_TEST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.many.f);
    if (!i) (gl.clearColor(0, 0, 0, 0), gl.clear(gl.COLOR_BUFFER_BIT));
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE);
    this.use(this.add, { uA: this.one.t });
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    gl.disable(gl.BLEND);
    // only whole rounds are shown; the photograph comes over the soft picture as it becomes good
    if (this.i % ROUND === 0) this.show(Math.min(1, Math.max(0, (this.i - ROUND) / 30)) ** 0.7);
    return this.i < this.rest;
  }
  show(mix) {
    const gl = this.gl;
    gl.disable(gl.DEPTH_TEST);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, this.w, this.h);
    this.use(this.shown, { uA: this.many.t, uB: this.soft.t, uMix: mix, uEdge: this.scene.edge });
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
}

/* The parts of the shaders, for modules that bring their own kind of thing (photos: town-birds.mjs). */
export { FADE, LIGHT, OUT };
/* And the shaders themselves, for the photograph of the home page, which has more marbles than one table (scripts/desk.mjs). */
export { programs as SHADERS };
