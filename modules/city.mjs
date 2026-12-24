// The city as a layer of the stage: pieces of a map with their real streets, which can lie, slide and be lifted; on them the bodies of houses.mjs, vans, parcels and drivers.
// Every piece stands in one row of numbers (Pieces); its streets are drawn from one buffer, so that all 795 can move at once.
import { ROOM, mix } from './stage.mjs';
import { Bodies } from './houses.mjs';

export const SIDE = 450 / 25.357, // a piece of 450 metres, in units of the map
  R = 14.32 / Math.sqrt(3); // the hexagon in it that counts
export const STREET = [0, 5, 9, 12, 14.5, 18].map((m) => (m / 450) * SIDE); // drawn widths of the kinds of streets
const FLAT = 0.953; // the hexagons of the figure are a little lower than wide
export class Pieces {
  constructor(n) {
    this.n = n;
    this.data = new Float32Array(n * 8);
  }
  /** x, y, z, size (1: as on the map), known: its colour, from -1 (blue) over 0 (nothing is known) to 1 (red), alpha, spin: turned on the floor, gap: room around it */
  set(i, x, y, z = 0, size = 1, known = 0, alpha = 1, spin = 0, gap = 0) {
    this.data.set([x, y, z, size, known, alpha, spin, gap], i * 8);
  }
}
/** A flat piece of a line, as numbers for the graphics card. */
export const bar = (x, y, z, w, h, colour, alpha = 1) => [x + w / 2, y, z, w / 2, ...colour, alpha, h / 2, 0, 0, 0];
const PIECE = `
uniform sampler2D uP;uniform vec4 uO;uniform vec3 uL;uniform float uOn,uAir,uKnown; // uOn: one piece, lying at uO, turned and tilted by uL; uAir: 0 only what lies, 1 only what does not
vec4 t0,t1;void take(int i){t0=texelFetch(uP,ivec2(0,i),0);t1=texelFetch(uP,ivec2(1,i),0);if(uOn>.5){t0=uO;t1=vec4(uKnown,1.,uL.x,0.);}else if(uAir!=step(.3,t0.z))t1.y=0.;}
vec2 flat_(vec2 l){float c=cos(t1.z),s=sin(t1.z);return vec2(c*l.x-s*l.y,s*l.x+c*l.y)*t0.w;}
vec3 put(vec2 l,float up){return t0.xyz+vec3(flat_(l),up+(uOn>.5?dot(l,uL.yz)*t0.w:0.));}
`,
  HEX = `uniform float uFill;const float R=${R.toFixed(5)};float hex(vec2 p,float g){p=abs(vec2(p.x,p.y/${FLAT}));return max(p.x,p.x*.5+p.y*.8660254)-R*.8660254+g;}
// what is known of an area: 0 neither (nearly white; k: 1 nothing at all, a clear pale blue), below that blue, above red
vec3 ground(float a,float k){vec3 o=mix(vec3(.935,.95,.995),vec3(.735,.79,.945),k);return a<0.?mix(o,vec3(.30,.41,.80),min(1.,-a)):mix(o,vec3(.812,.208,.09),a);}
// an area that is filled from below up to a line
float tone(float a,vec2 p){return uFill>90.?a:p.y>uFill?-.85:0.;}
vec3 edge(float a,float k){vec3 o=mix(vec3(.74,.79,.93),vec3(.56,.64,.88),k);return a<0.?mix(o,vec3(.22,.32,.68),min(1.,-a)):mix(o,vec3(.62,.16,.09),a);}`;
const HEX_V = `#version 300 es
precision highp float;${ROOM}${PIECE}
uniform int uFirst;uniform float uPart;out vec2 l;out vec3 wp;flat out vec4 k;
void main(){take(uFirst+gl_InstanceID);vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
 float s=uPart<.5?.5+.2*t0.z/t0.w:0.,g=9.4+2.2*s;l=q*g;
 if(uPart<.5){vec2 L=vec2(.34,.46);wp=vec3(t0.xy+flat_(l)+L*t0.z,0.);}else wp=put(l,-.55);
 k=vec4(s,t1.xyw);k.z*=k.z*k.z;k.z*=max(smoothstep(.0,.3,t1.w),step(.3,t0.z));if(uPart>.5&&t0.z>.3)k.z=0.;gl_Position=see(wp);if(t1.y<.004)gl_Position=vec4(2,2,2,1);}`;
const HEX_F = `#version 300 es
precision highp float;${ROOM}${HEX}
in vec2 l;in vec3 wp;flat in vec4 k;uniform float uPart,uBlank;out vec4 o;
void main(){float px=length(fwidth(l))*.7,d=hex(l,k.w);
 if(uPart<.5){float a=mix(.30,.10,min(1.,k.x/3.))*(1.-smoothstep(-k.x,k.x*1.7,d))*k.z;o=vec4(vec3(.17,.25,.60)*a,a);return;}
 float e=px*(.6+soft(wp)),a=clamp(.5-d/(2.*e),0.,1.)*k.z;o=vec4(edge(tone(k.y,l),uBlank)*a,a);}`;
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
in vec2 l;in vec3 wp;flat in vec4 seg;flat in vec4 k;flat in vec2 kind;uniform float uBlank;out vec4 o;
void main(){float px=length(fwidth(l))*.7,s=soft(wp)/uS.z,e=px*(.6+s*.9),h=clamp(.5-hex(l,k.z)/(2.*e),0.,1.)*k.y;
 if(kind.x>6.5){o=vec4(edge(tone(k.x,l),uBlank)*h,h);return;}
 if(kind.x<.5){o=vec4(ground(tone(k.x,l),uBlank)*h,h);return;}
 vec2 v=seg.zw-seg.xy;float d=length(l-seg.xy-v*clamp(dot(l-seg.xy,v)/max(dot(v,v),1e-9),0.,1.));
 float w=k.w,E=px*(.6+s*1.1),a=clamp(.5+(w-d)/(2.*E),0.,1.);a=a*a*(3.-2.*a)*min(1.,(w+.4*px)/(w+s*px*.6))*sqrt(kind.y)*h;o=vec4(vec3(a),a);}`;
const BAR_V = `#version 300 es
precision highp float;${ROOM}
layout(location=0)in vec4 a;layout(location=1)in vec4 b;layout(location=2)in vec4 c;out vec2 l;out vec3 wp;flat out vec4 col;flat out vec2 r;
void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;r=vec2(a.w,c.x);l=q*(r+dot(a.xyz-uE,uF)/uC.z*1.5);wp=a.xyz+vec3(l,0);col=b;gl_Position=see(wp);}`;
const BAR_F = `#version 300 es
precision highp float;${ROOM}
in vec2 l;in vec3 wp;flat in vec4 col;flat in vec2 r;uniform float uA;out vec4 o;
void main(){vec2 q=abs(l)-r;float a=clamp(.5-max(q.x,q.y)/(length(fwidth(l))*.84),0.,1.)*col.a*uA;o=vec4(col.rgb*a,a);}`;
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
    this.pBar = stage.program(BAR_V, BAR_F);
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
    this.bars = gl.createVertexArray();
    this.bBars = gl.createBuffer();
    gl.bindVertexArray(this.bars);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bBars);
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
    // the driver, one high: a round body, narrower upwards, and a head
    box = [];
    for (let k = 0; k < 6; k++) quad([[-0.2 + 0.02 * k, -0.18 + 0.02 * k, 0.01], [0.24 - 0.02 * k, -0.18 + 0.02 * k, 0.01], [-0.2 + 0.02 * k, 0.24 - 0.02 * k, 0.01], [0.24 - 0.02 * k, 0.24 - 0.02 * k, 0.01]], [0, 0, 1], -1);
    const turned = (list, c) => {
      const E = 14;
      for (let i = 0; i < list.length - 1; i++) {
        const [[r, z], [s, y]] = [list[i], list[i + 1]],
          l = Math.hypot(s - r, y - z) || 1;
        for (let e = 0; e < E; e++) {
          const [u, v] = [e, e + 1].map((q) => (q * 2 * Math.PI) / E),
            m = (u + v) / 2;
          quad([[r * Math.cos(u), r * Math.sin(u), z], [r * Math.cos(v), r * Math.sin(v), z], [s * Math.cos(u), s * Math.sin(u), y], [s * Math.cos(v), s * Math.sin(v), y]], [(Math.cos(m) * (y - z)) / l, (Math.sin(m) * (y - z)) / l, (r - s) / l], c);
        }
      }
    };
    turned([[0.16, 0], [0.19, 0.3], [0.17, 0.6], [0.09, 0.72], [0, 0.73]], 0);
    turned([0, 1, 2, 3, 4, 5, 6].map((q) => [0.15 * Math.sin((q * Math.PI) / 6), 0.84 - 0.15 * Math.cos((q * Math.PI) / 6)]), 2);
    this.driver = keep();
    this.bodies = new Bodies(stage);
    this.tex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texStorage2D(gl.TEXTURE_2D, 1, gl.RGBA32F, 2, lists.length);
    for (const [k, x] of [['MIN_FILTER', 'NEAREST'], ['MAG_FILTER', 'NEAREST'], ['WRAP_S', 'CLAMP_TO_EDGE'], ['WRAP_T', 'CLAMP_TO_EDGE']]) gl.texParameteri(gl.TEXTURE_2D, gl['TEXTURE_' + k], gl[x]);
  }
  /** state: { pieces: a list of Pieces, blank: 1 while an area at 0 is one of which nothing is known; tiles: areas that lie large, like prints; bodies: rows of houses.mjs, and among them
   * vans, parcels, drivers: [{ x, y, z, way, size, roll, nose }]; prints: [{ i, known, x, y, z, size, spin, tilt: [x, y] }], single pieces over all that;
   * over: bars, on top }. fill: a print is blue below this line (its own y), plain: without its streets */
  draw(stage, lens, { layer, pieces = [], tiles = [], bodies = [], vans = [], parcels = [], drivers = [], prints = [], over = [], blank = 0, come = 1 }) {
    if (layer !== this || come < 0.004) return;
    this.blank = blank;
    for (const p of pieces) this.lay(stage, lens, p, come);
    const large = (p) => {
      this.hexes(stage, lens, 0, p.i, 1, p);
      this.streets(stage, lens, p.i, p.i + 1, 1, p, p.plain);
    };
    tiles.forEach(large);
    const thing = (what) => (o) => ({ at: [o.x, o.y], draw: () => this.thing(stage, lens, what, o, come) });
    this.bodies.draw(stage, lens, bodies, [...vans.map(thing(this.van)), ...parcels.map(thing(this.parcel)), ...drivers.map(thing(this.driver))], come);
    prints.forEach(large);
    this.lines_(stage, lens, over, come);
  }
  thing(stage, lens, what, { x, y, z = 0, way, size, roll = 0, nose = 0, alpha = 1 }, come) {
    const { gl } = stage,
      { at } = this.pVan;
    stage.use(this.pVan, lens);
    gl.uniform4f(at.uV, x, y, z, way);
    gl.uniform4f(at.uQ, size, alpha * come, 0, 0);
    gl.uniform2f(at.uT, roll, nose);
    gl.bindVertexArray(what.vertices);
    gl.drawArrays(gl.TRIANGLES, 0, what.n);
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
  lines_(stage, lens, bars, come) {
    if (!bars.length) return;
    const { gl } = stage;
    stage.use(this.pBar, lens);
    gl.uniform1f(this.pBar.at.uA, come);
    gl.bindVertexArray(this.bars);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bBars);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(bars.flat()), gl.DYNAMIC_DRAW);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, bars.length);
  }
  common(stage, { at }, over) {
    const { gl } = stage;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.uniform1i(at.uP, 0);
    gl.uniform1f(at.uOn, over ? 1 : 0);
    gl.uniform1f(at.uBlank, over ? 0.35 : this.blank);
    gl.uniform1f(at.uAir, this.air ?? 0);
    gl.uniform4f(at.uO, over?.x ?? 0, over?.y ?? 0, over?.z ?? 0, over?.size ?? 1);
    gl.uniform1f(at.uKnown, over?.known ?? 0);
    gl.uniform1f(at.uFill, over?.fill ?? 99);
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
  streets(stage, lens, a, b, rim, over, plain) {
    const { gl } = stage,
      { at } = this.pLine,
      from = this.from[a];
    stage.use(this.pLine, lens);
    this.common(stage, this.pLine, over);
    gl.uniform1f(at.uRim, rim);
    gl.uniform1fv(at['uW[0]'], STREET);
    gl.bindVertexArray(this.lines);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.bLines);
    gl.vertexAttribPointer(0, 4, gl.UNSIGNED_SHORT, false, 12, from * 12);
    gl.vertexAttribPointer(1, 2, gl.UNSIGNED_SHORT, false, 12, from * 12 + 8);
    gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, plain ? 2 : this.from[b] - from);
  }
}
