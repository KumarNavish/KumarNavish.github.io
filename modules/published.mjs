/* The five published papers. Each picture is the object of its paper: flowers and a belief, a map of delivery stops, two graphs with angles, words. */
const INK = '#14182b',
  INK2 = '#3b4b86',
  RED = '#cf3517',
  BLUE = '#3f5bc0',
  RULE = '#b9c3e6',
  TAU = 2 * Math.PI;
import { $, clamp, mix, still, set, loadJSON } from './frame.mjs';
import { Belief, spectrum, frustration } from './published-maths.mjs';
let phone = false,
  choice = 0,
  seen = false,
  raf = 0,
  last = 0,
  D;
const pics = [];
const sec = () => $('#published'),
  li = (i) => document.querySelectorAll('#papers>li')[i],
  lis = () => [...document.querySelectorAll('#papers>li')];
const at = (c, s, f = '"DM Sans"') => {
    c.font = `400 ${s}px ${f}`;
  },
  say = (i, t) => {
    const e = li(i).querySelector('.sent');
    set(e, t);
  };
const wake = () => {
    raf ||= requestAnimationFrame(tick);
  },
  awake = () => seen && !document.hidden && !$('#home').hidden;
function tick(t) {
  raf = 0;
  const dt = Math.min(40, t - last || 16);
  last = t;
  if (!awake()) return;
  const p = pics[choice];
  if (!p?.w) return;
  const live = p.tick?.(dt);
  p.draw?.();
  if (live) raf ||= requestAnimationFrame(tick);
}
/** A canvas that fills its place, with a pointer that reports positions inside it. */
class Pic {
  constructor(i) {
    this.i = i;
    this.slot = li(i).querySelector('.slot');
    this.touched = false;
    this.w = 0;
  }
  canvas(label) {
    const e = (this.el = document.createElement('canvas'));
    e.tabIndex = 0;
    e.setAttribute('role', 'application');
    e.setAttribute('aria-label', label);
    this.slot.append(e);
    this.c = e.getContext('2d');
    let id = null;
    const xy = (v) => {
      const r = e.getBoundingClientRect();
      return [v.clientX - r.left, v.clientY - r.top];
    };
    e.addEventListener('pointerdown', (v) => {
      const [x, y] = xy(v);
      if (this.down(x, y, v)) {
        id = v.pointerId;
        e.setPointerCapture(id);
        this.touched = true;
        v.preventDefault();
      }
      wake();
    });
    e.addEventListener(
      'touchstart',
      (v) => {
        const r = e.getBoundingClientRect(),
          q = v.touches[0];
        if (!this.grip && this.near(q.clientX - r.left, q.clientY - r.top) >= 0) v.preventDefault();
      },
      { passive: false },
    );
    e.addEventListener('pointermove', (v) => {
      const [x, y] = xy(v);
      if (id === v.pointerId) this.move(x, y, v);
      else if (v.pointerType !== 'touch') {
        const h = this.near(x, y);
        e.style.cursor = h >= 0 ? this.grip || 'grab' : '';
        if (h !== this.hot) {
          this.hot = h;
          wake();
        }
      }
      if (id !== null) wake();
    });
    for (const n of ['pointerup', 'pointercancel'])
      e.addEventListener(n, (v) => {
        if (v.pointerId === id) {
          id = null;
          this.up?.();
          wake();
        }
      });
    e.addEventListener('keydown', (v) => {
      if (this.key(v)) {
        v.preventDefault();
        this.touched = true;
        wake();
      }
    });
    e.addEventListener('focus', () => {
      if (e.matches(':focus-visible') && (this.hot ?? -1) < 0) this.hot = 0;
      wake();
    });
    e.addEventListener('blur', () => {
      this.hot = -1;
      wake();
    });
  }
  size() {
    const w = this.slot.clientWidth,
      h = this.slot.clientHeight;
    if (!w) return;
    this.w = w;
    this.h = h;
    if (this.el) {
      const d = (this.d = Math.min(devicePixelRatio || 1, 2));
      if (this.el.width !== Math.round(w * d) || this.el.height !== Math.round(h * d)) {
        this.el.width = Math.round(w * d);
        this.el.height = Math.round(h * d);
      }
    }
    this.lay?.();
  }
  clear() {
    const c = this.c;
    c.setTransform(this.d, 0, 0, this.d, 0, 0);
    c.clearRect(0, 0, this.w, this.h);
    return c;
  }
}
/* ---------- 1. a belief about the line between two species, learned by Algorithm 1 of the paper ---------- */
const RHO = 0.002,
  END = 4200,
  START = [-2, 1.2, 0.5];
class Flowers extends Pic {
  constructor(i) {
    super(i);
    const x = D.iris.x,
      n = x.length;
    this.mu = [0, 1].map((j) => x.reduce((s, r) => s + r[j], 0) / n);
    this.sd = [0, 1].map((j) => Math.sqrt(x.reduce((s, r) => s + (r[j] - this.mu[j]) ** 2, 0) / n));
    // flowers with the same two measurements share one dot, whose area counts them
    const m = new Map();
    x.forEach((r, k) => {
      const q = [...r, D.iris.y[k]].join();
      if (!m.has(q)) m.set(q, { x: r[0], y: r[1], kind: D.iris.y[k], n: 0 });
      m.get(q).n++;
    });
    this.dots = [...m.values()];
    this.home = this.dots.map((d) => [d.x, d.y]);
    let s = 20;
    const u = () => ((s = (s * 16807) % 2147483647) - 1) / 2147483646;
    this.z = Array.from({ length: 60 }, () => [0, 0, 0].map(() => Math.sqrt(-2 * Math.log(u())) * Math.cos(TAU * u())));
    this.canvas(
      'Two species of iris by the length and width of their petals, and sixty lines drawn from the current belief about the border. Arrow keys move a flower, N picks the next one.',
    );
    this.again(true);
  }
  rows() {
    const X = [],
      y = [];
    for (const d of this.dots)
      for (let k = 0; k < d.n; k++) {
        X.push([(d.x - this.mu[0]) / this.sd[0], (d.y - this.mu[1]) / this.sd[1], 1]);
        y.push(d.kind);
      }
    return [X, y];
  }
  again(first) {
    if (!first) this.dots.forEach((d, k) => ([d.x, d.y] = this.home[k]));
    const [X, y] = this.rows();
    this.b = new Belief(X, y, 1, START, 0.35);
    this.opt = new Belief(X, y, 1, [2.2, 2.37, 0.16], 0.5);
    for (let k = 0; k < (first ? 400 : 120); k++) this.opt.step(0.1);
    this.opt.expect(true);
    this.trace = [];
    this.wait = 0;
    this.measure();
    if (still.matches) {
      while (this.b.t < END) this.go(20);
    }
  }
  measure() {
    this.b.expect(true);
    this.gap = Math.max(this.b.L - this.opt.L, 0);
    this.trace.push([this.b.t, this.gap]);
  }
  go(n) {
    for (let k = 0; k < n; k++) this.b.step(RHO);
    this.measure();
  }
  changed() {
    const [X, y] = this.rows();
    for (const b of [this.b, this.opt]) {
      b.X = X;
      b.y = y;
    }
    for (let k = 0; k < 60; k++) this.opt.step(0.1);
    this.opt.expect(true);
    this.until = this.b.t + END;
    this.measure();
    if (still.matches) while (this.b.t < this.until) this.go(20);
  }
  lay() {
    const a = phone ? 26 : 46;
    this.r = [a, 22, this.w - a - 1, Math.round(this.h * (phone ? 0.66 : 0.725))];
    this.q = [a, this.r[1] + this.r[3] + (phone ? 48 : 54), this.r[2], 0];
    this.q[3] = this.h - this.q[1] - 5;
  }
  X(v) {
    return this.r[0] + ((v - 2.8) / 4.3) * this.r[2];
  }
  Y(v) {
    return this.r[1] + ((2.65 - v) / 1.8) * this.r[3];
  }
  tick() {
    const end = this.until || END;
    if (this.b.t < end && !still.matches) {
      this.go(phone ? 8 : 10);
      if (this.b.t >= end) this.wait = performance.now();
    } else if (!this.touched && !still.matches) {
      if (performance.now() - this.wait > 4200) {
        this.again();
      }
      return true;
    }
    return this.b.t < end;
  }
  near(x, y) {
    let b = -1,
      m = phone ? 26 : 20;
    this.dots.forEach((d, k) => {
      const e = Math.hypot(this.X(d.x) - x, this.Y(d.y) - y);
      if (e < m) {
        m = e;
        b = k;
      }
    });
    return b;
  }
  down(x, y) {
    const k = this.near(x, y);
    if (k < 0) return false;
    this.held = k;
    this.hot = k;
    return true;
  }
  move(x, y) {
    this.put(this.held, 2.8 + ((x - this.r[0]) / this.r[2]) * 4.3, 2.65 - ((y - this.r[1]) / this.r[3]) * 1.8);
  }
  put(k, x, y) {
    const d = this.dots[k];
    d.x = clamp(x, 2.9, 7);
    d.y = clamp(y, 0.95, 2.6);
    this.changed();
  }
  key(e) {
    const k = this.hot ?? 0,
      d = this.dots[k],
      m = { ArrowLeft: [-0.1, 0], ArrowRight: [0.1, 0], ArrowUp: [0, 0.1], ArrowDown: [0, -0.1] }[e.key];
    if (m && d) {
      this.put(k, d.x + m[0], d.y + m[1]);
      return true;
    }
    if (e.key === 'n' || e.key === 'N') {
      this.hot = (k + 7) % this.dots.length;
      return true;
    }
  }
  draw() {
    const c = this.clear(),
      [l, t, w, h] = this.r,
      fs = phone ? 13 : 15;
    c.fillStyle = '#fff';
    c.fillRect(0, 0, this.w, this.h);
    c.strokeStyle = INK;
    c.lineWidth = 1;
    c.beginPath();
    c.moveTo(l, t);
    c.lineTo(l, t + h);
    c.lineTo(l + w, t + h);
    c.stroke();
    at(c, fs);
    c.fillStyle = INK2;
    c.textAlign = 'center';
    for (const v of phone ? [3, 4, 5] : [3, 4, 5, 6]) c.fillText(v, this.X(v), t + h + fs + 5);
    c.textAlign = 'right';
    for (const v of [1, 1.5, 2, 2.5]) c.fillText(v, l - 7, this.Y(v) + fs * 0.35);
    c.fillText('petal length, cm', l + w, t + h + fs + 5);
    c.textAlign = 'left';
    c.fillText('petal width, cm', phone ? 0 : 6, fs - 2);
    c.save();
    c.beginPath();
    c.rect(l + 1, t, w, h - 1);
    c.clip();
    const { m, C } = this.b;
    const line = (z, a, lw) => {
      const A = (m[0] + C[0] * z[0]) / this.sd[0],
        B = (m[1] + C[1] * z[0] + C[2] * z[1]) / this.sd[1],
        K = m[2] + C[3] * z[0] + C[4] * z[1] + C[5] * z[2] - A * this.mu[0] - B * this.mu[1];
      c.globalAlpha = a;
      c.lineWidth = lw;
      c.beginPath();
      if (Math.abs(B) * 4.3 > Math.abs(A) * 1.8) {
        c.moveTo(this.X(2.5), this.Y(-(K + A * 2.5) / B));
        c.lineTo(this.X(7.3), this.Y(-(K + A * 7.3) / B));
      } else {
        c.moveTo(this.X(-(K + B * 0.6) / A), this.Y(0.6));
        c.lineTo(this.X(-(K + B * 2.9) / A), this.Y(2.9));
      }
      c.stroke();
    };
    c.strokeStyle = RED;
    for (const z of this.z) line(z, 0.42, 1.1);
    line([0, 0, 0], 1, 3);
    c.globalAlpha = 1;
    for (const [k, d] of this.dots.entries()) {
      const r = (phone ? 3.4 : 4.6) * Math.sqrt(d.n);
      c.beginPath();
      c.arc(this.X(d.x), this.Y(d.y), r, 0, TAU);
      c.fillStyle = d.kind ? INK : '#fff';
      c.fill();
      c.lineWidth = 2;
      c.strokeStyle = d.kind ? INK : BLUE;
      c.stroke();
      if (k === this.hot) {
        c.beginPath();
        c.arc(this.X(d.x), this.Y(d.y), r + 6, 0, TAU);
        c.lineWidth = 1.5;
        c.strokeStyle = RED;
        c.stroke();
      }
    }
    c.restore();
    const f = phone ? 17 : 22;
    at(c, f, 'Fraunces');
    const name = (s, x, y, col) => {
      c.textAlign = 'left';
      c.lineWidth = 6;
      c.lineJoin = 'round';
      c.strokeStyle = '#fff';
      c.strokeText(s, x, y);
      c.fillStyle = col;
      c.fillText(s, x, y);
    };
    name('versicolor', this.X(3.02), this.Y(1.62), BLUE);
    name('virginica', this.X(6.05), this.Y(1.42), INK);
    // the distance to the best belief, on a scale where a steady rate is a straight line
    const [a, b, W, H] = this.q,
      T = Math.max(END, this.until || 0),
      lx = (v) => a + (v / T) * W,
      ly = (v) => b + ((2.2 - Math.log10(Math.max(v, 1e-6))) / 8.2) * H;
    at(c, fs);
    c.textAlign = 'right';
    for (const [v, s] of [
      [100, '100'],
      [1, '1'],
      [0.01, '.01'],
      [1e-4, '.0001'],
    ]) {
      c.strokeStyle = '#dde2f4';
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(a, ly(v));
      c.lineTo(a + W, ly(v));
      c.stroke();
      c.fillStyle = INK2;
      if ((H / 4.1 > fs * 1.05 && !(phone && v < 0.001)) || v === 100 || v === 0.01)
        c.fillText(s, a - (v < 0.001 ? 1 : 5), ly(v) + fs * 0.35);
    }
    c.strokeStyle = INK;
    c.lineWidth = 2;
    c.beginPath();
    for (const [v, g] of this.trace) c.lineTo(lx(v), ly(g));
    c.stroke();
    c.beginPath();
    c.arc(lx(this.b.t), ly(this.gap), 4, 0, TAU);
    c.fillStyle = INK;
    c.fill();
    c.fillStyle = INK2;
    c.textAlign = 'left';
    c.fillText('loss above the best belief', a, b - 7);
    c.textAlign = 'right';
    c.fillText(`${T.toLocaleString('en')} steps`, a + W, b - 7);
    const g = this.gap;
    say(
      0,
      `Step ${this.b.t.toLocaleString('en')}: loss ${g >= 10 ? g.toFixed(0) : g >= 1e-4 ? g.toPrecision(2) : 'under 0.0001'} above the best belief`,
    );
  }
}
/* ---------- 2. the two maps of the paper's Figure 1, read cell by cell and drawn as one ---------- */
const hexagon = (c, x, y, r, k) => {
  const w = r * 0.8660254;
  c.moveTo(x, y - r * k);
  c.lineTo(x + w, y - (r * k) / 2);
  c.lineTo(x + w, y + (r * k) / 2);
  c.lineTo(x, y + r * k);
  c.lineTo(x - w, y + (r * k) / 2);
  c.lineTo(x - w, y - (r * k) / 2);
  c.closePath();
};
const PITCH = 14.32,
  SQUASH = 0.953,
  PLACES = [
    ['Brighton', 96, 82, 0],
    ['Charlestown', 296, 24, 1],
    ['East Boston', 463, 138, 0],
    ['South Boston', 462, 178, 0],
    ['Hyde Park', 208, 660, -1],
    ['West Roxbury', 62, 592, 1],
  ];
class City extends Pic {
  constructor(i) {
    super(i);
    const { x, y, k, p } = D.boston;
    this.cells = x.map((a, j) => ({ mx: a, my: y[j], kind: k[j], p: p[j] }));
    this.u = 0;
    this.goal = 0;
    this.grip = 'default';
    this.mid = [0, 1].map((q) => {
      const s = p.filter((_, j) => k[j] === q).sort((a, b) => a - b),
        h = s.length >> 1;
      return s.length % 2 ? s[h] : (s[h - 1] + s[h]) / 2;
    });
    for (const q of [0, 1]) {
      const l = this.cells.filter((c) => c.kind === q).sort((a, b) => a.p - b.p);
      l.forEach((c, j) => (c.late = j / l.length));
    }
    this.canvas(
      'Boston in hexagonal cells, filled by the chance that a delivery stop takes longer than two and a half minutes. Arrow keys walk from cell to cell.',
    );
    const key = [0, 0.25, 0.5, 1]
        .map((v, j) => {
          const h = (r) => {
            const w = r * 0.866;
            return `M${20 + j * 50} ${16 - r}l${w} ${r / 2}v${r}l${-w} ${r / 2}l${-w} ${-r / 2}v${-r}z`;
          };
          return `<path d="${h(14)}" class="o"/>${v ? `<path d="${h(12.6 * Math.sqrt(v))}"/>` : ''}<text x="${20 + j * 50}" y="49">${v}</text>`;
        })
        .join(''),
      side = (n, s, t) => `<figure class="k${n}"><figcaption><b>${s} s</b>median stop,<br>${t} streets</figcaption></figure>`;
    this.slot.insertAdjacentHTML(
      'beforeend',
      `<div class="kinds">${side(0, 147, 'urban')}${side(1, 95, 'residential')}<div class="key"><svg viewBox="0 0 190 54" aria-hidden="true">${key}</svg><p>chance of a stop over 2.5 minutes</p></div><button type="button" class="sort">Sort them</button></div>`,
    );
    this.button = this.slot.querySelector('.sort');
    this.button.onclick = () => {
      this.goal = 1 - this.goal;
      this.hot = -1;
      this.touched = true;
      if (still.matches) this.u = this.goal;
      this.button.textContent = this.goal ? 'Back to the map' : 'Sort them';
      wake();
    };
    this.el.addEventListener('pointerleave', () => {
      this.hot = -1;
      wake();
    });
  }
  lay() {
    const top = phone ? 70 : 8,
      foot = phone ? 76 : 4,
      left = phone ? 0 : this.w - Math.min(this.w - 196, (this.h - 12) * 0.752),
      W = this.w - left,
      H = this.h - top - foot;
    this.s = Math.min(W / 520, H / 692);
    const s = this.s,
      ox = this.w - 513 * s,
      oy = top + 8.5 * s;
    this.R = (PITCH * s) / 1.7320508;
    for (const c of this.cells) {
      c.ax = ox + c.mx * s;
      c.ay = oy + c.my * s;
    }
    this.name = PLACES.map(([n, x, y, a]) => [n, ox + x * s, oy + y * s, a]);
    // sorted: each cell goes to the lowest free place within .03 of its own chance, which is the error of the reading
    const L = (this.L = left + (phone ? 6 : 18)),
      R = this.w - (phone ? 6 : 14),
      gap = (this.gap = phone ? 15 : 19),
      mid = (this.axis = top + H * 0.47);
    for (let g = PITCH * s * 1.05; g > 4; g -= 0.15) {
      const n = Math.floor((R - L) / g),
        row = g * 0.8660254 * SQUASH,
        high = [0, 0];
      for (const q of [0, 1]) {
        const f = Array(n + 1).fill(0);
        for (const c of this.cells.filter((c) => c.kind === q).sort((a, b) => a.p - b.p)) {
          const w = Math.max(0.03 * n, 1),
            a = Math.max(0, Math.ceil(c.p * n - w)),
            b = Math.min(n, Math.floor(c.p * n + w));
          let m = a;
          for (let j = a; j <= b; j++) if (f[j] < f[m] || (f[j] === f[m] && Math.abs(j - c.p * n) < Math.abs(m - c.p * n))) m = j;
          const r = f[m]++;
          c.bx = L + ((m + (r % 2 ? 0.5 : 0) * (m < n ? 1 : -1)) * (R - L)) / n;
          c.by = mid + (q ? 1 : -1) * (gap + g * 0.55 + r * row);
          high[q] = Math.max(high[q], gap + g + r * row);
        }
      }
      if (high[0] < mid - top - 4 && high[1] < top + H - mid) {
        this.g = g / 1.7320508;
        break;
      }
    }
    this.X = (v) => L + v * (R - L);
  }
  tick(dt) {
    if (this.u !== this.goal) this.u = still.matches ? this.goal : clamp(this.u + (Math.sign(this.goal - this.u) * dt) / 1200, 0, 1);
    return this.u !== this.goal;
  }
  near(x, y) {
    let b = -1,
      m = this.R * 1.1;
    this.cells.forEach((c, j) => {
      const e = Math.hypot(c.x - x, c.y - y);
      if (e < m) {
        m = e;
        b = j;
      }
    });
    return b;
  }
  down(x, y) {
    this.hot = this.near(x, y);
    return false;
  }
  key(e) {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!d) return;
    const o = this.cells[Math.max(this.hot ?? 0, 0)];
    let b = -1,
      m = 1e9;
    this.cells.forEach((c, j) => {
      const x = c.x - o.x,
        y = c.y - o.y,
        f = x * d[0] + y * d[1],
        s = Math.abs(x * d[1]) + Math.abs(y * d[0]);
      if (f > 1 && f >= s * 0.55 && f + 2 * s < m) {
        m = f + 2 * s;
        b = j;
      }
    });
    if (b >= 0) this.hot = b;
    return true;
  }
  draw() {
    const c = this.clear(),
      u = this.u,
      ink = [RED, BLUE],
      pale = ['#efb3a5', '#b3c1ee'],
      r = mix(this.R, this.g, u) * 0.955,
      fs = phone ? 12.5 : 15;
    for (const o of this.cells) {
      const t = clamp(u * 1.45 - o.late * 0.45, 0, 1),
        e = t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
      o.x = mix(o.ax, o.bx, e);
      o.y = mix(o.ay, o.by, e);
    }
    for (const q of [0, 1]) {
      c.beginPath();
      for (const o of this.cells) if (o.kind === q) hexagon(c, o.x, o.y, r, SQUASH);
      c.fillStyle = '#fff';
      c.fill();
      c.lineWidth = phone ? 0.7 : 0.9;
      c.strokeStyle = pale[q];
      c.stroke();
      c.beginPath();
      for (const o of this.cells) if (o.kind === q && o.p) hexagon(c, o.x, o.y, (r - 0.5) * Math.sqrt(o.p), SQUASH);
      c.fillStyle = ink[q];
      c.fill();
    }
    const a = clamp(1 - u * 4, 0, 1),
      b = clamp(u * 4 - 3, 0, 1);
    if (a) {
      c.globalAlpha = a;
      at(c, fs);
      c.fillStyle = INK2;
      for (const [n, x, y, l] of this.name) {
        const w = c.measureText(n).width;
        const e = x - (w * (l + 1)) / 2,
          f = clamp(e, phone ? 0 : 200, this.w - w);
        c.textAlign = 'left';
        if (Math.abs(e - f) < 20) c.fillText(n, f, y);
      }
    }
    if (b) {
      c.globalAlpha = b;
      at(c, fs);
      c.strokeStyle = INK;
      c.lineWidth = 1.2;
      const y = this.axis,
        g = this.gap;
      c.fillStyle = INK;
      c.textAlign = 'center';
      c.beginPath();
      for (const s of [-1, 1]) {
        c.moveTo(this.X(0), y + s * (g - 3));
        c.lineTo(this.X(1), y + s * (g - 3));
      }
      c.stroke();
      for (const v of [0, 0.2, 0.4, 0.6, 0.8, 1]) c.fillText(v, clamp(this.X(v), this.X(0) + 4, this.X(1) - 3), y + fs * 0.36);
      for (const q of [0, 1]) {
        const x = this.X(this.mid[q]),
          s = q ? 1 : -1,
          z = y + s * this.reach(q, x);
        c.strokeStyle = INK;
        c.lineWidth = 1.5;
        c.beginPath();
        c.moveTo(x, y + s * (g - 3));
        c.lineTo(x, z);
        c.stroke();
        at(c, phone ? 20 : 28, 'Fraunces');
        c.fillStyle = ink[q];
        c.textAlign = 'left';
        const t = this.mid[q].toFixed(2),
          w = c.measureText(t).width;
        c.fillText(t, x + 8, z + (q ? 0 : phone ? 14 : 20));
        at(c, fs);
        c.fillStyle = INK2;
        c.fillText(q ? 'median residential cell' : 'median urban cell', x + w + 16, z + (q ? -1 : phone ? 13 : 19));
      }
    }
    c.globalAlpha = 1;
    const h = this.cells[this.hot ?? -1];
    if (h) {
      c.beginPath();
      hexagon(c, h.x, h.y, r + 1.5, SQUASH);
      c.lineWidth = 2;
      c.strokeStyle = INK;
      c.stroke();
      const t = h.p.toFixed(2);
      at(c, phone ? 20 : 24, 'Fraunces');
      const w = c.measureText(t).width,
        lx = h.x + r + w + 12 > this.w ? h.x - r - 8 - w : h.x + r + 8;
      c.textAlign = 'left';
      c.lineWidth = 7;
      c.lineJoin = 'round';
      c.strokeStyle = '#fff';
      c.strokeText(t, lx, h.y + 8);
      c.fillStyle = ink[h.kind];
      c.fillText(t, lx, h.y + 8);
    }
    say(
      1,
      h
        ? `${h.kind ? 'Residential' : 'Urban'} cell: ${h.p.toFixed(2)} chance of a long stop`
        : this.goal
          ? `Median chance of a long stop: ${this.mid[0].toFixed(2)} urban, ${this.mid[1].toFixed(2)} residential`
          : 'Long stops are about twice as likely where the streets are urban',
    );
  }
  /** How far the median mark has to run to leave its heap. */
  reach(q, x) {
    let m = 0;
    for (const o of this.cells) if (o.kind === q && o.bx > x - 8) m = Math.max(m, Math.abs(o.by - this.axis));
    return m + (phone ? 26 : 38);
  }
}
/* ---------- 3 and 4. a graph whose links carry angles, and its eigenvalues ---------- */
const deg = (a) => (((Math.round(a * 1e6) / 1e6) % 360) + 360) % 360;
class Graph extends Pic {
  constructor(i, g) {
    super(i);
    Object.assign(this, g);
    this.links = g.links.map(([s, t, a]) => ({ s, t, a, on: true }));
    this.clock = 0;
    this.canvas(g.label);
  }
  list() {
    return this.links.filter((l) => l.on).map((l) => [l.s, l.t, l.a]);
  }
  lay() {
    const R = (this.R = phone ? 17 : 22),
      bottom = phone ? 74 : 92,
      top = R + 6,
      W = this.w,
      H = this.h - bottom - top - (this.ring ? R + 8 : 6),
      pad = phone ? 14 : 22;
    this.P = this.at.map(([x, y]) => [pad + x * (W - 2 * pad), top + y * H]);
    this.axis = [pad, this.h - (phone ? 30 : 36), W - 2 * pad];
  }
  mid(l) {
    const a = this.P[l.s],
      b = this.P[l.t],
      k = l.k ?? 0.5;
    return [mix(a[0], b[0], k), mix(a[1], b[1], k)];
  }
  near(x, y) {
    let b = -1,
      m = this.R + (phone ? 9 : 8);
    this.links.forEach((l, k) => {
      const [p, q] = this.mid(l),
        e = Math.hypot(p - x, q - y);
      if (e < m) {
        m = e;
        b = k;
      }
    });
    return b;
  }
  down(x, y) {
    const k = this.near(x, y);
    if (k < 0) return false;
    this.hot = k;
    const l = this.links[k],
      [p, q] = this.mid(l);
    this.held = { l, raw: l.a, far: 0, x, y, dir: Math.atan2(q - y, x - p) };
    return true;
  }
  move(x, y) {
    const h = this.held;
    if (!h.l.on) return;
    const [p, q] = this.mid(h.l);
    h.far = Math.max(h.far, Math.hypot(x - h.x, y - h.y));
    if (h.far < 4 || Math.hypot(x - p, y - q) < 7) return;
    const n = Math.atan2(q - y, x - p);
    let e = ((n - h.dir) * 180) / Math.PI;
    e = ((((e + 540) % 360) + 360) % 360) - 180;
    h.dir = n;
    h.raw += e;
    h.l.a = deg(Math.round(h.raw / 5) * 5);
  }
  up() {
    const h = this.held;
    if (h && h.far < 4 && this.cut) h.l.on = !h.l.on;
    this.held = null;
  }
  key(e) {
    const n = this.links.length,
      k = this.hot >= 0 ? this.hot : 0,
      l = this.links[k];
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      this.hot = (k + (e.key === 'ArrowRight' ? 1 : n - 1)) % n;
      return true;
    }
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      this.hot = k;
      l.a = deg(Math.round(l.a / 5) * 5 + (e.key === 'ArrowUp' ? 5 : -5));
      return true;
    }
    if (this.cut && (e.key === ' ' || e.key === 'Enter')) {
      this.hot = k;
      l.on = !l.on;
      return true;
    }
  }
  tick(dt) {
    if (this.touched || still.matches) return false;
    this.clock += dt / 1000;
    this.play(this.clock);
    return true;
  }
  graph(c, gone, quiet) {
    const P = this.P,
      R = this.R,
      fs = phone ? 12.5 : 15;
    for (const [k, l] of this.links.entries()) {
      const a = P[l.s],
        b = P[l.t],
        [p, q] = this.mid(l),
        L = Math.hypot(b[0] - a[0], b[1] - a[1]),
        ux = (b[0] - a[0]) / L,
        uy = (b[1] - a[1]) / L,
        pale = (gone >> l.s) & 1 || (gone >> l.t) & 1;
      c.lineWidth = l.on ? 1.8 : 1;
      c.strokeStyle = l.on ? (pale ? '#9aa8dc' : INK) : RULE;
      c.setLineDash(l.on ? [] : [2, 6]);
      c.beginPath();
      c.moveTo(a[0], a[1]);
      c.lineTo(b[0], b[1]);
      c.stroke();
      c.setLineDash([]);
      if (l.on) {
        const e = R + (phone ? 12 : 17),
          x = p + ux * e,
          y = q + uy * e,
          s = phone ? 6 : 8;
        c.fillStyle = c.strokeStyle;
        c.beginPath();
        c.moveTo(x, y);
        c.lineTo(x - ux * s * 1.5 - uy * s * 0.62, y - uy * s * 1.5 + ux * s * 0.62);
        c.lineTo(x - ux * s * 1.5 + uy * s * 0.62, y - uy * s * 1.5 - ux * s * 0.62);
        c.fill();
      }
    }
    for (const [k, l] of this.links.entries()) {
      const [p, q] = this.mid(l),
        r = l.on ? R : R * 0.42,
        pale = (gone >> l.s) & 1 || (gone >> l.t) & 1,
        col = pale ? '#7584bd' : INK,
        h = (-l.a * Math.PI) / 180;
      c.beginPath();
      c.arc(p, q, r + 3, 0, TAU);
      c.fillStyle = '#fff';
      c.fill();
      c.beginPath();
      c.arc(p, q, r, 0, TAU);
      c.lineWidth = 1;
      c.strokeStyle = RULE;
      c.stroke();
      if (l.on) {
        c.beginPath();
        c.arc(p, q, r, 0, h, true);
        c.lineWidth = 3;
        c.strokeStyle = k === this.hot ? RED : pale ? '#7584bd' : BLUE;
        if (l.a > 0.01) c.stroke();
        c.beginPath();
        c.arc(p + r * Math.cos(h), q + r * Math.sin(h), phone ? 4 : 5, 0, TAU);
        c.fillStyle = k === this.hot ? RED : col;
        c.fill();
        at(c, fs);
        c.textAlign = 'center';
        c.fillStyle = col;
        c.fillText((Math.round(l.a) % 360) + '°', p + 1.5, q + fs * 0.36);
      } else if (k === this.hot) {
        c.strokeStyle = RED;
        c.lineWidth = 1.5;
        c.stroke();
      }
    }
    for (const [k, p] of P.entries()) {
      c.beginPath();
      c.arc(p[0], p[1], phone ? 6.5 : 8.5, 0, TAU);
      const g = (gone >> k) & 1;
      c.fillStyle = g ? '#fff' : INK;
      c.fill();
      c.lineWidth = g ? 2.5 : 0;
      c.strokeStyle = RED;
      if (g) c.stroke();
    }
  }
  /** The eigenvalues on their line; the smallest is red. `mark`: a bound that the smallest cannot pass. */
  line(c, e, top, mark) {
    const [l, y, w] = this.axis,
      X = (v) => l + (v / top) * w,
      fs = phone ? 13 : 16;
    c.strokeStyle = INK;
    c.lineWidth = 1.2;
    c.beginPath();
    c.moveTo(l, y);
    c.lineTo(l + w, y);
    for (let v = 0; v <= top; v++) {
      c.moveTo(X(v), y);
      c.lineTo(X(v), y + 6);
    }
    c.stroke();
    at(c, fs);
    c.textAlign = 'center';
    c.fillStyle = INK2;
    for (let v = 0; v <= top; v++) c.fillText(v, X(v), y + fs + 9);
    if (mark) {
      c.fillStyle = '#fae7e2';
      c.fillRect(l, y - 26, X(mark) - l, 26);
      c.strokeStyle = RED;
      c.lineWidth = 2.5;
      c.beginPath();
      c.moveTo(X(mark), y - 36);
      c.lineTo(X(mark), y + 1);
      c.stroke();
      c.fillStyle = RED;
      c.textAlign = 'left';
      c.fillText(phone ? 'it cannot pass here' : 'the smallest cannot pass here', X(mark) + 8, y - 25);
    }
    for (let k = e.length; k--; ) {
      c.beginPath();
      c.arc(X(e[k]), y - (mark ? 9 : 0), k ? (phone ? 4.5 : 5.5) : phone ? 7 : 8.5, 0, TAU);
      c.fillStyle = k ? INK : RED;
      c.fill();
      c.lineWidth = 1.5;
      c.strokeStyle = '#fff';
      c.stroke();
    }
    if (!mark) {
      at(c, phone ? 18 : 24, 'Fraunces');
      c.fillStyle = RED;
      c.textAlign = 'left';
      c.fillText(num(e[0]), Math.max(l - 6, X(e[0]) - 8), y - 18);
    }
  }
}
const num = (v) => (v < 5e-10 ? '0' : v < 0.0005 ? '0.000' : v.toFixed(3));
class Turns extends Graph {
  play(t) {
    const a = t % 12,
      s = (u) => {
        u = clamp(u, 0, 1);
        return u * u * (3 - 2 * u);
      };
    this.links[7].a = deg(20 + 100 * s((a - 1) / 3.2) + 260 * s((a - 7) / 4.2));
  }
  draw() {
    const c = this.clear(),
      l = this.list(),
      e = spectrum(this.P.length, l, true);
    let bad = 0;
    this.graph(c, 0);
    for (const f of this.faces) {
      let s = 0;
      f.forEach((v, k) => {
        const w = f[(k + 1) % f.length],
          q = this.links.find((q) => (q.s === v && q.t === w) || (q.s === w && q.t === v));
        s += q.s === v ? q.a : -q.a;
      });
      const o = deg(s),
        ok = Math.min(o, 360 - o) < 1e-4;
      if (!ok) bad++;
      const x = f.reduce((a, v) => a + this.P[v][0], 0) / f.length,
        y = f.reduce((a, v) => a + this.P[v][1], 0) / f.length;
      at(c, phone ? 20 : 34, 'Fraunces');
      c.textAlign = 'center';
      c.fillStyle = ok ? INK : RED;
      c.fillText(`${Math.round(s)}°`.replace('-', '−'), x + 4, y + (phone ? 5 : 9));
    }
    this.line(c, e, 2);
    say(
      2,
      bad
        ? `${bad === 1 ? 'One cycle does' : bad === 2 ? 'Two cycles do' : 'Three cycles do'} not make a full turn: smallest eigenvalue ${num(e[0])}`
        : `Every cycle makes a full turn: smallest eigenvalue 0`,
    );
    this.e = e;
  }
}
class Frustrated extends Graph {
  play(t) {
    const n = 6.5,
      k = Math.floor(t / n),
      u = clamp((t % n) / 3.6, 0, 1),
      z = u * u * (3 - 2 * u),
      goal = (j) =>
        this.links.map((l, i) => {
          if (j < 1) return (l.a0 ??= l.a);
          if (j % 3 === 1) return 180;
          let s = (i * 7919 + j * 104729) % 2147483647;
          for (let q = 0; q < 3; q++) s = (s * 16807) % 2147483647;
          return 5 * (s % 72);
        }),
      a = goal(k),
      b = goal(k + 1);
    this.links.forEach((l, i) => (l.a = t % n > 3.6 ? b[i] : mix(a[i], b[i], z)));
  }
  draw() {
    const c = this.clear(),
      l = this.list(),
      n = this.P.length,
      e = spectrum(n, l, false),
      [v, gone] = frustration(n, l);
    this.graph(c, gone);
    this.line(c, e, 8, v);
    this.e = e;
    this.v = v;
    say(
      3,
      v
        ? `Smallest eigenvalue ${e[0].toFixed(2)}, so at least ${Math.ceil(e[0] - 1e-9)} ${e[0] > 1 + 1e-9 ? 'points' : 'point'} must go. ${v} ${v === 1 ? 'is' : 'are'} ${Math.ceil(e[0] - 1e-9) === v ? 'enough.' : 'needed.'}`
        : 'Every cycle adds up. Nothing has to go.',
    );
  }
}
/* ---------- 5. the vocabulary of two sides, set in the size of its use ---------- */
class Words extends Pic {
  constructor(i) {
    super(i);
    const w = (n) => (n === 'Negative emotion' ? 'negative emotion' : n.toLowerCase());
    this.slot.innerHTML = `<div class="two"><p>People who answer hate</p><p>People who post hate</p></div><ol class="words">${D.words.map(([n, a, b], k) => `<li tabindex="0" data-k="${k}"><span style="--s:${(a / Math.max(a, b)).toFixed(3)}">${w(n)}</span><span style="--s:${(b / Math.max(a, b)).toFixed(3)}">${w(n)}</span></li>`).join('')}</ol>`;
    this.list = this.slot.querySelector('.words');
    const show = (k) => {
      this.touched = true;
      const [n, a, b] = D.words[k];
      say(
        4,
        `Words of ${w(n)}: ${(Math.max(a, b) / Math.min(a, b)).toFixed(1)} times as often from people who ${a > b ? 'answer' : 'post'} hate`,
      );
    };
    this.list.querySelectorAll('li').forEach((e, k) => {
      e.addEventListener('pointerenter', () => show(k));
      e.addEventListener('focus', () => show(k));
      e.addEventListener('pointerdown', () => show(k));
    });
    this.list.addEventListener('pointerleave', () => this.rest());
  }
  rest() {
    say(4, 'What each side talks about, in the size of its use');
  }
  lay() {
    const n = D.words.length,
      row = (this.h - (phone ? 26 : 34)) / n;
    this.slot.style.setProperty('--row', row + 'px');
    const c = (this.probe ??= document.createElement('canvas').getContext('2d'));
    at(c, 100, 'Fraunces');
    const widest = Math.max(...D.words.map(([n]) => c.measureText(n.toLowerCase()).width));
    this.slot.style.setProperty('--fs', Math.min(row * 0.98, ((this.w / 2 - (phone ? 10 : 22)) / widest) * 100) + 'px');
  }
  draw() {
    if (!this.on) {
      this.on = true;
      this.rest();
      requestAnimationFrame(() => this.list.classList.add('grown'));
    }
  }
}
/* ---------- choosing, seeing, starting ---------- */
/** Shows paper n. */
export function choose(n) {
  if (n === choice) return;
  const q = li(n).querySelector('.ask'),
    y = q.getBoundingClientRect().top;
  choice = n;
  lis().forEach((l, i) => {
    l.classList.toggle('on', i === n);
    l.querySelector('.ask').setAttribute('aria-expanded', String(i === n));
  });
  if (innerWidth < 700) scrollBy(0, q.getBoundingClientRect().top - y);
  measure();
  wake();
}
function measure() {
  phone = innerWidth < 700;
  pics[choice]?.size();
  wake();
}
export async function start() {
  lis().forEach((l, i) => {
    l.querySelector('.ask').onclick = () => choose(i);
  });
  D = await loadJSON('published.json');
  await document.fonts.ready;
  phone = innerWidth < 700;
  pics.push(
    new Flowers(0),
    new City(1),
    new Turns(2, {
      label: 'A graph of six vertices. Left and right arrow keys choose a link, up and down turn its angle.',
      at: [
        [0.0, 0.5],
        [0.3, 0.0],
        [0.37, 1],
        [0.62, 0.42],
        [1, 0.02],
        [0.94, 0.98],
      ],
      links: [
        [0, 1, 40],
        [0, 2, 75],
        [1, 3, 110],
        [3, 2, 285],
        [1, 4, 230],
        [4, 3, 240],
        [3, 5, 45],
        [2, 5, 20],
      ],
      faces: [
        [0, 1, 3, 2],
        [1, 4, 3],
        [2, 5, 3],
      ],
    }),
    new Frustrated(3, {
      label: 'Five vertices, every pair linked. Left and right arrow keys choose a link, up and down turn its angle, space removes it.',
      ring: true,
      cut: true,
      at: [0, 1, 2, 3, 4].map((k) => [0.5 + 0.5257 * Math.sin((TAU * k) / 5), 0.5528 - 0.5528 * Math.cos((TAU * k) / 5)]),
      links: [
        [0, 1, 70],
        [1, 2, 200],
        [2, 3, 150],
        [3, 4, 310],
        [4, 0, 95],
        [0, 2, 250],
        [2, 4, 35],
        [4, 1, 165],
        [1, 3, 120],
        [3, 0, 290],
      ],
    }),
    new Words(4),
  );
  // nothing runs until it is on the screen
  new IntersectionObserver(
    ([e]) => {
      seen = e.isIntersecting;
      if (seen) measure();
    },
    { threshold: 0.01 },
  ).observe(sec());
  addEventListener('resize', measure);
  document.addEventListener('visibilitychange', wake);
  new ResizeObserver(() => measure()).observe(sec());
  still.addEventListener('change', wake);
  document.fonts.ready.then(measure);
}
