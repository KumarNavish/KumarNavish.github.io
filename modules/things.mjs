/* Real things for the table of town.mjs: whatever is turned, sawn, painted or printed, and stands, leans or hangs as it likes. Each has its own place in the room
 * (sixteen numbers), a picture on some of its sides, and is made of paper, wood, lacquer or metal. The three models before the films of the clocks, the guests
 * and the beam are built of them.
 *   scene.things [{ shape: town.thing(corners), m: pose({ at, yaw, lean, roll, size }), map: a texture, tint: [r, g, b] for corners that ask for it, paper: true for sheets, grain, flat: no shadow }]
 *   a corner     place 3, way out 3, colour 3, gloss 1, place in the picture 2 (-1: none; -2: the tint)
 *   gloss        to 0.35: wood; to 0.9: paper, paint, lacquer; above: metal */
import { FADE, LIGHT, OUT, Town } from './town.mjs';

const NUMBERS = 12,
  hyp = Math.hypot;
export const linear = (hex) => [1, 3, 5].map((i) => (parseInt(hex.slice(i, i + 2), 16) / 255) ** 2.2),
  BRASS = [0.78, 0.47, 0.13],
  STEEL = [0.55, 0.58, 0.64],
  TINT = -2;
/** A number from 0 to 1 that belongs to thing i, always the same. */
export const rnd = (i, k = 0) => {
  const s = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return s - Math.floor(s);
};

/* ---------- places ---------- */
/** Where a thing is: at x, y, z, turned by yaw about the upright, then leaned back about its own x, then rolled about its own y; size: a number, or one for each side. */
export function pose({ at = [0, 0, 0], yaw = 0, lean = 0, roll = 0, size = 1 }) {
  const [a, b, c, d, e, f] = [Math.cos(yaw), Math.sin(yaw), Math.cos(lean), Math.sin(-lean), Math.cos(roll), Math.sin(roll)],
    s = Array.isArray(size) ? size : [size, size, size];
  // columns: where its x, y, z go
  const x = [a * e - b * d * f, b * e + a * d * f, -c * f],
    y = [-b * c, a * c, d],
    z = [a * f + b * d * e, b * f - a * d * e, c * e];
  return Float32Array.of(...x.map((v) => v * s[0]), 0, ...y.map((v) => v * s[1]), 0, ...z.map((v) => v * s[2]), 0, ...at, 1);
}
/** a, and in it b. */
export function within(a, b) {
  const o = new Float32Array(16);
  for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) for (let k = 0; k < 4; k++) o[4 * c + r] += a[4 * k + r] * b[4 * c + k];
  return o;
}
/** Where a point of the thing is in the room. */
export const point = (m, [x, y, z]) => [0, 1, 2].map((r) => m[r] * x + m[4 + r] * y + m[8 + r] * z + m[12 + r]);

/* ---------- shapes: each adds its corners to the list o ---------- */
/** A round thing along a line of points [x, y, z, radius]. */
export function tube(o, path, colour, gloss, n = 24, uv = -1) {
  const rings = path.map((p, i) => {
    const a = path[Math.max(0, i - 1)],
      b = path[Math.min(path.length - 1, i + 1)],
      d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]],
      l = hyp(...d) || 1,
      t = p[4] ?? d.map((v) => v / l),
      flat = hyp(t[0], t[1]),
      s = flat > 0.02 ? [t[1] / flat, -t[0] / flat, 0] : [1, 0, 0],
      u = [s[1] * t[2] - s[2] * t[1], s[2] * t[0] - s[0] * t[2], s[0] * t[1] - s[1] * t[0]],
      slope = (b[3] - a[3]) / l;
    return Array.from({ length: n + 1 }, (_, k) => {
      const w = (k / n) * 2 * Math.PI,
        q = s.map((v, j) => v * Math.cos(w) + u[j] * Math.sin(w)),
        m = q.map((v, j) => v - (l < 1e-6 ? 0 : slope) * t[j]),
        r = hyp(...m);
      return [...q.map((v, j) => p[j] + v * p[3]), ...m.map((v) => v / r), ...colour, gloss, uv, uv];
    });
  });
  for (let i = 0; i + 1 < rings.length; i++) for (let k = 0; k < n; k++) for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) o.push(...rings[i + a][k + b]); // prettier-ignore
  return o;
}
/** Turned on a lathe round a line through c along `axis` (0, 1, 2). path: [[along, radius], ...]; a place given twice is a sharp edge. */
export function turned(o, c, axis, path, colour, gloss, n = 40, uv = -1) {
  const way = [0, 1, 2].map((k) => +(k === axis)),
    p = path.map(([a, r]) => [...c.map((v, k) => v + a * way[k]), r, way]);
  // between two equal places the thing is cut: each piece has its own way out
  let from = 0;
  for (let i = 1; i <= p.length; i++)
    if (i === p.length || (path[i][0] === path[i - 1][0] && path[i][1] === path[i - 1][1])) {
      if (i - from > 1) tube(o, p.slice(from, i), colour, gloss, n, uv);
      from = i;
    }
  return o;
}
/** A box with rounded edges: its middle, its three sides. */
export function box(o, c, size, colour, gloss, round = 0.05, uv = -1) {
  const h = size.map((v) => v / 2),
    r = Math.min(round, ...h),
    steps = (k) => [-1, -0.72, -0.35, 0].map((v) => [-(h[k] - r), v]).concat([0, 0.35, 0.72, 1].map((v) => [h[k] - r, v]));
  for (let k = 0; k < 3; k++) {
    const a = (k + 1) % 3,
      b = (k + 2) % 3,
      A = steps(a),
      B = steps(b);
    for (const side of [-1, 1]) {
      const at = (i, j) => {
        const p = [0, 0, 0],
          n = [0, 0, 0];
        p[a] = A[i][0];
        p[b] = B[j][0];
        p[k] = side * (h[k] - r);
        n[a] = A[i][1];
        n[b] = B[j][1];
        n[k] = side;
        const l = hyp(...n);
        return [...p.map((v, q) => c[q] + v + (n[q] / l) * r), ...n.map((v) => v / l), ...colour, gloss, uv, uv];
      };
      for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) for (const [p, q] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) o.push(...at(i + p, j + q)); // prettier-ignore
    }
  }
  return o;
}
/** A flat piece with a picture: a, b, c, d its corners from the lower left on round; [u0, v0, u1, v1]: its piece of the picture, from the upper left. */
export function quad(o, [a, b, c, d], colour = [1, 1, 1], gloss = 0.4, uv = null) {
  const x = b.map((v, i) => v - a[i]),
    y = d.map((v, i) => v - a[i]),
    n = [x[1] * y[2] - x[2] * y[1], x[2] * y[0] - x[0] * y[2], x[0] * y[1] - x[1] * y[0]],
    l = hyp(...n),
    [u0, v0, u1, v1] = uv ?? [-1, -1, -1, -1],
    t = [[u0, v1], [u1, v1], [u1, v0], [u0, v0]]; // prettier-ignore
  for (const i of [0, 1, 2, 0, 2, 3]) o.push(...[a, b, c, d][i], ...n.map((v) => v / l), ...colour, gloss, ...t[i]);
  return o;
}
/** A round piece with a picture, looking along `axis` (its way out: side): the middle c, the radius r. */
export function disc(o, c, r, colour, gloss, uv = [0, 0, 1, 1], n = 48) {
  // it looks to the front, that is along -y
  const at = (k) => {
    const w = (k / n) * 2 * Math.PI,
      [x, z] = [Math.sin(w), Math.cos(w)];
    return [c[0] + r * x, c[1], c[2] + r * z, 0, -1, 0, ...colour, gloss, uv[0] + (0.5 + 0.5 * x) * (uv[2] - uv[0]), uv[1] + (0.5 - 0.5 * z) * (uv[3] - uv[1])];
  };
  for (let k = 0; k < n; k++) o.push(...c, 0, -1, 0, ...colour, gloss, (uv[0] + uv[2]) / 2, (uv[1] + uv[3]) / 2, ...at(k), ...at(k + 1));
  return o;
}
/** A thread from a to b that hangs a little: goes into town.loose(). */
export const strung = (a, b, sag, thick, colour, links = 14, gloss = 0.36) =>
  tube([], Array.from({ length: links + 1 }, (_, k) => ((u) => [...[0, 1, 2].map((j) => a[j] + (b[j] - a[j]) * u - (j === 2 ? 4 * u * (1 - u) * sag : 0)), thick])(k / links)), colour, gloss, 7); // prettier-ignore
/** Where it is at u. */
export const along = (a, b, sag, u) => [0, 1, 2].map((j) => a[j] + (b[j] - a[j]) * u - (j === 2 ? 4 * u * (1 - u) * sag : 0));

/* ---------- how it looks ---------- */
const V = `layout(location=0) in vec3 aS;layout(location=1) in vec3 aN;layout(location=2) in vec4 aC;layout(location=3) in vec2 aU;uniform mat4 uAt,uM;`,
  SHOW = [
    `${V}out vec3 vP,vN,vL,vW;out vec4 vC;out vec2 vU;void main(){vec4 p=uAt*vec4(aS,1);vP=p.xyz;mat3 m=mat3(uAt);vN=m*(aN/vec3(dot(m[0],m[0]),dot(m[1],m[1]),dot(m[2],m[2])));vL=aS;vW=aN;vC=aC;vU=aU;gl_Position=uM*p;}`,
    `in vec3 vP,vN,vL,vW;in vec4 vC;in vec2 vU;${OUT}${FADE}${LIGHT}
uniform sampler2D uMap;uniform sampler2DArray uStuff;uniform vec3 uTint,uSun;uniform float uGrain,uPaper,uSeed;
vec3 room(vec3 d){float z=d.z;// what metal and varnish see: the paper, a darker line far away, the sky, the window
  vec3 c=z<0.?mix(vec3(.30,.34,.50),vec3(.98,.99,1.02),smoothstep(0.,.5,-z)):mix(vec3(.50,.58,.82),vec3(1.15,1.2,1.3),smoothstep(.0,.75,z));
  vec3 a=normalize(cross(uSun,vec3(0,0,1))),b=cross(a,uSun);vec2 q=vec2(dot(d,a),dot(d,b))/max(dot(d,uSun),.01);
  return c+step(0.,dot(d,uSun))*(1.-smoothstep(.30,.36,abs(q.x)))*(1.-smoothstep(.40,.46,abs(q.y)))*smoothstep(.015,.04,abs(q.x))*vec3(2.6,2.5,2.2);}
void main(){
  vec3 n=normalize(vN),e=normalize(uEye-vP),a=vC.rgb,s;float gloss=vC.a;
  if(dot(n,e)<0.)n=-n;
  if(vU.x<-1.5)a*=uTint;
  bool metal=gloss>.9;float open_=0.;
  if(vU.x>-.5){vec4 p=texture(uMap,vU,-.5);a*=pow(p.rgb,vec3(2.2));}
  if(gloss<.355){// wood; the grain runs along uGrain
    vec3 w=abs(normalize(vW)),l=vL+uSeed*vec3(3.7,1.3,2.1);vec2 q;float end=0.;
    int g=int(uGrain);float x=l[g];vec3 r=l;r[g]=0.;float y=w[(g+1)%3]>w[(g+2)%3]?l[(g+2)%3]:l[(g+1)%3];
    if(w[g]>.8){q=vec2(l[(g+1)%3],l[(g+2)%3])*.4;end=1.;}else q=vec2(x*.14,y*.42);
    vec3 t=texture(uStuff,vec3(q,end)).rgb;a*=mix(vec3(.60,.50,.40),vec3(1.16),t.r);
  }else if(uPaper>.5){vec3 g=texture(uStuff,vec3(vL.xy*.4+uSeed,2)).rgb;a*=.975+.045*g.r;n.xy+=(g.rg-.5)*.02;n=normalize(n);}
  vec3 c=lit(vP,n,e,metal?.7:gloss<.355?.12:gloss,uPaper>.5,uPaper>.5?uPale:uNear,s);
  float near=.22+.78*dot(c,vec3(.333));
  if(metal){vec3 t=texture(uStuff,vec3(vL.xy*vec2(.05,.8)+vL.z*.6,0)).rgb;vec3 r=reflect(-e,n+(t.r-.5)*.05);vec3 k=a/max(a.r,max(a.g,a.b));
    float f=pow(1.-max(dot(n,e),0.),4.);c=a*c*.30+mix(k*(.55+.45*a.r),vec3(1),f*.6)*room(r)*near*.84;}
  else{c*=a;if(gloss>.6){float f=.035+.55*pow(1.-max(dot(n,e),0.),5.);c=mix(c,room(reflect(-e,n))*near,f);}}
  c+=s*(gloss>.5?1.8:.8);oC=vec4(mix(c,vec3(1),away(vP)),1);}`,
  ];
const NOTHING = Float32Array.of(1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1);

/** The table with things on it. */
export class ThingTown extends Town {
  constructor(canvas) {
    super(canvas);
    this.thing_ = [this.program(...SHOW), this.program(...SHOW, '#define MOVE\n'), this.program(`${V}void main(){gl_Position=uM*uAt*vec4(aS,1);}`, 'void main(){}')];
  }
  /** Corners become a shape. */
  thing(corners, many) {
    const gl = this.gl,
      v = gl.createVertexArray(),
      b = gl.createBuffer();
    gl.bindVertexArray(v);
    gl.bindBuffer(gl.ARRAY_BUFFER, b);
    const data = Float32Array.from(corners);
    gl.bufferData(gl.ARRAY_BUFFER, many ? many * NUMBERS * 4 : data, many ? gl.DYNAMIC_DRAW : gl.STATIC_DRAW);
    [3, 3, 4, 2].forEach((n, i) => {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, n, gl.FLOAT, false, 4 * NUMBERS, [0, 12, 24, 40][i]);
    });
    return { v, b, n: data.length / NUMBERS };
  }
  /** A shape whose corners change: shape.set(list), at most `many` of them. */
  loose(many) {
    const gl = this.gl,
      shape = this.thing([], many);
    shape.set = (list) => {
      gl.bindBuffer(gl.ARRAY_BUFFER, shape.b);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, Float32Array.from(list));
      shape.n = list.length / NUMBERS;
    };
    return shape;
  }
  /** A canvas becomes a picture, in place of an old one. */
  picture(canvas, old) {
    const gl = this.gl,
      t = old ?? gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
    this.smooth(gl.TEXTURE_2D, gl.CLAMP_TO_EDGE);
    return t;
  }
  cast(to, frame, m, ...more) {
    super.cast(to, frame, m, ...more);
    for (const t of this.scene.things ?? []) {
      if (t.flat || !t.shape.n) continue;
      this.use(this.thing_[2], { uAt: t.m ?? NOTHING, uM: m });
      this.draw(t.shape);
    }
  }
  things(view, more, moving) {
    super.things(view, more, moving);
    const v = { ...this.values, uM: view.m, uEye: view.eye, ...more };
    for (const t of this.scene.things ?? []) {
      if (!t.shape.n) continue;
      this.use(this.thing_[moving ? 1 : 0], { ...v, uAt: t.m ?? NOTHING, uMap: t.map ?? this.none, uTint: t.tint ?? [1, 1, 1], uGrain: t.grain ?? 0, uPaper: +!!t.paper, uSeed: t.seed ?? 0 });
      this.draw(t.shape);
    }
  }
}
/** A page for a pen. */
export const sheet = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });
export const SERIF = 'Fraunces, FrauncesLike, Georgia, serif';
/** Lines of words in the middle of a box, as large as they fit, at most `size`. */
export function lines(g, text, x, y, w, size, weight = 500) {
  const l = [text].flat();
  g.textAlign = 'center';
  g.font = `${weight} ${size}px ${SERIF}`;
  size *= Math.min(1, w / Math.max(...l.map((s) => g.measureText(s).width)));
  g.font = `${weight} ${size}px ${SERIF}`;
  l.forEach((s, i) => g.fillText(s, x, y + (i - (l.length - 1) / 2) * size * 1.08 + 0.33 * size));
}
