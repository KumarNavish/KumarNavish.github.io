/* The film of the words, as a pure function of time. Topics on paper strips along a line; three in the film, then eight more that the
 * visitor pushes to a side. From the line two bars grow: to the left how often those write about it who answer hate, to the right how often those who post it. Lengths are exact, one scale for all.
 * Where the longer bar is, there the strip goes. The numbers are read off a figure of the group's earlier preprint. */
import { Cards, clamp, fill, mix, picture } from './stage.mjs';
import { chance, freePart, glide, saying, settled, shot } from './film.mjs';

const HIGH = 1.42, // of a strip, and the white beside its word, in heights of the letters
  BESIDE = 1.16,
  ROW = 60,
  BAR = 12;
/* ---------- the times ---------- */
const FIRST = 4.1, // the two bars of the first word grow
  RACE = 1.5, // so long the longest bar takes
  SECOND = 7.4,
  THERE = 9.3,
  THIRD = 12.0,
  AGAIN = 12.9,
  REST = 15.0,
  END = 18.6;
const EXAMPLES = ['Swearing', 'Government', 'Law'],
  /* how the others lie until all are placed: the two sides mixed */
  MIXED = ['Religion', 'Envy', 'Ridicule', 'Terrorism', 'Pride', 'Hate', 'Leader', 'Negative emotion'],
  SETTLE = 2.2; // so long a word takes to its side, with its bars

export class Topics {
  /** words: [topic, how often those write about it who answer, and those who post]; wide(s): the width of s in letters' heights */
  constructor(words, wide = (s) => 0.53 * s.length) {
    this.words = [...words].sort((a, b) => b[1] / b[2] - a[1] / a[2]);
    this.n = words.length;
    this.side = this.words.map(([, a, b]) => Math.log2(b / a)); // below 0: those who answer
    this.long = this.words.map(([s]) => wide(s));
    this.ex = EXAMPLES.map((s) => this.words.findIndex(([w]) => w === s));
    this.longest = Math.max(...this.words.flatMap(([, a, b]) => [a, b]));
    this.cards = new Cards(2 * this.n);
    this.bars = new Cards(2 * this.n);
    this.rows = [...EXAMPLES, ...MIXED].map((s) => this.words.findIndex(([w]) => w === s));
    this.row = this.words.map((_, i) => this.rows.indexOf(i));
    this.reset();
    this.said = [SECOND, THIRD, REST]; // how long it stands there how much more often, for each of the three
    this.length = END;
    this.chapters = [
      { name: 'One topic', at: 0, still: 6.9 },
      { name: 'Two more', at: SECOND, still: 11.4 },
      { name: 'Eight are left', at: REST, still: 18 },
      { name: 'Your turn', at: END },
    ];
    this.lines = [
      [2.6, 4.7, 'Who writes more about this?'],
      [5.2, 7.4, 'People who post hate.'],
      [7.8, 9.8, 'And about this?'],
      [10.0, 12.1, 'People who answer them.'],
      [13.1, 15.2, 'And about law, too.'],
      [16.0, 18.5, 'Both write about everything, but not equally much.'],
    ];
    this.frame(1440, 900);
  }
  frame(w, h) {
    const tall = (this.tall = w < 0.8 * h),
      free = (this.free = freePart(w, h));
    this.size = tall ? 29 : 29; // of the letters
    this.high = HIGH * this.size;
    this.wide = this.long.map((l) => (l + BESIDE) * this.size);
    this.half = tall ? 330 : 610;
    this.unit = (this.half - (tall ? 58 : 66)) / this.longest; // of the bars; beside them their number
    const row = tall ? 75 : ROW,
      top = -((this.n - 1) / 2) * row;
    this.top = top - (tall ? 68 : 58);
    this.x = this.side.map((s, i) => Math.sign(s) * (this.wide[i] / 2 + 7)); // on its side
    this.first = this.row.map((k) => top + k * row); // until all are placed
    this.last = this.row.map((_, i) => top + i * row); // then in order
    const [y0, y1, y2] = this.ex.map((i) => this.first[i]),
      foot = -top + this.high / 2 + BAR,
      flat = { y: (this.top - 34 + foot) / 2, blur: 20 },
      all = settled(free, false, 2 * this.half, foot - this.top + 34, flat),
      near = (y, W, o) => ({ x: 0, y: y + 12, zoom: fill(free, W, tall ? 200 : 150), focus: [0, y, 0], blur: 40, ...o }),
      wide = 2 * this.half - 60;
    this.shots = [
      [0, near(y0, 330, { pitch: 48, yaw: 17, blur: 80, focus: [0, y0, 130] })], // the title: the word is still soft
      [2.6, near(y0, 320, { pitch: 42, yaw: 11 })],
      [FIRST - 0.2, near(y0, 330, { pitch: 41, yaw: 10 })],
      [FIRST + 1.6, near(y0, wide, { pitch: 34, yaw: 3 })],
      [SECOND, near(y0, wide, { pitch: 33, yaw: 1 })],
      [SECOND + 1.4, near(y1, 430, { pitch: 38, yaw: -9 })],
      [THERE, near(y1, 440, { pitch: 37, yaw: -8 })],
      [THERE + 1.5, near(y1, wide, { pitch: 32, yaw: -3 })],
      [THIRD, near(y1, wide, { pitch: 31, yaw: -2 })],
      [AGAIN + 0.6, near((y1 + y2) / 2, wide, { pitch: 29, yaw: -1 })],
      [REST, near((y1 + y2) / 2, wide, { pitch: 28, yaw: 0 })],
      [REST + 2, all],
      [END - 1.3, all],
      [END, tall ? settled(free, tall, 2 * this.half, foot - this.top + 34, { ...flat, y: flat.y - 4 }) : all],
    ];
    this.all = all;
    return free;
  }
  /** When strip i comes down, and when its bars begin to grow. */
  when(i) {
    const k = this.ex.indexOf(i);
    return k === 0 ? [-9, FIRST] : k === 1 ? [SECOND + 0.3, THERE] : k === 2 ? [THIRD, AGAIN] : [REST + 0.5 + 0.09 * this.row[i], Infinity];
  }
  /** How long bar k of strip i is at time t (0: those who answer, 1: those who post): both set out together, equally fast, and each
   * stops at its own length. */
  bar(i, k, t) {
    const n = this.words[i][1 + k],
      put = this.put.get(i);
    if (put) t = put.for;
    const from = put ? 0.35 : this.when(i)[1],
      way = 1.25 * this.longest * glide(t, from, from + RACE);
    return t >= from + RACE ? n : Math.max(0, n - 4 * Math.log1p(Math.exp((n - way) / 4)));
  }
  /** Where strip i lies at time t: on the line, on its way, or on its side; and how much of its colour it has. */
  spot(i, t) {
    const x = this.x[i],
      y = this.first[i],
      [come, go] = this.when(i),
      down = glide(t, come - 0.5, come + 0.5),
      u = glide(t, go + 0.75 * RACE, go + 0.75 * RACE + 0.9),
      lift = Math.sin(Math.PI * u) ** 2;
    return { x: x * u, y, z: 110 * (1 - down) + 24 * lift, alpha: clamp((t - come + 0.35) * 4), spin: (1 - u) * (chance(i, 3) - 0.5) * 0.1, tone: glide(u, 0.35, 0.95) };
  }
  at(t) {
    const { cards, bars, hand, tall } = this,
      out = [],
      yours = t >= END;
    this.words.forEach((_, i) => {
      const p = this.spot(i, t),
        put = yours && this.put.get(i);
      if (yours) p.y = this.y(i);
      if (put) {
        // let go, it slides to the side where it is written about more
        const u = glide(put.for, 0, 0.9);
        Object.assign(p, { x: mix(put.x, this.x[i], u), y: mix(put.y, p.y, u), z: 26 * (1 - glide(put.for, 0.6, 1)), spin: p.spin * (1 - u), tone: glide(u, 0.35, 0.95) });
      }
      if (yours && i === hand.pick) {
        // in the hand; let go in the middle, or if it has its side already, it goes back
        const u = glide(hand.back, 0, 1);
        Object.assign(p, { x: mix(hand.x, p.x, u), y: mix(hand.y, p.y, u), z: 26 * (hand.up ?? 1) });
      }
      // the word in ink, and over it the same strip in the colour of its side
      const strip = { x: p.x, y: p.y, w: this.wide[i], h: this.high, spin: p.spin, axis: Math.PI / 2, turn: 0, ink: 1 };
      cards.set(i, { ...strip, z: p.z, front: picture(0, i), alpha: p.alpha, shade: 1 });
      for (const k of [0, 1]) {
        const w = this.bar(i, k, t) * this.unit;
        bars.set(i + k * this.n, { x: (k ? 1 : -1) * (w / 2), y: (yours ? this.y(i) : this.first[i]) + this.high / 2 + BAR / 2 + 1, z: 0.05, w, h: BAR, front: picture(0, 2 * this.n + k), alpha: +(w > 0.5), shade: 0, edge: 0, ink: k === +(this.side[i] > 0) ? 1 : 1 - 0.6 * p.tone });
      }
      cards.set(i + this.n, { ...strip, z: p.z + 0.01, front: picture(0, i + this.n), alpha: p.alpha * p.tone, shade: 0, edge: 0 });
    });
    const names = glide(t, REST + 1.4, REST + 2.4),
      size = tall ? 31 : 33;
    if (names > 0)
      out.push(
        { s: tall ? 'They answer hate' : 'People who answer hate', x: -this.half, y: this.top, size, colour: 'blue', alpha: names },
        { s: tall ? 'They post hate' : 'People who post hate', x: this.half, y: this.top, size, align: 1, colour: 'red', alpha: names },
      );
    // whose bars they are, over the first of them
    const whose = glide(t, FIRST + 0.8, FIRST + 1.5) * (1 - glide(t, THIRD - 0.1, THIRD + 0.3)),
      above = this.first[this.ex[0]] + (tall ? -52 : 4);
    if (whose > 0) out.push({ s: 'They answer hate', x: -this.half + 66, y: above, size, colour: 'blue', alpha: whose }, { s: 'They post hate', x: this.half - 66, y: above, size, align: 1, colour: 'red', alpha: whose });
    // how much more often, at the end of the longer bar
    this.words.forEach((_, i) => {
      const [, go] = this.when(i),
        k = +(this.side[i] > 0),
        one = this.ex.indexOf(i),
        put = this.put.get(i),
        from = this.said[one],
        said = one < 0 ? 0 : glide(t, go + RACE - 0.1, go + RACE + 0.3) * (1 - glide(t, from - 0.1, from + 0.3)),
        size = tall ? 24 : 22,
        end = this.bar(i, k, t) * this.unit + 9,
        y = (yours ? this.y(i) : this.first[i]) + this.high / 2 + BAR / 2 + 1 + size * 0.34,
        alpha = put ? glide(put.for, 1.5, 2) : one < 0 ? 0 : glide(t, REST + 2, REST + 2.6);
      if (said > 0) out.push({ s: `${this.times(i)} times as often`, x: (k ? 1 : -1) * (end - 9), y: y + 30, size: tall ? 28 : 27, align: k, colour: 'ink2', alpha: said });
      if (alpha > 0) out.push({ s: `${this.times(i)}×`, x: (k ? 1 : -1) * end, y, size, align: 1 - k, colour: 'ink2', alpha });
    });
    return {
      cam: shot(this.shots, t), cards: [bars, cards], words: out, floor: 1,
      middle: [0, this.top - (tall ? -34 : 14), -this.top - (tall ? 30 : 14), 1],
      say: yours ? { text: this.told(), alpha: 1, key: 'yours' } : saying(this.lines, t),
    };
  }
  /** How many times as often the side that leads writes about topic i. */
  times(i) {
    return (2 ** Math.abs(this.side[i])).toFixed(1);
  }

  /** Draws the picture of a strip on a canvas: first all words in ink, then all in the colours of their sides; last the two colours. */
  paint(k, c, w, h) {
    if (k >= 2 * this.n) {
      c.fillStyle = k > 2 * this.n ? '#cf3517' : '#3f5bc0';
      return c.fillRect(0, 0, w, h);
    }
    const i = k % this.n,
      px = h / HIGH;
    c.fillStyle = k < this.n ? '#14182b' : this.side[i] < 0 ? '#3f5bc0' : '#cf3517';
    c.font = `400 ${px}px Fraunces`;
    c.setTransform(w / ((this.long[i] + BESIDE) * px), 0, 0, 1, 0, 0);
    c.fillText(this.words[i][0], (BESIDE / 2) * px, h / 2 + 0.33 * px);
    c.setTransform(1, 0, 0, 1, 0, 0);
  }

  /* ---------- your turn ---------- */
  reset() {
    this.put = new Map(); // the words that the visitor has pushed: { for: seconds since then, x, y: from where }
    this.hand = { pick: -1, back: 1, up: 0, x: 0, y: 0 };
    this.sorted = 0; // how far all have gone into their order
    this.rest = 0; // seconds since the last word lies on its side
    this.again = false; // a word was taken after all had their side
  }
  y(i) {
    return mix(this.first[i], this.last[i], glide(this.sorted, 0, 1));
  }
  /** Has word i got its side? */
  has(i) {
    return this.ex.includes(i) || this.put.has(i);
  }
  /** Which topics those who post write about more often. */
  get theirs() {
    return this.words.filter((_, i) => this.side[i] > 0).map(([w]) => w);
  }
  told() {
    const { pick } = this.hand,
      open = this.n - EXAMPLES.length - this.put.size;
    if (pick >= 0 && !this.has(pick)) return `${this.words[pick][0]}: who writes more about it?`;
    if (pick >= 0 && !(open === 0 && this.sorted > 0 && !this.again)) return `${this.words[pick][0]}: those who ${this.side[pick] < 0 ? 'answer' : 'post hate'}, <b>${this.times(pick)}</b> times as often as the others.`;
    if (open === 0) return `Those who post hate: <b>${this.theirs.length}</b> topics, all insults or bad feelings.`;
    return 'Push each word to a side: who writes more about it?';
  }
  /** Word i is let go on a side; it slides to the one where it is written about more. */
  push(i, x = 0, y = this.y(i)) {
    this.put.set(i, { for: 0, x, y });
    this.hand = { pick: i, back: 1, up: 0, x, y };
    this.speak?.();
  }
  find(e, lens) {
    const [x, y] = lens.touch(e.clientX, e.clientY);
    return this.words.findIndex((_, i) => Math.abs(x - (this.has(i) ? this.x[i] : 0)) < Math.max(60, this.wide[i] / 2 + 6) && Math.abs(y - this.y(i)) < this.high / 2 + 8);
  }
  tick(dt, t) {
    const h = this.hand;
    if (t < END) {
      if (this.put.size || h.pick >= 0) this.reset();
      return false;
    }
    let live = false;
    for (const p of this.put.values())
      if (p.for < SETTLE) {
        p.for += dt;
        live = true;
      }
    if (this.put.size === MIXED.length && this.sorted < 1) {
      // all lie on their sides: after a moment they go into their order, and the sentence is about all
      if (![...this.put.values()].some((p) => p.for < SETTLE)) this.rest += dt;
      if (this.rest > 1.4) {
        const first = this.sorted === 0;
        this.sorted = Math.min(1, this.sorted + dt / 1.6);
        this.again = false;
        if (first) this.speak?.();
      }
      live = true;
    }
    if (h.pick < 0 || h.held || (h.back >= 1 && h.up <= 0)) return live;
    h.back = Math.min(1, h.back + dt / 0.9);
    if (h.back >= 1) h.up = Math.max(0, h.up - dt * 5);
    return true;
  }
  hover(e, lens, t) {
    return t >= END && this.find(e, lens) >= 0 ? 'grab' : '';
  }
  down(e, lens, t) {
    const i = t >= END ? this.find(e, lens) : -1;
    if (i < 0) return false;
    const x = this.has(i) ? this.x[i] : 0,
      y = this.y(i),
      [a, b] = lens.touch(e.clientX, e.clientY);
    if (this.put.has(i)) this.put.get(i).for = SETTLE;
    this.hand = { pick: i, held: true, back: 0, up: 1, x, y, x0: x, dx: x - a, dy: y - b };
    this.again = true;
    this.speak?.();
    return true;
  }
  move(e, lens) {
    const h = this.hand,
      [a, b] = lens.touch(e.clientX, e.clientY);
    h.x = a + h.dx;
    h.y = b + h.dy;
  }
  up() {
    const h = this.hand;
    h.held = false;
    if (!this.has(h.pick) && Math.abs(h.x) > 36) this.push(h.pick, h.x, h.y);
  }
  tap(e, lens, t) {
    return t >= END;
  }
  /** By keyboard: up and down take a word, left and right push it. */
  key(e, t) {
    if (t < END) return false;
    const { pick } = this.hand,
      d = { ArrowDown: 1, ArrowUp: -1 }[e.key],
      s = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
    if (s && pick >= 0 && !this.has(pick)) {
      this.push(pick, 90 * s);
      return true;
    }
    if (!d) return false;
    const order = this.sorted ? this.words.map((_, i) => i) : this.rows;
    this.choose(order[(order.indexOf(pick) + d + this.n) % this.n]);
    return true;
  }
  /** The next word that has no side yet; then all, one after the other. */
  another() {
    const open = this.rows.find((i) => !this.has(i) && i !== this.hand.pick) ?? this.rows.find((i) => !this.has(i));
    this.choose(open ?? (this.hand.pick + 1) % this.n);
  }
  choose(i) {
    this.again = true;
    this.hand = { pick: i, back: 0.5, up: 1, x: this.has(i) ? this.x[i] : 0, y: this.y(i) };
    this.speak?.();
  }
  /** The card of the home sheet turns into the first strip. */
  get door() {
    return { x: 0, y: this.first[this.ex[0]], w: this.wide[this.ex[0]] };
  }
}
