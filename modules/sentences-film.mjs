/* The film of the 160 sentences, as a pure function of time. The area of every word is its share, exactly, at every moment.
 * T is how the AI guesses: 1 strictly, 2 freely. What is saved: the four likeliest words and one number for all the others, as they are when
 * it guesses freely. From that a small AI knows the four at every T, but the others only between two bounds (maths.mjs): between
 * these two the red field moves. Its movement shows what is not known, not something that happens by chance. */
import { Cards, clamp, fill, mix } from './stage.mjs';
import { chance, freePart, glide, part, saying, settled, shot } from './film.mjs';

const CELL = 108, // a place of the sheet, in units of the floor
  S = 100, // a page on it, and its white border
  BORDER = 3;
export const STILL = 0.1; // a page counts as still if at most this much of it is open
const b = (n) => `<b>${n}</b>`;
/** The two words of the film for how the AI guesses. */
const how = (T) => (T < 1.02 ? 'Guess strictly' : T > 1.98 ? 'Guess freely' : 'In between');
export const percent = (x) => (x >= 0.0095 ? Math.round(100 * x) : 'under 1') + '%';

/* ---------- the times ---------- */
const RISE = 4.9, // the answers come out of the floor
  DIVE = 8.4, // down between the small words
  BACK = 11.7, // back to the page
  FREE = 12.3, // it guesses freely: the four shrink, all others grow
  LAY = 15.3, // the other pages are laid down, the camera goes low over them
  FOLD = 18.0, // the small words run together
  NEAR = 21.3, // back to the first page
  STRICT = 23.3, // it guesses strictly: the four grow
  WIDE = 27.6, // all pages again
  CLOSE = 31.0, // a few pages
  SECOND = 32.7, // the second number
  TAKE = 35.7, // the large page comes
  END = 37.4;
export const T = { much: DIVE, strict: NEAR, more: CLOSE, end: END };

export class Sentences {
  /** gaps: the sentences (Gap); first: the one shown first */
  constructor(gaps, first) {
    Object.assign(this, { gaps, first, n: gaps.length });
    this.cards = new Cards(this.n);
    this.hand = { T: 1, to: 1, two: 1, pick: first, old: -1, u: 1, second: true };
    this.length = END;
    this.chapters = [
      { name: 'Guess the last word', at: 0, still: 8.2 },
      { name: 'Too much to write down', at: T.much, still: 21.1 },
      { name: 'Strict or free', at: T.strict, still: 30.9 },
      { name: 'One more number', at: T.more, still: 35.5 },
      { name: 'Your turn', at: T.end },
    ];
    this.frame(1440, 900);
    const all = this.n;
    this.lines = [
      [2.7, 4.8, 'What comes next?'],
      [6.0, 8.6, 'A big AI gives every word a chance.'],
      [9.7, 12.0, 'Every word. Thousands of them.'],
      [12.4, 15.4, 'Let it guess freely: every word gets a say.'],
      [15.8, 18.1, `${b(all)} pages. Too much for a small AI.`],
      [18.4, 21.2, 'So send four words, one number for the rest.'],
      [22.2, 25.0, 'Now guess strictly. How big is the rest?'],
      [25.8, 27.9, 'The number does not say.'],
      [28.8, 31.1, (t) => `Only ${b(this.known(t))} of ${all} pages stand still.`, `Only ${this.known(30.9)} of ${all} pages stand still.`],
      [31.6, 35.8, (t) => (t < 33.6 ? 'Send one more number.' : `One more number: ${b(this.known(t))} stand still.`), `One more number: ${all} stand still.`],
    ];
    this.pace = Array.from({ length: all }, (_, i) => [2.7 + 1.5 * chance(i, 3), chance(i, 5)]);
    this.pace[first] = [3.1, 0.36];
  }
  /** Where the pages lie and how the shots are framed in a window of this size. */
  frame(w, h) {
    const tall = (this.tall = w < 0.8 * h),
      cols = tall ? 10 : 18,
      rows = Math.ceil(this.n / cols),
      cell = tall ? 6 * cols + 4 : 4 * cols + 8;
    this.w = cols * CELL - 8;
    this.h = rows * CELL - 8;
    this.x = new Float64Array(this.n);
    this.y = new Float64Array(this.n);
    for (let i = 0; i < this.n; i++) {
      const k = (i - this.first + cell + this.n) % this.n;
      this.x[i] = ((k % cols) + 0.5 - cols / 2) * CELL;
      this.y[i] = (Math.floor(k / cols) + 0.5 - rows / 2) * CELL;
    }
    // the large page: left of the sheet, on a tall picture above it
    const size = tall ? this.w * 0.66 : this.h * 0.86;
    this.print = tall ? { x: (size - this.w) / 2, y: -this.h / 2 - 130 - size / 2, size } : { x: -this.w / 2 - 130 - size / 2, y: (this.h - size) / 2, size };
    const free = (this.free = freePart(w, h)),
      x = this.x[this.first],
      y = this.y[this.first],
      ask = tall ? { x, y: y - 26, zoom: fill(free, 122, 190) } : { x: x - 58, y: y + 1, zoom: fill(free, 256, 128) },
      small = this.fine(),
      all = { zoom: fill(free, this.w, this.h), blur: 40 },
      soft = tall ? 14 : 30,
      near = (o) => ({ x, y, zoom: fill(free, tall ? 122 : 200, tall ? 170 : 136), blur: tall ? 40 : 90, focus: [x, y, 24], ...o }),
      wide = tall ? this.w : this.w / 2 - (this.print.x - size / 2),
      last = tall
        ? settled(free, tall, wide, this.h + 60 + 130 + size + 150, { y: (this.h / 2 + 60 + this.print.y - size / 2 - 150) / 2, blur: 40 })
        : { x: (this.w / 2 + this.print.x - size / 2) / 2, y: 0, zoom: fill(free, wide, this.h + 60), blur: 40 };
    this.shots = [
      [0, { ...ask, zoom: ask.zoom * 0.9, pitch: 48, yaw: tall ? -7 : -13, blur: 90, focus: [x, y, 190] }], // the title: the words are still soft
      [2.8, { ...ask, zoom: ask.zoom * (tall ? 0.95 : 1), pitch: 43, yaw: tall ? -5 : -8, blur: soft, focus: [x, y, 0] }],
      [RISE + 0.6, { ...ask, pitch: 40, yaw: tall ? -4 : -6, blur: soft }],
      [DIVE, { ...ask, x: tall ? x : x - 60, zoom: ask.zoom * 1.08, pitch: 36, yaw: -3, blur: soft }],
      [DIVE + 2.7, { x: small[0], y: small[1], zoom: fill(free, tall ? 7 : 11, 7), pitch: 40, yaw: 10, blur: 18 }],
      [BACK, { x: small[0] + 0.4, y: small[1] - 0.25, zoom: fill(free, tall ? 5 : 8, 5), pitch: 38, yaw: 8, blur: 18 }],
      [BACK + 2.0, { ...ask, pitch: 30, yaw: 3, blur: soft }],
      [LAY, { ...ask, zoom: ask.zoom * 1.03, pitch: 32, yaw: 4, blur: soft }],
      [LAY + 1.9, { x: x + (tall ? 0 : 70), y: y - 6, zoom: fill(free, tall ? 190 : 390, 190), pitch: 50, yaw: 9, blur: 34 }],
      [LAY + 2.6, { x: x + (tall ? 20 : 105), y: y - 14, zoom: fill(free, tall ? 200 : 410, 200), pitch: 47, yaw: 6, blur: 34 }],
      [LAY + 4.9, all],
      [NEAR, all],
      [NEAR + 2.0, near({ pitch: 34, yaw: 10 })],
      [WIDE, near({ pitch: 27, yaw: 4 })],
      [WIDE + 2.1, all],
      [CLOSE, all],
      [CLOSE + 1.7, { x: x + (tall ? 0 : 50), y, zoom: fill(free, tall ? 324 : 640, 324), pitch: 20, yaw: -5, blur: 40, focus: [x, y, 0] }],
      [SECOND + 0.6, { x: x + (tall ? 0 : 50), y, zoom: fill(free, tall ? 330 : 650, 330), pitch: 18, yaw: -4, blur: 40, focus: [x, y, 0] }],
      [SECOND + 2.6, all],
      [TAKE, all],
      [END, last],
    ];
    return free;
  }
  /** Where the smallest set words of the first page lie. */
  fine() {
    const at = [0.567, 0.985];
    return [this.x[this.first] + (at[0] - 0.5) * (S - 2 * BORDER), this.y[this.first] + (at[1] - 0.5) * (S - 2 * BORDER)];
  }
  far(i) {
    return Math.hypot(this.x[i] - this.x[this.first], this.y[i] - this.y[this.first]);
  }
  /** How the pages are answered at time t: T, and how far the second number has come to page i. */
  asked(t) {
    if (t >= END) return this.hand.T;
    return t < NEAR ? mix(1, 2, glide(t, FREE, FREE + 2.5)) : mix(2, 1, glide(t, STRICT, STRICT + 2.2));
  }
  second(i, t) {
    if (t >= END) return clamp(this.hand.two * 1.6 - (0.6 * this.far(i)) / this.w);
    return glide(t, SECOND + this.far(i) / 900 + 0.25 * chance(i), SECOND + 0.75 + this.far(i) / 900 + 0.25 * chance(i));
  }
  /** What the small AI can know of the red share of page i: from, to. */
  bounds(i, t) {
    const g = this.gaps[i],
      T = this.asked(t),
      u = this.second(i, t),
      one = u < 1 ? g.allows(T, false) : null,
      two = u > 0 ? g.allows(T, true) : null;
    return one && two ? one.map((v, k) => mix(v, two[k], u)) : (one ?? two);
  }
  /** The red share that is shown: it moves between the bounds, evenly for the eye: in the side of the block of four words. */
  shown(i, t, clock = t) {
    const [lo, hi] = this.bounds(i, t),
      [long, from] = this.pace[i],
      q = 0.5 + 0.5 * Math.cos(2 * Math.PI * ((clock - STRICT) / long + from));
    return clamp(1 - mix(Math.sqrt(1 - lo), Math.sqrt(1 - hi), q) ** 2, 0, 1);
  }
  open(i, t) {
    const [lo, hi] = this.bounds(i, t);
    return hi - lo;
  }
  known(t) {
    let n = 0;
    for (let i = 0; i < this.n; i++) n += this.open(i, t) <= STILL + 1e-9;
    return n;
  }
  at(t, { idle = 0 } = {}) {
    const { first, hand, print, cards } = this,
      yours = t >= END,
      clock = t + idle,
      T = this.asked(t),
      taken = glide(t, TAKE, END - 0.1),
      pages = [];
    let live = false;
    for (let i = 0; i < this.n; i++) {
      const one = i === first,
        fold = one ? glide(t, FOLD, FOLD + 1.5) : glide(t, FOLD + 0.1 + this.far(i) / 1500 + 0.2 * chance(i), FOLD + 1.6 + this.far(i) / 1500 + 0.2 * chance(i)),
        take = yours ? (i === hand.pick ? hand.u : i === hand.old ? 1 - hand.u : 0) : one ? taken : 0,
        g = this.gaps[i],
        o = { i, x: this.x[i], y: this.y[i], z: 0, w: S, alpha: 1, T: one || t >= NEAR ? T : 2, fold, live: one };
      if (!one) {
        // laid down one after the other while the camera goes up
        const at = LAY + 0.2 + this.far(i) / 1100 + 0.3 * chance(i),
          u = part(t, at, at + 0.9);
        o.alpha = clamp(u * 3);
        o.z = 60 * (1 - glide(u, 0, 1));
      } else if (t < DIVE) {
        o.up = [0, 1, 2, 3].map((k) => part(t, RISE + 0.36 * k, RISE + 0.36 * k + 0.75));
        o.grow = part(t, RISE + 1.7, RISE + 3.2);
        o.alpha = glide(t, RISE - 0.5, RISE + 0.5);
      }
      o.m = t > STRICT || yours ? this.shown(i, t, clock) : g.rest(o.T);
      if (this.calm && t > STRICT) [o.least, o.m] = this.bounds(i, t); // without motion: all that is open is pale
      if (t > STRICT && this.open(i, t) > 1e-6) live = true;
      // the saved number stands in the field as long as it holds
      const saved = glide(fold, 0.6, 1) * clamp(1 - 14 * (2 - o.T)),
        more = glide(this.second(i, t), 0.6, 1) * clamp(1 - 14 * (o.T - 1));
      if (saved > 0) o.number = [percent(g.rest(2)), saved];
      else if (more > 0) o.number = [percent(g.rest(1)), more];
      if (t < END && t > SECOND) o.z += 9 * Math.sin(Math.PI * this.second(i, t)) ** 2;
      // about one page: the others step back
      if (!one) o.alpha *= 1 - 0.88 * glide(t, NEAR + 0.4, NEAR + 1.8) * (1 - glide(t, WIDE, WIDE + 1.4));
      else o.z += 24 * glide(t, NEAR + 0.4, NEAR + 1.8) * (1 - glide(t, WIDE, WIDE + 1.4));
      if (take > 0) {
        o.x = mix(o.x, print.x, take);
        o.y = mix(o.y, print.y, take);
        o.z += 200 * Math.sin(Math.PI * take);
        o.w = mix(S, print.size, take);
        o.frame = take ** 6;
      }
      cards.set(i, { x: o.x, y: o.y, z: o.z, w: o.w, h: o.w, alpha: o.alpha, shade: o.alpha ** 2, front: -1, back: -1 });
      o.w *= 1 - (2 * BORDER) / S;
      o.z += 0.02 * o.w;
      pages.push(o);
    }
    // what is lifted is printed last
    pages.sort((p, q) => p.z - q.z || p.i - q.i);
    return {
      cam: this.view(t),
      cards,
      pages,
      words: this.words(t),
      say: yours ? { text: this.say(), alpha: 1, key: this.touched ? `${this.hand.to} ${this.hand.second} ${this.hand.pick}` : 'yours', loud: this.touched ? this.tell() : undefined } : saying(this.lines, t),
      live: (t >= END || !this.calm) && live && !this.calm,
    };
  }
  view(t) {
    return shot(this.shots, t);
  }

  /* ---------- your turn ---------- */
  say() {
    const { hand } = this;
    if (!this.touched) return `Pull “${this.gaps[hand.pick].w[0]}”: larger is strict, smaller is free.`;
    const n = this.known(END);
    return `${how(hand.T)}: ${b(n)} of ${this.n} pages stand still.`;
  }
  tick(dt, t) {
    const h = this.hand;
    if (t < END) {
      Object.assign(h, { T: 1, to: 1, two: 1, second: true, pick: this.first, old: -1, u: 1 });
      return false;
    }
    let live = false;
    if (h.u < 1) {
      h.time = Math.min(1, h.time + dt / 0.9);
      h.u = glide(h.time, 0, 1);
      live = true;
    }
    for (const [k, to] of [['T', h.to], ['two', +h.second]])
      if (h[k] !== to) {
        const step = dt / (k === 'two' ? 1.3 : 0.35);
        h[k] = Math.abs(to - h[k]) <= step ? to : h[k] + step * Math.sign(to - h[k]);
        live = true;
      }
    return live;
  }
  on(e, lens) {
    const [x, y] = lens.touch(e.clientX, e.clientY),
      { print } = this;
    if (Math.abs(x - print.x) < print.size / 2 && Math.abs(y - print.y) < print.size / 2) return 'print';
    const s = this.switch_(),
      k = s.x.findIndex((v, i) => x > v - s.size * 0.4 && x < v + s.long && Math.abs(y - s.y[i] + s.size * 0.3) < s.size * 0.85);
    if (k >= 0) return k ? 'two' : 'one';
    for (let i = 0; i < this.n; i++) if (Math.abs(x - this.x[i]) < CELL / 2 && Math.abs(y - this.y[i]) < CELL / 2) return i;
    return null;
  }
  hover(e, lens, t) {
    if (t < END) return '';
    const on = this.on(e, lens);
    return on === 'print' ? 'nwse-resize' : on === null ? '' : 'pointer';
  }
  down(e, lens, t) {
    if (t < END || this.on(e, lens) !== 'print') return false;
    Object.assign(this.hand, { held: true, x: e.clientX, y: e.clientY, from: this.hand.T });
    return true;
  }
  move(e, lens) {
    // the page hangs from its upper left corner: away from there the words grow, the guesses get stricter
    const h = this.hand,
      way = this.print.size * lens.see(this.print.x, this.print.y)[2] * 0.62,
      T = clamp(h.from - (e.clientX - h.x + e.clientY - h.y) / way, 1, 2);
    h.T = h.to = Math.round(T * 100) / 100;
    if (h.T < 1.02) h.T = h.to = 1;
    if (h.T > 1.98) h.T = h.to = 2;
    this.touched = true;
  }
  up() {
    this.hand.held = false;
    this.told?.();
  }
  tap(e, lens, t) {
    if (t < END) return false;
    const on = this.on(e, lens);
    if (on === 'one' || on === 'two') this.turn(on === 'two');
    else if (typeof on === 'number') this.choose(on);
    return true;
  }
  turn(second = !this.hand.second) {
    this.hand.second = second;
    this.touched = true;
    this.told?.();
  }
  choose(i) {
    const h = this.hand;
    if (i === h.pick) return;
    Object.assign(h, { old: h.pick, pick: i, u: 0, time: 0 });
    this.told?.();
  }
  key(e, t) {
    if (t < END) return false;
    const d = { ArrowDown: 0.1, ArrowUp: -0.1 }[e.key];
    if (!d) return false;
    this.hand.to = Math.round(clamp(this.hand.to + d, 1, 2) * 10) / 10;
    this.touched = true;
    this.told?.();
    return true;
  }
  /** The same in words. */
  tell() {
    const { pick, to, second } = this.hand,
      g = this.gaps[pick],
      [lo, hi] = g.allows(to, second),
      n = this.gaps.filter((g) => g.width(to, second) <= STILL + 1e-9).length;
    return `${how(to)}, ${second ? 'two numbers' : 'one number'}: ${n} of ${this.n} pages stand still. ${g.s} … ${g.w.slice(0, 4).join(', ')}; all other words between ${percent(lo)} and ${percent(hi)}.`;
  }

  /* ---------- words on the floor ---------- */
  /** Where the words "one number" and "two numbers" stand: above the sheet, on a tall picture beside the large page. */
  switch_() {
    const { tall, print } = this,
      size = 54,
      long = size * 6.1,
      x = this.w / 2 - 2 * long + size * 0.2,
      y = tall ? print.y + print.size / 2 - 14 : -this.h / 2 - 34;
    return tall ? { size, long, x: [0, 1].map(() => print.x + print.size / 2 + 34), y: [y - 1.7 * size, y] } : { size, long, x: [x, x + long], y: [y, y] };
  }
  /** A sentence in lines of at most `most` letters. */
  broken(s, most) {
    const out = [''];
    for (const w of s.split(' ')) (out.at(-1) + w).length > most && out.at(-1) ? out.push(w) : (out[out.length - 1] += (out.at(-1) && ' ') + w);
    return out;
  }
  words(t) {
    const out = [],
      { tall, first, print, hand } = this,
      x = this.x[first],
      y = this.y[first],
      ask = 1 - glide(t, LAY - 0.4, LAY + 0.5);
    if (ask > 0) {
      const size = tall ? 13.4 : 24;
      (tall ? ['Who ate the last', 'piece of'] : ['Who ate', 'the last', 'piece of']).forEach((s, k, l) =>
        out.push(
          tall
            ? { s, x: x - 50, y: y - 62 - (l.length - 1 - k) * size * 1.2, size, alpha: ask }
            : { s, x: x - 62, y: y + 50 - (l.length - 1 - k) * size * 1.25, size, align: 1, alpha: ask },
        ),
      );
      // the empty line
      const line = ask * (1 - glide(t, RISE - 0.3, RISE + 0.4));
      if (line > 0) for (let k = 0; k < 24; k++) out.push({ s: '—', x: x - 50 + (k * 100) / 24, y: y + 52.5, size: 6, alpha: line });
    }
    const yours = glide(t, END - 0.3, END);
    if (yours > 0) {
      const s = this.switch_();
      ['one number', 'two numbers'].forEach((w, k) => out.push({ s: w, x: s.x[k], y: s.y[k], size: s.size, colour: +hand.second === k ? 'ink' : 'blue', alpha: yours * (+hand.second === k ? 1 : 0.55) }));
      const size = tall ? 66 : 54,
        l = this.broken(this.gaps[hand.pick].s + ' …', tall ? 32 : 30);
      l.forEach((w, k) => out.push({ s: w, x: print.x - print.size / 2, y: print.y - print.size / 2 - 32 - (l.length - 1 - k) * size * 1.15, size, alpha: yours * hand.u }));
    }
    return out;
  }
  /** The card of the home sheet lands here, and goes: the first page is still empty. */
  get door() {
    return { x: this.x[this.first], y: this.y[this.first], w: S };
  }
}
