/* The film of the words, as a pure function of time. Eleven topics on paper strips along a line. From the line two bars grow: to the
 * left how often those write about it who answer hate, to the right how often those who post it. Lengths are exact, one scale for all.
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
  SECOND = 7.1,
  THERE = 9.0,
  REST = 11.6,
  END = 17.6;
const EXAMPLES = ['Swearing', 'Terrorism'];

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
    this.hand = { pick: -1, back: 1, x: 0, y: 0 };
    this.more = this.side.filter((s) => s < 0).length;
    this.length = END;
    this.chapters = [
      { name: 'One topic', at: 0, still: 6.6 },
      { name: 'Another', at: SECOND, still: 11.2 },
      { name: 'All eleven', at: REST, still: 17 },
      { name: 'Your turn', at: END },
    ];
    this.lines = [
      [2.6, 4.7, 'Who writes more about this?'],
      [5.4, 7.2, 'People who post hate.'],
      [7.7, 9.2, 'And about this?'],
      [9.9, 11.7, 'People who answer them.'],
      [14.2, 17.4, `Of ${this.n} topics, <b>${this.more}</b> belong to those who answer.`],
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
    const row = tall ? 82 : ROW,
      top = -((this.n - 1) / 2) * row;
    this.top = top - (tall ? 92 : 58);
    this.at_ = this.side.map((s, i) => [Math.sign(s) * (this.wide[i] / 2 + 7), top + i * row]);
    const [[, y0], [, y1]] = this.ex.map((i) => this.at_[i]),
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
      [REST, near(y1, wide, { pitch: 31, yaw: -2 })],
      [REST + 2.4, all],
      [END - 1.3, all],
      [END, tall ? settled(free, tall, 2 * this.half, foot - this.top + 34, flat) : all],
    ];
    this.all = all;
    return free;
  }
  /** When strip i comes down, and when its bars begin to grow. */
  when(i) {
    const k = this.ex.indexOf(i);
    return k === 0 ? [-9, FIRST] : k === 1 ? [SECOND + 0.3, THERE] : [REST + 0.2 + 0.06 * i, REST + 1.2 + 0.09 * i];
  }
  /** How long bar k of strip i is at time t (0: those who answer, 1: those who post): both set out together, equally fast, and each
   * stops at its own length. */
  bar(i, k, t) {
    const n = this.words[i][1 + k],
      from = this.when(i)[1],
      way = 1.25 * this.longest * glide(t, from, from + RACE);
    return t >= from + RACE ? n : Math.max(0, n - 4 * Math.log1p(Math.exp((n - way) / 4)));
  }
  /** Where strip i lies at time t: on the line, on its way, or on its side; and how much of its colour it has. */
  spot(i, t) {
    const [x, y] = this.at_[i],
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
      const p = this.spot(i, t);
      if (yours && i === hand.pick) {
        // in the hand; let go, it returns to where the numbers say
        const u = glide(hand.back, 0, 1);
        Object.assign(p, { x: mix(hand.x, p.x, u), y: mix(hand.y, p.y, u), z: 26 * (hand.up ?? 1) });
      }
      // the word in ink, and over it the same strip in the colour of its side
      const strip = { x: p.x, y: p.y, w: this.wide[i], h: this.high, spin: p.spin, axis: Math.PI / 2, turn: 0, ink: 1 };
      cards.set(i, { ...strip, z: p.z, front: picture(0, i), alpha: p.alpha, shade: 1 });
      for (const k of [0, 1]) {
        const w = this.bar(i, k, t) * this.unit;
        bars.set(i + k * this.n, { x: (k ? 1 : -1) * (w / 2), y: this.at_[i][1] + this.high / 2 + BAR / 2 + 1, z: 0.05, w, h: BAR, front: picture(0, 2 * this.n + k), alpha: +(w > 0.5), shade: 0, edge: 0, ink: k === +(this.side[i] > 0) ? 1 : 1 - 0.6 * p.tone });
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
    // whose bars they are, beside the two examples
    this.ex.forEach((i, k) => {
      const from = this.when(i)[1] + 0.8,
        to = k ? REST : SECOND,
        alpha = glide(t, from, from + 0.7) * (1 - glide(t, to - 0.1, to + 0.3)),
        y = this.at_[i][1] + (tall ? -52 : 4);
      if (alpha > 0) out.push({ s: 'They answer hate', x: -this.half + 66, y, size, colour: 'blue', alpha }, { s: 'They post hate', x: this.half - 66, y, size, align: 1, colour: 'red', alpha });
    });
    // how much more often, at the end of the longer bar
    this.words.forEach((_, i) => {
      const [, go] = this.when(i),
        k = +(this.side[i] > 0),
        one = this.ex.indexOf(i),
        said = one < 0 ? 0 : glide(t, go + RACE - 0.1, go + RACE + 0.3) * (1 - glide(t, (one ? REST : SECOND) - 0.1, (one ? REST : SECOND) + 0.3)),
        size = tall ? 24 : 22,
        end = this.bar(i, k, t) * this.unit + 9,
        y = this.at_[i][1] + this.high / 2 + BAR / 2 + 1 + size * 0.34,
        alpha = glide(t, REST + 2.6, REST + 3.2);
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
  told() {
    const { pick } = this.hand;
    if (pick < 0) return 'Take a word. It goes back to its side.';
    if (this.tall) return `${this.words[pick][0]}: <b>${this.times(pick)}</b> times as often.`; // its side says the rest
    return `${this.words[pick][0]}: <b>${this.times(pick)}</b> times as often by those who ${this.side[pick] < 0 ? 'answer' : 'post'}.`;
  }
  find(e, lens) {
    const [x, y] = lens.touch(e.clientX, e.clientY);
    return this.at_.findIndex(([a, b], i) => Math.abs(x - a) < Math.max(60, this.wide[i] / 2 + 6) && Math.abs(y - b) < this.high / 2 + 4);
  }
  tick(dt, t) {
    const h = this.hand;
    if (t < END) {
      h.pick = -1;
      return false;
    }
    if (h.pick < 0 || h.held || (h.back >= 1 && h.up <= 0)) return false;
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
    const [x, y] = this.at_[i],
      [a, b] = lens.touch(e.clientX, e.clientY);
    this.hand = { pick: i, held: true, back: 0, up: 1, x, y, dx: x - a, dy: y - b };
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
    this.hand.held = false;
  }
  tap(e, lens, t) {
    return t >= END;
  }
  key(e, t) {
    const d = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (t < END || !d) return false;
    this.choose((this.hand.pick + d + this.n) % this.n);
    return true;
  }
  choose(i) {
    const [x, y] = this.at_[i];
    this.hand = { pick: i, back: 0.5, up: 1, x, y };
    this.speak?.();
  }
  /** The card of the home sheet turns into the first strip. */
  get door() {
    return { x: 0, y: this.at_[this.ex[0]][1], w: this.wide[this.ex[0]] };
  }
}
