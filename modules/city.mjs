// The city as a layer of the stage: pieces of a map with their real streets, which can lie, slide and be lifted; marks on the ground, vans and parcels.
// Every piece stands in one row of numbers (Pieces); its streets are drawn from one buffer, so that all 795 can move at once.
import { ROOM, mix } from './stage.mjs';

export const SIDE = 450 / 25.357, // a piece of 450 metres, in units of the map
  R = 14.32 / Math.sqrt(3); // the hexagon in it that counts
const WIDTH = [0, 5, 9, 12, 14.5, 18].map((m) => (m / 450) * SIDE), // drawn widths of the kinds of streets
  FLAT = 0.953; // the hexagons of the figure are a little lower than wide
export class Pieces {
  constructor(n) {
    this.n = n;
    this.data = new Float32Array(n * 8);
  }
  /** x, y, z, size (1: as on the map), red: the share of long stops shown, alpha, spin: turned on the floor, gap: room around it */
  set(i, x, y, z = 0, size = 1, red = 0, alpha = 1, spin = 0, gap = 0) {
    this.data.set([x, y, z, size, red, alpha, spin, gap], i * 8);
  }
}
/* Marks on the ground, as rows for the graphics card. A lap of a ring starts at the top and goes the way of a clock. */
export const disc = (x, y, z, r, colour, alpha = 1) => [x, y, z, r, colour, alpha, 0, 0, 0, 0],
  ring = (x, y, z, r, wide, from, to, colour, alpha = 1) => [x, y, z, r, colour, alpha, 1, from, to, wide / 2],
  bar = (x, y, z, w, h, colour, alpha = 1) => [x + w / 2, y, z, w / 2, colour, alpha, 2, 0, 0, h / 2];
const PIECE = `
uniform sampler2D uP;uniform vec4 uO;uniform vec3 uL;uniform float uOn,uAir; // uOn: one piece, lying at uO, turned and tilted by uL; uAir: 0 only what lies, 1 only what does not
vec4 t0,t1;void take(int i){t0=texelFetch(uP,ivec2(0,i),0);t1=texelFetch(uP,ivec2(1,i),0);if(uOn>.5){t0=uO;t1.yzw=vec3(1.,uL.x,0.);}else if(uAir!=step(.3,t0.z))t1.y=0.;}
vec2 flat_(vec2 l){float c=cos(t1.z),s=sin(t1.z);return vec2(c*l.x-s*l.y,s*l.x+c*l.y)*t0.w;}
vec3 put(vec2 l,float up){return t0.xyz+vec3(flat_(l),up+(uOn>.5?dot(l,uL.yz)*t0.w:0.));}
`,
  HEX = `const float R=${R.toFixed(5)};float hex(vec2 p,float g){p=abs(vec2(p.x,p.y/${FLAT}));return max(p.x,p.x*.5+p.y*.8660254)-R*.8660254+g;}
vec3 ground(float a){return mix(mix(vec3(.87,.90,.982),vec3(1.),smoothstep(0.,.05,a)),vec3(.812,.208,.09),max(0.,a-.04)/.96);} // the share a of red: from blue through white
vec3 edge(float a){return mix(mix(vec3(.66,.72,.90),vec3(.93,.80,.76),smoothstep(.02,.08,a)),vec3(.62,.16,.09),a);}`;
const HEX_V = `#version 300 es
precision highp float;${ROOM}${PIECE}
uniform int uFirst;uniform float uPart;out vec2 l;out vec3 wp;flat out vec4 k;
void main(){take(uFirst+gl_InstanceID);vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
 float s=uPart<.5?.5+.2*t0.z/t0.w:0.,g=9.4+2.2*s;l=q*g;
 if(uPart<.5){vec2 L=vec2(.34,.46);wp=vec3(t0.xy+flat_(l)+L*t0.z,0.);}else wp=put(l,-.55);
 k=vec4(s,t1.xyw);k.z*=k.z*k.z;k.z*=max(smoothstep(.0,.3,t1.w),step(.3,t0.z));if(uPart>.5&&t0.z>.3)k.z=0.;gl_Position=see(wp);if(t1.y<.004)gl_Position=vec4(2,2,2,1);}`;
const HEX_F = `#version 300 es
precision highp float;${ROOM}${HEX}
in vec2 l;in vec3 wp;flat in vec4 k;uniform float uPart;out vec4 o;
void main(){float px=length(fwidth(l))*.7,d=hex(l,k.w);
 if(uPart<.5){float a=mix(.30,.10,min(1.,k.x/3.))*(1.-smoothstep(-k.x,k.x*1.7,d))*k.z;o=vec4(vec3(.17,.25,.60)*a,a);return;}
 float e=px*(.6+soft(wp)),a=clamp(.5-d/(2.*e),0.,1.)*k.z;o=vec4(edge(k.y)*a,a);}`;
const LINE_V = `#version 300 es
precision highp float;precision highp int;${ROOM}${PIECE}
layout(location=0)in vec4 a;layout(location=1)in vec2 b;
uniform float uRim;uniform float uW[6];out vec2 l;out vec3 wp;flat out vec4 seg;flat out vec4 k;flat out vec2 kind;
void main(){int piece=int(b.y+.5);take(piece);float side=${SIDE.toFixed(5)};vec2 A=(a.xy/255.-.5)*side,B=(a.zw/255.-.5)*side,q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
 float px=dot(t0.xyz-uE,uF)/uC.z/t0.w,s=soft(t0.xyz)/uS.z;kind=vec2(b.x,1.);k=vec4(t1.xyw,0.);seg=vec4(A,B);
 float up=0.;
 if(b.x<.5||b.x>6.5){if(b.x>6.5)up=-.55;l=q*(9.2+px*(1.+s));}
 else{float w=uW[int(b.x+.5)]*.5,m=max(w,(b.x<1.5?.2:b.x<2.5?.3:.42)*px);kind.y=w/m;k.w=m;vec2 d=B-A;float n=length(d);d=n>1e-5?d/n:vec2(1,0);float g=m+px*(1.+s*1.3);
  l=mix(A-d*g,B+d*g,q.x*.5+.5)+vec2(-d.y,d.x)*q.y*g;}
 wp=put(l,up);gl_Position=see(wp);if(t1.y<.004||(b.x>6.5&&uRim<.5))gl_Position=vec4(2,2,2,1);}`;
const LINE_F = `#version 300 es
precision highp float;${ROOM}${HEX}
in vec2 l;in vec3 wp;flat in vec4 seg;flat in vec4 k;flat in vec2 kind;out vec4 o;
void main(){float px=length(fwidth(l))*.7,s=soft(wp)/uS.z,e=px*(.6+s*.9),h=clamp(.5-hex(l,k.z)/(2.*e),0.,1.)*k.y;
 if(kind.x>6.5){o=vec4(edge(k.x)*h,h);return;}
 if(kind.x<.5){o=vec4(ground(k.x)*h,h);return;}
 vec2 v=seg.zw-seg.xy;float d=length(l-seg.xy-v*clamp(dot(l-seg.xy,v)/max(dot(v,v),1e-9),0.,1.));
 float w=k.w,E=px*(.6+s*1.1),a=clamp(.5+(w-d)/(2.*E),0.,1.);a=a*a*(3.-2.*a)*min(1.,(w+.4*px)/(w+s*px*.6))*sqrt(kind.y)*h;o=vec4(vec3(a),a);}`;
const MARK_V = `#version 300 es
precision highp float;${ROOM}
layout(location=0)in vec4 a;layout(location=1)in vec4 b;layout(location=2)in vec4 c;out vec2 l;out vec3 wp;flat out vec4 col;flat out float r;flat out vec4 k;
void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;r=a.w;k=c;float o=dot(a.xyz-uE,uF)/uC.z*(1.5+soft(a.xyz)/uS.z);l=q*(c.x>1.5?vec2(r,c.w)+o:vec2(r+c.w+o));wp=a.xyz+vec3(l,0);col=b;gl_Position=see(wp);}`;
const MARK_F = `#version 300 es
precision highp float;${ROOM}
in vec2 l;in vec3 wp;flat in vec4 col;flat in float r;flat in vec4 k;out vec4 o;
void main(){float px=length(fwidth(l))*.7,e=px*(.6+soft(wp)),d=length(l)-r;
 if(k.x>1.5){vec2 q=abs(l)-vec2(r,k.w);d=max(q.x,q.y);}
 else if(k.x>.5){d=abs(d)-max(k.w,.7*px);float full=k.z-k.y;if(full<1.){float u=fract(atan(l.x,-l.y)/6.2831853-k.y);float over=u>.5+.5*full?1.-u:u-full;d=max(d,(over>0.?over:max(-u,u-full))*6.2831853*length(l));}}
 float a=clamp(.5-d/(2.*e),0.,1.)*col.a;o=vec4(col.rgb*a,a);}`;
const VAN_V = `#version 300 es
precision highp float;${ROOM}
layout(location=0)in vec3 a;layout(location=1)in vec3 n;layout(location=2)in float c;uniform vec4 uV;uniform vec4 uQ;uniform vec2 uT;out vec3 N;out vec3 wp;flat out float body;
void main(){float C=cos(uV.w),S=sin(uV.w);vec3 b=a;if(c>-.5&&!(a.z<.22&&abs(a.y)>.238)){b.z-=uT.y*a.x+uT.x*a.y;b.x+=uT.y*(a.z-.1);b.y+=uT.x*(a.z-.1);} // its body leans, its wheels stay
 vec3 p=b*uQ.x;wp=uV.xyz+vec3(C*p.x-S*p.y,S*p.x+C*p.y,p.z);N=vec3(C*n.x-S*n.y,S*n.x+C*n.y,n.z);body=c;if(c<-.5){wp.xy+=vec2(.05,.07)*uQ.x;}gl_Position=see(wp);}`;
const VAN_F = `#version 300 es
precision highp float;${ROOM}
in vec3 N;in vec3 wp;flat in float body;uniform vec4 uQ;out vec4 o;
void main(){if(body<-.5){o=vec4(vec3(.17,.25,.60),1.)*.034*uQ.y;return;}if(dot(N,uE-wp)<=0.)discard;float l=.5+.5*dot(N,normalize(vec3(-.34,-.46,1.)));
 vec3 c=body<.5?mix(vec3(.13,.20,.50),vec3(.36,.475,.87),l*l):body<1.5?vec3(.80,.85,.97):body<2.5?vec3(.078,.094,.169):mix(vec3(.50,.58,.86),vec3(1.),l*l);o=vec4(c*uQ.y,uQ.y);}`;
/** The van from the side, from the back over the roof to the front: x, z. It looks along x. */
const VAN = [[-0.56, 0.1], [-0.57, 0.52], [-0.53, 0.58], [0.1, 0.58], [0.17, 0.55], [0.33, 0.37], [0.53, 0.31], [0.57, 0.24], [0.57, 0.1]],
  GLASS = 4; // the window lies between points 4 and 5
export class City {
  /** lists: the streets of each piece (published-maths.mjs), in the order of the Pieces */
  constructor(stage, lists) {
    const { gl } = stage;
    this.order = 'floor';
    this.pHex = stage.program(HEX_V, HEX_F);
    this.pLine = stage.program(LINE_V, LINE_F);
    this.pMark = stage.program(MARK_V, MARK_F);
    this.pVan = stage.program(VAN_V, VAN_F);
    this.empty = gl.createVertexArray();
    this.from = [0];
    const v = [];
    lists.forEach((list, i) => {
      v.push(0, 0, 0, 0, 7, i, 0, 0, 0, 0, 0, i);
      for (const { kind, at } of [...list].sort((a, b) => a.kind - b.kind)) for (let k = 2; k < at.length; k += 2) v.push(at[k - 2], at[k - 1], at[k], at[k + 1], kind, i);
      this.from.push(v.length / 6);
    });
    this.lines = gl.createVertexArray();
    this.bLines = gl.createBuffer();
    gl.bindVertexArray(this.lines);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bLines);
    gl.bufferData(gl.ARRAY_BUFFER, new Uint16Array(v), gl.STATIC_DRAW);
    for (const i of [0, 1]) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribDivisor(i, 1);
    }
    this.marks = gl.createVertexArray();
    this.bMarks = gl.createBuffer();
    gl.bindVertexArray(this.marks);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bMarks);
    for (const i of [0, 1, 2]) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 48, 16 * i);
      gl.vertexAttribDivisor(i, 1);
    }
    let box = [];
    const quad = (p, n, c) => [0, 1, 2, 2, 1, 3].forEach((i) => box.push(...p[i], ...n, c));
    // its shadow, soft: a few flat pieces one over the other
    for (let k = 0; k < 12; k++) quad([[-0.66 + 0.016 * k, -0.31 + 0.016 * k, 0.01], [0.7 - 0.016 * k, -0.31 + 0.016 * k, 0.01], [-0.66 + 0.016 * k, 0.36 - 0.016 * k, 0.01], [0.7 - 0.016 * k, 0.36 - 0.016 * k, 0.01]], [0, 0, 1], -1);
    const Y = 0.235,
      side = (l, y, s, c) => {
        for (let i = 1; i < l.length - 1; i++) for (const q of [l[0], l[i], l[i + 1]]) box.push(q[0], s * y, q[1], 0, s, 0, c);
      };
    for (let i = 0; i < VAN.length - 1; i++) {
      const [[x, z], [X, Z]] = [VAN[i], VAN[i + 1]],
        l = Math.hypot(X - x, Z - z),
        n = [-(Z - z) / l, 0, (X - x) / l];
      quad([[x, -Y, z], [X, -Y, Z], [x, Y, z], [X, Y, Z]], n, 0);
      if (i === GLASS) {
        const at = (u, y) => [mix(x, X, u) + n[0] * 0.004, y, mix(z, Z, u) + n[2] * 0.004];
        quad([at(0.12, -Y * 0.86), at(0.9, -Y * 0.86), at(0.12, Y * 0.86), at(0.9, Y * 0.86)], n, 2);
      }
    }
    for (const s of [-1, 1]) {
      // the side: the box, and the cabin with its window
      side(VAN.slice(0, 4).concat([[0.1, 0.1]]), Y, s, 0);
      side([[0.1, 0.1], [0.1, 0.58], VAN[4], VAN[5]], Y, s, 0);
      side([[0.1, 0.1], VAN[5], VAN[6], VAN[7], VAN[8]], Y, s, 0);
      side([[0.12, 0.36], [0.12, 0.52], [0.17, 0.51], [0.29, 0.37]], Y + 0.003, s, 2);
      for (const x of [-0.34, 0.35]) {
        const wheel = (r) => Array.from({ length: 16 }, (_, k) => [x + r * Math.cos((k * Math.PI) / 8), 0.1 + r * Math.sin((k * Math.PI) / 8)]);
        side(wheel(0.105), Y + 0.006, s, 2);
        side(wheel(0.045), Y + 0.009, s, 1);
      }
    }
    const keep = () => {
      const all = { vertices: gl.createVertexArray(), n: box.length / 7 };
      gl.bindVertexArray(all.vertices);
      gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(box), gl.STATIC_DRAW);
      [[0, 3, 0], [1, 3, 12], [2, 1, 24]].forEach(([i, n, at]) => {
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i, n, gl.FLOAT, false, 28, at);
      });
      gl.bindVertexArray(null);
      return all;
    };
    this.van = keep();
    // a parcel, one long, with a strip of tape
    box = [];
    for (let k = 0; k < 6; k++) quad([[-0.56 + 0.03 * k, -0.42 + 0.03 * k, 0.01], [0.6 - 0.03 * k, -0.42 + 0.03 * k, 0.01], [-0.56 + 0.03 * k, 0.46 - 0.03 * k, 0.01], [0.6 - 0.03 * k, 0.46 - 0.03 * k, 0.01]], [0, 0, 1], -1);
    for (const s of [-1, 1]) {
      quad([[-0.5, 0.36 * s, 0], [0.5, 0.36 * s, 0], [-0.5, 0.36 * s, 0.6], [0.5, 0.36 * s, 0.6]], [0, s, 0], 3);
      quad([[0.5 * s, -0.36, 0], [0.5 * s, 0.36, 0], [0.5 * s, -0.36, 0.6], [0.5 * s, 0.36, 0.6]], [s, 0, 0], 3);
    }
    quad([[-0.5, -0.36, 0.6], [0.5, -0.36, 0.6], [-0.5, 0.36, 0.6], [0.5, 0.36, 0.6]], [0, 0, 1], 3);
    quad([[-0.5, -0.06, 0.61], [0.5, -0.06, 0.61], [-0.5, 0.06, 0.61], [0.5, 0.06, 0.61]], [0, 0, 1], 0);
    this.parcel = keep();
    this.tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, 2, lists.length);
    for (const [k, x] of [['MIN_FILTER', 'NEAREST'], ['MAG_FILTER', 'NEAREST'], ['WRAP_S', 'CLAMP_TO_EDGE'], ['WRAP_T', 'CLAMP_TO_EDGE']]) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], gl[x]);
  }
  /** state: { pieces, board: other pieces under them, marks: disc, ring and bar below, vans: [{ x, y, z, way, size, roll, nose }], parcels: the same,
   * prints: [{ i, x, y, z, size, spin, tilt: [x, y] }], single pieces over all that, over: marks on top } */
  draw(stage, lens, { layer, pieces, board, marks = [], vans = [], parcels = [], prints = [], over = [], come = 1 }) {
    if (layer !== this || come < 0.004) return;
    if (board) this.lay(stage, lens, board, come);
    this.lay(stage, lens, pieces, come);
    this.dots(stage, lens, marks, come);
    const { gl } = stage,
      { at } = this.pVan;
    for (const [list, thing] of [[parcels, this.parcel], [vans, this.van]])
      for (const { x, y, z = 0, way, size, roll = 0, nose = 0, alpha = 1 } of list) {
        stage.use(this.pVan, lens);
        gl.uniform4f(at.uV, x, y, z, way);
        gl.uniform4f(at.uQ, size, alpha * come, 0, 0);
        gl.uniform2f(at.uT, roll, nose);
        gl.bindVertexArray(thing.vertices);
        gl.drawArrays(gl.TRIANGLES, 0, thing.n);
      }
    for (const p of prints) {
      this.hexes(stage, lens, 0, p.i, 1, p);
      this.streets(stage, lens, p.i, p.i + 1, 1, p);
    }
    this.dots(stage, lens, over, come);
  }
  /** All pieces: first what lies, then what is over it. */
  lay(stage, lens, { data, n }, come) {
    const { gl } = stage;
    if (come < 1) {
      data = data.slice();
      for (let i = 5; i < data.length; i += 8) data[i] *= come;
    }
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, 2, n, gl.RGBA, gl.FLOAT, data);
    let some = false;
    for (let i = 2; i < data.length && !some; i += 8) some = data[i] >= 0.3;
    for (const air of some ? [0, 1] : [0]) {
      this.air = air;
      this.hexes(stage, lens, 0, 0, n);
      if (!air) this.hexes(stage, lens, 1, 0, n);
      this.streets(stage, lens, 0, n, air);
    }
  }
  dots(stage, lens, marks, come) {
    if (!marks.length) return;
    const { gl } = stage;
    stage.use(this.pMark, lens);
    gl.bindVertexArray(this.marks);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bMarks);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(marks.flatMap(([x, y, z, r, c, alpha, ...rest]) => [x, y, z, r, ...c, alpha * come, ...rest])), gl.DYNAMIC_DRAW);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, marks.length);
  }
  common(stage, { at }, over) {
    const { gl } = stage;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.uniform1i(at.uP, 0);
    gl.uniform1f(at.uOn, over ? 1 : 0);
    gl.uniform1f(at.uAir, this.air ?? 0);
    gl.uniform4f(at.uO, over?.x ?? 0, over?.y ?? 0, over?.z ?? 0, over?.size ?? 1);
    gl.uniform3f(at.uL, over?.spin ?? 0, ...(over?.tilt ?? [0, 0]));
  }
  hexes(stage, lens, part, first, n, over) {
    const { gl } = stage,
      { at } = this.pHex;
    stage.use(this.pHex, lens);
    this.common(stage, this.pHex, over);
    gl.uniform1f(at.uPart, part);
    gl.uniform1i(at.uFirst, first);
    gl.bindVertexArray(this.empty);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, n);
  }
  streets(stage, lens, a, b, rim, over) {
    const { gl } = stage,
      { at } = this.pLine,
      from = this.from[a];
    stage.use(this.pLine, lens);
    this.common(stage, this.pLine, over);
    gl.uniform1f(at.uRim, rim);
    gl.uniform1fv(at['uW[0]'], WIDTH);
    gl.bindVertexArray(this.lines);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bLines);
    gl.vertexAttribPointer(0, 4, gl.UNSIGNED_SHORT, false, 12, from * 12);
    gl.vertexAttribPointer(1, 2, gl.UNSIGNED_SHORT, false, 12, from * 12 + 8);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, this.from[b] - from);
  }
}
