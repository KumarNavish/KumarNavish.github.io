/* The five published papers, each as something everybody knows: windows with rain, pieces of Boston with their streets, clocks after a round trip, cities left out, words. One large example, and below it the same many times. */
import { $, clamp, mix, still, set, load, loadJSON } from './frame.mjs';
import { INK, RED, BLUE, CORNER, inkAt, redAt, blueAt } from './ink.mjs';
import { Belief, normals, chance, spectrum, cyclesOf, thinned, drawn, streets } from './published-maths.mjs';
const INK2 = '#3b4b86',
  TAU = 2 * Math.PI,
  ease = (u) => u * u * (3 - 2 * u);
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
/* ---------- one large example, and the same many times below it ---------- */
const EDGE = 3; // room for the frame of the chosen print
class Sheet extends Pic {
  /** n: how many tiles; sheet, large: what the two canvases are called. */
  constructor(i, n, sheet, large) {
    super(i);
    this.n = n;
    this.pick = 0;
    this.grip = 'pointer';
    this.columns = [8, 10, 16, 20];
    this.flat = [1, 1]; // the height of a tile by its width: at least, at most
    this.big = new Large(this, i, large);
    this.slot.insertAdjacentHTML('beforeend', '<div class="beside"><div class="tells" aria-live="polite"></div></div>');
    this.canvas(sheet);
    this.beside = this.slot.querySelector('.beside');
    this.note = this.slot.querySelector('.tells');
  }
  button(host, f) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'act';
    b.onclick = () => {
      this.touched = true;
      f();
      wake();
    };
    host.append(b);
    return b;
  }
  /** As few columns as leave room for the large example: the tiles fill the width, and no row has a gap. */
  size() {
    const w = this.slot.clientWidth,
      h = this.slot.clientHeight;
    if (!w) return;
    this.w = w;
    const g = (this.g = phone ? 2 : 3),
      gap = phone ? 14 : 18,
      words = this.words(),
      [need, most] = this.room();
    for (const k of this.columns) {
      if (this.n % k || (phone && k > 10)) continue;
      this.C = k;
      this.p = (w + g) / k;
      this.s = this.p - g;
      const rows = this.n / k,
        left = (h - words - gap - need + g) / rows - g;
      this.t = phone ? this.s * this.flat[1] : clamp(left, this.s * this.flat[0], this.s * this.flat[1]);
      if (left >= this.t - 0.01) break;
    }
    this.q = this.t + g;
    this.h = (this.n / this.C) * this.q - g;
    const E = phone ? need : clamp(h - words - gap - this.h, 120, most),
      d = (this.d = Math.min(devicePixelRatio || 1, 2)),
      top = E + words + gap;
    fit(this.el, w + 2 * EDGE, this.h + 2 * EDGE, d);
    this.slot.style.height = phone ? top + this.h + 'px' : '';
    this.slot.style.setProperty('--top', top + 'px');
    this.big.size(this.wide(E), E, d);
    this.slot.style.setProperty('--example', E + 'px');
    this.slot.style.setProperty('--beside', this.big.w + 'px');
    this.slot.style.setProperty('--words', words - 8 + 'px');
    this.lay?.();
  }
  near(x, y) {
    const a = Math.floor((x - EDGE) / this.p),
      b = Math.floor((y - EDGE) / this.q),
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
  /** Prints every tile; where print(…) says false the place stays empty, and a corner keeps it. */
  sheet(print) {
    const c = this.clear(),
      { p, q, s, t, C } = this;
    c.translate(EDGE, EDGE);
    if ((this.hot ?? -1) >= 0 && this.hot !== this.was) this.choose(this.hot);
    this.was = this.hot;
    for (let k = 0; k < this.n; k++) {
      const x = (k % C) * p,
        y = Math.floor(k / C) * q;
      c.save();
      c.beginPath();
      c.rect(x, y, s, t);
      c.clip();
      c.translate(x, y);
      const there = print(c, k, s, t);
      c.restore();
      if (there !== false) continue;
      const l = Math.max(3, t * 0.2);
      c.strokeStyle = CORNER;
      c.lineWidth = 1;
      c.beginPath();
      c.moveTo(x + 0.5, y + l);
      c.lineTo(x + 0.5, y + 0.5);
      c.lineTo(x + l, y + 0.5);
      c.stroke();
    }
    const x = (this.pick % C) * p,
      y = Math.floor(this.pick / C) * q;
    c.strokeStyle = '#fff';
    c.lineWidth = 1.5;
    c.strokeRect(x - 0.25, y - 0.25, s + 0.5, t + 0.5);
    c.strokeStyle = INK;
    c.strokeRect(x - 1.75, y - 1.75, s + 3.5, t + 3.5);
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

/* ---------- 1. what was learned is many forecasts at once; Algorithm 1 of the paper moves them ---------- */
const RHO = 0.002,
  END = 4000,
  DAY = 864e5,
  MONTHS = 'January February March April May June July August September October November December'.split(' '),
  date = (t) => `${t.getUTCDate()} ${MONTHS[t.getUTCMonth()]}`;
class Rain extends Sheet {
  constructor(i) {
    super(
      i,
      160,
      '160 forecasts for the same day, each a window: rain falls where the forecast says rain. Arrow keys go from one to the next.',
      'One of the forecasts as a large window.',
    );
    this.big.el.tabIndex = -1;
    this.z = normals(this.n);
    this.zero = Date.parse(D.weather.from);
    this.first = Math.round((Date.UTC(2015, 0, 1) - this.zero) / DAY);
    // every window has its own roofs and its own drops
    let seed = 9;
    const u = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    this.view = this.z.map(() => ({
      roofs: Array.from({ length: 5 }, () => [u(), u(), u()]),
      drops: Array.from({ length: 120 }, () => [u(), u(), 0.7 + 0.6 * u()]),
      sun: [0.2 + 0.6 * u(), 0.18 + 0.22 * u()],
    }));
    this.beside.insertAdjacentHTML(
      'beforeend',
      '<label class="day">Another day of 2015<input class="range" type="range" min="0" max="364" step="1"></label><p class="acts two"></p>',
    );
    this.range = this.beside.querySelector('input');
    this.range.oninput = () => {
      this.touched = true;
      this.wanted = +this.range.value;
      wake();
    };
    const acts = this.beside.querySelector('.acts');
    this.next = this.button(acts, () => {
      if (this.told) this.day = (this.day + 1) % 365;
      this.told = !this.told;
      if (!this.told) this.learn(true);
    });
    this.again = this.button(acts, () => this.learn(still.matches));
    this.again.textContent = 'Learn again';
    this.clock = 0;
    this.day = 72; // 14 March
    this.learn(true);
    this.pick = this.rain.findIndex((v) => v > 0.6 && v < 0.7);
  }
  /** Two things of a day that anybody knows: did it rain, and how warm was it. */
  facts(t) {
    return [+D.weather.wet[t] ? 1 : -1, (D.weather.warm[t] - 16) / 7, 1];
  }
  /** Learns from the 60 days before the evening on which the forecast is made; at once, or so that it can be watched. */
  learn(atOnce) {
    const t = (this.today = this.first + this.day - 1),
      days = Array.from({ length: 60 }, (_, k) => t - 60 + k);
    this.b = new Belief(
      days.map((d) => this.facts(d)),
      days.map((d) => +D.weather.wet[d + 1]),
      1,
      [0, 0, 0],
      1,
    );
    this.wait = 900;
    if (atOnce) while (this.b.t < END) this.b.step(RHO);
    this.told &&= atOnce;
    this.range.value = this.day;
    this.range.setAttribute('aria-valuetext', date(this.when()));
    this.measure();
  }
  when(k = 1) {
    return new Date(this.zero + (this.today + k) * DAY);
  }
  measure() {
    const { m, C } = this.b,
      x = this.facts(this.today);
    this.rain = this.z.map((z) =>
      chance([m[0] + C[0] * z[0], m[1] + C[1] * z[0] + C[2] * z[1], m[2] + C[3] * z[0] + C[4] * z[1] + C[5] * z[2]], x),
    );
  }
  tick(dt) {
    if (this.wanted !== undefined) {
      this.day = this.wanted;
      this.wanted = undefined;
      this.told = false;
      this.learn(true);
    }
    this.clock += dt / 1000;
    const run = this.b.t < END;
    this.note.ariaLive = run ? 'off' : 'polite';
    if (run && (this.wait -= dt) <= 0) {
      for (let k = Math.ceil((clamp(this.b.t / 60, 0.5, 14) * dt) / 16); k-- && this.b.t < END; ) this.b.step(RHO);
      this.measure();
    }
    return run || !still.matches;
  }
  words() {
    return phone ? 210 : 0;
  }
  room() {
    return phone ? [200, 200] : [190, 330];
  }
  wide(E) {
    return phone ? this.w : Math.min(E * 1.25, this.w * 0.44);
  }
  /** A window: the surer the forecast says rain, the darker the sky and the denser the rain; a clear sky where it says dry. */
  window(c, k, w, h, large) {
    const p = this.rain[k],
      { roofs, drops, sun } = this.view[k],
      wet = clamp((p - 0.5) * 2, 0, 1);
    c.fillStyle = blueAt(p > 0.5 ? 0.42 + 0.58 * wet : 0.12 + 0.3 * p);
    c.fillRect(0, 0, w, h);
    if (p <= 0.5) {
      c.beginPath();
      c.arc(sun[0] * w, sun[1] * h + h * 0.06, h * 0.11, 0, TAU);
      c.fillStyle = '#fff';
      c.fill();
    }
    // the houses across the street
    c.fillStyle = inkAt(p > 0.5 ? 0.66 + 0.2 * wet : 0.3 + 0.2 * p);
    c.beginPath();
    c.moveTo(0, h);
    roofs.forEach(([a, b, r], j) => {
      const l = (j / 5) * w,
        o = ((j + 1) / 5) * w,
        y = h * (0.86 - 0.16 * a);
      c.lineTo(l, y);
      if (r > 0.25) c.lineTo(mix(l, o, 0.3 + 0.4 * b), y - h * 0.09);
      c.lineTo(o, y);
    });
    c.lineTo(w, h);
    c.fill();
    if (p > 0.5) {
      const n = Math.round((large ? 34 : 9) + wet * (large ? 86 : 21)),
        l = h * (0.11 + 0.1 * wet);
      c.beginPath();
      for (let j = 0; j < n; j++) {
        const [a, b, v] = drops[j],
          y = ((b + (this.clock * v) / (large ? 1.5 : 1.2)) % 1) * (h + l) - l,
          x = a * w * 1.1 - y * 0.12;
        c.moveTo(x, y);
        c.lineTo(x - l * 0.12, y + l);
      }
      c.strokeStyle = '#fff';
      c.lineWidth = large ? 1.6 : 0.9;
      c.stroke();
    }
    // the frame of the window
    const f = large ? 7 : Math.max(1.6, w * 0.045);
    c.fillStyle = '#fff';
    c.fillRect(w / 2 - f / 2, 0, f, h);
    c.fillRect(0, h * 0.42 - f / 2, w, f);
    c.strokeStyle = inkAt(0.66);
    c.lineWidth = large ? 3 : 1.5;
    c.strokeRect(0, 0, w, h);
  }
  find() {
    return -1;
  }
  take() {
    return false;
  }
  turn() {}
  draw() {
    this.sheet((c, k, w, h) => this.window(c, k, w, h));
    const c = this.big.clear(),
      { w, h } = this.big,
      p = this.rain[this.pick],
      yes = this.rain.filter((v) => v > 0.5).length,
      all = this.rain.reduce((a, b) => a + b, 0) / this.n,
      t = this.today,
      rained = +D.weather.wet[t + 1],
      snow = D.weather.snow.includes(t + 1),
      umbrella = yes > this.n / 2,
      run = this.b.t < END;
    this.window(c, this.pick, w, h, true);
    const line = `This one: ${percent(p)} rain`;
    at(c, phone ? 17 : 18, 'Fraunces');
    const l = c.measureText(line).width + 22;
    c.fillStyle = '#fff';
    c.fillRect(0, h - 32, l, 32);
    c.fillStyle = INK;
    c.textAlign = 'left';
    c.fillText(line, 10, h - 11);
    say(
      0,
      `<b>160</b> forecasts for ${date(this.when())}. <b>${yes}</b> say rain.${run ? `<small>still learning, step ${this.b.t.toLocaleString('en')}</small>` : ''}`,
    );
    set(
      this.note,
      this.told
        ? `<b>${rained ? (snow ? 'It snowed.' : 'It rained.') : 'It stayed dry.'}</b>${umbrella === !!rained ? `${umbrella ? 'Taking the umbrella' : 'Leaving the umbrella'} was right.` : umbrella ? 'The umbrella was not needed.' : 'The umbrella was missing.'}`
        : run
          ? '<b>It starts with wild guesses</b>With every step the forecasts agree more on what 60 days of weather have shown.'
          : `<b>${umbrella ? 'Take an umbrella' : 'Leave the umbrella at home'}</b>Together the forecasts say ${percent(all)} rain. Today, ${date(this.when(0))}, ${+D.weather.wet[t] ? 'it rained' : 'it was dry'}, at up to ${Math.round(D.weather.warm[t])} °C.<br>After only 60 days of weather many answers are possible. Each window is one.`,
    );
    set(this.next, this.told ? 'The next day' : 'Next morning');
    this.next.disabled = run;
  }
}
const percent = (v) => (v > 0.995 ? 'over 99%' : v < 0.005 ? 'under 1%' : Math.round(100 * v) + '%');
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
      '160 pieces of Boston with their streets, coloured as strongly as many stops there take longer than two and a half minutes. Arrow keys go from one to the next.',
    );
    const side = (n, s, t) => `<figure class="k${n}"><figcaption><b>${s} seconds</b>the typical stop,<br>${t} streets</figcaption></figure>`;
    this.slot.insertAdjacentHTML(
      'beforeend',
      `<div class="beside"><div class="tells" aria-live="polite"></div><div class="kinds">${side(0, 147, 'city')}${side(1, 95, 'residential')}</div><button type="button" class="act">Put them on the map</button></div>`,
    );
    this.note = this.slot.querySelector('.tells');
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
      this.slot.style.height = Math.round(16 * s + 12 + 190) + 'px';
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
      C = phone ? 10 : ((this.w + g) / 16) * 10 <= this.h - 200 ? 16 : 20;
    this.C = C;
    this.q = (this.w + g) / C;
    this.s = this.q - g;
    const B = (this.B = phone ? 190 : clamp(this.h - (160 / C) * this.q + g - 20, 120, 230)),
      foot = B + (phone ? 12 : 20);
    this.top = foot;
    this.big = [0, 0, B];
    for (const c of this.tiles) {
      c.ax = ((c.n % C) + 0.5) * this.q - g / 2;
      c.ay = foot + (Math.floor(c.n / C) + 0.5) * this.q - g / 2;
    }
    // the map fills the height at the right; the large print keeps its place
    const top = phone ? B + 62 : 6,
      H = this.h - 4 - top,
      W = phone ? this.w - 2 : Math.min(this.w - Math.max(180, B + 12), H * 0.76),
      m = Math.min(W / 522, H / 692),
      ox = this.w - (phone ? (this.w - 506 * m) / 2 + 506 * m : 514 * m),
      oy = top + 8.5 * m;
    this.R = (PITCH * m) / 1.7320508;
    for (const c of this.cells) {
      c.bx = ox + c.mx * m;
      c.by = oy + c.my * m;
    }
    this.name = PLACES.map(([n, x, y, a]) => [n, ox + x * m, oy + y * m, a]);
    this.slot.style.setProperty('--example', B + 'px');
    this.slot.style.setProperty('--beside', B + 'px');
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
        n = Math.floor((y - this.top) / this.q) * this.C + a;
      return x >= 0 && a < this.C && y >= this.top && n < 160 ? this.tiles[n].j : -1;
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
    say(1, `<b>${l.length}</b> pieces of Boston. In <b>${l.filter((c) => c.p > 0.5).length}</b> most stops take longer than two and a half minutes.`);
    set(
      this.note,
      `<b>About ${Math.round(100 * o.p)} of 100 stops</b>here take longer than two and a half minutes. ${o.kind ? '<span class="blue">Residential streets</span>' : '<span class="red">City streets</span>'}.`,
    );
  }
}
/* ---------- 3 and 4. cities with clocks, joined by notes; an hour is 30 degrees on the face of a clock ---------- */
const // name, longitude, latitude, hours ahead of Greenwich on 23 December, where the name stands
  CITIES = {
    Basel: [7.6, 47.6, 1, 0, -1],
    'New York': [-74, 40.7, -5, 0, -1],
    'Los Angeles': [-118.2, 34, -8, 0, -1],
    'São Paulo': [-46.6, -23.5, -3, 0, 1],
    Nairobi: [36.8, -1.3, 3, 0, 1],
    Kolkata: [88.4, 22.6, 5.5, 0, 1],
    Tokyo: [139.7, 35.7, 9, 0, -1],
    Sydney: [151.2, -33.9, 11, 0, 1],
  },
  START = 10 + 1 / 6 - 1, // it is ten past ten in Basel
  face = (h) => ((((h + 6) % 12) + 12) % 12) - 6, // hours as a clock shows them: -6 to 6
  time = (h) => {
    const m = ((Math.round(h * 60) % 1440) + 1440) % 1440;
    return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
  },
  hours = (h) => `${Math.abs(h) % 1 ? Math.floor(Math.abs(h)) + '½' : Math.abs(h)} hour${Math.abs(h) === 1 ? '' : 's'}`;
/** A clock at the time `real`, and the hands of a watch that shows `watch`; the wedge between them in red. */
function dial(c, x, y, r, real, watch, dark) {
  const wrong = face(watch - real),
    a = (h) => (h / 12) * TAU - TAU / 4,
    hand = (v, l, w, col) => {
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(x + Math.cos(v) * l * r, y + Math.sin(v) * l * r);
      c.lineWidth = w;
      c.strokeStyle = col;
      c.stroke();
    };
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fillStyle = dark ? INK : '#fff';
  c.fill();
  if (Math.abs(wrong) > 1e-6) {
    c.beginPath();
    c.moveTo(x, y);
    c.arc(x, y, r * 0.94, a(real), a(real + wrong), wrong < 0);
    c.fillStyle = RED;
    c.fill();
  }
  const line = dark ? '#fff' : INK,
    thick = Math.max(1.1, r * 0.1);
  c.lineCap = 'round';
  c.beginPath();
  for (let k = 0; k < 12; k++) {
    if (r < 24 && k % 3) continue;
    const v = (k / 12) * TAU,
      l = k % 3 ? 0.9 : 0.8;
    c.moveTo(x + Math.cos(v) * r * l, y + Math.sin(v) * r * l);
    c.lineTo(x + Math.cos(v) * r * 0.96, y + Math.sin(v) * r * 0.96);
  }
  c.lineWidth = Math.max(0.8, r * 0.05);
  c.strokeStyle = line;
  c.stroke();
  hand(a((real % 1) * 12), 0.78, thick * 0.75, line);
  if (Math.abs((watch - real) % 1) > 1e-6) hand(a((watch % 1) * 12), 0.78, thick * 0.75, RED);
  hand(a(real), 0.5, thick * 1.35, line);
  c.lineCap = 'butt';
}
class Clocks extends Sheet {
  constructor(i, n, names, notes, sheet, large) {
    super(i, n, sheet, large);
    this.city = names.map((n) => {
      const [x, y, h, a, b] = CITIES[n];
      return { n, x, y, h, a, b };
    });
    this.notes = notes.map(([s, t, wrong]) => {
      const real = this.city[t].h - this.city[s].h;
      return { s, t, real, h: real + wrong, was: real + wrong };
    });
    this.spots = [];
  }
  /** The notes as angles: from s to t the watch turns by so many hours, each 30 degrees. */
  angles() {
    return this.notes.map((l) => [l.s, l.t, 30 * l.h]);
  }
  between(a, b) {
    return this.notes.find((l) => (l.s === a && l.t === b) || (l.s === b && l.t === a));
  }
  /** The time in a city, and what a watch shows that was right in the first city of a trip and then set by every note. */
  walk(trip) {
    let w = this.leaving(trip);
    return [w, ...trip.map((v, k) => (w += this.step(v, trip[(k + 1) % trip.length])))];
  }
  leaving(trip) {
    return START + this.city[trip[0]].h;
  }
  step(a, b) {
    const l = this.between(a, b);
    return l.s === a ? l.h : -l.h;
  }
  /** Under the map stand its words; in a low window beside it, so that the map stays large. */
  words() {
    this.aside = !phone && this.slot.clientHeight < 560;
    this.beside.classList.toggle('low', !this.aside);
    return phone ? this.below : this.aside ? 0 : 72;
  }
  room() {
    return phone ? [200, 200] : [this.aside ? 150 : 220, 330];
  }
  wide() {
    return this.aside ? this.w * 0.64 : this.w;
  }
  /** Longitude and latitude to a rect, everything in the box [west, east, south, north] inside it; every map has one for a large and one for a small place. */
  view(w, h, [a, b, c, d]) {
    const k = Math.min(w / (b - a), h / (d - c) / 1.15),
      ox = w / 2 - (k * (a + b)) / 2,
      oy = h / 2 + (k * 1.15 * (c + d)) / 2;
    return Object.assign((x, y) => [ox + k * x, oy - k * 1.15 * y], { k });
  }
  land(c, at, colour) {
    c.beginPath();
    for (const l of D.world)
      for (let i = 0; i < l.length; i += 2) {
        const p = at(l[i] / 10, l[i + 1] / 10);
        if (i) c.lineTo(...p);
        else c.moveTo(...p);
      }
    c.fillStyle = colour;
    c.fill();
  }
  lay() {
    const { w, h, d } = this.big;
    this.at = this.view(w, h, this.boxes[+(phone || this.aside)]);
    const e = (this.ground = document.createElement('canvas'));
    e.width = w * d;
    e.height = h * d;
    const c = e.getContext('2d');
    c.scale(d, d);
    this.land(c, this.at, '#dfe5f7');
    this.P = this.city.map((v) => this.at(v.x, v.y));
  }
  /** The map with a trip: at every stop the watch after its note, on every leg the note. */
  map(trip, gone = () => false) {
    const c = this.big.clear(),
      { w, h } = this.big,
      { P } = this,
      f = phone ? 12 : 15,
      R = phone ? 10 : 13;
    c.drawImage(this.ground, 0, 0, w, h);
    const watch = trip ? this.walk(trip) : [],
      wrong = trip && face(watch.at(-1) - watch[0]),
      col = trip ? (wrong ? RED : BLUE) : BLUE;
    c.beginPath();
    for (const l of this.notes)
      if (!gone(l.s) && !gone(l.t)) {
        c.moveTo(...P[l.s]);
        c.lineTo(...P[l.t]);
      }
    c.strokeStyle = trip ? '#a9b6e0' : BLUE;
    c.lineWidth = trip ? 1 : 1.6;
    c.stroke();
    this.spots = [];
    if (trip) {
      c.beginPath();
      trip.forEach((v) => c.lineTo(...P[v]));
      c.closePath();
      c.strokeStyle = col;
      c.lineWidth = 2.4;
      c.stroke();
      // which way the trip goes
      c.fillStyle = col;
      trip.forEach((v, k) => {
        const [a, b] = P[v],
          [x, y] = P[trip[(k + 1) % trip.length]],
          l = Math.hypot(x - a, y - b),
          [p, q] = [(x - a) / l, (y - b) / l],
          e = l - R - 3;
        c.beginPath();
        c.moveTo(a + p * e, b + q * e);
        c.lineTo(a + p * (e - 13) - q * 6, b + q * (e - 13) + p * 6);
        c.lineTo(a + p * (e - 13) + q * 6, b + q * (e - 13) - p * 6);
        c.fill();
      });
    }
    // the cities: a clock, the name, the time on the watch
    const taken = [];
    at(c, f);
    const order = this.city.map((_, k) => k).sort((a, b) => (trip ? trip.includes(b) - trip.includes(a) : 0));
    for (const k of order) {
      const v = this.city[k],
        [x, y] = P[k],
        n = trip ? trip.indexOf(k) : -1,
        off = gone(k),
        on = !off && (n >= 0 || !trip);
      const shown = n < 0 ? START + v.h : watch[n];
      if (on) {
        c.beginPath();
        c.arc(x, y, R + 2.5, 0, TAU);
        c.fillStyle = '#fff';
        c.fill();
        dial(c, x, y, R, shown, shown, true);
      } else {
        c.beginPath();
        c.arc(x, y, 4.5, 0, TAU);
        c.fillStyle = off ? '#fff' : '#8f9dd3';
        c.fill();
        c.strokeStyle = '#8f9dd3';
        c.lineWidth = 1.5;
        c.stroke();
      }
      const text = v.n + (on ? ' ' + time(shown) : ''),
        l = c.measureText(text).width,
        a = clamp(x - l / 2, 2, w - l - 2),
        b = clamp(y + (v.b < 0 ? -(on ? R : 5) - 8 : (on ? R : 5) + f + 5), f, h - 4);
      if (!on && taken.some((o) => a < o[2] && a + l > o[0] && b - f < o[3] && b > o[1])) continue;
      c.textAlign = 'left';
      c.lineWidth = 4;
      c.lineJoin = 'round';
      c.strokeStyle = '#fff';
      c.strokeText(text, a, b);
      c.fillStyle = on ? INK : INK2;
      c.fillText(text, a, b);
      if (off) {
        c.beginPath();
        c.moveTo(a, b - f * 0.32);
        c.lineTo(a + l, b - f * 0.32);
        c.strokeStyle = INK2;
        c.lineWidth = 1;
        c.stroke();
      }
      taken.push([a - 4, b - f, a + l + 4, b + 5], [x - R - 4, y - R - 4, x + R + 4, y + R + 4]);
    }
    // the notes of the trip, each where most room is
    at(c, f);
    (trip ?? []).forEach((v, k) => {
      const u = trip[(k + 1) % trip.length],
        l = this.between(v, u),
        s = this.step(v, u),
        text = `${s < 0 ? '−' : '+'}${hours(s).replace(/ hours?/, ' h')}`,
        W = c.measureText(text).width + 14,
        H = f + 9;
      let best = null,
        cost = 1e9;
      for (let t = 0.2; t < 0.81; t += 0.05) {
        const x = clamp(mix(P[v][0], P[u][0], t), W / 2, w - W / 2),
          y = clamp(mix(P[v][1], P[u][1], t), H / 2, h - H / 2),
          r = [x - W / 2, y - H / 2, x + W / 2, y + H / 2],
          z =
            taken.reduce(
              (q, o) => q + Math.max(0, Math.min(r[2], o[2]) - Math.max(r[0], o[0])) * Math.max(0, Math.min(r[3], o[3]) - Math.max(r[1], o[1])),
              0,
            ) +
            20 * Math.abs(t - 0.5);
        if (z < cost) [cost, best] = [z, [x, y, r]];
      }
      const [x, y, r] = best;
      taken.push(r);
      this.spots.push({ x, y, l });
      const bad = Math.abs(face(l.h - l.real)) > 1e-6;
      c.beginPath();
      c.roundRect(r[0], r[1], W, H, 4);
      c.fillStyle = bad ? RED : '#fff';
      c.fill();
      c.strokeStyle = l === this.note1 ? INK : bad ? RED : col;
      c.lineWidth = l === this.note1 ? 2.5 : 1.3;
      c.stroke();
      c.fillStyle = bad ? '#fff' : INK;
      c.textAlign = 'center';
      c.fillText(text, x, y + f * 0.35);
    });
    return { watch, wrong };
  }
  find(x, y) {
    return this.spots.findIndex((s) => Math.abs(s.x - x) < 26 && Math.abs(s.y - y) < 18);
  }
}
const list = (l) => (l.length > 1 ? l.slice(0, -1).join(', ') + ' and ' + l.at(-1) : l[0]);
/* 3. Every round trip between eight cities. Two notes are left over from July. */
class Trips extends Clocks {
  constructor(i) {
    const names = ['Basel', 'New York', 'Los Angeles', 'São Paulo', 'Nairobi', 'Kolkata', 'Tokyo', 'Sydney'],
      // from, to, and by how many hours the note is wrong today
      notes = [
        [0, 1, 0],
        [0, 3, -1],
        [0, 4, 0],
        [0, 5, 0],
        [0, 6, 0],
        [0, 7, -2],
        [1, 2, 0],
        [1, 3, 0],
        [1, 4, 0],
        [2, 3, 0],
        [2, 4, 0],
        [3, 4, 0],
        [3, 7, 0],
        [4, 5, 0],
        [4, 7, 0],
        [5, 7, 0],
        [6, 7, 0],
      ],
      trips = cyclesOf(8, notes);
    super(
      i,
      trips.length,
      names,
      notes,
      `All ${trips.length} round trips between eight cities, each a clock: dark where your watch is right when you are back, with a red wedge where it is wrong. Arrow keys go from one to the next.`,
      'The chosen round trip on the map, with the note of every leg. Left and right arrow keys choose a note, up and down change it by an hour.',
    );
    this.boxes = [
      [-128, 162, -46, 62],
      [-152, 166, -46, 64],
    ];
    this.below = 160;
    // a round trip can begin in any of its cities
    this.trips = trips.map((c, k) => {
      const j = c[0] ? k % c.length : 0;
      return [...c.slice(j), ...c.slice(0, j)];
    });
    this.beside.insertAdjacentHTML(
      'beforeend',
      '<p class="edit"><button type="button" aria-label="One hour less">−</button><span></span><button type="button" aria-label="One hour more">+</button></p>',
    );
    const [less, more] = this.beside.querySelectorAll('.edit button');
    this.line = this.beside.querySelector('.edit span');
    // more hours ahead, or more hours behind, as the note says
    less.onclick = () => this.set(this.note1.h > 0 ? -1 : this.note1.h ? 1 : -1);
    more.onclick = () => this.set(this.note1.h < 0 ? -1 : 1);
    this.act = this.button(this.beside, () => this.go(this.notes.map((l) => (this.bad ? l.real : l.was))));
    this.changed();
    this.choose(this.trips.findIndex((c, k) => c.length === 4 && !c[0] && Math.abs(this.wrong[k]) === 2));
  }
  /** Every round trip begins at ten past ten, wherever it begins. */
  leaving() {
    return START + 1;
  }
  set(d) {
    this.way = null;
    this.touched = true;
    this.note1.h = ((this.note1.h + d + 36) % 24) - 12 || 0;
    this.changed();
    wake();
  }
  choose(k) {
    super.choose(k);
    const c = this.trips[k],
      own = c.map((v, j) => this.between(v, c[(j + 1) % c.length]));
    this.note1 = own.find((l) => face(l.h - l.real)) ?? (own.includes(this.note1) ? this.note1 : own[0]);
  }
  go(goal) {
    this.way = this.notes.map((l, k) => [l.h, goal[k]]);
    this.u = still.matches ? 1 : 0;
    if (still.matches) this.tick(0);
  }
  tick(dt) {
    if (!this.way) return false;
    this.u = Math.min(1, this.u + dt / 1500);
    const e = ease(this.u);
    this.notes.forEach((l, k) => (l.h = this.u === 1 ? this.way[k][1] : mix(...this.way[k], e)));
    if (this.u === 1) this.way = null;
    this.changed();
    return !!this.way;
  }
  changed() {
    this.wrong = this.trips.map((c) => {
      const e = face(c.reduce((s, v, j) => s + this.step(v, c[(j + 1) % c.length]), 0));
      return Math.abs(e) < 1e-9 ? 0 : e;
    });
    this.bad = this.wrong.filter(Boolean).length;
    this.least = spectrum(8, this.angles(), true)[0];
    if (!this.way) this.act.textContent = this.bad ? `Correct the note${this.notes.filter((l) => face(l.h - l.real)).length > 1 ? 's' : ''}` : 'Back to the old notes';
  }
  take(x, y) {
    const k = this.find(x, y);
    if (k >= 0) this.note1 = this.spots[k].l;
    return k >= 0;
  }
  turn(e) {
    const n = this.spots.findIndex((s) => s.l === this.note1),
      d = { ArrowRight: 1, ArrowLeft: -1 }[e.key],
      u = { ArrowUp: 1, ArrowDown: -1 }[e.key];
    if (d) this.note1 = this.spots[(n + d + this.spots.length) % this.spots.length].l;
    if (u) this.set(u);
    return d || u;
  }
  draw() {
    this.sheet((c, k, w, h) => {
      const now = this.leaving(),
        e = this.wrong[k];
      c.fillStyle = e ? redAt(0.2) : INK;
      c.fillRect(0, 0, w, h);
      dial(c, w / 2, h / 2, Math.min(w, h) * 0.44, now, now + e, !e);
    });
    const trip = this.trips[this.pick],
      { watch } = this.map(trip),
      e = this.wrong[this.pick],
      now = watch[0],
      home = this.city[trip[0]].n,
      { w, h } = this.big,
      c = this.big.c,
      r = Math.min(phone ? 24 : 54, h * 0.2),
      l = this.note1,
      s = Math.round(l.h * 2) / 2;
    // the clock at home and the watch on the wrist, in the empty south of the Pacific
    const x = r + 6,
      y = h - r - (phone ? 6 : 10);
    c.beginPath();
    c.arc(x, y, r + 4, 0, TAU);
    c.fillStyle = e ? redAt(0.35) : BLUE;
    c.fill();
    dial(c, x, y, r, now, now + e, !e);
    say(
      2,
      `<b>${this.n}</b> round trips. ${this.bad ? `After <b>${this.bad}</b> your watch is wrong.` : 'Your watch is always right.'}<small>one number: ${num(this.least)}</small>`,
    );
    set(
      this.note,
      `<b>${e ? `Back in ${home} your watch says ${time(now + e)}. It is ${time(now)}.` : `Back in ${home} your watch is right: ${time(now)}.`}</b>`,
    );
    set(
      this.line,
      `${this.city[l.t].n} is ${s ? `${hours(s)} ${s > 0 ? 'ahead of' : 'behind'}` : 'at the same time as'} ${this.city[l.s].n}${l.was !== l.real && l.h === l.was ? ' (true in July)' : ''}`,
    );
  }
}
const num = (v) => (v < 5e-10 ? '0' : v < 0.0005 ? 'under 0.001' : v.toFixed(3));
/* 4. Seven cities, a note between any two, eight of them wrong by three hours. Every way to leave cities out that still leaves a round trip. */
class LeaveOut extends Clocks {
  constructor(i) {
    const names = ['Basel', 'Nairobi', 'Kolkata', 'New York', 'São Paulo', 'Sydney', 'Tokyo'],
      wrong = { '0-3': -3, '0-4': 3, '1-3': 3, '1-4': -3, '2-3': -3, '2-5': 3, '3-4': -3, '5-6': 3 },
      notes = [];
    for (let s = 0; s < 7; s++) for (let t = s + 1; t < 7; t++) notes.push([s, t, wrong[`${s}-${t}`] ?? 0]);
    super(
      i,
      99,
      names,
      notes,
      'The 99 ways to leave out cities so that a round trip is still left, fewest first: dark blue where all clocks left agree, red where they do not, empty where no trying is needed. Arrow keys go from one to the next.',
      'The cities that are left on the map. Left and right arrow keys choose a city, Enter leaves it out or puts it back.',
    );
    this.boxes = [
      [-82, 160, -50, 66],
      [-88, 166, -54, 74],
    ];
    this.below = 126;
    this.columns = [9, 11];
    this.flat = [0.42, 0.52];
    const r = thinned(7, this.angles());
    // two cities have no round trip
    this.ways = r.ways.filter((w) => w.out <= 4);
    this.must = r.must;
    this.least = r.least;
    this.fit = this.ways.filter((w) => w.fits).length;
    this.free = this.ways.filter((w) => w.out < r.must).length;
    this.worst = Math.max(...this.ways.filter((w) => w.out >= r.must).map((w) => w.least));
    this.loops = cyclesOf(7, notes).filter((c) => c.length === 3);
    this.act = this.button(this.beside, () => this.choose(this.pick === this.first ? 0 : this.first));
    this.first = this.ways.findIndex((w) => w.fits);
    this.city1 = 0;
  }
  find(x, y) {
    return this.P.findIndex(([a, b]) => Math.hypot(a - x, b - y) < 24);
  }
  /** Leaves a city out or puts it back, as long as a round trip is left. */
  take(x, y, v = this.find(x, y)) {
    if (v < 0) return false;
    this.city1 = v;
    const k = this.ways.findIndex((w) => w.gone === (this.ways[this.pick].gone ^ (1 << v)));
    if (k >= 0) this.choose(k);
    return true;
  }
  turn(e) {
    const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (d) this.city1 = (this.city1 + d + 7) % 7;
    else if (e.key === 'Enter' || e.key === ' ') this.take(0, 0, this.city1);
    else return false;
    return true;
  }
  lay() {
    super.lay();
    // every tile once: the map of what is left
    const { s, t, d } = this;
    this.small = this.ways.map((way) => {
      if (way.out < this.must) return null;
      const e = document.createElement('canvas');
      e.width = Math.round(s * d);
      e.height = Math.round(t * d);
      const c = e.getContext('2d'),
        at = this.view(s, t, [-88, 164, -46, 62]),
        a = way.fits ? 1 : way.least / this.worst,
        dark = way.fits || a > 0.45,
        P = this.city.map((v) => at(v.x, v.y)),
        out = (v) => (way.gone >> v) & 1;
      c.scale(e.width / s, e.height / t);
      c.fillStyle = way.fits ? INK : redAt(a);
      c.fillRect(0, 0, s, t);
      this.land(c, at, way.fits ? '#2b3868' : redAt(dark ? a * 0.78 : a + 0.1));
      c.beginPath();
      for (const l of this.notes)
        if (!out(l.s) && !out(l.t)) {
          c.moveTo(...P[l.s]);
          c.lineTo(...P[l.t]);
        }
      c.strokeStyle = c.fillStyle = dark ? '#fff' : RED;
      c.lineWidth = 1.1;
      c.stroke();
      P.forEach((p, v) => {
        if (out(v)) return;
        c.beginPath();
        c.arc(...p, 2.2, 0, TAU);
        c.fillStyle = dark ? '#fff' : RED;
        c.fill();
      });
      return e;
    });
  }
  draw() {
    this.sheet((c, k, w, h) => {
      if (!this.small[k]) return false;
      c.drawImage(this.small[k], 0, 0, w, h);
    });
    // the ways that need no trying fill whole rows at the top
    const c = this.c,
      rows = Math.floor(this.free / this.C) * this.q;
    c.textAlign = 'center';
    c.fillStyle = INK;
    at(c, phone ? 17 : 21, 'Fraunces');
    c.lineWidth = 8;
    c.strokeStyle = '#fff';
    const why = `${this.free} ways need no trying: at least ${this.must} must go`;
    c.strokeText(why, this.w / 2, rows / 2 + 7);
    c.fillText(why, this.w / 2, rows / 2 + 7);
    const way = this.ways[this.pick],
      out = (v) => (way.gone >> v) & 1,
      gone = this.city.filter((_, v) => out(v)).map((v) => v.n);
    // where clocks do not agree: one round trip that shows it
    const trip = way.fits ? null : this.loops.find((c) => !c.some(out) && face(this.walk(c).at(-1) - this.walk(c)[0])),
      { watch } = this.map(trip, out);
    if (this.big.el.matches(':focus-visible')) {
      const c = this.big.c,
        [x, y] = this.P[this.city1];
      c.beginPath();
      c.arc(x, y, 20, 0, TAU);
      c.strokeStyle = INK;
      c.lineWidth = 2;
      c.stroke();
    }
    say(
      3,
      `<b>${this.n}</b> ways to leave out cities. In <b>${this.fit}</b> all clocks agree.<small>one number: ${this.least.toFixed(2)}</small>`,
    );
    const left = this.city.filter((_, v) => !out(v)).map((v) => v.n);
    set(
      this.note,
      `<b>${gone.length > 3 ? `Only ${list(left)}` : gone.length ? `Without ${list(gone)}` : 'With all seven cities'}: ${way.fits ? 'all clocks agree' : 'the clocks disagree'}</b>${
        way.fits
          ? `${gone.length === this.must ? 'Three out is the fewest possible.' : 'Three out are enough.'} Tap a city to put it back.`
          : `After ${[...trip, trip[0]].map((v) => this.city[v].n).join(', ')} your watch says ${time(watch.at(-1))}, not ${time(watch[0])}.`
      }`,
    );
    this.act.textContent = this.pick === this.first ? 'Put them back' : 'Leave out three';
  }
}
/* ---------- 5. eleven topics on two sheets, each printed as strongly as that side uses it ---------- */
class Words extends Pic {
  constructor(i) {
    super(i);
    this.slot.innerHTML = `<div class="sides">${['answer', 'post']
      .map((w, j) => `<figure class="side${j}"><figcaption>What people who ${w} hate write about</figcaption><svg role="list" aria-label="Topics of people who ${w} hate"></svg></figure>`)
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
      `<b>${D.words.length}</b> topics. <b>${more}</b> are used more by those who answer.<small>${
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
  const D2 = {};
  [D, D2.weather, D2.world, lines] = await Promise.all([loadJSON('published.json'), loadJSON('weather.json'), loadJSON('world.json'), load('streets.bin')]);
  Object.assign(D, D2, { streets: streets(lines) });
  await document.fonts.ready;
  phone = innerWidth < 700;
  pics.push(new Rain(0), new City(1), new Trips(2), new LeaveOut(3), new Words(4));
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
