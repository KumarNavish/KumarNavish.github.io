/* What the openings of the weather and of the deliveries put on the table of town.mjs: painted wooden pieces with four or six sides, each of its own height, colour
 * and print on top; papers that stand; and the round real things beside them. */
import { FADE, LIGHT, OUT, Town } from './town.mjs';
import { Model } from './front.mjs';
import { clamp, floor, glide } from './town-film.mjs';

/** A number from 0 to 1 that belongs to thing i, always the same. */
export const rnd = (i, k = 0) => {
  const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return s - Math.floor(s);
};
export const linear = (hex) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2),
  WOODS = ['#ecca96', '#e4ba80', '#dcab6b', '#f1d8ae', '#d3a062', '#e8c692'].map(linear),
  SERIF = 'Fraunces, Georgia, serif',
  sheet = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h }),
  number = (n) => String(n).replace(/\B(?=(\d{3})+$)/g, ',');

/* ---------- a piece ---------- */
/** A prism with `n` sides and rounded edges. For every corner of a triangle: its corner of the prism (the middle of a side is 1 from the axis; below -1, on top 1)
 * and the way out of it. The first side looks to the front (-y). */
export function prism(n) {
  const s = [],
    out = [],
    unit = (v) => v.map((x) => x / Math.hypot(...v)),
    way = (i) => ((a) => [Math.cos(a), Math.sin(a), 0])(-Math.PI / 2 + (2 * Math.PI * i) / n),
    far = 1 / Math.cos(Math.PI / n),
    corner = (i, z) => ((a) => [far * Math.cos(a), far * Math.sin(a), z])(-Math.PI / 2 + (2 * Math.PI * (i + 0.5)) / n), // between side i and i + 1
    up = [0, 0, 1],
    mid = (a, b) => unit(a.map((v, k) => v + b[k])),
    put = (at, m) => (s.push(...at), out.push(...m)),
    quad = (a, b, p, q) => [[a, p], [b, p], [b, q], [a, p], [b, q], [a, q]].forEach((c) => put(...c)); // an edge from a to b, bent from p to q
  for (let i = 0; i < n; i++) {
    const [a, b] = [corner(i - 1, 1), corner(i, 1)],
      [A, B] = [corner(i - 1, -1), corner(i, -1)],
      N = way(i),
      M = way(i + 1);
    for (const p of [A, B, b, A, b, a]) put(p, N);
    if (i > 0 && i < n - 1) for (const p of [corner(-1, 1), a, b]) put(p, up);
    for (const [p, q] of [[N, mid(N, M)], [mid(N, M), M]]) quad(B, b, p, q);
    for (const [p, q] of [[N, mid(N, up)], [mid(N, up), up]]) quad(a, b, p, q);
    const nm = mid(N, M), mu = mid(M, up), un = mid(up, N); // prettier-ignore
    for (const m of [N, nm, un, nm, M, mu, un, mu, up, nm, mu, un]) put(b, m);
  }
  return [s, out];
}
const SHAPE = `
layout(location=0) in vec3 aS;layout(location=1) in vec3 aN;layout(location=2) in vec4 i0;layout(location=3) in vec4 i1;layout(location=4) in vec4 i2;layout(location=5) in vec4 i3;
uniform float uRound;
struct Piece{vec3 p;vec3 n;vec3 local;};
Piece piece(){Piece b;// i0: x, y, z, turn; i1: half its width, height, seed, which print; i2: colour, how strong its print is; i3: wood, how deep the paint goes
  float h=max(i1.y,.004)*.5,r=min(.14*i1.x,h*.45)*uRound;vec3 q=vec3(aS.xy*(i1.x-r),aS.z*(h-r))+r*aN;b.local=vec3(q.xy,h-q.z);
  float c=cos(i0.w),s=sin(i0.w);mat2 m=mat2(c,s,-s,c);b.p=vec3(m*q.xy+i0.xy,q.z+h+i0.z);b.n=vec3(m*aN.xy,aN.z);return b;}`;
// light from the paper is soft: through the narrow streets between the pieces one single ray of it would draw a line on the wood
const ONE = 'float v=texture(uShadow,vec3(s.xy,s.z-.0004));';
if (!LIGHT.includes(ONE)) throw Error('the light has changed');
const SMOOTH = LIGHT.replace(ONE, `float v=0.;if(uK==2){vec2 r=.55*vec2(length(vec3(uLM[0][0],uLM[1][0],uLM[2][0])),length(vec3(uLM[0][1],uLM[1][1],uLM[2][1])));
        float turn=fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.00584))))*6.28;
        for(int k=0;k<8;k++){float a=turn+float(k)*2.39996,e=sqrt((float(k)+.5)/8.);v+=texture(uShadow,vec3(s.xy+r*e*vec2(cos(a),sin(a)),s.z-.004))*.125;}}else v=texture(uShadow,vec3(s.xy,s.z-.0004));`);
const VERTEX = `${SHAPE}
uniform mat4 uM;out vec3 vP,vN,vL;flat out vec4 v1,v2,v3;
void main(){Piece b=piece();vP=b.p;vN=b.n;vL=b.local;v1=i1;v2=i2;v3=i3;gl_Position=uM*vec4(b.p,1);}`;
const FRAGMENT = `in vec3 vP,vN,vL;flat in vec4 v1,v2,v3;${OUT}${FADE}${SMOOTH}
uniform sampler2DArray uStuff;uniform sampler2D uTops;uniform float uPale_;uniform vec4 uGrid;// columns, rows, how much of a cell a top is wide, how the print is turned on it
void main(){
  vec3 n=normalize(vN),e=normalize(uEye-vP),w=abs(n);float gloss=.16,seed=v1.z,down=vL.z;
  vec2 uv=n.z>.7?vL.xy*.35+seed*7.:vec2(down*.16+seed*5.,(w.x>w.y?vL.y:vL.x)*.42+seed*3.);
  vec3 g=texture(uStuff,vec3(uv,0)).rgb;
  vec3 wood=v3.rgb*mix(vec3(.64,.54,.44),vec3(1.16),g.r);
  // the paint: thin at the edges, where hands have worn it, and with a line that is not quite straight where it ends
  float rim=1.-smoothstep(.82,.99,max(w.x*.0+n.z,length(n.xy)*step(.0,1.-n.z)));
  float ends=v3.a+.035*sin(vL.x*9./v1.x*.3+seed*40.)+.03*(g.g-.5);
  float painted=1.-smoothstep(ends-.012,ends+.012,down);
  vec3 paint=mix(v2.rgb,vec3(.97,.98,1.),n.z>.8?uPale_:0.)*(.93+.1*g.r);
  float worn=smoothstep(.35,.9,rim)*smoothstep(.42,.75,g.g+.2*seed);
  vec3 a=mix(wood*(1.+.2*rim),mix(paint*(1.+.10*rim),wood*1.1,worn*.75),painted);
  if(n.z>.8&&v2.a>0.){
    float c=cos(uGrid.w),s=sin(uGrid.w);vec2 t=mat2(c,s,-s,c)*vL.xy/v1.x*.5*uGrid.z;
    float k=floor(v1.w+.5);
    if(k>=0.&&max(abs(t.x),abs(t.y))<.5){vec4 i=texture(uTops,(vec2(mod(k,uGrid.x),floor(k/uGrid.x))+vec2(.5+t.x,.5-t.y))/uGrid.xy,-.5);
      float hold=v2.a*smoothstep(.10,.30,g.b+.18);
      a=mix(a,pow(i.rgb/max(i.a,.004),vec3(2.2)),i.a*hold);}
  }
  vec3 s,c=a*lit(vP,n,e,gloss,false,uNear,s);
  c+=s*.7;oC=vec4(mix(c,vec3(1),away(vP)),1);}`;
export const EACH = 16; // numbers for each piece: x, y, z, turn; half width, height, seed, print; red, green, blue, ink; wood, depth of the paint

/** The table with such pieces: `pieces` holds EACH for each of `count` of them. tops: { t: texture, grid: [columns, rows, width of a top in a cell, turn] } */
export class PieceTown extends Town {
  constructor(canvas, sides, most) {
    super(canvas);
    const gl = this.gl;
    this.own = [this.program(VERTEX, FRAGMENT), this.program(VERTEX, FRAGMENT, '#define MOVE\n'), this.program(`${SHAPE}uniform mat4 uM;void main(){gl_Position=uM*vec4(piece().p,1);}`, 'void main(){}')];
    this.pieces = new Float32Array(EACH * most);
    this.count = most;
    this.data = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.data);
    gl.bufferData(gl.ARRAY_BUFFER, this.pieces, gl.DYNAMIC_DRAW);
    const parts = prism(sides);
    this.form = gl.createVertexArray();
    this.corners = parts[0].length / 3;
    gl.bindVertexArray(this.form);
    parts.forEach((x, k) => {
      this.buffer(x);
      gl.enableVertexAttribArray(k);
      gl.vertexAttribPointer(k, 3, gl.FLOAT, false, 0, 0);
    });
    gl.bindBuffer(gl.ARRAY_BUFFER, this.data);
    for (let k = 0; k < EACH / 4; k++) {
      gl.enableVertexAttribArray(2 + k);
      gl.vertexAttribPointer(2 + k, 4, gl.FLOAT, false, 4 * EACH, 16 * k);
      gl.vertexAttribDivisor(2 + k, 1);
    }
  }
  /** A canvas with coloured prints on nothing becomes a texture. */
  picture(canvas, old) {
    const gl = this.gl,
      t = old ?? gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    this.smooth(gl.TEXTURE_2D, gl.CLAMP_TO_EDGE);
    return t;
  }
  all(prog, values) {
    this.use(prog, values);
    this.draw({ v: this.form, n: this.corners, count: this.count });
  }
  cast(to, frame, m, ...more) {
    super.cast(to, frame, m, ...more);
    this.all(this.own[2], { uM: m, uRound: 0 });
  }
  things(view, more, moving) {
    super.things(view, more, moving);
    this.all(this.own[moving ? 1 : 0], { ...this.values, uM: view.m, uEye: view.eye, ...more, uRound: 1, uTops: this.tops.t, uGrid: this.tops.grid, uPale_: this.tops.pale ?? 0 });
  }
  frame(scene, moving) {
    const gl = this.gl;
    if (moving || !this.drawn) {
      gl.bindBuffer(gl.ARRAY_BUFFER, this.data);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.pieces, 0, this.count * EACH);
    }
    return super.frame(scene, moving);
  }
  /** A paper that stands, w wide and h high: say(lines) prints it anew, at(x, y, z, turn) puts it somewhere; `block` is what the scene needs. */
  stand(w, h, size, thick = 0.045) {
    const of = this.blocks({ at: new Float32Array([0, 0, 0, 0.3]), size: new Float32Array([w / 2, thick / 2, h, h]), look: new Float32Array([...linear('#fffdf7'), 5]), near: 1, fine: 1 }),
      c = sheet(Math.round((512 * w) / h), 512),
      g = c.getContext('2d'),
      gl = this.gl;
    let told, t;
    const paper = {
      block: null,
      say: (lines, colour = '#1b2a63') => {
        if (told === lines.join('|')) return;
        told = lines.join('|');
        g.fillStyle = '#fffdf7';
        g.fillRect(0, 0, c.width, 512);
        g.fillStyle = colour;
        g.textAlign = 'center';
        const tall = lines.map((_, i) => size[i] ?? size.at(-1)),
          all = tall.reduce((p, q) => p + q);
        let y = (h - all) / 2; // from the top
        lines.forEach((s, i) => {
          let px = (512 / h) * tall[i];
          g.font = `500 ${px}px ${SERIF}`;
          px *= Math.min(1, (c.width * 0.9) / g.measureText(s).width);
          g.font = `500 ${px}px ${SERIF}`;
          g.fillText(s, c.width / 2, (512 / h) * (y + 0.79 * tall[i]));
          y += tall[i];
        });
        if (t) gl.deleteTexture(t);
        t = this.photos(c);
        paper.block = { of, t: [0, 0, 0, 0], photos: t, grid: [1, 1] };
      },
      at: (x, y, z = 0, turn = 0) => {
        if (of.at[2] !== turn) ((of.at[2] = turn), of.placed());
        of.lift.set([x, y, z, 0]);
      },
    };
    return paper;
  }
}

/* ---------- round things ---------- */
/** A round thing along a line of points [x, y, z, radius]: corners for town.mesh, put behind those in `o`. */
export function tube(o, path, colour, gloss, n = 20) {
  const rings = path.map((p, i) => {
    const a = path[Math.max(0, i - 1)],
      b = path[Math.min(path.length - 1, i + 1)],
      d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      l = Math.hypot(...d) || 1,
      t = d.map((v) => v / l),
      flat = Math.hypot(t[0], t[1]),
      s = flat > 0.02 ? [t[1] / flat, -t[0] / flat, 0] : [1, 0, 0],
      u = [s[1] * t[2] - s[2] * t[1], s[2] * t[0] - s[0] * t[2], s[0] * t[1] - s[1] * t[0]],
      slope = (b[3] - a[3]) / l;
    return Array.from({ length: n + 1 }, (_, k) => {
      const w = (k / n) * 2 * Math.PI,
        q = s.map((v, j) => v * Math.cos(w) + u[j] * Math.sin(w)),
        m = q.map((v, j) => v - slope * t[j]),
        r = Math.hypot(...m);
      return [...q.map((v, j) => p[j] + v * p[3]), ...m.map((v) => v / r), ...colour, gloss];
    });
  });
  for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < n; k++) for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) o.push(...rings[i + a][k + b]); // prettier-ignore
  return o;
}
/** A flat piece with these corners in one plane, counted so that it looks to `out`. */
export function plate(o, points, out, colour, gloss) {
  for (let i = 1; i + 1 < points.length; i++) for (const p of [points[0], points[i], points[i + 1]]) o.push(...p, ...out, ...colour, gloss);
  return o;
}

/* ---------- the thing before the film ---------- */
/** What both openings share: a marble in its groove, from 0 to 1. `stops`: it rests only at 0 and 1. */
export class Opening extends Model {
  constructor(at, stops, beats) {
    super(beats);
    this.marble = { x: at, v: 0, held: null, to: null };
    this.stops = stops;
    this.over_ = -1;
  }
  /** The marble moves on: true if it did. r: its radius. */
  roll(dt) {
    // in small steps: a slow machine must not throw the marble past the finger
    const n = Math.ceil(dt * 90) || 1;
    let moved = false;
    for (let i = 0; i < n; i++) moved = this.rolled(dt / n) || moved;
    return moved;
  }
  rolled(dt) {
    const m = this.marble,
      was = m.x;
    if (m.held !== null) {
      // glass has weight: it comes after the finger
      m.v += (m.held - m.x) * 420 * dt - m.v * 34 * dt;
      m.x += m.v * dt;
    } else if (m.to !== null || (this.stops && m.x !== 0 && m.x !== 1)) {
      const to = m.to ?? +(m.x + 0.12 * m.v > 0.5);
      m.v += (to - m.x) * 60 * dt - m.v * 12 * dt;
      m.x += m.v * dt;
      if (Math.abs(m.x - to) < 0.002 && Math.abs(m.v) < 0.03) Object.assign(m, { x: to, v: 0, to: null });
    } else if (Math.abs(m.v) > 0.004) {
      m.x += m.v * dt;
      m.v *= Math.exp(-3.4 * dt);
    } else m.v = 0;
    if (m.x < 0 || m.x > 1) ((m.x = clamp(m.x)), (m.v *= -0.25));
    return m.x !== was || m.held !== null;
  }
  /** It as the table draws it. */
  glass(r = 0.42) {
    const [x, y, l] = this.set.line,
      q = -(this.marble.x * l) / r,
      e = 0.5;
    return { at: [x + this.marble.x * l, y, r - 0.07], r, roll: [Math.cos(q), 0, Math.sin(q), Math.sin(q) * Math.sin(e), Math.cos(e), -Math.cos(q) * Math.sin(e), -Math.sin(q) * Math.cos(e), Math.sin(e), Math.cos(q) * Math.cos(e)] };
  }
  get lies() {
    const [x, y, l] = this.set.line;
    return [x + this.marble.x * l, y, 0.35];
  }
  /** The pointer is at the marble or at its groove. */
  onLine(ray) {
    const [x, y, l] = this.set.line,
      g = floor(ray, 0.35),
      k = this.tall ? 1.8 : 1; // a finger is wide
    return Math.hypot(g[0] - this.lies[0], g[1] - y) < 0.85 * k || (Math.abs(g[1] - y) < 0.45 * k && g[0] > x - 0.3 && g[0] < x + l + 0.3);
  }
  drag(ray) {
    const [x, , l] = this.set.line;
    this.marble.to = null;
    this.marble.held = clamp((floor(ray, 0.35)[0] - x) / l);
  }
  /** Letters for the table: say(text, x, y, size, align, weight), in its own units; at: [x, y, width, height] of the paper. */
  pen(at, c) {
    const g = c.getContext('2d'),
      u = c.width / at[2];
    g.fillStyle = '#000';
    g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = '#fff';
    return (text, x, y, size, align = 'center', weight = 500) => {
      g.font = `${weight} ${size * u}px ${SERIF}`;
      g.textAlign = align;
      g.fillText(text, (x - at[0]) * u, (at[1] + at[3] - y) * u);
    };
  }
}
/** From height a to b, when u of the time has gone: pushed up from below a block goes a hair too far, let go it falls and springs once. No two start together,
 * and some come later than their neighbours. */
export function goes(i, a, b, u) {
  const late = rnd(i, 13) < 0.1 ? 0.3 : 0,
    v = clamp((u - 0.26 * rnd(i, 11) - late) / (0.72 - late));
  return v <= 0 ? a : v >= 1 ? b : a + (b - a) * (b > a ? pushed(v) : dropped(v));
}
export const pushed = (u) => glide(u, 0, 0.74) + 0.035 * Math.sin(Math.PI * clamp((u - 0.5) / 0.5)) ** 2,
  dropped = (u) => (u < 0.56 ? (u / 0.56) ** 2 : 1 - 0.075 * Math.sin(Math.PI * clamp((u - 0.56) / 0.36)));
/** Heights that are pushed up and settle, and fall when they are let go; no two move as one. h, v: where they are and how fast; true while one moves. */
export function settle(h, v, to, dt, quick = 1) {
  let moved = false;
  for (let i = 0; i < h.length; i++) {
    const go = to(i) - h[i];
    if (Math.abs(go) < 6e-4 && Math.abs(v[i]) < 6e-3) {
      if (go) ((h[i] += go), (v[i] = 0));
      continue;
    }
    const w = quick * (9 + 7 * rnd(i, 11) ** 0.6 - 5 * +(rnd(i, 13) < 0.09));
    v[i] += (go * w * w - v[i] * 1.24 * w) * dt;
    h[i] += v[i] * dt;
    if (h[i] < 0) ((h[i] = 0), (v[i] *= -0.22));
    moved = true;
  }
  return moved;
}
/** The piece under the pointer, or -1: its box is hit first. */
export function under({ eye, d }, spots, half, high) {
  let best = 1e9,
    found = -1;
  spots.forEach(([x, y], i) => {
    let a = 0,
      z = 1e9;
    const lo = [x - half, y - half, 0],
      hi = [x + half, y + half, high(i)];
    for (let k = 0; k < 3; k++) {
      const u = (lo[k] - eye[k]) / d[k],
        v = (hi[k] - eye[k]) / d[k];
      a = Math.max(a, Math.min(u, v));
      z = Math.min(z, Math.max(u, v));
    }
    if (a < z && a < best) ((best = a), (found = i));
  });
  return found;
}
