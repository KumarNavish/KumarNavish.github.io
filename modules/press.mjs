// The press: sets words into cells. Large words are drawn by the browser's own type engine, small ones from a glyph sheet on
// the GPU; both live, every frame, so any zoom is crisp.
const EM = 100,
  AT = 88,
  ST = 40,
  PAD = 14,
  AW = 4096,
  AH = 2048;
/* Print too small to read letter by letter is set as one strip of real type, by the length of the word. */
const LINES =
  'a of the word every letter another language beautiful importance information relationship understanding responsibility'.split(' ');
export const WIDE = 1.2,
  TALL = 1 / 0.85;
const latin = /^[\x21-\x7e\u00a1-\u00ff\u2013\u2014\u2018\u2019\u201c\u201d\u2026]+$/;
export class Press {
  constructor(host, font) {
    this.font = font;
    this.host = host;
    this.a = document.createElement('canvas');
    this.b = document.createElement('canvas');
    this.a.style.display = this.b.style.display = 'none'; // until size() gives them their place
    host.append(this.a, this.b);
    this.c = this.b.getContext('2d');
    this.gl = this.a.getContext('webgl2', { alpha: true, antialias: true, premultipliedAlpha: true });
    this.m = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
    this.m.font = `${EM}px ${font}`;
    this.shapes = new Map();
    this.kern = new Map();
    this.glyphs = new Map();
    this.sprites = new Map();
    this.data = new Float32Array((9 * 1) << 17);
    this.u32 = new Uint32Array(this.data.buffer);
    this.count = 0;
    if (this.gl) this.initGL();
    this.a.addEventListener('webglcontextlost', (e) => {
      e.preventDefault();
      this.gl = null;
      this.onchange?.();
    });
  }
  initGL() {
    const gl = this.gl,
      sh = (t, s) => {
        const o = gl.createShader(t);
        gl.shaderSource(o, s);
        gl.compileShader(o);
        if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(o));
        return o;
      };
    const p = gl.createProgram();
    gl.attachShader(
      p,
      sh(
        gl.VERTEX_SHADER,
        `#version 300 es
layout(location=0)in vec4 r;layout(location=1)in vec4 t;layout(location=2)in vec4 c;uniform vec2 s;out vec2 u;out vec4 k;
void main(){vec2 q=vec2(gl_VertexID&1,gl_VertexID>>1);vec2 p=(r.xy+q*r.zw)/s*2.-1.;gl_Position=vec4(p.x,-p.y,0,1);u=mix(t.xy,t.zw,q);k=c;}`,
      ),
    );
    gl.attachShader(
      p,
      sh(
        gl.FRAGMENT_SHADER,
        `#version 300 es
precision mediump float;in vec2 u;in vec4 k;uniform sampler2D m;out vec4 o;void main(){float a=texture(m,u,-.55).r*k.a;o=vec4(k.rgb*a,a);}`,
      ),
    );
    gl.linkProgram(p);
    gl.useProgram(p);
    this.us = gl.getUniformLocation(p, 's');
    this.buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.buf);
    gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW);
    for (const [i, n, t, z, o] of [
      [0, 4, gl.FLOAT, false, 0],
      [1, 4, gl.FLOAT, false, 16],
      [2, 4, gl.UNSIGNED_BYTE, true, 32],
    ]) {
      gl.enableVertexAttribArray(i);
      gl.vertexAttribPointer(i, n, t, z, 36, o);
      gl.vertexAttribDivisor(i, 1);
    }
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    const s = (this.sheet = document.createElement('canvas'));
    s.width = AW;
    s.height = AH;
    const c = (this.sc = s.getContext('2d', { alpha: false, willReadFrequently: true }));
    c.fillStyle = '#000';
    c.fillRect(0, 0, AW, AH);
    c.fillStyle = '#fff';
    c.fillRect(0, 0, 64, 64);
    this.white = [32 / AW, 32 / AH];
    this.sx = 80;
    this.sy = 0;
    this.row = 0;
    this.base = 0;
    c.font = `${AT}px ${this.font}`;
    let chars = '';
    for (let i = 33; i < 127; i++) chars += String.fromCharCode(i);
    for (let i = 161; i < 256; i++) if (i !== 173) chars += String.fromCharCode(i);
    chars += '–—‘’“”…';
    for (const g of chars) this.glyphs.set(g, this.stamp(g));
    this.lines = [];
    for (let n = 1; n <= LINES.length; n++) this.lines[n] = this.line(LINES[n - 1]);
    this.sx = 0;
    this.sy += this.row;
    this.row = 0;
    this.base = this.sy;
    this.tex = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, this.tex);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    const e = gl.getExtension('EXT_texture_filter_anisotropic');
    if (e) gl.texParameterf(gl.TEXTURE_2D, e.TEXTURE_MAX_ANISOTROPY_EXT, 4);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, 6);
    gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, gl.RED, gl.UNSIGNED_BYTE, s);
    gl.generateMipmap(gl.TEXTURE_2D);
    this.dirty = null;
  }
  /** Send only the rows that changed. */
  upload() {
    const gl = this.gl,
      [a, b] = this.dirty;
    gl.pixelStorei(gl.UNPACK_SKIP_ROWS, a);
    gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, a, AW, b - a, gl.RED, gl.UNSIGNED_BYTE, this.sheet);
    gl.pixelStorei(gl.UNPACK_SKIP_ROWS, 0);
    gl.generateMipmap(gl.TEXTURE_2D);
    this.dirty = null;
  }
  /** Put one string on the sheet; its box in EM units and its place in the texture. */
  stamp(s, at = AT) {
    const c = this.sc,
      q = EM / at;
    c.font = `${at}px ${this.font}`;
    const b = c.measureText(s),
      l = Math.ceil(b.actualBoundingBoxLeft) + PAD,
      t = Math.ceil(b.actualBoundingBoxAscent) + PAD,
      w = l + Math.ceil(b.actualBoundingBoxRight) + PAD,
      h = t + Math.ceil(b.actualBoundingBoxDescent) + PAD;
    if (w > AW || w < 1 || h < 1) return null;
    if (this.sx + w > AW) {
      this.sx = 0;
      this.sy += this.row;
      this.row = 0;
    }
    if (this.sy + h > AH) return undefined;
    c.fillStyle = '#fff';
    c.fillText(s, this.sx + l, this.sy + t);
    const e = PAD - 3;
    const g = {
      x: -(l - e) * q,
      y: -(t - e) * q,
      w: (w - 2 * e) * q,
      h: (h - 2 * e) * q,
      u0: (this.sx + e) / AW,
      v0: (this.sy + e) / AH,
      u1: (this.sx + w - e) / AW,
      v1: (this.sy + h - e) / AH,
    };
    this.sx += w;
    this.row = Math.max(this.row, h);
    const d = this.dirty;
    this.dirty = [Math.min(d ? d[0] : AH, this.sy), Math.min(AH, Math.max(d ? d[1] : 0, this.sy + h))];
    return g;
  }
  line(s) {
    const o = this.shape(s),
      g = this.stamp(s),
      k = AT / EM,
      x = Math.round(g.u0 * AW - g.x * k - o.l * k),
      y = Math.round(g.v0 * AH - g.y * k - o.up * k),
      w = Math.round(o.w * k),
      h = Math.round(o.h * k),
      d = this.sc.getImageData(x, y, w, h).data;
    let a = 0;
    for (let i = 0; i < d.length; i += 4) a += d[i];
    return { w: o.w, h: o.h, ink: a / 255 / w / h, u0: x / AW, v0: y / AH, u1: (x + w) / AW, v1: (y + h) / AH };
  }
  /** One word of n letters in fine print, inside the cell. Its ink and its cell are counted, so that the tint that follows has the same darkness. */
  fine(n, x, y, w, h, col, t) {
    const o = this.lines[n > 14 ? 14 : n < 1 ? 1 : n];
    let sx = w / o.w,
      sy = h / o.h;
    if (sx > sy * WIDE) sx = sy * WIDE;
    else if (sy > sx * TALL) sy = sx * TALL;
    const W = o.w * sx,
      H = o.h * sy;
    this.ink += o.ink * W * H;
    this.area += this.cell;
    this.quad(x + (w - W) / 2, y + (h - H * t) / 2, W, H * t, o.u0, o.v0, o.u1, o.v1, col);
  }
  sprite(s) {
    let g = this.sprites.get(s);
    if (g !== undefined) {
      this.hit++;
      return g;
    }
    this.miss++;
    if (this.full) return null;
    if (this.budget-- <= 0) {
      this.more = true;
      return null;
    }
    g = this.stamp(s, ST);
    if (g === undefined) {
      this.full = performance.now();
      return null;
    }
    this.sprites.set(s, g);
    return g;
  }
  adv(a) {
    let k = this.kern.get(a);
    if (k === undefined) this.kern.set(a, (k = this.m.measureText(a).width));
    return k;
  }
  /** Ink box of a word and where its letters stand. Small marks keep some air, so that a full stop is not a blot. */
  shape(s) {
    let o = this.shapes.get(s);
    if (o) return o;
    const b = this.m.measureText(s),
      sign = s === '\u2423' || s === '\u21b5';
    let l = b.actualBoundingBoxLeft,
      w = Math.max(4, l + b.actualBoundingBoxRight),
      up = b.actualBoundingBoxAscent,
      h = Math.max(4, up + b.actualBoundingBoxDescent);
    const mw = sign ? w * 3.4 : 26,
      mh = sign ? 130 : 52;
    if (w < mw) {
      l += (mw - w) / 2;
      w = mw;
    }
    if (h < mh) {
      up += (mh - h) / 2;
      h = mh;
    }
    o = { s, l, up, w, h, xs: null, gs: null, latin: latin.test(s) };
    this.shapes.set(s, o);
    return o;
  }
  letters(o) {
    const xs = [],
      gs = [];
    let x = 0,
      prev = '';
    for (const ch of o.s) {
      if (prev) x += this.adv(prev + ch) - this.adv(prev) - this.adv(ch);
      xs.push(x);
      gs.push(this.glyphs.get(ch));
      x += this.adv(ch);
      prev = ch;
    }
    o.xs = xs;
    o.gs = gs;
  }
  size(w, h, dpr) {
    this.dpr = dpr;
    const W = Math.round(w * dpr),
      H = Math.round(h * dpr);
    if (this.W !== W || this.H !== H) {
      this.W = W;
      this.H = H;
      for (const x of [this.a, this.b]) {
        x.width = W;
        x.height = H;
        x.style.display = '';
        x.style.width = w + 'px';
        x.style.height = h + 'px';
      }
    }
  }
  /** The sheet is full: start afresh only when most of what is on it is no longer on screen. */
  turn() {
    if (this.full && this.miss > this.hit && performance.now() - this.full > 900) {
      this.sprites.clear();
      this.full = 0;
      this.sc.fillStyle = '#000';
      this.sc.fillRect(0, this.base, AW, AH);
      this.sx = 0;
      this.sy = this.base;
      this.row = 0;
      this.dirty = [this.base, AH];
    }
    this.hit = this.miss = 0;
  }
  begin() {
    if (this.gl) this.turn();
    this.count = 0;
    this.budget = 40;
    this.more = false;
    this.runs = [];
    const c = this.c;
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.clearRect(0, 0, this.W, this.H);
    c.textRendering = 'geometricPrecision';
    this.words = 0;
    this.ink = this.area = 0;
  }
  quad(x, y, w, h, u0, v0, u1, v1, col) {
    if (this.count * 9 + 9 > this.data.length) {
      const d = new Float32Array(this.data.length * 2);
      d.set(this.data);
      this.data = d;
      this.u32 = new Uint32Array(d.buffer);
      this.grew = true;
    }
    const d = this.data,
      o = this.count++ * 9;
    d[o] = x;
    d[o + 1] = y;
    d[o + 2] = w;
    d[o + 3] = h;
    d[o + 4] = u0;
    d[o + 5] = v0;
    d[o + 6] = u1;
    d[o + 7] = v1;
    this.u32[o + 8] = col;
  }
  tint(x, y, w, h, col) {
    if (this.gl) this.quad(x, y, w, h, this.white[0], this.white[1], this.white[0], this.white[1], col);
    else {
      const c = this.c;
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.fillStyle = css(col);
      c.fillRect(x, y, w, h);
    }
  }
  /** Set word o so that its ink fills the box (device px). tall: 0..1 closes the line. */
  word(o, x, y, w, h, col, tall = 1) {
    let sx = w / o.w,
      sy = h / o.h;
    if (sx > sy * WIDE) sx = sy * WIDE;
    else if (sy > sx * TALL) sy = sx * TALL;
    const W = o.w * sx,
      H = o.h * sy;
    x += (w - W) / 2;
    y += (h - H) / 2;
    y += (H * (1 - tall)) / 2;
    sy *= tall;
    if (sy <= 0) return;
    this.words++;
    const ox = x + o.l * sx,
      oy = y + o.up * sy,
      em = Math.max(sx, sy) * EM;
    if (this.gl && em < (o.latin ? 84 : 44)) {
      if (o.latin) {
        if (!o.xs) this.letters(o);
        for (let i = 0; i < o.xs.length; i++) {
          const g = o.gs[i];
          if (g) this.quad(ox + (o.xs[i] + g.x) * sx, oy + g.y * sy, g.w * sx, g.h * sy, g.u0, g.v0, g.u1, g.v1, col);
        }
        return;
      }
      const g = this.sprite(o.s);
      if (g) this.quad(ox + g.x * sx, oy + g.y * sy, g.w * sx, g.h * sy, g.u0, g.v0, g.u1, g.v1, col);
      else this.fine(o.s.length * 2, x, y, W, H * tall, col, 1);
      return;
    }
    const c = this.c;
    c.setTransform(sx, 0, 0, sy, ox, oy);
    c.font = `${EM}px ${this.font}`;
    c.fillStyle = css(col);
    c.fillText(o.s, 0, 0);
  }
  clip(x, y, w, h) {
    this.runs.push([this.count, x, y, w, h]);
    const c = this.c;
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.beginPath();
    c.rect(x, y, w, h);
    c.clip();
  }
  unclip() {
    this.c.restore();
    this.runs.at(-1).push(this.count);
  }
  end() {
    const gl = this.gl;
    if (!gl) return;
    if (this.dirty) this.upload();
    if (this.grew) {
      gl.bufferData(gl.ARRAY_BUFFER, this.data.byteLength, gl.DYNAMIC_DRAW);
      this.grew = false;
    }
    gl.viewport(0, 0, this.W, this.H);
    gl.disable(gl.SCISSOR_TEST);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.uniform2f(this.us, this.W, this.H);
    gl.enable(gl.SCISSOR_TEST);
    for (const [a, x, y, w, h, b] of this.runs) {
      if (b <= a) continue;
      gl.scissor(Math.floor(x), Math.floor(this.H - y - h), Math.ceil(w) + 1, Math.ceil(h) + 1);
      gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.data, a * 9, (b - a) * 9);
      gl.drawArraysInstanced(gl.TRIANGLE_STRIP, 0, 4, b - a);
    }
  }
}
export const rgba = (hex, a = 1) => {
  const n = parseInt(hex.slice(1), 16);
  return ((Math.round(a * 255) << 24) | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0;
};
export const fade = (c, a) => ((c & 0xffffff) | (Math.round((c >>> 24) * a) << 24)) >>> 0;
const names = new Map();
const css = (c) => {
  let s = names.get(c);
  if (!s) names.set(c, (s = `rgba(${c & 255},${(c >> 8) & 255},${(c >> 16) & 255},${(c >>> 24) / 255})`));
  return s;
};
/** Unevenness of print too fine to set, 1 on average. It belongs to the cell and so moves with it. */
const grain = (k) => {
  k = Math.imul(k ^ (k >>> 16), 0x45d9f3b);
  k = Math.imul(k ^ (k >>> 16), 0x45d9f3b);
  const e = ((k ^ (k >>> 16)) >>> 0) / 4294967296;
  return 0.15 + 2.55 * e * e;
};
/** Lay a wall into rect (device px) and set every word; where words are finer than the screen, their own average tone.
 * Q: the sums in the order of the tree. from: another tree whose cells the first words are still leaving. */
export function setWall(P, wall, tree, Q0, rect, view, o) {
  let Q = Q0,
    L,
    R,
    down,
    ord;
  const [X, Y, W, H] = rect,
    { k, cx, cy } = view,
    { ink, rest, fold = 0, alpha = 1, headCells, K = 4, cells, skip = 0, under } = o,
    dpr = P.dpr;
  const rx = X + W / 2 - cx * k * W,
    ry = Y + H / 2 - cy * k * H,
    rw = W * k,
    rh = H * k,
    x1 = X + W,
    y1 = Y + H;
  const cInk = fade(ink, alpha),
    cRest = fade(rest, alpha),
    g = o.grain ?? 1,
    fineH = 4.8 * g ** 0.35;
  // Down to this area a cell is drawn as type; a wall with very many tiny cells stops a little earlier.
  const small = 2.6 * dpr * g;
  let tone = P.tone ?? 0.24;
  const closing = (x, y) => {
    if (!fold) return 1;
    const d = o.down ? (x - X) / W : ((x - X) / W) * 0.7 + ((y - Y) / H) * 0.3;
    const t = Math.min(1, Math.max(0, fold * 1.6 - 0.6 * Math.min(1, Math.max(0, d))));
    return 1 - t * t * (3 - 2 * t);
  };
  P.clip(X, Y, W, H);
  const gl = !!P.gl;
  const leaf = (i, x, y, w, h, col) => {
    const t = closing(x + w / 2, y + h / 2);
    if (t <= 0.01) return;
    const q = w < h ? w : h,
      p = q * 0.1,
      r = q * 0.07;
    if (gl && h < fineH) {
      // the finer the print, the more of it is its own tone: letters, then lines, then an even tint, all equally dark
      const u = Math.min(1, Math.max(0, (4.2 * dpr * g - (w * h) / 3) / (3.3 * dpr * g))),
        v = u * u * (3 - 2 * u);
      if (v > 0.01) P.tint(x, y + (h * (1 - t)) / 2, w, h * t, fade(col, Math.min(1, tone * v * grain(i * 977 + i + 1))));
      if (v > 0.97) return;
      P.cell = w * h;
      P.fine(wall.len(i), x + p * 0.8, y + r, w - 1.6 * p, h - 2 * r, v > 0.01 ? fade(col, 1 - v) : col, t);
    } else P.word(wall.shape(i), x + p * 0.8, y + r, w - 1.6 * p, h - 2 * r, col, t);
  };
  const go = (k, i, j, x, y, w, h, col, cTone) => {
    if (x > x1 || y > y1 || x + w < X || y + h < Y) return;
    if (j - i === 1) {
      const r = ord[i];
      if (r < skip) return;
      if (w * h >= small) return leaf(r, x, y, w, h, col);
    }
    // too fine to set: the same tone on average, uneven like print, so that no flat block shows. The unevenness belongs to the cell, not the screen.
    if (w * h < small) {
      const t = closing(x + w / 2, y + h / 2),
        e = grain(i * 977 + j);
      if (t > 0.01) P.tint(x, y + (h * (1 - t)) / 2, w, h * t, fade(col, Math.min(1, tone * e)));
      return;
    }
    if (fold >= 1) return;
    const f = (Q[i] - Q[k]) / (Q[i] - Q[j]);
    if (down[k]) {
      go(L[k], i, k, x, y, w, h * f, col, cTone);
      go(R[k], k, j, x, y + h * f, w, h * (1 - f), col, cTone);
    } else {
      go(L[k], i, k, x, y, w * f, h, col, cTone);
      go(R[k], k, j, x + w * f, y, w * (1 - f), h, col, cTone);
    }
  };
  // white paper under the print; where the rest is folded away the page itself shows through
  const m = Q[K],
    white = (x, y, w, h, a) => {
      x = Math.max(x, X);
      y = Math.max(y, Y);
      w = Math.min(w, x1) - x;
      h = Math.min(h, y1) - y;
      if (w > 0 && h > 0 && a > 0.01) P.tint(x, y, w, h, fade(0xffffffff, a));
    };
  if (cells) white(rx, ry, rx + rw, ry + rh, alpha * (o.paper ?? 1));
  else if (o.down) {
    white(rx, ry, rx + rw, ry + rh * (1 - m), alpha);
    white(rx, ry + rh * (1 - m), rx + rw, ry + rh, alpha * (1 - fold));
  } else {
    white(rx, ry, rx + rw * (1 - m), ry + rh, alpha);
    white(rx + rw * (1 - m), ry, rx + rw, ry + rh, alpha * (1 - fold));
  }
  under?.();
  const body = (t, q0, a) => {
    if (a <= 0.004) return;
    ({ L, R, down, ord } = t);
    Q = q0;
    const c = fade(rest, alpha * a),
      q = fade(rest, alpha * a * tone);
    t.rootDown ? go(t.R[K], K, t.n, rx, ry + rh * (1 - m), rw, rh * m, c, q) : go(t.R[K], K, t.n, rx + rw * (1 - m), ry, rw * m, rh, c, q);
  };
  if (o.from) body(o.from.tree, o.from.Q, o.from.a);
  body(tree, Q0, o.body ?? 1);
  if (cells)
    for (let r = K; r < skip; r++) {
      const x = rx + cells[r * 4] * rw,
        y = ry + cells[r * 4 + 1] * rh;
      leaf(r, x, y, cells[r * 4 + 2] * rw, cells[r * 4 + 3] * rh, cRest);
    }
  for (let i = 0; i < K; i++) {
    const [a, b, c, d] = headCells[i],
      x = rx + a * rw,
      y = ry + b * rh,
      w = c * rw,
      h = d * rh,
      p = Math.min(w, h) * 0.09,
      q = Math.min(w, h) * 0.05;
    P.word(wall.shape(i), x + p, y + q, w - 2 * p, h - 2 * q, cInk);
  }
  P.unclip();
  if (P.area > 400) {
    const t = (0.92 * P.ink) / P.area;
    if (Math.abs(t - (P.tone ?? 0)) > 0.004) P.more = true;
    P.tone = t;
  }
}
