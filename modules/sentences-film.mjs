/* The film of the 160 sentences, as a pure function of time. The area of every word is its chance, exactly, at every moment.
 * T is where the dial stands: 1 is the AI as it comes, below it careful, above it daring. A small AI is given the four likeliest words and one
 * number for all the others, as they are at daring. From that it knows the four at every T, but how much the others are worth only between
 * two bounds (gap.mjs): between these two its red moves. The movement shows what is not known, not something that happens by chance.
 * The second number is taken in the middle of the dial (1): there both pages are the same again. */
import { Cards, clamp, fill, flip, mix } from './stage.mjs';
import { chance, freePart, glide, part, saying, settled, shot } from './film.mjs';

const CELL = 108, // a place of the sheet, in units of the floor
  S = 100, // a page on it
  BORDER = 0.03, // and its white border
  U = 0.2; // one unit of the visitor's place: so small that the dots of the floor are seen there
export const DRAWS = 20,
  CAREFUL = 0.6, // the ends of the visitor's dial
  DARING = 1.5;
const b = (n) => `<b>${n}</b>`;
export const percent = (x) => (x >= 0.0095 ? Math.round(100 * x) : 'under 1') + '%';
/** Numbers between 0 and 1 by chance, always the same ones for the same start. */
export const dice = (seed) => () => {
  let t = (seed = (seed + 0x6d2b79f5) | 0);
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};

/* ---------- the times ---------- */
const RISE = 4.3, // the words come out of the page
  DRAW = [7.6, 9.7], // one is drawn
  DESK = 11.6, // the dial comes, and twenty draws
  DOWN = 13.0, // to careful
  UP = 15.2, // to daring
  KID = 17.5, // the draws go, the page of the small AI comes, empty
  SEND = 19.9, // four words and a number go over
  STRICT = 22.6, // back to the middle
  SECOND = 27.3, // the second number
  WIDE = 29.7, // all pages
  TAKE = 33.0, // the visitor's place
  END = 35.4;
export const T = { dial: DESK, small: KID, careful: STRICT, end: END };

export class Sentences {
  /** gaps: the sentences (Gap); first: the one of the film */
  constructor(gaps, first) {
    Object.assign(this, { gaps, first, n: gaps.length });
    this.cards = new Cards(this.n + 1); // the last one is the page of the big AI
    this.slips = new Cards(DRAWS); // the visitor's twenty
    this.knob = new Cards(1);
    const sure = gaps.reduce((a, g, i) => (g.shares(CAREFUL)[0] > gaps[a].shares(CAREFUL)[0] ? i : a), 0);
    // the visitor's sentences: the second one is the one of which the AI is surest, the others come in no order
    this.order = [...Array(this.n).keys()].sort((i, j) => (j === first) - (i === first) || (j === sure) - (i === sure) || chance(i, 7) - chance(j, 7));
    this.length = END;
    this.chapters = [
      { name: 'What comes next?', at: 0, still: 9.3 },
      { name: 'Careful or daring', at: T.dial, still: 17.2 },
      { name: 'A small AI', at: T.small, still: 22.1 },
      { name: 'Both the same', at: T.careful, still: 29.3 },
      { name: 'Your turn', at: T.end },
    ];
    this.rest();
    this.frame(1440, 900);
    const roll = dice(3);
    this.luckyOnes = DRAW.map(() => this.pick(first, 1, roll()));
    // the twenty draws of the film: the same twenty numbers by chance at each place of the dial
    this.stages = [1, CAREFUL, DARING].map((T) => this.hand.chance.map((u) => this.pick(first, T, u)));
    const [one, two, three] = gaps[first].w;
    this.lines = [
      [2.6, 4.6, 'What comes next?'],
      [5.0, 7.2, 'A big AI gives every word a chance.'],
      [7.5, 9.5, 'Then it draws one.'],
      [9.7, 11.7, 'Draw again: another word.'],
      [12.7, 15.0, `Careful: almost always ${one}, ${two} or ${three}.`],
      [15.3, 17.4, 'Daring: almost any word can come.'],
      [17.7, 19.8, 'A small AI on your phone learns this page.'],
      [20.1, 22.4, 'It gets four words, one number for all others.'],
      [22.6, 24.8, 'Turn the dial back: how much is red?'],
      [24.9, 27.1, 'The small AI cannot know.'],
      [27.4, 29.6, 'One more number, and both pages are the same.'],
      [30.8, 33.2, `So it is with all ${b(this.n)} sentences.`],
    ];
    this.pace = Array.from({ length: this.n }, (_, i) => [2.7 + 1.5 * chance(i, 3), chance(i, 5)]);
    this.pace[first] = [2.4, 0];
  }
  /** Which word is drawn if chance says u (0 to 1): its place in the list, or -1 for one that is not in it. */
  pick(i, T, u) {
    const g = this.gaps[i],
      p = g.shares(T);
    for (let k = 0; k < g.w.length; k++) if ((u -= p[k]) < 0) return /[\p{L}\p{N}]/u.test(g.w[k]) ? k : -1;
    return -1;
  }

  /* ---------- the place ---------- */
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
    // the place of the dial, left of the sheet: the page of the big AI, the dial and twenty slips; for a time the small page lies there
    const W = (tall ? 1000 : 1884) * U,
      H = (tall ? 1310 : 790) * U,
      left = -this.w / 2 - 70 - W,
      top = -H / 2,
      X = (v) => left + v * U,
      Y = (v) => top + v * U,
      size = (tall ? 410 : 560) * U,
      head = tall ? 320 : 140;
    this.big = { x: left + size / 2, y: Y(head) + size / 2, size };
    this.kid = { x: X(tall ? 795 : 1277), y: this.big.y, size };
    this.desk = tall
      ? { left, top, W, H, head: 140 * U, size: 60, room: 990, dial: [X(70), X(930), Y(196)], slip: [238 * U, 96 * U, 16 * U, 4, left, Y(768)], say: [[X(470), Y(480)], [X(470), Y(600)]], names: Y(800) }
      : { left, top, W, H, head: head * U, size: 49, room: 685, dial: [X(730), X(1824), Y(44)], slip: [236 * U, 128 * U, 16 * U, 5, X(640), Y(head)], say: [[left, Y(768)], [X(640), Y(768)]], names: Y(768) };
    const { x, y } = this.big;
    const free = (this.free = freePart(w, h)),
      z = (W, H) => fill(free, W * size, H * size),
      at = (dx, dy) => ({ x: x + dx * size, y: y + dy * size }),
      ask = tall ? { ...at(0, -0.26), zoom: z(1.22, 1.9) } : { ...at(-0.58, 0.01), zoom: z(2.56, 1.28) },
      desk = { x: left + W / 2, y: 0, zoom: fill(free, W, H) },
      pair = tall ? { x: left + W / 2, y: Y(480), zoom: z(1000 / 410, 2) } : desk,
      all = { zoom: fill(free, this.w, this.h), blur: 40 },
      soft = tall ? 14 : 30,
      last = tall ? settled(free, tall, W, H, { x: left + W / 2, y: 0, blur: 0 }) : { ...desk, blur: 0 };
    this.last = last;
    this.shots = [
      [0, { ...ask, zoom: ask.zoom * 0.9, pitch: 48, yaw: tall ? -7 : -13, blur: 90, focus: [x, y, 1.9 * size] }], // the title: the words are still soft
      [2.7, { ...ask, zoom: ask.zoom * (tall ? 0.95 : 1), pitch: 43, yaw: tall ? -5 : -8, blur: soft, focus: [x, y, 0] }],
      [RISE + 0.6, { ...ask, pitch: 40, yaw: tall ? -4 : -6, blur: soft }],
      [DESK, { ...ask, zoom: ask.zoom * 1.05, pitch: 32, yaw: -2, blur: soft }],
      [DESK + 1.6, { ...desk, pitch: 22, yaw: 4, blur: soft / 2 }],
      [KID, { ...desk, zoom: desk.zoom * 1.02, pitch: 16, yaw: -2, blur: soft / 2 }],
      [KID + 1.8, { ...pair, pitch: 18, yaw: 3, blur: soft / 2 }],
      [WIDE, { ...pair, zoom: pair.zoom * 1.02, pitch: 8, yaw: -2, blur: soft / 2 }],
      [WIDE + 2.2, all],
      [TAKE, all],
      [END - 0.05, last],
    ];
    return free;
  }
  far(i) {
    return Math.hypot(this.x[i] - this.x[this.first], this.y[i] - this.y[this.first]);
  }
  /** Where the dial stands at time t. */
  asked(t) {
    if (t >= END) return this.hand.T;
    if (t < UP) return mix(1, CAREFUL, glide(t, DOWN, DOWN + 1.0));
    return t < STRICT ? mix(CAREFUL, DARING, glide(t, UP, UP + 1.2)) : mix(DARING, 1, glide(t, STRICT, STRICT + 1.3));
  }
  /** How far the second number has come to page i: first to the one of the film, then to all others. */
  second(i, t) {
    const at = i === this.first ? SECOND + 0.75 : WIDE + 0.9 + this.far(i) / 900 + 0.25 * chance(i);
    return glide(t, at, at + 0.75);
  }
  /** What the small AI can know of the red share of page i: from, to. */
  bounds(i, t) {
    const g = this.gaps[i],
      T = Math.max(1, this.asked(t)),
      u = this.second(i, t),
      real = g.rest(T);
    return g.guess(T, DARING).map((v) => mix(v, real, u));
  }
  /** The red share that is shown: it moves between the bounds. It starts at the largest, where the dial has left it. */
  shown(i, t, clock = t) {
    const [lo, hi] = this.bounds(i, t),
      [long, from] = this.pace[i];
    return mix(hi, lo, 0.5 - 0.5 * Math.cos(2 * Math.PI * (Math.max(0, clock - STRICT - 1.3) / long + from)));
  }
  /** A page of the print layer from its card: inside the white border. */
  static inside(o) {
    return { ...o, w: o.w * (1 - 2 * BORDER), z: o.z + 0.02 * o.w };
  }
  /** Where word k of a page lies on the floor, and how large its letters are: from the print layer, if there is one. */
  spot(page, k) {
    const [x, y, w, h] = this.cell?.(page, k) ?? [0.4, 0.4, 0.2, 0.2],
      s = page.size * (1 - 2 * BORDER);
    return [page.x + (x + w / 2 - 0.5) * s, page.y + (y + h / 2 - 0.5) * s, Math.min(h, (0.95 * w) / this.wide(this.gaps[page.i].w[k] ?? '')) * s];
  }
  at(t, { idle = 0 } = {}) {
    const { first, cards, big, kid, gaps, hand } = this,
      yours = t >= END,
      clock = t + idle,
      T = this.asked(t),
      pages = [],
      lift = [];
    let live = false;
    // the page of the big AI: always all of it. While the camera is over all pages, it and the dial are not there
    const off = glide(t, WIDE + 0.4, WIDE + 1.4) * (1 - glide(t, TAKE + 0.4, TAKE + 1.4)),
      here = { i: yours ? hand.i : first, x: big.x, y: big.y, z: 0, w: big.size, alpha: glide(t, RISE - 0.5, RISE + 0.4), T, whole: true };
    if (t < DRAW[0]) {
      here.up = [0, 1, 2, 3].map((k) => part(t, RISE + 0.3 * k, RISE + 0.3 * k + 0.75));
      here.grow = part(t, RISE + 1.4, RISE + 2.9);
    }
    here.alpha *= yours ? hand.u : 1 - off;
    cards.set(this.n, { x: big.x, y: big.y, z: 0, w: big.size, h: big.size, alpha: yours ? 1 : here.alpha, shade: yours ? 1 : glide(here.alpha, 0.4, 1), front: -1, back: -1 });
    pages.push(Sentences.inside(here));
    // the pages of the small AI
    const come = glide(t, KID + 0.2, KID + 1.2),
      home = glide(t, WIDE, WIDE + 2.0),
      gone = glide(t, TAKE - 0.1, TAKE + 0.8);
    for (let i = 0; i < this.n; i++) {
      const one = i === first,
        there = one ? come : glide(t, WIDE + 0.6 + 0.2 * chance(i, 2), WIDE + 1.4 + 0.2 * chance(i, 2)),
        o = { i, x: this.x[i], y: this.y[i], z: 0, w: S, alpha: clamp(there * 3), T: yours ? 1 : T, fold: 1 };
      if (one) {
        o.x = mix(kid.x, o.x, home);
        o.y = mix(kid.y, o.y, home);
        o.w = mix(kid.size, S, home);
        o.z = 0.5 * big.size * (1 - come) + 40 * Math.sin(Math.PI * home) ** 2;
        o.up = [0, 1, 2, 3].map((k) => +(t >= SEND + 0.25 * k + 0.9));
        o.fold = glide(t, SEND + 1.75, SEND + 2.15);
      } else o.w *= there;
      o.w *= 1 - gone;
      if (!(o.alpha > 0) || gone === 1) {
        cards.set(i, { x: o.x, y: o.y, z: 0, w: S, h: S, alpha: 0, shade: 0 });
        continue;
      }
      const [lo, hi] = this.bounds(i, t);
      o.m = this.shown(i, t, clock);
      if (t > STRICT && hi - lo > 1e-6) {
        live = true;
        if (this.calm) o.m = hi;
        o.least = lo;
      }
      const more = this.second(i, t);
      if (!one || t > WIDE) o.z += 9 * Math.sin(Math.PI * more) ** 2;
      cards.set(i, { x: o.x, y: o.y, z: o.z, w: o.w, h: o.w, alpha: o.alpha, shade: o.alpha, front: -1, back: -1 });
      pages.push(Sentences.inside(o));
    }
    // what is lifted is printed last
    pages.sort((p, q) => p.z - q.z || p.i - q.i);
    if (t > SEND && t < SEND + 2.1) for (let k = 0; k < 4; k++) this.over(t, k, SEND + 0.25 * k, lift);
    if (t > SEND && t < SEND + 2.1) this.over(t, 4, SEND + 1.15, lift);
    if (t > SECOND && t < SECOND + 1) this.over(t, 4, SECOND, lift);
    const beat = yours && !this.touched && !this.calm ? idle % 5 : 0;
    this.table(t, beat, 1 - off);
    return {
      cam: shot(this.shots, t),
      cards: [cards, this.slips, this.knob],
      pages,
      words: this.words(t, lift, beat, 1 - off),
      say: yours ? { text: this.say(), alpha: 1, key: this.touched ? `${hand.i} ${hand.to} ${hand.roll}` : 'yours', loud: this.touched ? this.tell() : undefined } : saying(this.lines, t),
      live: (!yours && live && !this.calm) || (beat > 1.1 && beat < 2.9),
      later: yours && !this.touched && !this.calm ? (beat <= 1.1 ? 1.15 - beat : 6.15 - beat) : 0,
    };
  }
  /** What is sent: word k from page to page, or how much is red (4). */
  over(t, k, at, out) {
    const { big, kid, first, gaps } = this,
      T = this.asked(t),
      u = part(t, at, at + 0.9),
      e = glide(u, 0, 1);
    if (u <= 0 || u >= 1) return;
    const from = { ...big, i: first, T, whole: true },
      m = gaps[first].rest(T),
      high = (p) => p.y + (0.5 - m / 2) * p.size,
      [a, z] = k < 4 ? [this.spot(from, k), this.spot({ ...from, ...kid }, k)] : [big, kid].map((p) => [p.x, high(p), 0.16 * p.size]),
      size = mix(a[2], z[2], e) * 1.05;
    out.push({ s: k < 4 ? gaps[first].w[k] : percent(m), x: mix(a[0], z[0], e), y: mix(a[1], z[1], e) + 0.3 * size, z: 0.1 * big.size * Math.sin(Math.PI * e) + 0.03 * big.size, size, align: 0.5, top: true, colour: k < 4 ? 'ink' : 'red', alpha: k < 4 ? 1 : clamp(8 * u) * clamp(8 - 8 * u) });
  }

  /* ---------- your turn ---------- */
  rest() {
    this.hand = { i: this.first, T: 1, to: 1, roll: 5, u: 1, was: Array(DRAWS).fill(undefined), f: Array(DRAWS).fill(1), held: false };
    this.luck();
    this.hand.now = this.hand.chance.map((u) => this.pick(this.first, 1, u));
    this.touched = false;
  }
  /** Twenty new numbers by chance. The dial does not change them: only what they mean. */
  luck() {
    const roll = dice(this.hand.roll);
    this.hand.chance = Array.from({ length: DRAWS }, roll);
  }
  /** Each slip turns over if another word is drawn on it now, one after the other. */
  deal(all) {
    const h = this.hand;
    h.chance.forEach((u, j) => {
      const k = this.pick(h.i, h.to, u);
      if (!all && k === h.now[j]) return;
      if (h.f[j] >= 0.5) h.was[j] = h.now[j]; // a slip that is just turning up goes on
      h.now[j] = k;
      h.f[j] = all ? -0.09 * j : h.f[j] < 0.5 ? h.f[j] : -0.02 * j;
    });
  }
  /** What is on slip j at time t: { v: how far it has come, k: the word, was: the one before, u: how far it has turned over }. */
  slipAt(j, t) {
    const { hand } = this;
    if (t >= END - 0.95) return { v: glide(t, END - 0.95 + 0.02 * j, END - 0.4 + 0.02 * j), k: t < END || hand.f[j] >= 0.5 ? hand.now[j] : hand.was[j], u: t < END ? 1 : clamp(hand.f[j]) };
    const at = DESK + 0.35 + 0.035 * j,
      v = glide(t, at, at + 0.6) * (1 - glide(t, KID + 0.01 * j, KID + 0.4 + 0.01 * j)),
      up = t >= UP,
      [was, k] = this.stages.slice(+up, up + 2),
      turn = (up ? UP : DOWN) + 0.35 + 0.045 * j,
      u = was[j] === k[j] ? 1 : part(t, turn, turn + 0.75);
    return { v, u: u || 1, k: u < 0.5 ? was[j] : k[j] };
  }
  /** The dial, and the slips, which fall where they lie. */
  table(t, beat, on) {
    const { hand } = this,
      [w, h, gap, cols, left, top] = this.desk.slip,
      a = glide(t, DESK + 0.2, DESK + 1.0) * on;
    for (let j = 0; j < DRAWS; j++) {
      const { v, u } = this.slipAt(j, t),
        pose = flip(u, w, 2, 0.1);
      this.slips.set(j, { x: left + w / 2 + (j % cols) * (w + gap), y: top + h / 2 + Math.floor(j / cols) * (h + gap), w: w * v, h: h * v, alpha: +(v > 0.02), shade: v, front: -1, back: -1, ...pose, z: pose.z + (t < KID ? 0.5 * this.big.size * (1 - v) : 0) });
    }
    const s = 88 * U * a;
    this.knob.set(0, { x: this.dialAt(t, beat), y: this.desk.dial[2], z: (hand.held ? 16 : 5) * U, w: s, h: s, alpha: +(a > 0.02), shade: 1, front: -1, back: -1, frame: 1, vx: 0.03, vy: 0.03, vw: 0.94, vh: 0.94 });
  }
  /** Where the dial stands on the floor; before it is touched it stirs a little. */
  dialAt(t = END, beat = 0) {
    const [a, z] = this.desk.dial;
    return mix(a, z, (this.asked(t) - CAREFUL) / (DARING - CAREFUL)) + 0.07 * (z - a) * Math.sin(2 * Math.PI * part(beat, 1.2, 2.8)) * Math.sin(Math.PI * part(beat, 1.2, 2.8));
  }
  /** What is on the slips: how many different words, how many that are not among the 48, and the most frequent one. */
  tally() {
    const n = new Map();
    for (const k of this.hand.now) {
      const w = k < 0 ? '' : this.gaps[this.hand.i].w[k].toLowerCase();
      n.set(w, (n.get(w) ?? 0) + 1);
    }
    const rare = n.get('') ?? 0;
    n.delete('');
    const [top, most] = [...n].sort((a, z) => z[1] - a[1])[0] ?? ['', 0];
    return { words: n.size, rare, top, most };
  }
  say() {
    if (!this.touched) return `Pull the dial. Can you make the AI say the same word ${DRAWS} times?`;
    const { words, rare, top, most } = this.tally(),
      { to } = this.hand,
      many = `${b(words)} different word${words === 1 ? '' : 's'}`;
    if (most === DRAWS) return `All ${b(DRAWS)} say “${top}”. Careful is good if the answer should stay the same.`;
    if (to < 0.85) return `${2 * most < DRAWS * 1.2 ? 'Even careful it is not sure' : 'Careful'}: ${b(most)} of ${DRAWS} say “${top}”. Is it surer of another sentence?`;
    if (most >= 0.8 * DRAWS) return `${to > 1.2 ? 'Even daring' : 'In between'}: ${b(most)} of ${DRAWS} say “${top}”. Of this word it is very sure.`;
    if (to > 1.2) return `Daring: ${many}${rare ? `, ${b(rare)} time${rare === 1 ? '' : 's'} something else` : ''}. Good for ideas, not for facts.`;
    return `In between: ${many} in ${DRAWS} draws. So ask again, and the answer may change.`;
  }
  tell() {
    const g = this.gaps[this.hand.i];
    return `${this.say().replace(/<\/?b>/g, '')} ${g.s} … ${this.hand.now.map((k) => (k < 0 ? 'something else' : g.w[k])).join(', ')}.`;
  }
  tick(dt, t) {
    const h = this.hand;
    if (t < END) {
      if (this.touched) this.rest();
      return false;
    }
    let live = false;
    if (h.T !== h.to) {
      const d = h.to - h.T;
      h.T = Math.abs(d) < 0.003 ? h.to : h.T + d * (1 - Math.exp(-dt * 14));
      live = true;
    }
    if (h.u < 1) {
      h.u = Math.min(1, h.u + dt / 0.6);
      live = true;
    }
    for (let j = 0; j < DRAWS; j++)
      if (h.f[j] < 1) {
        h.f[j] = Math.min(1, h.f[j] + dt / 0.75);
        live = true;
      }
    return live;
  }
  set(T) {
    const h = this.hand,
      to = Math.round(clamp(T, CAREFUL, DARING) * 50) / 50;
    this.touched = true;
    if (to === h.to) return;
    h.to = to;
    this.deal();
    if (!h.held) this.told?.();
  }
  /** Another twenty. */
  again() {
    this.hand.roll++;
    this.luck();
    this.touched = true;
    this.deal(true);
    this.told?.();
  }
  /** Another sentence: the next one, in no order. */
  other() {
    const h = this.hand;
    h.i = this.order[(this.order.indexOf(h.i) + 1) % this.n];
    h.u = 0;
    this.again();
  }
  on(e, lens) {
    const [x, y] = lens.touch(e.clientX, e.clientY),
      { dial, slip, say, size, left, top, head, W, H } = this.desk;
    if (x > dial[0] - 60 * U && x < dial[1] + 60 * U && Math.abs(y - dial[2]) < 60 * U) return 'dial';
    const [w, h, gap, cols, sx, sy] = slip;
    if (Math.abs(y - say[0][1] + 16 * U) < 38 * U && x > say[0][0] - 10 * U && x < say[0][0] + 420 * U) return 'other';
    if (Math.abs(y - say[1][1] + 16 * U) < 38 * U && x > say[1][0] - 10 * U && x < say[1][0] + 340 * U) return 'again';
    if (x > sx && x < sx + cols * (w + gap) && y > sy && y < sy + (DRAWS / cols) * (h + gap)) return 'again';
    if (x > left && x < left + (this.tall ? W : this.big.size) && y > top - 40 * U && y < top + head) return 'other'; // the sentence itself
    return '';
  }
  hover(e, lens, t) {
    if (t < END) return '';
    const on = this.on(e, lens);
    return on === 'dial' ? 'ew-resize' : on ? 'pointer' : '';
  }
  down(e, lens, t) {
    if (t < END || this.on(e, lens) !== 'dial') return false;
    this.hand.held = true;
    this.move(e, lens);
    return true;
  }
  move(e, lens) {
    const [a, z] = this.desk.dial;
    this.set(mix(CAREFUL, DARING, (lens.touch(e.clientX, e.clientY)[0] - a) / (z - a)));
  }
  up() {
    this.hand.held = false;
    this.told?.();
  }
  tap(e, lens, t) {
    if (t < END) return false;
    const on = this.on(e, lens);
    if (on === 'again') this.again();
    if (on === 'other') this.other();
    return true;
  }
  key(e, t) {
    if (t < END) return false;
    const d = { ArrowDown: -0.1, ArrowUp: 0.1 }[e.key];
    if (d) this.set(this.hand.to + d);
    return !!d;
  }

  /* ---------- words on the floor ---------- */
  /** How wide a word is at size 1: measured by the page, or else about so much. */
  wide(s) {
    return this.measure?.(s) ?? 0.48 * s.length;
  }
  /** The sentence above its page, in as many lines as it needs there. */
  above(g) {
    const { room, size } = this.desk,
      out = [''];
    for (const w of (g.s + '\u00a0…').split(' ')) {
      const longer = (out.at(-1) && out.at(-1) + ' ') + w;
      if (out.at(-1) && this.wide(longer) * size > room) out.push(w);
      else out[out.length - 1] = longer;
    }
    return out;
  }
  words(t, out, beat, on) {
    const { tall, big, first, gaps, hand, desk } = this,
      { x, y, size } = big,
      ask = 1 - glide(t, DESK - 0.1, DESK + 0.6),
      dashes = (x0, x1, y, s, alpha) => {
        const n = Math.round((x1 - x0) / (0.7 * s));
        for (let k = 0; k <= n; k++) out.push({ s: '—', x: mix(x0, x1 - s, k / n), y, size: s, alpha });
      };
    if (ask > 0) {
      const l = tall ? ['Who ate the last', 'piece of'] : ['Who ate', 'the last', 'piece of'],
        s = (tall ? 0.134 : 0.24) * size,
        up = tall ? 0 : 0.3 * size * glide(t, DRAW[0] - 0.5, DRAW[0] + 0.3),
        base = tall ? y - 0.62 * size : y + 0.5 * size,
        end = x - (tall ? 0.5 : 0.62) * size;
      l.forEach((w, k) => out.push({ s: w, x: end, y: base - up - (l.length - 1 - k) * s * 1.22, size: s, align: tall ? 0 : 1, alpha: ask }));
      // the empty line, first where the page comes, then where a word is missing
      const wait = 1 - glide(t, RISE - 0.3, RISE + 0.3),
        gap = tall ? [x + 0.06 * size, x + 0.5 * size] : [end - 0.86 * size, end];
      if (wait > 0) dashes(x - 0.5 * size, x + 0.5 * size, y + 0.525 * size, 0.06 * size, wait);
      const line = ask * glide(t, DRAW[0] - 0.4, DRAW[0] + 0.1);
      if (line > 0) dashes(gap[0], gap[1], base + 0.06 * size, 0.035 * size, line);
      // a word is drawn, out of its place on the page into the gap; the one before goes back
      DRAW.forEach((at, k) => {
        const next = DRAW[k + 1] ?? DESK - 0.45,
          way = (a, z) => glide(t, at + a, at + z) * (1 - glide(t, next + 0.45 - z, next + 0.45 - a)), // first down, then across: not over the sentence
          [e, down] = [way(0.35, 0.95), way(0.1, 0.6)];
        if (down <= 0) return;
        const from = this.spot({ ...big, i: first, T: 1, whole: true }, this.luckyOnes[k]),
          z = mix(from[2] * 1.05, s, e);
        out.push({ s: gaps[first].w[this.luckyOnes[k]], x: mix(from[0], (gap[0] + gap[1]) / 2, e), y: mix(from[1] + 0.3 * from[2], base, tall ? e : down), z: 0.1 * size * Math.sin(Math.PI * down) + 0.03 * size * (1 - e), size: z, align: 0.5, top: true, colour: 'blue', alpha: ask * clamp(6 * down) });
      });
    }
    const dial = glide(t, DESK + 0.5, DESK + 1.2) * on;
    if (dial > 0) {
      const yours = glide(t, END - 0.7, END - 0.15),
        pair = glide(t, SEND + 0.2, SEND + 0.8),
        g = gaps[t >= END ? hand.i : first],
        l = this.above(g),
        put = (o) => o.alpha > 0.004 && out.push({ align: 0, ...o });
      l.forEach((s, k) => put({ s, x: desk.left, y: desk.top + desk.head - (30 + (l.length - 1 - k) * desk.size * 1.12) * U, size: desk.size * U, alpha: dial * (t >= END ? hand.u : 1) }));
      const [from, to, high] = desk.dial,
        knob = this.dialAt(t, beat);
      if (knob - 54 * U > from) dashes(from - 10 * U, knob - 54 * U, high + 8 * U, 26 * U, dial);
      if (knob + 54 * U < to) dashes(knob + 54 * U, to + 10 * U, high + 8 * U, 26 * U, dial);
      put({ s: 'careful', x: from - 10 * U, y: high + 82 * U, size: 46 * U, colour: 'ink2', alpha: dial });
      put({ s: 'daring', x: to + 10 * U, y: high + 82 * U, size: 46 * U, align: 1, colour: 'ink2', alpha: dial });
      ['another sentence', 'draw again'].forEach((s, k) => put({ s, x: desk.say[k][0], y: desk.say[k][1], size: 46 * U, colour: 'blue', alpha: yours }));
      if (t < TAKE) {
        // whose page it is, and how much of it is red
        const T = this.asked(t),
          real = percent(g.rest(T)),
          known = t < STRICT ? 1 - glide(t, STRICT - 0.3, STRICT) : glide(this.second(first, t), 0.5, 1),
          name = (s, x, alpha) => put({ s, x: x - size / 2, y: desk.names, size: 46 * U, alpha: alpha * dial * (1 - glide(t, WIDE - 0.1, WIDE + 0.3)) });
        name(`big AI: ${real} red`, x, pair);
        name('small AI', this.kid.x, glide(t, KID + 0.8, KID + 1.4) * (1 - glide(t, SEND + 1.8, SEND + 1.95)));
        name(`small AI: ${real} red`, this.kid.x, glide(t, SEND + 1.95, SEND + 2.1) * known);
        name('small AI: ? red', this.kid.x, t < STRICT ? 0 : glide(t, STRICT, STRICT + 0.3) * (1 - glide(this.second(first, t), 0, 0.5)));
      }
      const [w, h, gap, cols, left, top] = desk.slip;
      for (let j = 0; j < DRAWS; j++) {
        const { v, u, k } = this.slipAt(j, t),
          alpha = glide(v, 0.6, 1) * glide(Math.abs(2 * u - 1), 0.45, 0.8),
          X = left + w / 2 + (j % cols) * (w + gap),
          Y = top + h / 2 + Math.floor(j / cols) * (h + gap),
          z = 4 * U + (t < KID ? 0.5 * big.size * (1 - v) : 0);
        if (k === undefined || !(alpha > 0)) continue;
        if (k < 0) ['something', 'else'].forEach((s, r) => put({ s, x: X, y: Y + (r ? 34 : -4) * U, z, size: 38 * U, align: 0.5, top: true, colour: 'red', alpha }));
        else {
          const s = g.w[k],
            fit = Math.min(62 * U, (0.84 * w) / this.wide(s));
          put({ s, x: X, y: Y + 0.3 * fit, z, size: fit, align: 0.5, top: true, alpha });
        }
      }
    }
    return out;
  }
  /** The card of the home sheet lands here, and goes: the page is still empty. */
  get door() {
    return { x: this.big.x, y: this.big.y, w: this.big.size };
  }
}
