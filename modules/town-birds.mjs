/* Photos that stand up: what the film of the birds (birds-film.mjs) puts on the table of town.mjs besides the table's own things: prints on blocks of wood, each of its
 * own height and its own piece of a photo; cases of glass; a red pencil; the two brass angles with which a photo is cut. */
import { FADE, LIGHT, OUT, Town } from './town.mjs';

/** A number from 0 to 1 that belongs to thing i, always the same. */
export const rnd = (i, k = 0) => {
  const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return s - Math.floor(s);
};
export const linear = (hex) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2),
  WOODS = ['#ecca96', '#e4ba80', '#dcab6b', '#f1d8ae', '#d3a062', '#e8c692'].map(linear);

/* ---------- photos on wood ---------- */
const SHAPE = `
layout(location=0) in vec3 aS;layout(location=1) in vec3 aN;layout(location=2) in vec4 i0;layout(location=3) in vec4 i1;layout(location=4) in vec4 i2;layout(location=5) in vec4 i3;layout(location=6) in vec4 i4;
struct Block{vec3 p;vec3 n;vec3 local;vec3 half_;};
Block block(){Block b;// i0: x, y, turn, z; i1: width, depth, height, leans to the front; i2: colour, seed; i3: which photo, border, how pale, -; i4: the piece of the photo
  vec3 h=i1.xyz*.5;float r=min(.028,h.z*.45);vec3 q=(h-r)*aS+r*aN;b.local=q;b.half_=h;
  float c=cos(i0.z),s=sin(i0.z);mat2 m=mat2(c,s,-s,c);vec3 v=vec3(q.xy,q.z+h.z),n=aN;
  float a=cos(i1.w),e=sin(i1.w);v.yz=vec2(a*v.y-e*v.z,e*v.y+a*v.z);n.yz=vec2(a*n.y-e*n.z,e*n.y+a*n.z);
  b.p=vec3(m*v.xy+i0.xy,v.z+i0.w);b.n=vec3(m*n.xy,n.z);return b;}`;
// light from the paper is soft: through the narrow streets between flat prints one single ray of it would draw a line on the wood
const ONE = 'float v=texture(uShadow,vec3(s.xy,s.z-.0004));';
if (!LIGHT.includes(ONE)) throw Error('the light has changed');
const SMOOTH = LIGHT.replace(ONE, `float v=0.;if(uK==2){vec2 r=.55*vec2(length(vec3(uLM[0][0],uLM[1][0],uLM[2][0])),length(vec3(uLM[0][1],uLM[1][1],uLM[2][1])));
        float turn=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))*6.28;
        for(int k=0;k<8;k++){float a=turn+float(k)*2.39996,e=sqrt((float(k)+.5)/8.);v+=texture(uShadow,vec3(s.xy+r*e*vec2(cos(a),sin(a)),s.z-.004))*.125;}}else v=texture(uShadow,vec3(s.xy,s.z-.0004));`);
const VERTEX = `${SHAPE}
uniform mat4 uM;out vec3 vP,vN,vL;flat out vec3 vH;flat out vec4 vC,vX,vU;
void main(){Block b=block();vP=b.p;vN=b.n;vL=b.local;vH=b.half_;vC=i2;vX=i3;vU=i4;vL+=0.;gl_Position=uM*vec4(b.p,1);}`;
const FRAGMENT = `in vec3 vP,vN,vL;flat in vec3 vH;flat in vec4 vC,vX,vU;${OUT}${FADE}${SMOOTH}
uniform sampler2DArray uStuff,uSmall,uLarge;
void main(){
  vec3 n=normalize(vN),e=normalize(uEye-vP),a;float gloss=.1;vec3 l=abs(vL)/vH;
  bool top=vL.z>vH.z-.03&&n.z>.8;float up=vH.z-vL.z;
  vec3 g=texture(uStuff,vec3(vL.xy*.5+vC.a*7.,2)).rgb;
  if(top){// the print: a white border and the photo
    vec2 in_=vH.xy-vX.y,t=vL.xy/in_;
    a=vec3(.97,.965,.95);
    if(max(abs(t.x),abs(t.y))<1.){
      vec2 u=vec2(t.x,-t.y)*.5+.5;u=vU.xy+u*vU.zw;
      vec3 p=vX.x<999.5?texture(uSmall,vec3(u,vX.x),-.35).rgb:texture(uLarge,vec3(u,vX.x-1000.),-.35).rgb;
      p=pow(p,vec3(.88))*1.16;p=max(mix(vec3(dot(p,vec3(.3,.6,.1))),p,1.14),0.);p=min(p,1.);
      a=mix(p,vec3(.93),vX.z);gloss=.4;
    }
    n.xy+=(g.rg-.5)*.012;n=normalize(n);
  }else if(up<.036)a=vec3(.96,.95,.93)*(.9+.1*g.r);// the paper of the print, from the side
  else{// wood
    vec3 w=abs(vN);vec3 q=vL+vC.a*17.;vec3 s;
    s=texture(uStuff,vec3((vL.z-vH.z)*.15+vC.a*3.,(w.x>w.y?q.y+.31:q.x)*.40,0)).rgb;// the grain runs upwards
   
    a=vC.rgb*mix(vec3(.66,.56,.46),vec3(1.15),s.r);
    float worn=smoothstep(.93,1.,max(min(l.x,l.y),0.));a*=1.+.16*worn;
    a*=mix(vec3(.80,.74,.70),vec3(1),smoothstep(.03,.11,up));// the glue under the print
  }
  vec3 s,c=a*lit(vP,n,e,gloss,false,top?mix(uNear,vec3(.3),.5):uNear,s);
  c+=s*.6;oC=vec4(mix(c,vec3(1),away(vP)),1);}`;
export const NUMBERS = 20; // for each block
/* A case of glass around a block: nearly nothing, but its edges, and the sky in it where one looks along it. */
const CASE = [
  `layout(location=0) in vec3 aS;layout(location=1) in vec3 aN;uniform vec4 uAt,uHalf;uniform mat4 uM;out vec3 vP,vN,vL;
void main(){float c=cos(uAt.w),s=sin(uAt.w);mat2 m=mat2(c,s,-s,c);vec3 q=aS*uHalf.xyz;vL=q;vP=vec3(m*q.xy+uAt.xy,q.z+uHalf.z+uAt.z);vN=vec3(m*aN.xy,aN.z);gl_Position=uM*vec4(vP,1);}`,
  `in vec3 vP,vN,vL;uniform vec4 uHalf;uniform float uClear;${OUT}
void main(){vec3 n=normalize(vN),e=normalize(uEye-vP);float c=abs(dot(n,e));vec3 d=uHalf.xyz-abs(vL);
  float near=1e3;if(abs(vN.x)<.5)near=min(near,d.x);if(abs(vN.y)<.5)near=min(near,d.y);if(abs(vN.z)<.5)near=min(near,d.z);
  float w=.028,edge=1.-smoothstep(w*.6,w,near),line=1.-smoothstep(0.,.008,abs(near-w));
  float a=.05+.5*pow(1.-c,4.)+.10*smoothstep(.0,1.,vL.z/uHalf.z*.5+.5)*step(.5,abs(vN.x));
  vec3 g=mix(vec3(.80,.90,1.),vec3(1.12),pow(1.-c,3.));
  g=mix(g,mix(vec3(.30,.52,.86),vec3(.75,.88,1.),smoothstep(0.,w,near)),edge);a=mix(a,.62,edge);a=max(a,line*.75);
  oC=vec4(g,a*uClear);}`,
];

/** The table with photos on it: `cards` holds NUMBERS for each of `count` of them. */
export class PhotoTown extends Town {
  constructor(canvas, most) {
    super(canvas);
    const gl = this.gl;
    this.photo = [this.program(VERTEX, FRAGMENT), this.program(VERTEX, FRAGMENT, '#define MOVE\n'), this.program(`${SHAPE}uniform mat4 uM;void main(){gl_Position=uM*vec4(block().p,1);}`, 'void main(){}')];
    this.glass = this.program(...CASE);
    this.cases = []; // { at: [x, y, z, turn], half: [w, d, h / 2, 0], clear }
    this.cards = new Float32Array(NUMBERS * most);
    this.count = 0;
    this.cardData = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.cardData);
    gl.bufferData(gl.ARRAY_BUFFER, this.cards, gl.DYNAMIC_DRAW);
    this.cardShape = gl.createVertexArray();
    gl.bindVertexArray(this.cardShape);
    this.fine.a.forEach((x, k) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, x);
      gl.enableVertexAttribArray(k);
      gl.vertexAttribPointer(k, 3, gl.FLOAT, false, 0, 0);
    });
    gl.bindBuffer(gl.ARRAY_BUFFER, this.cardData);
    for (let k = 0; k < NUMBERS / 4; k++) {
      gl.enableVertexAttribArray(2 + k);
      gl.vertexAttribPointer(2 + k, 4, gl.FLOAT, false, 4 * NUMBERS, 16 * k);
      gl.vertexAttribDivisor(2 + k, 1);
    }
    this.caseShape = gl.createVertexArray();
    gl.bindVertexArray(this.caseShape);
    this.fine.a.forEach((x, k) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, x); // its first thirty corners are the five plain sides
      gl.enableVertexAttribArray(k);
      gl.vertexAttribPointer(k, 3, gl.FLOAT, false, 0, 0);
    });
  }
  /** Room for `count` photos of size x size. */
  album(size, count) {
    const gl = this.gl,
      t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D_ARRAY, t);
    gl.texStorage3D(gl.TEXTURE_2D_ARRAY, Math.floor(Math.log2(size)) + 1, gl.SRGB8_ALPHA8, size, size, count);
    return {
      t,
      put: (i, picture) => {
        gl.bindTexture(gl.TEXTURE_2D_ARRAY, t);
        gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, i, size, size, 1, gl.RGBA, gl.UNSIGNED_BYTE, picture);
      },
      ready: () => (gl.bindTexture(gl.TEXTURE_2D_ARRAY, t), this.smooth(gl.TEXTURE_2D_ARRAY, gl.CLAMP_TO_EDGE)),
    };
  }
  prints(prog, values) {
    if (!this.count) return;
    this.use(prog, values);
    this.draw({ v: this.cardShape, n: this.fine.n, count: this.count });
  }
  cast(to, frame, m, ...more) {
    super.cast(to, frame, m, ...more);
    this.prints(this.photo[2], { uM: m });
  }
  things(view, more, moving) {
    super.things(view, more, moving);
    const gl = this.gl;
    this.prints(this.photo[moving ? 1 : 0], { ...this.values, uM: view.m, uEye: view.eye, ...more, uSmall: this.small.t, uLarge: this.large.t });
    if (!this.cases.length) return;
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);
    for (const c of this.cases) {
      this.use(this.glass, { uAt: c.at, uHalf: c.half, uClear: c.clear, uM: view.m, uEye: view.eye });
      this.draw({ v: this.caseShape, n: 30 });
    }
    gl.depthMask(true);
    gl.disable(gl.BLEND);
  }
  frame(scene, moving) {
    const gl = this.gl;
    if (moving || !this.drawn) {
      gl.bindBuffer(gl.ARRAY_BUFFER, this.cardData);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.cards, 0, this.count * NUMBERS);
    }
    return super.frame(scene, moving);
  }
}

/* ---------- real things ---------- */
/** A round thing along the x axis: [[x, radius], ...], gently lying: height of its axis z. */
function turned(path, colour, gloss, z, n = 32) {
  const o = [],
    ring = path.map(([x, r], i) => {
      const [a, b] = [path[Math.max(0, i - 1)], path[Math.min(path.length - 1, i + 1)]],
        s = (b[1] - a[1]) / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1),
        c = Math.sqrt(Math.max(0, 1 - s * s));
      return Array.from({ length: n + 1 }, (_, k) => {
        const w = (2 * Math.PI * k) / n;
        return [x, r * Math.cos(w), z + r * Math.sin(w), -s, c * Math.cos(w), c * Math.sin(w), ...colour, gloss];
      });
    });
  for (let i = 0; i + 1 < ring.length; i++) for (let k = 0; k < n; k++) for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) o.push(...ring[i + a][k + b]); // prettier-ignore
  return o;
}
/** The red pencil with which photographers mark their contact sheets. */
export function pencil() {
  const r = 0.2,
    red = [0.62, 0.035, 0.03];
  return [
    ...turned([[0, 0], [0.0, 0.03], [0.28, 0.07]], [0.5, 0.02, 0.02], 0.5, r), // prettier-ignore
    ...turned([[0.28, 0.07], [0.95, r * 0.98]], linear('#ecca96'), 0.36, r),
    ...turned([[0.95, r * 0.98], [1, r], [5.1, r], [5.12, r]], red, 0.62, r),
    ...turned([[5.12, r * 1.01], [5.14, r * 1.05], [5.28, r * 1.05], [5.3, r * 0.99], [5.34, r * 1.05], [5.5, r * 1.05], [5.52, r]], [0.72, 0.45, 0.12], 0.95, r), // prettier-ignore
    ...turned([[5.52, r], [5.8, r * 0.98], [5.86, r * 0.9], [5.88, 0]], [0.03, 0.05, 0.16], 0.5, r), // prettier-ignore
  ];
}
/** One of the two brass angles with which a photo is cut. Its inner corner is at 0, its arms go to the left and up (side 1) or to the right and down (side -1). */
export function angle(side, [w, h], wide = 0.32, high = 0.1) {
  const o = [],
    b = 0.022,
    brass = [0.66, 0.42, 0.13],
    dark = [0.2, 0.12, 0.04],
    quad = (p, n, c = brass, g = 0.99) => [0, 1, 2, 0, 2, 3].forEach((k) => o.push(...p[k], ...n, ...c, g)),
    // the outline, counted around; the inside lies left
    P = [[wide, -wide], [wide, h], [0, h], [0, 0], [-w, 0], [-w, -wide]].map(([x, y]) => [side * x, side * y]), // prettier-ignore
    n = P.length,
    normal = P.map((p, i) => {
      const q = P[(i + 1) % n],
        d = [q[0] - p[0], q[1] - p[1]],
        l = Math.hypot(...d);
      return [d[1] / l, -d[0] / l];
    }),
    inner = P.map((p, i) => {
      const a = normal[(i + n - 1) % n],
        c = normal[i];
      return [p[0] - b * (a[0] + c[0]), p[1] - b * (a[1] + c[1])];
    });
  for (let i = 0; i < n; i++) {
    const j = (i + 1) % n,
      [nx, ny] = normal[i];
    quad([[...P[i], 0], [...P[j], 0], [...P[j], high - b], [...P[i], high - b]], [nx, ny, 0]);
    quad([[...P[i], high - b], [...P[j], high - b], [...inner[j], high], [...inner[i], high]], [0.7 * nx, 0.7 * ny, 0.7]);
  }
  const I = inner.map((p) => [...p, high]);
  quad([I[0], I[1], I[2], I[3]], [0, 0, 1]);
  quad([I[0], I[3], I[4], I[5]], [0, 0, 1]);
  // engraved lines, as on a ruler, along the inner edges
  const line = (x, y, dx, dy) => quad([[x, y, high + 0.002], [x + dx, y, high + 0.002], [x + dx, y + dy, high + 0.002], [x, y + dy, high + 0.002]].map(([a, c, z]) => [side * a, side * c, z]), [0, 0, 1], dark, 0.4); // prettier-ignore
  for (let k = 1; k * 0.12 < h - 0.08; k++) line(0.03, k * 0.12, k % 5 ? 0.07 : 0.13, 0.014);
  for (let k = 1; k * 0.12 < w - 0.08; k++) line(-k * 0.12, -0.03, 0.014, k % 5 ? -0.07 : -0.13);
  return o;
}

