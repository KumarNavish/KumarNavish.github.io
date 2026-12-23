/* The film of the forecasts, as a pure function of time. One forecast says 62%; 160 copies of its forecaster, each a window, learn from the
 * same 60 days; the next morning is dry; so all 45 days come on which they said about the same, each with its real weather. In the end the
 * days and the forecast are the reader's own. Every number comes from the algorithm of the paper or from the weather of Seattle; only
 * houses, light and single drops are drawn freely. */
import { Cards, clamp, fill, mix, picture } from './stage.mjs';
import { chance as luck, freePart, glide, part, saying, shot } from './film.mjs';
import { Belief, normals, chance } from './published-maths.mjs';
import { PANE } from './windows.mjs';

const N = 160,
  CW = 96,
  CH = 74,
  DAYS = 60,
  OWN = 14, // the mornings in the reader's hand
  MONTHS = 'January February March April May June July August September October November December'.split(' '),
  WEEK = 'Sunday Monday Tuesday Wednesday Thursday Friday Saturday'.split(' '),
  ONE = 15; // 16 January 2015
const b = (n) => `<b>${n}</b>`,
  pc = (v) => Math.round(100 * v),
  LEAST = 8, // so many of the 160 are left out at either end when it says what most say
  MOST = N - 1 - LEAST;

/* ---------- the times ---------- */
const TELL = 3, // the number stands beside the one window; until then the title
  RISE = 5.6,
  GUESS = 5.9, // back to before the learning
  LEARN = 11.3, // the days fall onto the band, the camera goes along with them
  KNOW = 16.4,
  PART = 15.7, // the surest to the left, the least sure to the right
  MORNING = 21.2,
  COUNT = 27.4, // the 45 days come out of the sheet
  SPLIT = 30.7, // the wet ones to one side, the dry ones to the other
  END = 35.7, // the sentence to keep is read over the 45 days
  GIVE = 1.5, // then the reader's own days come: so long after the end, in the hand's time
  HERE = END + GIVE;
const calm = globalThis.matchMedia?.('(prefers-reduced-motion:reduce)') ?? {};
export const T = { learn: RISE, morning: MORNING, count: COUNT, end: END };

/* ---------- the reader's own days ---------- */
/** What the 160 learn from a row of days, the oldest first: was it wet on the day before, and on the day before that. The algorithm
 * of the paper from the same start as in the film, in fewer and larger steps to the same place. */
export function learned(wet, steps = 160, rho = 0.1) {
  const at = (i) => [wet[i - 1] ? 1 : -1, wet[i - 2] ? 1 : -1, 1],
    days = wet.map((_, i) => i).slice(2),
    l = new Belief(days.map(at), days.map((i) => +wet[i]), 1, [0, 0, 0], 1);
  while (l.t < steps) l.step(rho);
  return { l, next: at(wet.length) };
}
const Z = normals(N),
  /** What each of the 160 says about a day x. */
  say = ([m0, m1, m2, ...C], x) => Z.map((z) => chance([m0 + C[0] * z[0], m1 + C[1] * z[0] + C[2] * z[1], m2 + C[3] * z[0] + C[4] * z[1] + C[5] * z[2]], x));
/** The forecast for the day after the last one: what each of the 160 says, the surest rain first, their middle, and what most say. */
export function tomorrow(wet, ...o) {
  const { l, next } = learned(wet, ...o);
  return summed(say([...l.m, ...l.C], next));
}
function summed(all) {
  const p = [...all].sort((x, y) => y - x);
  return { p, middle: p.reduce((s, v) => s + v, 0) / N, from: p[MOST], to: p[LEAST] };
}
/** Why it says so: the same row, had only the last day been the other way round. */
export const instead = (wet) => tomorrow([...wet.slice(0, -1), +!wet.at(-1)]).middle;
/** The mornings that stand there before the reader has touched them: an example. */
export const EXAMPLE = [0, 0, 1, 1, 0, 0, 0, 1, 1, 1, 0, 0, 1, 0];

export class Rain {
  /** weather: weather.json; learned: forecast.json; now: the day of the reader */
  constructor(weather, learned, now = new Date()) {
    this.W = weather;
    this.L = learned;
    this.zero = Date.parse(weather.from);
    this.first = Math.round((Date.UTC(2015, 0, 1) - this.zero) / 864e5);
    const p = this.rain(ONE),
      { middle } = (this.now = summed(p));
    this.hero = p.findIndex((v) => pc(v) === 62);
    // before anybody has sorted them they lie as they come
    const mixed = Array.from({ length: N }, (_, i) => i).sort((i, j) => luck(i, 7) - luck(j, 7));
    this.mixed = [];
    mixed.forEach((i, k) => (this.mixed[i] = k));
    this.sorted = [];
    p.map((_, i) => i)
      .sort((i, j) => p[j] - p[i])
      .forEach((i, k) => (this.sorted[i] = k));
    // the days on which the middle of the 160 was 60 to 70%
    this.like = Array.from({ length: 365 }, (_, d) => d).filter((d) => {
      const m = summed(this.rain(d)).middle;
      return m >= 0.6 && m < 0.7;
    });
    this.wet = this.like.filter((d) => this.rained(d));
    this.dry = this.like.filter((d) => !this.rained(d));
    const M = this.like.length;
    this.all = N + M; // windows: first the 160, then the days; the first 14 of these become the reader's
    this.cards = new Cards(this.all + DAYS + 1);
    this.data = new Float32Array(8 * this.all);
    this.start(now);
    this.length = END;
    this.chapters = [
      { name: 'One forecast', at: 0, still: 5.0 },
      { name: '160 forecasters', at: T.learn, still: 18.2 },
      { name: 'The next morning', at: T.morning - 0.3, still: 23.0 },
      { name: '45 such days', at: T.count, still: 35.0 },
      { name: 'Your turn', at: END },
    ];
    this.lines = [
      [2.7, 5.6, `One forecast says ${b('62%')}.`],
      [6.3, 8.7, `Here are ${b(N)} forecasters, all beginners.`],
      [8.8, 11.3, 'At first they guess: each says something else.'],
      [11.5, 15.3, `Each learns from the same ${b(DAYS)} days.`],
      [16.2, 20.4, `Now they are much closer: about ${b(pc(middle) + '%')}.`],
      [21.3, 23.3, this.rained(ONE) ? 'Next morning, it rains.' : 'Next morning, it stays dry.'],
      [23.4, 25.4, 'Was the forecast wrong?'],
      [25.5, 27.6, 'One day cannot tell.'],
      [28.0, 30.6, `On ${b(M)} days it said 60 to 70%.`],
      [30.8, 33.1, `On ${b(this.wet.length)} of them, it rained.`],
      [33.2, 35.6, `${b(this.wet.length)} of ${b(M)}: that is ${b(Math.round((100 * this.wet.length) / M))} in 100.`],
    ];
    this.frame(1440, 900);
  }
  /* ---------- the forecasts ---------- */
  /** Two things of a day that anybody knows: did it rain, and how warm was it. */
  facts(t) {
    return [+this.W.wet[t] ? 1 : -1, (this.W.warm[t] - 16) / 7, 1];
  }
  /** The chance of rain on a day of 2015 that each of the 160 gives; learned: nine numbers, middle and spread. */
  rain(day, learned = this.L.year[day]) {
    return say(learned, this.facts(this.first + day - 1));
  }
  yes(day) {
    return this.rain(day).filter((v) => v > 0.5).length;
  }
  rained(day) {
    return +this.W.wet[this.first + day];
  }
  date(day) {
    const d = new Date(this.zero + (this.first + day) * 864e5);
    return `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]}`;
  }
  frame(w, h) {
    const tall = (this.tall = w < 0.8 * h),
      free = (this.free = freePart(w, h)),
      flat = !tall && free[2] / free[3] > 2.2; // a low window
    this.cols = tall ? 10 : 16;
    this.rows = N / this.cols;
    this.w = this.cols * CW - 8;
    this.h = this.rows * CH - 8;
    this.pitch = this.w / (DAYS + 1.4);
    this.tile = tall ? 66 : 62;
    this.band = -this.h / 2 - this.tile / 2 - 26; // the height of a day on the band
    const { cols, rows } = this,
      place = (k, down) => {
        const c = down ? Math.floor(k / rows) : k % cols,
          r = down ? k % rows : Math.floor(k / cols);
        return [(c + 0.5 - cols / 2) * CW, (r + 0.5 - rows / 2) * CH];
      };
    // the one window starts near the middle; its neighbour changes places with it
    const at = tall ? 74 : 86,
      was = this.mixed.indexOf(at),
      own = this.mixed[this.hero];
    this.mixed[was] = own;
    this.mixed[this.hero] = at;
    this.loose = this.mixed.map((k) => place(k));
    this.slots = Array.from({ length: N }, (_, k) => place(k, !tall));
    /* the 45 days: first as the year runs, then the wet ones beside the dry ones */
    const { like, wet, dry } = this,
      M = like.length,
      DW = 100,
      DH = tall ? 94 : 100,
      R = tall ? 6 : 4, // so many in a row on a phone, or in a column
      GAP = tall ? 100 : 70,
      grid = (k, n) => {
        const c = tall ? k % R : Math.floor(k / R),
          r = tall ? Math.floor(k / R) : k % R,
          l = Math.ceil(n / R);
        return [c - ((tall ? R : l) - 1) / 2, r - ((tall ? l : R) - 1) / 2];
      },
      long = (n) => Math.ceil(n / R) * (tall ? DH : DW),
      whole = long(wet.length) + GAP + long(dry.length),
      put = (k, n, mid) => {
        const [c, r] = grid(k, n);
        return tall ? [c * DW, r * DH + mid] : [c * DW + mid, r * DH];
      },
      sides = [[wet, (long(wet.length) - whole) / 2], [dry, (whole - long(dry.length)) / 2]];
    this.sides = sides.map(([list, mid], i) => ({ n: list.length, x: tall ? (-R / 2) * DW + 6 : mid - long(list.length) / 2 + 6, y: tall ? mid - long(list.length) / 2 - 2 : (-R / 2) * DH + 8, s: i ? 'dry' : 'rain' }));
    this.days1 = like.map((_, k) => put(k, M, 0));
    this.days2 = [];
    for (const [list, mid] of sides) list.forEach((d, k) => (this.days2[like.indexOf(d)] = put(k, list.length, mid)));
    /* your turn: the 14 mornings, the chance for tomorrow, and what each of the 160 says, small */
    const sc = (this.small = tall ? 0.436 : flat ? 0.5 : 0.62),
      sCols = tall ? 16 : flat ? 20 : 16,
      sRows = N / sCols,
      wide = tall ? 7 * CW : OWN * CW,
      sw = sCols * CW * sc,
      sh = sRows * CH * sc,
      strip = tall ? 2 * 122 : 122,
      head = tall ? 158 : 34,
      H = strip + head + sh,
      top = -H / 2 + 24;
    this.yours = { wide, top, strip, sc, sw, sh, y0: top + strip + head, H };
    this.mornings = Array.from({ length: OWN }, (_, k) => (tall ? [((k % 7) - 3) * CW, top + 33 + Math.floor(k / 7) * 122] : [(k - (OWN - 1) / 2) * CW, top + 33]));
    this.minis = Array.from({ length: N }, (_, k) => [wide / 2 - sw + (Math.floor(k / sRows) + 0.5) * CW * sc, this.yours.y0 + ((k % sRows) + 0.5) * CH * sc]);

    const [x, y] = this.loose[this.hero],
      near = (W, H, dx, o) => ({ x: x + (tall ? 0 : dx), y: y + (tall && dx ? 14 : 0), zoom: fill(free, tall ? 106 : W, H), focus: [x, y, 0], ...o }),
      top_ = this.band - this.tile / 2 - (tall ? 40 : 34),
      foot = this.h / 2 + (tall ? 0 : 52), // the numbers under the sorted sheet
      all = { x: 0, y: (top_ + foot) / 2, zoom: fill(free, this.w, foot - top_), blur: 26 },
      low = { ...all, y: 0, zoom: tall ? all.zoom * 1.02 : fill(free, this.w * 0.86, this.h * 0.86), pitch: 24, yaw: 0 },
      // beside the days as they fall: from the first to the last
      along = (x, o) => ({ x, y: this.band + (tall ? 190 : 120), zoom: tall ? fill(free, 420, 560) : fill(free, 700, 330), pitch: 33, yaw: 0, blur: 34, focus: [x, this.band + 30, 0], ...o }),
      ends = this.w / 2 - (tall ? 200 : 330),
      [mx, my] = this.slots[tall ? 75 : 74],
      close = { x: mx, y: my + 37, zoom: tall ? fill(free, 215, 280) : fill(free, 410, 215), blur: 42, focus: [mx, my, 0] },
      wideAll = tall ? R * DW : whole,
      highAll = tall ? whole + 40 : R * DH + 50,
      mid = tall ? -10 : -20,
      less = tall ? free[3] - 88 : free[3],
      zoom = fill([0, 0, free[2], less], wide, H);
    this.shots = [
      [0, near(116, 78, 0, { pitch: 40, yaw: -17, blur: 48 })],
      [TELL - 0.5, near(134, 86, 6, { pitch: 34, yaw: -12, blur: 48 })],
      [TELL + 0.9, near(200, 98, 34, { pitch: 30, yaw: -8, blur: 48 })],
      [RISE, near(206, 100, 34, { pitch: 26, yaw: -5, blur: 48 })],
      [RISE + 3, { ...low, focus: [0, 0, 0] }],
      [LEARN - 0.7, low],
      [LEARN + 1.1, along(-ends, { yaw: -6 })],
      [LEARN + 4.3, along(ends, { yaw: 6 })],
      [KNOW + 1.0, all],
      [MORNING - 0.7, all],
      [MORNING + 1.2, { ...close, pitch: 30, yaw: 8 }],
      [COUNT - 0.4, { ...close, yaw: -4, pitch: 27 }],
      [COUNT + 2.0, { x: 0, y: mid, zoom: fill(free, wideAll, highAll), pitch: 8, blur: 10 }],
      [SPLIT + 1.6, { x: 0, y: mid, zoom: fill(free, wideAll, highAll), pitch: 0 }],
      [END, { x: 0, y: mid, zoom: fill(free, wideAll, highAll), pitch: 0 }],
      [HERE - 0.05, { x: 0, y: tall ? 44 / zoom : 0, zoom }],
    ];
    return free;
  }
  at(t, { idle = 0 } = {}) {
    if (t >= END) t = END + Math.min(GIVE, this.hand.time);
    const { cards, data, tall, hero, L, like } = this,
      yours = t >= HERE,
      [hx, hy] = this.loose[hero],
      open = 1 - glide(t, RISE - 0.2, RISE + 2.6),
      // how many of the 60 days have been seen
      seen = clamp((t - LEARN - 0.6) / 0.06, 0, DAYS),
      k0 = Math.min(DAYS - 1, Math.floor(seen)),
      know = L.grow[k0].map((v, j) => mix(v, L.grow[k0 + 1][j], seen - k0)),
      now = this.rain(ONE, know),
      end = this.rain(ONE),
      mine = yours ? this.hand.shown : this.example.p,
      give = glide(t, END, HERE - 0.1);
    let n = 0;
    const window = (i, x, y, z, p, light, alpha, s, id = i) => {
      cards.set(i, { x, y, z, w: PANE.w * s, h: PANE.h * s, ink: 1, alpha });
      if (alpha > 0.003) data.set([x, y, z, p, id + 1, light, alpha, s], 8 * n++);
    };
    for (let i = 0; i < N; i++) {
      const k = this.sorted[i],
        [x0, y0] = this.loose[i],
        [x1, y1] = this.slots[k],
        late = PART + 0.4 * luck(i) + 0.25 * (tall ? y1 / this.h + 0.5 : x1 / this.w + 0.5),
        u = glide(t, late, late + 1.2);
      if (t >= END) {
        // small, what each says about the reader's tomorrow
        const [x, y] = this.minis[k];
        window(i, x, y, 0, mine[k], 0, glide(t, END + 0.5 + 0.4 * luck(i), END + 0.95 + 0.4 * luck(i)), this.small);
        continue;
      }
      // the one window is dry until the forecast speaks; then it shows what was learned, and then the guess it began with
      let p = i === hero ? mix(mix(0.36, end[i], glide(t, 2.1, 3.3)), now[i], glide(t, GUESS - 0.2, GUESS + 0.9)) : now[i];
      // the morning: the same weather in every window
      const m = MORNING + 0.35 * luck(i, 2),
        is = glide(t, m, m + 1.1);
      p = mix(p, this.rained(ONE) ? 0.93 : 0.1, is);
      // at the beginning the others make room for the one
      const far = Math.hypot(x0 - hx, y0 - hy) || 1,
        away = i === hero ? 1 : 1 + (open * 150 * Math.exp(-far / 900)) / far;
      window(i, mix(hx + (x0 - hx) * away, x1, u), mix(hy + (y0 - hy) * away, y1, u), 46 * (0.4 + luck(i, 4)) * Math.sin(Math.PI * u) ** 2, p, is, 1 - glide(t, COUNT + 0.1 + 0.5 * luck(i, 5), COUNT + 0.8 + 0.5 * luck(i, 5)), 1);
    }
    /* the days, each with its real weather; 14 of the places become the reader's */
    like.forEach((d, j) => {
      const i = N + j,
        id = this.sorted.indexOf(Math.round(((j + 0.5) * N) / like.length)),
        a = COUNT + 0.5 * luck(j, 6),
        u = glide(t, a, a + 1.6),
        c = SPLIT + 0.35 * luck(j, 1),
        v = glide(t, c, c + 1.3),
        [x0, y0] = this.slots[this.sorted[id]],
        [x1, y1] = this.days1[j],
        [x2, y2] = this.days2[j],
        wet = glide(t, a + 0.6 + 0.4 * luck(j), a + 1.5 + 0.4 * luck(j)) * this.rained(d);
      if (t < COUNT) return cards.set(i, { alpha: 0 });
      let x = mix(mix(x0, x1, u), x2, v),
        y = mix(mix(y0, y1, u), y2, v),
        z = 60 * (0.5 + luck(j, 4)) * (Math.sin(Math.PI * u) ** 2 + 0.6 * Math.sin(Math.PI * v) ** 2),
        p = mix(0.1, 0.93, wet),
        alpha = 1;
      const o = this.own.indexOf(j);
      if (o >= 0 && give > 0) {
        const g = glide(t, END + 0.03 * o, HERE - 0.5 + 0.03 * o);
        [x, y] = this.mornings[o].map((v, q) => mix(q ? y : x, v, g));
        z += 50 * Math.sin(Math.PI * g) ** 2;
        p = mix(p, EXAMPLE[o] ? 0.93 : 0.1, g);
        if (yours) {
          p = mix(0.1, 0.93, this.hand.look[o]);
          z = 16 * this.hand.up[o] + (this.touched ? 0 : 13 * Math.max(0, Math.sin(idle * 2.2 - o * 0.42)) ** 6);
        }
      } else alpha = 1 - glide(t, END + 0.3 * luck(j), END + 0.7 + 0.3 * luck(j));
      window(i, x, y, z, p, 1, alpha, 1, id);
    });
    this.days(t);
    return {
      cam: shot(this.shots, t), cards, floor: 1, words: this.words(t, idle), windows: { n, data: this.high(data.subarray(0, 8 * n), n), clock: 40 + t + idle }, live: true,
      say: t >= END ? { text: this.told(), alpha: 1, key: this.aloud(), loud: this.aloud() } : saying(this.lines, t),
    };
  }
  /** What is lifted is drawn last. */
  high(data, n) {
    const out = new Float32Array(8 * n),
      order = Array.from({ length: n }, (_, i) => i).sort((i, j) => data[8 * i + 2] - data[8 * j + 2] || i - j);
    order.forEach((i, k) => out.set(data.subarray(8 * i, 8 * i + 8), 8 * k));
    return out;
  }
  /** The band: the 60 days before, and after a gap the day itself, white until it has come. */
  days(t) {
    const { cards, pitch, band } = this,
      go = 1 - glide(t, COUNT - 0.2, COUNT + 0.8);
    for (let k = 0; k <= DAYS; k++) {
      const born = LEARN + 0.15 + 0.06 * k,
        u = part(t, born, born + 0.4),
        own = k === DAYS;
      cards.set(this.all + k, {
        x: -this.w / 2 + (k + 0.5 + (own ? 0.4 : 0)) * pitch, y: band, z: 70 * (1 - glide(u, -0.6, 1)), w: pitch * 0.9, h: this.tile, axis: Math.PI / 2, turn: -0.4 * (1 - glide(u, 0, 1)),
        front: picture(0, this.rained(ONE - DAYS + k)), ink: own ? glide(t, MORNING, MORNING + 0.8) : 1, pw: 0.94, ph: 0.97, alpha: go * (own ? glide(t, LEARN + 4.2, LEARN + 4.8) : clamp(u * 5)), shade: 0.8,
      });
    }
  }
  words(t, idle) {
    const [x, y] = this.loose[this.hero],
      alpha = clamp(Math.min((t - TELL - 0.4) / 0.4, (RISE + 0.5 - t) / 0.4)),
      { tall } = this,
      out = [];
    if (alpha > 0) {
      const [u, v, align] = tall ? [x, y + PANE.h / 2 + 24, 0.5] : [x + PANE.w / 2 + 11, y + 3, 0];
      out.push({ s: '62%', x: u, y: v, size: 20, alpha, align }, { s: 'rain', x: u + (tall ? 0 : 0.6), y: v + 14, size: 11, alpha, align, colour: 'ink2' });
    }
    // what the band is
    const go = 1 - glide(t, COUNT - 0.4, COUNT + 0.2),
      told = glide(t, LEARN + 0.7, LEARN + 1.3) * go;
    if (told > 0) out.push({ s: '60 days of weather', x: -this.w / 2 + 2, y: this.band - this.tile / 2 - 11, size: tall ? 38 : 27, alpha: told });
    // what the middle of the sorted sheet says
    if (!tall) {
      const mid = glide(t, KNOW + 0.6, KNOW + 1.3) * (1 - glide(t, MORNING - 0.7, MORNING - 0.1));
      if (mid > 0) out.push({ s: pc(this.now.middle) + '%', x: 0, y: this.h / 2 + 40, size: 38, align: 0.5, alpha: mid });
    }
    // the dates of the 45 days, and how many are on each side
    const dates = glide(t, COUNT + 1.7, COUNT + 2.4) * (1 - glide(t, END - 0.01, END + 0.3));
    if (dates > 0) {
      const split = [glide(t, SPLIT - 0.1, SPLIT + 0.2), glide(t, SPLIT + 1.3, SPLIT + 1.8)],
        a = dates * (t < SPLIT + 0.7 ? 1 - split[0] : split[1]),
        P = t < SPLIT + 0.7 ? this.days1 : this.days2;
      if (a > 0) this.like.forEach((d, j) => out.push({ s: this.date(d).replace(/(\w{3})\w*$/, '$1'), x: P[j][0], y: P[j][1] + 47, size: tall ? 13.5 : 12.5, align: 0.5, alpha: a, colour: 'ink2' }));
      if (split[1] > 0) for (const s of this.sides) out.push({ s: `${s.n} days: ${s.s}`, x: s.x - 6, y: s.y - (tall ? 14 : 28), size: tall ? 26 : 25, alpha: split[1] * dates });
    }
    const mine = glide(t, HERE - 0.5, HERE);
    if (mine > 0) this.labels(out, mine, t >= HERE ? this.hand.middle : this.example.middle);
    return out;
  }
  labels(out, alpha, middle) {
    const { tall, yours: Y, hand } = this,
      left = -Y.wide / 2;
    this.mornings.forEach(([x, y], k) => {
      const d = this.day(k - OWN + 1),
        here = this.keys && k === hand.pick;
      out.push({ s: k === OWN - 1 ? 'today' : WEEK[d.getDay()].slice(0, 3), x, y: y + 53, size: tall ? 23 : 19, align: 0.5, alpha, colour: here ? 'blue' : 'ink' });
      out.push({ s: `${d.getDate()} ${MONTHS[d.getMonth()].slice(0, 3)}`, x, y: y + 74, size: tall ? 20 : 16, align: 0.5, alpha, colour: here ? 'blue' : 'ink2' });
    });
    const day = WEEK[this.day(1).getDay()],
      big = `${pc(middle)}%`;
    const why = { s: this.why(), alpha };
    // nothing of this is sent or kept
    const own = { s: 'Your days stay with you.', size: 19, alpha, colour: 'ink2' };
    if (tall)
      out.push({ s: big, x: left - 3, y: Y.y0 - 34, size: 118, alpha }, { s: 'rain tomorrow,', x: left + 250, y: Y.y0 - 78, size: 34, alpha }, { s: day, x: left + 250, y: Y.y0 - 38, size: 34, alpha }, { ...why, x: left + 2, y: Y.top - 16, size: 25 }, { ...own, x: left + Y.wide, y: Y.top - 16, align: 1, size: 20 });
    else
      out.push({ s: big, x: left, y: Y.y0 + 0.5 * Y.sh + 10, size: 150, alpha }, { s: `rain tomorrow, ${day}`, x: left + 5, y: Y.y0 + 0.5 * Y.sh + 56, size: 28, alpha }, { ...why, x: left + 5, y: Y.y0 + 0.5 * Y.sh + 92, size: 23 }, { ...own, x: left + 5, y: Y.y0 + 0.5 * Y.sh + 122 });
  }

  /* ---------- your turn: the reader's own days ---------- */
  /** now: the day of the reader; the row of mornings ends with it. */
  start(now = this.date0) {
    this.date0 = now;
    // the 14 windows that fly there: seven wet ones and seven dry ones would be too much; the nearest in the row do
    this.own ??= Array.from({ length: OWN }, (_, k) => {
      const list = EXAMPLE[k] ? this.wet : this.dry;
      return this.like.indexOf(list[EXAMPLE.slice(0, k).filter((v) => v === EXAMPLE[k]).length]);
    });
    const f = (this.example ??= { ...tomorrow(EXAMPLE), instead: instead(EXAMPLE) });
    this.hand = { wet: [...EXAMPLE], look: [...EXAMPLE], up: EXAMPLE.map(() => 0), f, shown: f.p, middle: f.middle, pick: OWN - 1, time: 0 };
    this.touched = this.keys = false;
  }
  day(k) {
    const d = this.date0;
    return new Date(d.getFullYear(), d.getMonth(), d.getDate() + k, 12);
  }
  told() {
    if (!this.touched) return 'Tap your rainy mornings: what do they mean for tomorrow?';
    const n = pc(this.hand.f.middle);
    return `Tomorrow: ${b(n + '%')}. That means: of 100 such days, ${b(n)} ${n === 1 ? 'is' : 'are'} wet.`;
  }
  /** What the last day did: the forecast had it been the other way round. */
  why() {
    return `Had ${this.hand.wet[OWN - 1] ? 'today been dry' : 'it rained today'}: ${pc(this.hand.f.instead)}%.`;
  }
  /** Rain or none on morning k; everybody learns anew. */
  set(k) {
    const h = this.hand;
    h.wet[k] = +!h.wet[k];
    h.up[k] = 1;
    h.f = { ...tomorrow(h.wet), instead: instead(h.wet) };
    this.touched = true;
  }
  tick(dt, t) {
    const h = this.hand;
    if (t < END) {
      if (h.time) this.start();
      return false;
    }
    let live = h.time < GIVE;
    if (live) h.time = calm.matches ? GIVE : Math.min(GIVE, h.time + dt);
    const to = (v, w, s) => {
      if (v === w) return v;
      live = true;
      return Math.abs(v - w) < 0.002 ? w : v + (w - v) * (1 - Math.exp(-dt * s));
    };
    h.look = h.look.map((v, k) => to(v, h.wet[k], 10));
    h.up = h.up.map((v, k) => to(v, this.over === k ? 0.55 : 0, 6));
    h.shown = h.shown.map((v, k) => to(v, h.f.p[k], 5));
    h.middle = to(h.middle, h.f.middle, 5);
    return live;
  }
  find(e, lens) {
    const [x, y] = lens.touch(e.clientX, e.clientY);
    return this.mornings.findIndex(([a, c]) => Math.abs(x - a) < CW / 2 && y - c > -42 && y - c < 80);
  }
  hover(e, lens, t) {
    if (!this.here(t)) return '';
    const k = this.find(e, lens);
    this.over = e.pointerType === 'mouse' ? k : -1;
    return k >= 0 ? 'pointer' : '';
  }
  down(e, lens, t) {
    const k = this.here(t) ? this.find(e, lens) : -1;
    if (k < 0) return false;
    this.keys = false;
    this.set((this.hand.pick = k));
    return true;
  }
  /** The reader's days have come. */
  here(t) {
    return t >= END && this.hand.time >= GIVE;
  }
  tap(e, lens, t) {
    return t >= END;
  }
  key(e, t) {
    const d = { ArrowUp: -1, ArrowDown: 1 }[e.key];
    if (t < END || !d) return false;
    const h = this.hand;
    h.pick = (h.pick + d + OWN) % OWN;
    this.keys = true;
    return true;
  }
  /** The morning that the keys have chosen changes. */
  go() {
    this.keys = true;
    this.set(this.hand.pick);
  }
  /** What is read aloud: with the keys also which morning is chosen. */
  aloud() {
    return ((this.keys ? this.name(this.hand.pick) + ' ' : '') + this.told() + (this.touched ? ' ' + this.why() : '')).replace(/<\/?b>/g, '');
  }
  name(k) {
    const d = this.day(k - OWN + 1);
    return `${WEEK[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()]}: ${this.hand.wet[k] ? 'rain' : 'dry'}.`;
  }
  /** The card of the home sheet turns into the first window. */
  get door() {
    const [x, y] = this.loose[this.hero];
    return { x, y, w: PANE.w };
  }
}
