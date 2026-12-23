/* The five published papers. Each is a sheet of small prints, printed as strongly as one exact number: opinions about a flower, pieces of Boston with their streets, the cycles of a network, all ways to take points out of one, words. */
import { $, clamp, mix, still, set, load, loadJSON } from './frame.mjs';
import { INK, RED, BLUE, CORNER, inkAt, redAt, blueAt } from './ink.mjs';
import { Belief, normals, chance, spectrum, cyclesOf, turnOf, off, fitting, thinned, drawn, streets } from './published-maths.mjs';
const INK2 = '#3b4b86',
  TAU = 2 * Math.PI;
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
    c.clearRect(0, 0, this.w + 9, this.h + 9);
    return c;
  }
}
/* ---------- a sheet of small prints, and one of them large below it ---------- */
const EDGE = 3; // room for the frame of the chosen print
class Sheet extends Pic {
  constructor(i, n, sheet, large) {
    super(i);
    this.n = n;
    this.pick = 0;
    this.grip = 'pointer';
    this.slot.insertAdjacentHTML('beforeend', '<div class="beside" aria-live="polite"></div><button type="button" class="act"></button>');
    this.canvas(sheet);
    this.small = { el: this.el, c: this.c };
    this.big = new Large(this, i, large);
    this.note = this.slot.querySelector('.beside');
    this.button = this.slot.querySelector('.act');
    this.button.onclick = () => {
      this.touched = true;
      this.act();
      wake();
    };
  }
  /** As few columns as leave room for the large print: the prints fill the width, and no row has a gap. */
  size() {
    const w = this.slot.clientWidth,
      h = this.slot.clientHeight;
    if (!w) return;
    this.w = w;
    const g = (this.g = phone ? 2 : 3),
      room = phone ? 560 : h - 186;
    let C, p;
    for (const k of [8, 10, 16, 20]) {
      if (this.n % k) continue;
      C = k;
      p = (w + g) / C;
      if ((this.n / C) * p <= room) break;
    }
    this.C = C;
    this.p = p;
    this.s = p - g;
    this.h = (this.n / C) * p - g;
    const d = (this.d = Math.min(devicePixelRatio || 1, 2));
    fit(this.el, w + 2 * EDGE, this.h + 2 * EDGE, d);
    this.slot.style.height = phone ? this.h + 300 + 'px' : '';
    const top = this.h + (phone ? 14 : 24),
      H = phone ? 200 : Math.min(h - top - 6, 300),
      W = phone ? w : Math.min(H * this.shape, w * 0.62);
    this.big.size(W, H, d);
    this.slot.style.setProperty('--foot', top + 'px');
    this.slot.style.setProperty('--beside', (phone ? 0 : W + 26) + 'px');
    this.lay?.();
  }
  near(x, y) {
    const a = Math.floor((x - EDGE) / this.p),
      b = Math.floor((y - EDGE) / this.p),
      k = b * this.C + a;
    return a >= 0 && a < this.C && b >= 0 && k < this.n ? k : -1;
  }
  down(x, y) {
    const k = this.near(x, y);
    if (k < 0) return false;
    this.choose(k);
    return true;
  }
  move() {}
  choose(k) {
    this.touched = true;
    this.pick = k;
    wake();
  }
  key(e) {
    const d = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -this.C, ArrowDown: this.C }[e.key];
    if (!d) return;
    const k = this.pick + d;
    if (k >= 0 && k < this.n) this.choose(k);
    return true;
  }
  /** Prints every tile as strongly as `ink(k)` says; where nearly nothing is left, a corner keeps the place. */
  sheet(ink, print) {
    const c = this.clear(),
      { p, s, C } = this;
    c.translate(EDGE, EDGE);
    if ((this.hot ?? -1) >= 0 && this.hot !== this.was) this.pick = this.hot;
    this.was = this.hot;
    for (let k = 0; k < this.n; k++) {
      const x = (k % C) * p,
        y = Math.floor(k / C) * p,
        a = clamp(ink(k), 0, 1);
      c.fillStyle = '#fff';
      c.globalAlpha = clamp(a / 0.1, 0, 1);
      c.fillRect(x, y, s, s);
      if (a > 0.004) {
        c.save();
        c.globalAlpha = clamp(a / 0.1, 0, 1);
        c.beginPath();
        c.rect(x, y, s, s);
        c.clip();
        c.translate(x, y);
        print(c, k, s, s, a);
        c.restore();
      }
      const bare = clamp(1 - a / 0.22, 0, 1);
      if (bare > 0.01) {
        c.globalAlpha = bare;
        c.strokeStyle = CORNER;
        c.lineWidth = 1;
        const l = Math.max(3, s * 0.15);
        c.beginPath();
        c.moveTo(x + 0.5, y + l);
        c.lineTo(x + 0.5, y + 0.5);
        c.lineTo(x + l, y + 0.5);
        c.stroke();
      }
    }
    c.globalAlpha = 1;
    c.strokeStyle = INK;
    c.lineWidth = 1.5;
    const x = (this.pick % C) * p,
      y = Math.floor(this.pick / C) * p;
    c.strokeRect(x - 1.75, y - 1.75, s + 3.5, s + 3.5);
    c.strokeStyle = '#fff';
    c.strokeRect(x - 0.25, y - 0.25, s + 0.5, s + 0.5);
  }
}
const fit = (e, w, h, d) => {
  if (e.width !== Math.round(w * d) || e.height !== Math.round(h * d)) {
    e.width = Math.round(w * d);
    e.height = Math.round(h * d);
  }
  e.style.width = w + 'px';
  e.style.height = h + 'px';
};
/** The large print: the hand's part is answered by the sheet it belongs to. */
class Large extends Pic {
  constructor(sheet, i, label) {
    super(i);
    this.of = sheet;
    this.canvas(label);
    this.el.classList.add('large');
  }
  size(w, h, d) {
    Object.assign(this, { w, h, d });
    fit(this.el, w, h, d);
  }
  near(x, y) {
    return this.of.find(x, y);
  }
  down(x, y) {
    this.of.touched = true;
    return this.of.take(x, y);
  }
  move(x, y) {
    this.of.drag?.(x, y);
  }
  up() {
    this.of.held = null;
  }
  key(e) {
    if (!this.of.turn(e)) return;
    this.of.touched = true;
    return true;
  }
}
/* ---------- 1. a belief is many opinions at once; Algorithm 1 of the paper moves them ---------- */
const RHO = 0.002,
  END = 4000,
  BOX = [2.8, 7.1, 0.85, 2.65];
class Flowers extends Sheet {
  constructor(i) {
    super(
      i,
      160,
      '160 classifiers drawn from the current belief, each as strong as the chance it gives the marked flower to be virginica. Arrow keys go from one to the next.',
      'One of the classifiers, large. Left and right arrow keys mark another flower.',
    );
    this.shape = 1.55;
    this.pick = 10;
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
    this.dots = [...m.values()].sort((a, b) => a.x - b.x || a.y - b.y);
    this.flower = this.dots.findIndex((d) => d.x === 5.6 && d.y === 1.4);
    this.z = normals(this.n);
    this.X = x.map((r) => [...this.norm(r[0], r[1]), 1]);
    this.opt = new Belief(this.X, D.iris.y, 1, [2.2, 2.37, 0.16], 0.5);
    for (let k = 0; k < 400; k++) this.opt.step(0.1);
    this.opt.expect(true);
    this.button.textContent = 'Start again';
    this.act();
  }
  norm(x, y) {
    return [(x - this.mu[0]) / this.sd[0], (y - this.mu[1]) / this.sd[1]];
  }
  /** Before any flower is seen the belief is the prior: every direction is as likely as any other. */
  act() {
    this.b = new Belief(this.X, D.iris.y, 1, [0, 0, 0], 1);
    this.wait = 700;
    if (still.matches) while (this.b.t < END) this.b.step(RHO);
    this.measure();
  }
  measure() {
    const { m, C } = this.b.expect(true);
    this.gap = Math.max(this.b.L - this.opt.L, 0);
    this.w3 = this.z.map((z) => [m[0] + C[0] * z[0], m[1] + C[1] * z[0] + C[2] * z[1], m[2] + C[3] * z[0] + C[4] * z[1] + C[5] * z[2]]);
  }
  tick(dt) {
    const run = this.b.t < END;
    this.note.ariaLive = run ? 'off' : 'polite';
    if (!run) return false;
    if ((this.wait -= dt) > 0) return true;
    for (let k = Math.ceil((clamp(this.b.t / 60, 0.5, 14) * dt) / 16); k--; ) this.b.step(RHO);
    this.measure();
    return true;
  }
  says(k, d = this.dots[this.flower]) {
    return chance(this.w3[k], this.norm(d.x, d.y));
  }
  /** The flowers of a print of this size and strength, drawn once; strengths in steps of a thirtieth. */
  flowers(w, h, f, a) {
    a = Math.round(a * 30) / 30;
    const key = [w, h, this.d, a].join();
    let e = (this.made ??= new Map()).get(key);
    if (e) return e;
    if (this.made.size > 90) this.made.clear();
    e = document.createElement('canvas');
    e.width = Math.round(w * this.d);
    e.height = Math.round(h * this.d);
    const c = e.getContext('2d'),
      [x0, x1, y0, y1] = BOX;
    c.scale(e.width / w, e.height / h);
    for (const d of this.dots) {
      c.beginPath();
      c.arc(((d.x - x0) / (x1 - x0)) * w, ((y1 - d.y) / (y1 - y0)) * h, f * Math.sqrt(d.n), 0, TAU);
      c.fillStyle = d.kind ? inkAt(a) : redAt(a);
      c.fill();
    }
    this.made.set(key, e);
    return e;
  }
  /** One classifier: white where it says versicolor, blue where it says virginica, as strong as its chance; its line at one half. */
  print(c, k, w, h, a, large) {
    const [p, b, o] = this.w3[k],
      [x0, x1, y0, y1] = BOX,
      X = (v) => ((v - x0) / (x1 - x0)) * w,
      Y = (v) => ((y1 - v) / (y1 - y0)) * h,
      // the score as a plane over the pixels: g . pixel + r
      gx = ((p / this.sd[0]) * (x1 - x0)) / w,
      gy = ((-b / this.sd[1]) * (y1 - y0)) / h,
      r = o + (p * (x0 - this.mu[0])) / this.sd[0] + (b * (y1 - this.mu[1])) / this.sd[1],
      q = gx * gx + gy * gy || 1e-9,
      T = 5,
      px = (v) => [((v - r) * gx) / q, ((v - r) * gy) / q],
      g = c.createLinearGradient(...px(-T), ...px(T));
    for (let j = 0; j <= 10; j++) {
      const v = 1 / (1 + Math.exp(T - j * 0.1 * 2 * T));
      g.addColorStop(
        j / 10,
        `rgb(${[
          [238, 63],
          [241, 91],
          [252, 192],
        ].map(([p, q]) => Math.round(mix(255, mix(p, q, v), a)))})`,
      );
    }
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);
    const [lx, ly] = px(0),
      n = Math.sqrt(q),
      far = 2 * (w + h);
    c.strokeStyle = inkAt(a);
    c.lineWidth = large ? 2 : 1.2;
    c.beginPath();
    c.moveTo(lx - (gy / n) * far, ly + (gx / n) * far);
    c.lineTo(lx + (gy / n) * far, ly - (gx / n) * far);
    c.stroke();
    c.drawImage(this.flowers(w, h, large ? 4.2 : w * 0.026, a), 0, 0, w, h);
    const d = this.dots[this.flower];
    c.beginPath();
    c.arc(X(d.x), Y(d.y), large ? 9 : w * 0.085, 0, TAU);
    c.fillStyle = '#fff';
    c.fill();
    c.beginPath();
    c.arc(X(d.x), Y(d.y), large ? 5.5 : w * 0.048, 0, TAU);
    c.fillStyle = d.kind ? inkAt(a) : redAt(a);
    c.fill();
  }
  find(x, y) {
    const [x0, x1, y0, y1] = BOX;
    let b = -1,
      m = phone ? 26 : 22;
    this.dots.forEach((d, k) => {
      const e = Math.hypot(((d.x - x0) / (x1 - x0)) * this.big.w - x, ((y1 - d.y) / (y1 - y0)) * this.big.h - y);
      if (e < m) {
        m = e;
        b = k;
      }
    });
    return b;
  }
  take(x, y) {
    const k = this.find(x, y);
    if (k >= 0) this.flower = k;
    return k >= 0;
  }
  turn(e) {
    const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (d) this.flower = (this.flower + d + this.dots.length) % this.dots.length;
    return d;
  }
  draw() {
    const p = Array.from({ length: this.n }, (_, k) => this.says(k));
    this.sheet(
      (k) => p[k],
      (c, k, w, h, a) => this.print(c, k, w, h, a),
    );
    const c = this.big.clear(),
      { w, h } = this.big,
      d = this.dots[this.flower];
    this.print(c, this.pick, w, h, 1, true);
    c.globalAlpha = 1;
    at(c, phone ? 17 : 19, 'Fraunces');
    for (const [n, x, y, col, a] of [
      ['versicolor', 3.02, 1.62, RED, 'left'],
      ['virginica', 7, 1.32, INK, 'right'],
    ]) {
      c.textAlign = a;
      c.fillStyle = this.says(this.pick, { x: a === 'left' ? x + 0.5 : x - 0.4, y }) > 0.5 ? '#fff' : col;
      c.fillText(n, ((x - BOX[0]) / (BOX[1] - BOX[0])) * w, ((BOX[3] - y) / (BOX[3] - BOX[2])) * h);
    }
    const yes = p.filter((v) => v > 0.5).length,
      q = p[this.pick],
      g = this.gap;
    say(
      0,
      `<b>160</b> opinions, <b>${yes}</b> say virginica<small>loss ${g >= 10 ? g.toFixed(0) : g >= 0.001 ? g.toPrecision(2) : 'under 0.001'} above the best belief</small>`,
    );
    set(
      this.note,
      `<b>${q > 0.5 ? 'Virginica' : 'Versicolor'}, ${percent(Math.max(q, 1 - q))} sure</b>says this one. The flower, petal ${d.x.toFixed(1)} by ${d.y.toFixed(1)} cm, is ${d.kind ? 'virginica' : 'versicolor'}. Pick another flower.`,
    );
  }
}
const percent = (v) => (v > 0.995 ? 'over 99%' : Math.round(100 * v) + '%');
/* ---------- 2. pieces of Boston with their streets, as a sheet and on the map of the paper's Figure 1 ---------- */
const hexagon = (c, x, y, r) => {
  const w = r * 0.8660254,
    h = r * SQUASH;
  c.moveTo(x, y - h);
  c.lineTo(x + w, y - h / 2);
  c.lineTo(x + w, y + h / 2);
  c.lineTo(x, y + h);
  c.lineTo(x - w, y + h / 2);
  c.lineTo(x - w, y - h / 2);
  c.closePath();
};
/** From the square (u = 0) of side s to the hexagon in it (u = 1). */
const between = (c, x, y, s, u) => {
  const h = s / 2,
    r = s / SIDE,
    w = r * 0.8660254,
    v = r * SQUASH;
  c.beginPath();
  for (const [a, b, p, q] of [
    [0, -h, 0, -v],
    [h, -h, w, -v / 2],
    [h, h, w, v / 2],
    [0, h, 0, v],
    [-h, h, -w, v / 2],
    [-h, -h, -w, -v / 2],
  ])
    c.lineTo(x + mix(a, p, u), y + mix(b, q, u));
  c.closePath();
};
const PITCH = 14.32,
  SQUASH = 0.953,
  PALE = 0.36, // below this strength white streets could not be read
  SIDE = 2.004, // the square around a hexagon, by its radius of 209.6 metres
  KEPT = 450 / 420, // the streets reach a little beyond the square
  WIDTH = [0, 5, 9, 12, 14.5, 18], // drawn widths of the kinds of streets, in metres
  PLACES = [
    ['Brighton', 96, 82, 0],
    ['Charlestown', 296, 24, 1],
    ['East Boston', 463, 138, 0],
    ['South Boston', 462, 178, 0],
    ['Hyde Park', 138, 668, 1],
    ['West Roxbury', 62, 592, 1],
  ];
class City extends Pic {
  constructor(i) {
    super(i);
    const { x, y, k, p } = D.boston;
    this.cells = x.map((a, j) => ({ j, mx: a, my: y[j], kind: k[j], p: p[j], n: -1 }));
    this.tiles = drawn(x.length, 160, 7)
      .map((j) => this.cells[j])
      .sort((a, b) => b.p - a.p || a.kind - b.kind || a.my - b.my);
    this.tiles.forEach((c, n) => (c.n = n));
    // first the piece of the top row with the most streets
    this.pick = this.tiles.slice(0, 16).reduce((a, b) => (D.streets[b.j].length > D.streets[a.j].length ? b : a));
    this.u = this.goal = 0;
    this.grip = 'pointer';
    this.canvas(
      '160 pieces of Boston with their streets, printed as strongly as the chance that a delivery stop takes longer than two and a half minutes. Arrow keys go from one to the next.',
    );
    const side = (n, s, t) => `<figure class="k${n}"><figcaption><b>${s} s</b>median stop,<br>${t} streets</figcaption></figure>`;
    this.slot.insertAdjacentHTML(
      'beforeend',
      `<div class="kinds">${side(0, 147, 'urban')}${side(1, 95, 'residential')}</div><div class="beside" aria-live="polite"></div><button type="button" class="act">Put them on the map</button>`,
    );
    this.note = this.slot.querySelector('.beside');
    this.button = this.slot.querySelector('.act');
    this.button.onclick = () => {
      this.goal = 1 - this.goal;
      this.hot = -1;
      this.touched = true;
      if (still.matches) this.u = this.goal;
      if (!this.goal && this.pick.n < 0) this.pick = this.tiles[0];
      this.button.textContent = this.goal ? 'Back to the sheet' : 'Put them on the map';
      wake();
    };
  }
  size() {
    if (phone) {
      const w = this.slot.clientWidth,
        s = (w + 2) / 10;
      this.slot.style.height = Math.round(16 * s + 12 + 190 + 48) + 'px';
    } else this.slot.style.height = '';
    super.size();
  }
  clear() {
    const c = super.clear();
    c.translate(EDGE, EDGE);
    return c;
  }
  lay() {
    // the canvas is a little larger than its place, for the frame of the chosen piece
    fit(this.el, this.w + 2 * EDGE, this.h + 2 * EDGE, this.d);
    const g = phone ? 2 : 3,
      // in a low window more columns, so that the large print keeps its room
      C = phone ? 10 : ((this.w + g) / 16) * 10 <= this.h - 186 ? 16 : 20;
    this.C = C;
    this.q = (this.w + g) / C;
    this.s = this.q - g;
    const foot = (160 / C) * this.q - g + (phone ? 14 : 24),
      B = (this.B = phone ? 190 : Math.min(this.h - foot - 1, 180));
    this.big = [0, foot, B];
    for (const c of this.tiles) {
      c.ax = ((c.n % C) + 0.5) * this.q - g / 2;
      c.ay = (Math.floor(c.n / C) + 0.5) * this.q - g / 2;
    }
    // the map fills the height at the right; the large print keeps its place
    const top = phone ? 64 : 6,
      H = (phone ? foot - 14 : this.h - 4) - top,
      W = phone ? this.w - 2 : Math.min(this.w - 180, H * 0.76),
      m = Math.min(W / 522, H / 692),
      ox = this.w - (phone ? (this.w - 506 * m) / 2 + 506 * m : 514 * m),
      oy = top + 8.5 * m;
    this.R = (PITCH * m) / 1.7320508;
    for (const c of this.cells) {
      c.bx = ox + c.mx * m;
      c.by = oy + c.my * m;
    }
    this.name = PLACES.map(([n, x, y, a]) => [n, ox + x * m, oy + y * m, a]);
    this.slot.style.setProperty('--foot', foot + 'px');
    this.slot.style.setProperty('--beside', B + (phone ? 16 : 26) + 'px');
    // drawn once: every tile, and the map with and without the pieces of the sheet
    for (const c of this.tiles) c.small = this.sheetOf(this.s, this.s, (x) => this.print(x, c, 0, 0, this.s, c.p));
    [this.rest, this.whole] = [(c) => c.n < 0, () => true].map((want) =>
      this.sheetOf(this.w, this.h, (x) => {
        for (const c of this.cells) if (want(c)) this.piece(x, c);
      }),
    );
  }
  sheetOf(w, h, f) {
    const e = document.createElement('canvas');
    e.width = Math.round(w * this.d);
    e.height = Math.round(h * this.d);
    const c = e.getContext('2d');
    c.scale(e.width / w, e.height / h);
    f(c);
    return e;
  }
  /** The streets of a piece as one path for each kind, in the units of the file. */
  paths(o) {
    return (o.paths ??= D.streets[o.j].reduce((l, { kind, at }) => {
      const p = (l[kind] ??= new Path2D());
      for (let i = 0; i < at.length; i += 2) p[i ? 'lineTo' : 'moveTo'](at[i], at[i + 1]);
      return l;
    }, []));
  }
  /** A square of side s with the ground at strength a: white streets on strong ink, on pale ink streets of the same colour. */
  print(c, o, x, y, s, a, wide = 1) {
    const tint = o.kind ? blueAt : redAt,
      dark = a >= PALE,
      k = (s * KEPT) / 255;
    c.save();
    c.beginPath();
    c.rect(x, y, s, s);
    c.clip();
    c.fillStyle = tint(a);
    c.fillRect(x, y, s, s);
    c.translate(x - (s * (KEPT - 1)) / 2, y - (s * (KEPT - 1)) / 2);
    c.scale(k, k);
    c.lineCap = c.lineJoin = 'round';
    this.paths(o).forEach((p, n) => {
      // no street thinner than a hair
      c.lineWidth = Math.max((WIDTH[n] * wide * 255) / 450, [0, 0.55, 0.95, 1.2, 1.4, 1.7][n] / k);
      c.strokeStyle = dark ? (n === 1 ? tint(a * 0.45) : '#fff') : tint(a + (n === 1 ? 0.12 : 0.28));
      c.stroke(p);
    });
    c.restore();
  }
  /** A piece in its place on the map: only its hexagon, only its real streets. */
  piece(c, o) {
    const { R } = this,
      tint = o.kind ? blueAt : redAt,
      s = R * SIDE,
      k = (s * KEPT) / 255,
      dark = o.p >= PALE;
    c.save();
    c.beginPath();
    hexagon(c, o.bx, o.by, R * 1.01);
    c.fillStyle = tint(Math.max(o.p, 0.05));
    c.fill();
    c.clip();
    c.translate(o.bx - (s * KEPT) / 2, o.by - (s * KEPT) / 2);
    c.scale(k, k);
    this.paths(o).forEach((p, n) => {
      if (n < 2) return;
      c.lineWidth = [0, 0, 0.5, 0.75, 0.95, 1.25][n] / k;
      c.strokeStyle = dark ? '#fff' : tint(o.p + 0.28);
      c.stroke(p);
    });
    c.restore();
  }
  tick(dt) {
    if (this.u !== this.goal) this.u = still.matches ? this.goal : clamp(this.u + (Math.sign(this.goal - this.u) * dt) / 1700, 0, 1);
    return this.u !== this.goal;
  }
  near(x, y) {
    if (this.u !== this.goal) return -1;
    x -= EDGE;
    y -= EDGE;
    if (!this.goal) {
      const a = Math.floor(x / this.q),
        n = Math.floor(y / this.q) * this.C + a;
      return x >= 0 && a < this.C && y >= 0 && n < 160 ? this.tiles[n].j : -1;
    }
    let b = -1,
      m = this.R * 1.1;
    for (const c of this.cells) {
      const e = Math.hypot(c.bx - x, c.by - y);
      if (e < m) [m, b] = [e, c.j];
    }
    return b;
  }
  down(x, y) {
    const j = this.near(x, y);
    if (j >= 0) this.pick = this.cells[j];
    return j >= 0;
  }
  move() {}
  key(e) {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!d) return;
    if (!this.goal) {
      this.pick = this.tiles[this.pick.n + d[0] + d[1] * this.C] ?? this.pick;
      return true;
    }
    let b = this.pick,
      m = 1e9;
    for (const c of this.cells) {
      const x = c.bx - this.pick.bx,
        y = c.by - this.pick.by,
        f = x * d[0] + y * d[1],
        s = Math.abs(x * d[1]) + Math.abs(y * d[0]);
      if (f > 1 && f >= s * 0.55 && f + 2 * s < m) [m, b] = [f + 2 * s, c];
    }
    this.pick = b;
    return true;
  }
  draw() {
    const c = this.clear(),
      { u, s, R } = this;
    if ((this.hot ?? -1) >= 0 && this.hot !== this.was) this.pick = this.cells[this.hot];
    this.was = this.hot;
    if (u === 1) c.drawImage(this.whole, 0, 0, this.w, this.h);
    else {
      c.globalAlpha = clamp(u * 2.2 - 1.2, 0, 1);
      if (c.globalAlpha) c.drawImage(this.rest, 0, 0, this.w, this.h);
      c.globalAlpha = 1;
      for (const o of this.tiles) {
        if (!u) {
          c.drawImage(o.small, o.ax - s / 2, o.ay - s / 2, s, s);
          continue;
        }
        const e = ease(clamp(u * 1.4 - (0.4 * o.n) / 160, 0, 1)),
          x = mix(o.ax, o.bx, e),
          y = mix(o.ay, o.by, e),
          z = mix(s, R * SIDE, e);
        c.save();
        between(c, x, y, z, clamp(e * 3, 0, 1));
        c.clip();
        c.drawImage(o.small, x - z / 2, y - z / 2, z, z);
        c.restore();
      }
    }
    const a = clamp(u * 4 - 3, 0, 1),
      fs = phone ? 12.5 : 15;
    if (a) {
      c.globalAlpha = a;
      at(c, fs);
      c.fillStyle = INK2;
      c.textAlign = 'left';
      for (const [n, x, y, l] of this.name) {
        const w = c.measureText(n).width,
          e = x - (w * (l + 1)) / 2,
          f = clamp(e, 0, this.w - w);
        if (Math.abs(e - f) < 20) c.fillText(n, f, y);
      }
      c.globalAlpha = 1;
    }
    this.slot.style.setProperty('--on', a);
    this.slot.style.setProperty('--still', clamp(Math.abs(2 * u - 1) * 5 - 4, 0, 1));
    this.slot.classList.toggle('map', u > 0.5);
    // the chosen piece: marked in its place, and large
    const o = this.pick,
      [bx, by, B] = this.big;
    if (u === this.goal)
      for (const [col, w] of [
        ['#fff', 4.5],
        [INK, 1.5],
      ]) {
        c.strokeStyle = col;
        c.lineWidth = w;
        c.beginPath();
        if (u) hexagon(c, o.bx, o.by, R + 1.5);
        else c.rect(o.ax - s / 2 - 1, o.ay - s / 2 - 1, s + 2, s + 2);
        c.stroke();
      }
    this.print(c, o, bx, by, B, o.p, 0.9);
    // what lies outside the hexagon does not count
    c.beginPath();
    c.rect(bx, by, B, B);
    hexagon(c, bx + B / 2, by + B / 2, B / SIDE);
    c.fillStyle = 'rgba(255,255,255,.6)';
    c.fill('evenodd');
    const l = this.goal ? this.cells : this.tiles;
    say(1, `<b>${l.length}</b> pieces of Boston, <b>${l.filter((c) => c.p > 0.5).length}</b> where most stops are long`);
    set(this.note, `<b>${o.p.toFixed(2)} chance</b>of a long stop here, where the streets are ${o.kind ? 'residential' : 'urban'}.${u > 0.5 ? '' : ' The hexagon is the piece, about 360 metres wide.'}`);
  }
}
/* ---------- 3 and 4. a network whose links carry angles ---------- */
const deg = (a) => (((Math.round(a * 1e6) / 1e6) % 360) + 360) % 360,
  ease = (u) => u * u * (3 - 2 * u);
class Net extends Sheet {
  constructor(i, n, g, sheet) {
    super(i, n, sheet, 'The network of this print, large. Left and right arrow keys choose a link, up and down turn its angle.');
    this.shape = 1.85;
    this.at = g.at;
    this.links = g.links.map(([s, t, a, k]) => ({ s, t, a, k }));
    this.start = this.links.map((l) => l.a);
    this.link = -1;
    this.changed();
  }
  list() {
    return this.links.map((l) => [l.s, l.t, l.a]);
  }
  /** Turns the links to these angles, each the shorter way. */
  go(goal) {
    this.way = this.links.map((l, k) => [l.a, deg(goal[k] - l.a + 180) - 180]);
    this.u = still.matches ? 1 : 0;
    if (still.matches) this.tick(0);
  }
  tick(dt) {
    if (!this.way) return false;
    this.u = Math.min(1, this.u + dt / 1500);
    const e = ease(this.u);
    this.links.forEach((l, k) => (l.a = deg(this.way[k][0] + e * this.way[k][1])));
    if (this.u === 1) {
      this.links.forEach((l) => (l.a = deg(Math.round(l.a))));
      this.way = null;
    }
    this.changed();
    return !!this.way;
  }
  place(w, h, a, b) {
    return this.at.map(([x, y]) => [a + x * (w - 2 * a), b + y * (h - 2 * b)]);
  }
  /** Where the dials of the large print are. */
  dial(l) {
    const a = this.P[l.s],
      b = this.P[l.t];
    return [mix(a[0], b[0], l.k), mix(a[1], b[1], l.k)];
  }
  find(x, y) {
    let b = -1,
      m = phone ? 26 : 24;
    this.links.forEach((l, k) => {
      const [p, q] = this.dial(l),
        e = Math.hypot(p - x, q - y);
      if (e < m) {
        m = e;
        b = k;
      }
    });
    return b;
  }
  take(x, y) {
    const k = this.find(x, y);
    if (k < 0) return false;
    this.link = k;
    this.way = null;
    const l = this.links[k],
      [p, q] = this.dial(l);
    this.held = { l, raw: l.a, dir: Math.atan2(q - y, x - p), x, y, far: 0 };
    return true;
  }
  drag(x, y) {
    const h = this.held,
      [p, q] = this.dial(h.l);
    h.far = Math.max(h.far, Math.hypot(x - h.x, y - h.y));
    if (h.far < 4 || Math.hypot(x - p, y - q) < 7) return;
    const n = Math.atan2(q - y, x - p),
      e = deg(((n - h.dir) * 180) / Math.PI + 180) - 180;
    h.dir = n;
    h.raw += e;
    h.l.a = deg(Math.round(h.raw / 5) * 5);
    this.changed();
  }
  turn(e) {
    const n = this.links.length,
      s = { ArrowRight: 1, ArrowLeft: -1 }[e.key],
      t = { ArrowUp: 5, ArrowDown: -5 }[e.key];
    if (s) this.link = (Math.max(this.link, s > 0 ? -1 : 0) + s + n) % n;
    if (t) {
      const l = this.links[Math.max(this.link, 0)];
      this.link = Math.max(this.link, 0);
      this.way = null;
      l.a = deg(Math.round(l.a / 5) * 5 + t);
      this.changed();
    }
    return s || t;
  }
  /** Prints the ground at strength a and says in which colours the network can be read on it: white on strong ink, red on pale. */
  ground(c, w, h, fits, a) {
    const pale = !fits && a < 0.56;
    c.fillStyle = fits ? INK : redAt(a);
    c.fillRect(0, 0, w, h);
    this.line = pale ? RED : '#fff';
    this.pale = fits ? '#5a6cb4' : pale ? redAt(a + 0.22) : redAt(a - 0.44);
    this.fill = fits ? '#2f3b70' : pale ? redAt(a * 0.45) : redAt(a - 0.2);
  }
  /** The network on its print. strong(l): the link belongs to what is shown; gone(v): the point is taken out. */
  network(c, P, w, strong, gone, large) {
    c.lineCap = 'round';
    const seg = (f, a, l) => {
      c.beginPath();
      for (const q of this.links)
        if (f(q)) {
          c.moveTo(...P[q.s]);
          c.lineTo(...P[q.t]);
        }
      c.strokeStyle = a;
      c.lineWidth = l;
      c.stroke();
    };
    seg((l) => !strong(l), this.pale, large ? 1.2 : 0.8);
    seg(strong, this.line, large ? 3 : Math.max(1.4, w * 0.036));
    if (large) this.dials(c, P, strong, gone);
    for (const [v, p] of P.entries()) {
      const r = large ? 6 : Math.max(1.4, w * 0.042),
        g = gone(v);
      c.beginPath();
      c.arc(p[0], p[1], g ? r * 0.75 : r, 0, TAU);
      c.fillStyle = g ? this.pale : this.line;
      c.fill();
    }
  }
  dials(c, P, strong) {
    this.P = P;
    const R = phone ? 14 : 16,
      hot = this.big.hot ?? -1;
    for (const [k, l] of this.links.entries()) {
      const s = strong(l),
        r = s ? R : R * 0.66,
        [x, y] = this.dial(l),
        [a, b] = [P[l.s], P[l.t]],
        L = Math.hypot(b[0] - a[0], b[1] - a[1]),
        ux = (b[0] - a[0]) / L,
        uy = (b[1] - a[1]) / L,
        h = (-l.a * Math.PI) / 180;
      // the arrow: along it the angle counts plus, against it minus
      c.fillStyle = s ? '#fff' : this.pale;
      const e = r + (s ? 13 : 10),
        z = s ? 6.5 : 5;
      c.beginPath();
      c.moveTo(x + ux * e, y + uy * e);
      c.lineTo(x + ux * (e - z * 1.5) - uy * z * 0.65, y + uy * (e - z * 1.5) + ux * z * 0.65);
      c.lineTo(x + ux * (e - z * 1.5) + uy * z * 0.65, y + uy * (e - z * 1.5) - ux * z * 0.65);
      c.fill();
      c.beginPath();
      c.arc(x, y, r, 0, TAU);
      c.fill();
      if (k === hot || k === this.link) {
        c.beginPath();
        c.arc(x, y, r + 3, 0, TAU);
        c.strokeStyle = '#fff';
        c.lineWidth = 1.5;
        c.stroke();
      }
      c.beginPath();
      c.arc(x + (r - 3) * Math.cos(h), y + (r - 3) * Math.sin(h), s ? 2.6 : 2, 0, TAU);
      c.fillStyle = s ? BLUE : '#fff';
      c.fill();
      if (s) {
        at(c, phone ? 10.5 : 11.5);
        c.textAlign = 'center';
        c.fillStyle = INK;
        c.fillText(Math.round(l.a) % 360, x, y + 4);
      }
    }
  }
}
/* 3. Every simple cycle of a network of eight points. All angles fit together except those of three links. */
class Cycles extends Net {
  constructor(i) {
    const links = [
        [1, 3, 145, 0.55],
        [2, 7, 305, 0.45],
        [0, 4, 90, 0.5],
        [4, 6, 120, 0.5],
        [4, 5, 160, 0.5],
        [1, 5, 15, 0.65],
        [2, 4, 165, 0.6],
        [1, 7, 355, 0.35],
        [3, 7, 290, 0.65],
        [2, 3, 95, 0.4],
        [0, 2, 250, 0.6],
        [4, 7, 140, 0.55],
        [0, 6, 175, 0.5],
        [6, 7, 200, 0.45],
        [0, 3, 345, 0.55],
        [5, 6, 320, 0.4],
      ],
      at = [
        [0.87, 1],
        [0, 0.608],
        [0.462, 0.752],
        [0.128, 0.944],
        [0.768, 0.499],
        [0.07, 0],
        [1, 0.107],
        [0.318, 0.413],
      ],
      list = cyclesOf(8, links);
    super(
      i,
      list.length,
      { at, links },
      `All ${list.length} cycles of a network, dark where the angles add up to full turns. Arrow keys go from one to the next.`,
    );
    this.cycles = list;
    this.uses = list.map(
      (c) => new Set(c.map((v, k) => links.findIndex(([s, t]) => [s, t].includes(v) && [s, t].includes(c[(k + 1) % c.length])))),
    );
    this.changed();
    this.pick = list.findIndex((c, k) => c.length === 5 && this.wrong[k] === 145);
  }
  changed() {
    if (!this.cycles) return;
    const l = this.list();
    this.sum = this.cycles.map((c) => turnOf(c, l));
    this.wrong = this.sum.map(off);
    this.bad = this.wrong.filter(Boolean).length;
    this.least = spectrum(8, l, true)[0];
    if (!this.way) this.button.textContent = this.bad ? 'Make them fit' : 'Turn them back';
  }
  act() {
    this.go(this.bad ? fitting(8, this.list()) : this.start);
  }
  print(c, k, w, h, a, large) {
    const cyc = this.cycles[k],
      t = !large && w > 33;
    this.ground(c, w, h, !this.wrong[k], a);
    const P = large ? this.place(w, h, 30, 26) : this.place(w, h - (t ? 11 : 0), w * 0.12, h * 0.13);
    c.beginPath();
    cyc.forEach((v) => c.lineTo(...P[v]));
    c.closePath();
    c.fillStyle = this.fill;
    c.fill();
    this.network(
      c,
      P,
      w,
      (l) => this.uses[k].has(this.links.indexOf(l)),
      () => false,
      large,
    );
    if (t) {
      at(c, 11);
      c.textAlign = 'left';
      c.fillStyle = this.line;
      c.fillText(turned(this.sum[k]), w * 0.08, h - 4);
    }
  }
  draw() {
    this.sheet(
      (k) => (this.wrong[k] ? this.wrong[k] / 180 : 1),
      (c, k, w, h, a) => this.print(c, k, w, h, a),
    );
    this.print(this.big.clear(), this.pick, this.big.w, this.big.h, 1, true);
    const o = this.wrong[this.pick];
    say(
      2,
      `<b>${this.n}</b> cycles, ${this.bad ? `<b>${this.bad}</b> ${this.bad === 1 ? 'does' : 'do'} not fit` : 'all fit'}<small>smallest eigenvalue ${num(this.least)}</small>`,
    );
    set(
      this.note,
      `<b>${turned(this.sum[this.pick])} around</b>${o ? `This cycle is ${Math.round(o)}° away from full turns.` : Math.round(this.sum[this.pick]) ? 'Full turns: this cycle fits.' : 'The angles cancel: this cycle fits.'}`,
    );
  }
}
// walked the other way round, a cycle has the opposite sum
const turned = (v) => `${Math.abs(Math.round(v))}°`,
  num = (v) => (v < 5e-10 ? '0' : v < 0.0005 ? 'under 0.001' : v.toFixed(3));
/* 4. A network of seven points, and all 128 ways to take points out. */
class Without extends Net {
  constructor(i) {
    super(
      i,
      128,
      {
        at: [
          [0.752, 0.375],
          [0.188, 0.294],
          [0, 0],
          [0.591, 0.755],
          [0.099, 1],
          [1, 0.945],
          [0.866, 0.049],
        ],
        links: [
          [0, 6, 90, 0.35],
          [1, 2, 340, 0.35],
          [0, 3, 270, 0.4],
          [1, 4, 125, 0.5],
          [0, 5, 335, 0.55],
          [3, 5, 245, 0.35],
          [1, 3, 225, 0.35],
          [5, 6, 300, 0.6],
          [3, 4, 140, 0.3],
          [2, 4, 315, 0.45],
          [0, 1, 140, 0.55],
          [1, 6, 200, 0.55],
          [2, 6, 5, 0.5],
          [4, 5, 265, 0.55],
          [4, 6, 260, 0.3],
          [0, 2, 275, 0.65],
        ],
      },
      'All 128 ways to take points out of a network of seven, fewest first: dark where the rest fits. Arrow keys go from one to the next.',
    );
    this.next = 2;
  }
  changed() {
    const r = thinned(7, this.list());
    Object.assign(this, r);
    this.fit = r.ways.filter((w) => w.fits).length;
    this.worst = Math.max(...r.ways.map((w) => (w.out < r.must ? 0 : w.least)));
    this.free = r.ways.filter((w) => w.out < r.must).length;
    if (this.pick === 0) this.pick = r.ways.findIndex((w) => w.fits);
    if (!this.way) this.button.textContent = this.links.every((l, k) => l.a === this.start[k]) ? 'Turn one' : 'Turn it back';
  }
  act() {
    const from = this.start;
    if (this.links.some((l, k) => l.a !== from[k])) return this.go(from);
    this.link = this.next;
    this.next = (this.next + 5) % this.links.length;
    this.go(from.map((a, k) => (k === this.link ? deg(a + 180) : a)));
  }
  print(c, k, w, h, a, large) {
    const { gone, fits } = this.ways[k],
      out = (v) => (gone >> v) & 1;
    this.ground(c, w, h, fits, a);
    const P = large ? this.place(w, h, 30, 26) : this.place(w, h, w * 0.14, h * 0.18);
    this.network(c, P, w, (l) => !out(l.s) && !out(l.t), out, large);
  }
  draw() {
    this.sheet(
      (k) => {
        const w = this.ways[k];
        return w.out < this.must ? 0 : w.fits ? 1 : w.least / this.worst;
      },
      (c, k, w, h, a) => this.print(c, k, w, h, a),
    );
    this.print(this.big.clear(), this.pick, this.big.w, this.big.h, 1, true);
    const w = this.ways[this.pick],
      m = this.must;
    say(
      3,
      `<b>128</b> ways, <b>${this.free}</b> ruled out by one number, <b>${this.fit}</b> fit<small>smallest eigenvalue ${this.least.toFixed(2)}</small>`,
    );
    set(
      this.note,
      `<b>${w.out ? `${w.out} out, ` : 'None out, '}${w.fits ? 'the rest fits' : 'the rest does not'}</b>${
        m
          ? `No trying needed below ${m}: the eigenvalue is ${this.least.toFixed(2)}, so at least ${m} must go.`
          : 'The eigenvalue is 0: nothing has to go.'
      }`,
    );
  }
}
/* ---------- 5. eleven topics on two sheets, each printed as strongly as that side uses it ---------- */
class Words extends Pic {
  constructor(i) {
    super(i);
    this.slot.innerHTML = `<div class="sides">${['answer', 'post']
      .map((w, j) => `<figure class="side${j}"><figcaption>People who ${w} hate</figcaption><svg role="list" aria-label="Topics of people who ${w} hate"></svg></figure>`)
      .join('')}</div>`;
    this.slot.addEventListener('pointerleave', () => this.tell(-1));
    this.slot.addEventListener('focusout', () => this.tell(-1));
  }
  /** The same words in the same lines on both sides, all of one size, as large as the longest allows; only the strength differs. */
  lay() {
    const box = this.slot.querySelector('svg').getBoundingClientRect(),
      W = Math.round(box.width),
      H = Math.round(box.height);
    if (!W || !H || this.set === W + 'x' + H) return;
    this.set = W + 'x' + H;
    const m = document.createElement('canvas').getContext('2d'),
      line = H / D.words.length;
    m.font = '100px Wall';
    const size = Math.min((99 * W) / Math.max(...D.words.map(([t]) => m.measureText(t).width)), line / 1.02);
    this.slot.querySelectorAll('svg').forEach((svg, j) => {
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      svg.innerHTML = D.words
        .map(
          ([t, ...n], k) =>
            `<g role="listitem" data-k="${k}"${j ? '' : ' tabindex="0"'}><rect y="${k * line}" width="${W}" height="${line}" fill="transparent"/><text x="${-0.03 * size}" y="${(k + 0.5) * line + 0.3 * size}" style="font-size:${size}px" fill="${(j ? redAt : blueAt)(n[j] / Math.max(...n))}">${t}</text></g>`,
        )
        .join('');
    });
    this.items = [...this.slot.querySelectorAll('g')];
    for (const e of this.items)
      for (const n of ['pointerenter', 'pointerdown', 'focus'])
        e.addEventListener(n, () => {
          this.touched = true;
          this.tell(+e.dataset.k);
        });
  }
  tell(k) {
    this.items?.forEach((e) => e.classList.toggle('is', +e.dataset.k === k));
    const more = D.words.filter(([, a, b]) => a > b).length,
      [n, a, b] = D.words[k] ?? [];
    say(
      4,
      `<b>${D.words.length}</b> topics, <b>${more}</b> used more by those who answer<small>${
        n ? `${n}: ${(Math.max(a, b) / Math.min(a, b)).toFixed(1)} times as often ${a > b ? 'on the left' : 'on the right'}` : '&nbsp;'
      }</small>`,
    );
  }
  draw() {
    if (!this.on) this.tell(-1);
    this.on = true;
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
  let lines;
  [D, lines] = await Promise.all([loadJSON('published.json'), load('streets.bin')]);
  D.streets = streets(lines);
  await document.fonts.ready;
  phone = innerWidth < 700;
  pics.push(new Flowers(0), new City(1), new Cycles(2), new Without(3), new Words(4));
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
