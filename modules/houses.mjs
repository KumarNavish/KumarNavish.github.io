/* Two example areas as small models: along their real streets stand houses, blocks of flats, parked cars and parking places, which are made up.
 * Worked out once from a seed, in units of the map (25 metres). The second half draws them: white bodies with soft shadows, sorted from far to near. */
import { ROOM, mix } from './stage.mjs';
import { dice } from './nature.mjs';
import { SIDE, STREET } from './city.mjs';

const EDGE = 7.16, // from the middle of an area to its side
  FLAT = 0.953;
/** How far a point is outside the six-sided area (below 0: inside). */
export const outside = (x, y) => Math.max(Math.abs(x), Math.abs(x) * 0.5 + (Math.abs(y) / FLAT) * 0.8660254) - EDGE;
const unit = (v) => (v / 255 - 0.5) * SIDE;
/** The straight pieces of all streets of an area: [x, y, X, Y, half their width, kind, number of the line]. */
export const pieces = (lines) =>
  lines.flatMap(({ kind, at }, n) => Array.from({ length: at.length / 2 - 1 }, (_, i) => [...Array.from(at.subarray(2 * i, 2 * i + 4), unit), STREET[kind] / 2, kind, n]));
const beside = ([a, b, c, d], x, y) => {
  const u = Math.max(0, Math.min(1, ((x - a) * (c - a) + (y - b) * (d - b)) / ((c - a) ** 2 + (d - b) ** 2 || 1)));
  return Math.hypot(x - a - u * (c - a), y - b - u * (d - b));
};
/** Points over the ground of a body, its corners among them. */
const ground = ({ x, y, a, w, d }, more = 0) => {
  const c = Math.cos(a),
    s = Math.sin(a),
    out = [];
  for (let i = -6; i <= 6; i++) for (let j = -3; j <= 3; j++) {
    const p = (i / 12) * (w + more),
      q = (j / 6) * (d + more);
    out.push([x + c * p - s * q, y + s * p + c * q]);
  }
  return out;
};
const within = ({ x, y, a, w, d }, [p, q], more) => {
  const c = Math.cos(a),
    s = Math.sin(a);
  return Math.abs(c * (p - x) + s * (q - y)) < w / 2 + more && Math.abs(-s * (p - x) + c * (q - y)) < d / 2 + more;
};
const touch = (a, b, more) => Math.hypot(a.x - b.x, a.y - b.y) < (a.w + b.w) / 2 + 1 && (ground(a).some((p) => within(b, p, more)) || ground(b).some((p) => within(a, p, more)));

/** The part of a straight piece that lies in the area, as a flat body, or null. */
const inside = ([a, b, c, d, half, , line]) => {
  const N = 200,
    on = Array.from({ length: N + 1 }, (_, i) => i / N).filter((u) => outside(mix(a, c, u), mix(b, d, u)) < -0.05);
  if (on.length < 2) return null;
  const [u, v] = [on[0], on.at(-1)],
    l = Math.hypot(c - a, d - b);
  return { x: mix(a, c, (u + v) / 2), y: mix(b, d, (u + v) / 2), a: Math.atan2(d - b, c - a), w: l * (v - u), d: half * 1.5, line };
};

/** What stands in the two kinds of areas: how wide, deep and high a body is (least, most), how far apart, and how many parking places. */
const KINDS = {
  homes: { w: [0.62, 0.78], d: [0.5, 0.58], h: [0.3, 0.36], roof: 0.2, gap: 0.3, back: 0.2, lots: 7, flats: 0.03 },
  city: { w: [1.0, 1.9], d: [0.72, 0.9], h: [0.5, 1.1], roof: 0, gap: 0.14, back: 0.16, lots: 3, flats: 0.9 },
};
/** An area: { bodies: [{ sort: 'house' | 'flat' | 'lot', x, y, a, w, d, h, roof }], wide: pieces of the wide roads, count }. free: places [x, y, r] where nothing may stand; taken: one round which there is no parking place. */
export function area(lines, name, seed, { free = [], put = [], taken = [0, 0, 0] } = {}) {
  const k = KINDS[name],
    roll = dice(seed),
    way = pieces(lines),
    bodies = [],
    fits = (o, more, room) =>
      ground(o, more).every(([x, y]) => outside(x, y) < -0.22 && way.every((s) => beside(s, x, y) > s[4] + room) && free.every(([a, b, r]) => Math.hypot(a - x, b - y) > r)) && bodies.every((b) => !touch(o, b, more)),
    walk = (step, make) => {
      for (const s of way) {
        const [a, b, c, d, half, kind] = s,
          l = Math.hypot(c - a, d - b),
          spin = Math.atan2(d - b, c - a);
        if (kind < 2 || l < 0.5) continue;
        for (const side of [-1, 1]) for (let q = roll() * step; q < l; q += step) make({ x: mix(a, c, q / l), y: mix(b, d, q / l), a: spin, side, half });
      }
    },
    set = ({ x, y, a, side, half }, o, back) => {
      const off = half + back + o.d / 2;
      return { ...o, x: x - Math.sin(a) * side * off, y: y + Math.cos(a) * side * off, a: side < 0 ? a : a + Math.PI };
    };
  for (const o of put) bodies.push(o);
  // the parking places first, far from each other
  const lots = [];
  walk(0.5, (p) => lots.push(set(p, { sort: 'lot', w: 0.86, d: 0.86, h: 0, roof: 0 }, 0.12)));
  while (bodies.filter((b) => b.sort === 'lot').length < k.lots && lots.length) {
    const far = (o) => Math.min(9 + roll() * 0.01, ...bodies.filter((b) => b.sort === 'lot').map((b) => Math.hypot(b.x - o.x, b.y - o.y)), -1.6 * outside(o.x, o.y) + 0.5) - (Math.hypot(o.x - taken[0], o.y - taken[1]) < taken[2] ? 9 : 0),
      best = lots.map((o) => [far(o), o]).reduce((a, b) => (b[0] > a[0] ? b : a))[1];
    lots.splice(lots.indexOf(best), 1);
    if (fits(best, 0.05, 0.08)) bodies.push(best);
  }
  for (const small of [0, 1, 2])
    walk(0.12, (p) => {
      const flat = roll() < k.flats,
        kind = KINDS[flat ? 'city' : 'homes'],
        w = roll.between(...kind.w) * (flat ? 1 - 0.22 * small : 1),
        o = set(p, { sort: flat ? 'flat' : 'house', w, d: roll.between(...kind.d), h: roll.between(...kind.h) * (flat && name === 'homes' ? 0.6 : 1), roof: kind.roof }, kind.back + 0.05 * roll());
      if (fits(o, k.gap, 0.06)) bodies.push(o);
    });
  const wide = way.filter((s) => s[5] > 3).map(inside).filter(Boolean),
    of = (sort) => bodies.filter((b) => b.sort === sort).length;
  return { bodies, wide, count: { lot: of('lot'), house: of('house'), flat: of('flat'), wide: new Set(wide.map((o) => o.line)).size } };
}

/* ---------- how they are drawn ---------- */
const BODY_V = `#version 300 es
precision highp float;${ROOM}
layout(location=0)in vec4 a;layout(location=1)in vec4 i0;layout(location=2)in vec4 i1;layout(location=3)in vec4 i2;
out vec3 N;out vec3 wp;out vec2 uv;flat out vec4 k;flat out vec4 dim;flat out vec2 mid;
void main(){mid=i0.xy;float C=cos(i0.w),S=sin(i0.w);vec3 l=vec3(a.x*i1.x*.5,a.y*i1.y*.5,a.z>1.5?i1.z+i1.w:a.z*i1.z);
 vec3 n=a.w<.5?vec3(0,-1,0):a.w<1.5?vec3(0,1,0):a.w<2.5?vec3(-1,0,0):a.w<3.5?vec3(1,0,0):normalize(vec3(0,(a.w<4.5?-1.:1.)*i1.w,i1.y*.5));
 wp=i0.xyz+vec3(C*l.x-S*l.y,S*l.x+C*l.y,l.z);N=vec3(C*n.x-S*n.y,S*n.x+C*n.y,n.z);
 uv=a.w<1.5?vec2(l.x,l.z):a.w<3.5?vec2(l.y,l.z):l.xy;k=i2;dim=vec4(a.w<1.5?i1.x:i1.y,i1.z,a.w,i1.w);gl_Position=see(wp);}`;
const BODY_F = `#version 300 es
precision highp float;${ROOM}
in vec3 N;in vec3 wp;in vec2 uv;flat in vec4 k;flat in vec4 dim;flat in vec2 mid;uniform float uA;out vec4 o;
float slot(float x,float w,float e){return clamp((w*.5-abs(x))/e+.5,0.,1.);}
void main(){if(dot(N,uE-wp)<=0.)discard;float l=clamp(.5+.5*dot(N,normalize(vec3(-.34,-.46,1.))),0.,1.);
 vec3 c=mix(vec3(.72,.79,.965),vec3(1.),smoothstep(.32,.9,l)),b=mix(vec3(.13,.20,.52),vec3(.40,.51,.90),smoothstep(.32,.93,l));
 // windows, and in the front a door; k: lit, the unit in the picture, kind (0 house, 1 flats, 2 car, 3 parking place, 4 a line), alpha
 float u=k.y,e=length(fwidth(uv))/u*.7+.004;vec2 q=uv/u;vec2 size=dim.xy/u;float w=0.;
 if(dim.z<3.5&&q.y<size.y){
  if(k.z>.5&&k.z<1.5){float n=max(1.,floor(size.x/.24)),m=max(1.,floor(size.y/.27));vec2 g=vec2((fract((q.x/size.x+.5)*n)-.5)*size.x/n,(fract(q.y/size.y*m)-.5)*size.y/m);w=slot(g.x,.1,e)*slot(g.y,.12,e);w*=1.-smoothstep(.03,.11,e);}
  if(k.z>.5&&k.z<1.5&&dim.z<.5){float a=slot(q.x,.36,e)*slot(q.y-.13,.26,e);w=mix(w,slot(q.x,.2,e)*slot(q.y-.1,.2,e)*1.3,a);}
  else if(k.z>1.5&&k.z<2.5)w=slot(q.y-size.y*.72,size.y*.34,e)*slot(q.x,size.x*.62,e);
  else if(k.z<.5&&dim.z<1.5){float s=abs(q.x)-size.x*.3;w=slot(s,.12,e)*slot(q.y-.17,.12,e);if(dim.z<.5)w=max(w,slot(q.x,.13,e)*slot(q.y-.1,.2,e));}
 }
 if(k.z>2.5&&k.z<4.5){c=vec3(.93,.95,.995);b=vec3(.30,.41,.80);}
 if(k.z>1.5&&k.z<2.5)c=mix(c*vec3(.70,.78,.98),vec3(1.),.12);
 c=mix(c,vec3(.36,.47,.85),w*.62);b=mix(b,vec3(.75,.82,1.),w*.8);
 c=mix(c,b,k.x);
 if(k.z>2.5&&k.z<3.5&&dim.z>3.5){vec2 p=(wp.xy-mid)/u;float r=.5*length(fwidth(p))+.004,s=max(abs(p.x+.11)-.042,abs(p.y)-.27),d=length(vec2(max(p.x-.02,0.),p.y+.115)),g=max(abs(d-.115)-.042,-p.x-.11);g=p.x<.02?max(abs(abs(p.y+.115)-.115)-.042,-p.x-.11):g;c=mix(c,vec3(1.),1.-smoothstep(-r,r,min(s,g)));}
 float a=k.w*uA;o=vec4(c*a,a);}`;
/* The shadow on the ground: the ground of the body, pushed away from the light, softer the higher the part that throws it. */
const DARK_V = `#version 300 es
precision highp float;${ROOM}
layout(location=1)in vec4 i0;layout(location=2)in vec4 i1;layout(location=3)in vec4 i2;out vec2 p;flat out vec4 b;flat out vec4 h;
void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;float C=cos(i0.w),S=sin(i0.w),H=i1.z+i1.w*.6;vec2 L=vec2(.34,.46)*H,m=L*.5;
 vec2 r=vec2(abs(C)*i1.x+abs(S)*i1.y,abs(S)*i1.x+abs(C)*i1.y)*.5+abs(m)+.35*H+.1*k_();p=m+q*r;b=vec4(i1.xy*.5,C,S);h=vec4(L,H,i2.w*step(.001,H));gl_Position=see(vec3(i0.xy+p,i0.z));}`.replace('k_()', 'i2.y');
const DARK_F = `#version 300 es
precision highp float;${ROOM}
in vec2 p;flat in vec4 b;flat in vec4 h;uniform float uA;out vec4 o;
void main(){float s=0.;for(int i=0;i<7;i++){float u=(float(i)+.5)/7.;vec2 q=p-h.xy*u;q=vec2(b.z*q.x+b.w*q.y,-b.w*q.x+b.z*q.y);vec2 d=abs(q)-b.xy;float f=length(max(d,0.))+min(max(d.x,d.y),0.),e=h.z*(.05+.26*u)+.004;s=max(s,(1.-smoothstep(-e,e,f))*(1.-.45*u));}
 float a=s*.24*h.w*uA;o=vec4(vec3(.17,.25,.60)*a,a);}`;
const NUMBERS = 12;
export class Bodies {
  constructor(stage) {
    const { gl } = stage;
    this.pBody = stage.program(BODY_V, BODY_F);
    this.pDark = stage.program(DARK_V, DARK_F);
    const v = [],
      face = (f, ...p) => {
        for (let i = 1; i < p.length - 1; i++) for (const q of [p[0], p[i], p[i + 1]]) v.push(...q, f);
      };
    face(0, [-1, -1, 0], [1, -1, 0], [1, -1, 1], [-1, -1, 1]);
    face(1, [-1, 1, 0], [1, 1, 0], [1, 1, 1], [-1, 1, 1]);
    face(2, [-1, -1, 0], [-1, 1, 0], [-1, 1, 1], [-1, 0, 2], [-1, -1, 1]);
    face(3, [1, -1, 0], [1, 1, 0], [1, 1, 1], [1, 0, 2], [1, -1, 1]);
    face(4, [-1, -1, 1], [1, -1, 1], [1, 0, 2], [-1, 0, 2]);
    face(5, [-1, 1, 1], [1, 1, 1], [1, 0, 2], [-1, 0, 2]);
    this.n = v.length / 4;
    this.vertices = gl.createVertexArray();
    gl.bindVertexArray(this.vertices);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(v), gl.STATIC_DRAW);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 4, gl.FLOAT, false, 16, 0);
    this.b = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.b);
    for (const i of [1, 2, 3]) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribDivisor(i, 1);
    }
  }
  from(gl, n) {
    for (const i of [1, 2, 3]) gl.vertexAttribPointer(i, 4, gl.FLOAT, false, 4 * NUMBERS, 4 * NUMBERS * n + 16 * (i - 1));
  }
  /** bodies: rows of numbers: x, y, z, angle, w, d, h, roof, lit, unit, kind, alpha. between: [{ at: [x, y], draw() }]: what stands among them. */
  draw(stage, lens, bodies, between, come) {
    const { gl } = stage,
      deep = (x, y) => (x - lens.E[0]) * lens.F[0] + (y - lens.E[1]) * lens.F[1],
      all = bodies.map((r) => [r[10] > 2.5 ? Infinity : deep(r[0], r[1]), r]).sort((a, b) => (a[0] === b[0] ? 0 : b[0] - a[0])),
      others = between.map((o) => [deep(...o.at), o]).sort((a, b) => b[0] - a[0]),
      bind = () => {
        gl.bindVertexArray(this.vertices);
        gl.bindBuffer(gl.ARRAY_BUFFER, this.b);
      };
    if (all.length) {
      bind();
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(all.flatMap((o) => o[1])), gl.DYNAMIC_DRAW);
      stage.use(this.pDark, lens);
      gl.uniform1f(this.pDark.at.uA, come);
      this.from(gl, 0);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, all.length);
    }
    let k = 0;
    const until = (d) => {
      let n = k;
      while (n < all.length && all[n][0] > d) n++;
      if (n > k) {
        bind();
        stage.use(this.pBody, lens);
        gl.uniform1f(this.pBody.at.uA, come);
        this.from(gl, k);
        gl.drawArraysInstanced(gl.TRIANGLES, 0, this.n, n - k);
      }
      k = n;
    };
    for (const [d, o] of others) {
      until(d);
      o.draw();
    }
    until(-Infinity);
  }
}
