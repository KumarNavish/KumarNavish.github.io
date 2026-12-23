/* The film of the forecasts, as a pure function of time. 160 forecasts for the same day, each a window: the surer it says rain, the
 * darker its sky and the denser its rain; the sun where it says dry. All of them have learned from the same 60 days, which lie as a
 * band above them. Every number comes from the algorithm of the paper; only houses, light and single drops are drawn freely. */
import { Cards, clamp, fill, mix, picture } from './stage.mjs';
import { chance as luck, freePart, glide, part, saying, shot } from './film.mjs';
import { normals, chance } from './published-maths.mjs';
import { PANE } from './windows.mjs';

const N = 160,
  CW = 96,
  CH = 74,
  DAYS = 60,
  MONTHS = 'January February March April May June July August September October November December'.split(' '),
  ONE = 72, // 14 March
  AGREE = 83, // 25 March
  SPLIT = 134; // 15 May
const b = (n) => `<b>${n}</b>`;

/* ---------- the times ---------- */
const TELL = 3, // the number stands beside the one window; until then the title
  RISE = 6,
  GUESS = 6.3, // back to before the learning
  LEARN = 10.6, // the days fall onto the band, the camera goes along with them
  KNOW = 15.9,
  PART = 18.5, // rain to one side, sun to the other
  DOWN = 21.1, // the camera goes down to where rain and sun meet
  MORNING = 23,
  NEXT = 25.6, // low over the windows, on to another day
  THEN = 29.2, // and to a third
  RISEN = 32.9, // up again
  END = 36.2;
export const T = { learn: RISE, sure: KNOW, days: NEXT, end: END };

export class Rain {
  /** weather: weather.json; learned: forecast.json */
  constructor(weather, learned) {
    this.W = weather;
    this.L = learned;
    this.zero = Date.parse(weather.from);
    this.first = Math.round((Date.UTC(2015, 0, 1) - this.zero) / 864e5);
    this.z = normals(N);
    const p = this.rain(ONE);
    this.hero = p.findIndex((v) => Math.round(100 * v) === 62);
    // before anybody has sorted them they lie as they come
    const mixed = Array.from({ length: N }, (_, i) => i).sort((i, j) => luck(i, 7) - luck(j, 7));
    this.mixed = [];
    mixed.forEach((i, k) => (this.mixed[i] = k));
    this.order = p.map((v, i) => i).sort((i, j) => p[j] - p[i]);
    this.sorted = [];
    this.order.forEach((i, k) => (this.sorted[i] = k));
    this.cards = new Cards(N + DAYS + 6);
    this.data = new Float32Array(7 * N);
    this.kept = new Map();
    this.hand = { day: SPLIT, speed: 0 };
    this.length = END;
    this.chapters = [
      { name: 'One forecast', at: 0, still: 5.8 },
      { name: '160 forecasts', at: T.learn, still: 14.2 },
      { name: 'Do they agree?', at: T.sure, still: 20.9 },
      { name: 'Other days', at: T.days, still: 32.4 },
      { name: 'Your turn', at: END },
    ];
    this.lines = [
      [2.7, 6.1, `One forecast says ${b('62%')}.`],
      [7.2, 10.2, 'Here are 160. At first, they only guess.'],
      [10.7, 14.6, 'Then each learns from the same 60 days.'],
      [15.6, 18.5, 'Still they do not all agree.'],
      [19.0, 21.6, `${b(this.yes(ONE))} of 160 say rain.`],
      [23.0, 25.7, 'Next morning, it rained.'],
      [27.0, 29.5, `On 25 March, ${b(this.yes(AGREE))} of 160 said rain.`],
      [31.0, 33.2, `On 15 May, only ${b(this.yes(SPLIT))} did.`],
      [33.4, 36.1, 'The more they agree, the surer the forecast.'],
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
    const x = this.facts(this.first + day - 1),
      [m0, m1, m2, ...C] = learned;
    return this.z.map((z) => chance([m0 + C[0] * z[0], m1 + C[1] * z[0] + C[2] * z[1], m2 + C[3] * z[0] + C[4] * z[1] + C[5] * z[2]], x));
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
  /** The forecasts of a day with the surest rain first. */
  row(day) {
    if (!this.kept.has(day)) this.kept.set(day, this.rain(day).sort((a, c) => c - a));
    return this.kept.get(day);
  }
  frame(w, h) {
    const tall = (this.tall = w < 0.8 * h),
      free = (this.free = freePart(w, h));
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
    // the one window starts near the middle; its neighbours change places with it
    const at = tall ? 74 : 86,
      was = this.mixed.indexOf(at),
      own = this.mixed[this.hero];
    this.mixed[was] = own;
    this.mixed[this.hero] = at;
    this.loose = this.mixed.map((k) => place(k));
    // sorted: rain on the left, sun on the right; on a tall picture rain above, sun below
    this.slots = Array.from({ length: N }, (_, k) => place(k, !tall));
    const [x, y] = this.loose[this.hero],
      near = (W, H, dx, o) => ({ x: x + (tall ? 0 : dx), y: y + (tall && dx ? 14 : 0), zoom: fill(free, tall ? 106 : W, H), focus: [x, y, 0], ...o }),
      top = this.band - this.tile / 2 - (tall ? 40 : 34),
      all = { x: 0, y: (top + this.h / 2) / 2, zoom: fill(free, this.w, this.h / 2 - top), blur: 26 },
      low = { ...all, y: 0, zoom: tall ? all.zoom * 1.02 : fill(free, this.w * 0.86, this.h * 0.86), pitch: 24, yaw: 0 },
      // beside the days as they fall: from the first to the last
      along = (x, o) => ({ x, y: this.band + (tall ? 190 : 120), zoom: tall ? fill(free, 420, 560) : fill(free, 700, 330), pitch: 33, yaw: 0, blur: 34, focus: [x, this.band + 30, 0], ...o }),
      ends = this.w / 2 - (tall ? 200 : 330),
      // low over the place where one forecast lies beside the next
      over = (k, dx, dy, W, H, o) => {
        const [X, Y] = this.slots[k];
        return { x: X + dx, y: Y + dy, zoom: tall ? fill(free, H * 0.95, W * 0.85) : fill(free, W, H), blur: 42, focus: [X, Y, 0], ...o };
      },
      meet = over(this.yes(ONE) - 1, 0, 37, tall ? 330 : 410, tall ? 222 : 215, { pitch: tall ? 30 : 32, yaw: 9 }),
      // 25 March: the one that says dry lies in the last corner
      last = over(N - 1, tall ? -70 : -96, tall ? -100 : -50, 400, tall ? 310 : 205, { pitch: 40, yaw: -14 }),
      // 15 May: where rain and sun meet
      edge = tall ? over(this.yes(SPLIT) - 1, -430, 60, 520, 380, { pitch: 40, yaw: 10 }) : over(this.yes(SPLIT) - 1, 60, -300, 600, 300, { pitch: 42, yaw: 12, blur: 34, focus: [this.slots[this.yes(SPLIT) - 1][0], 90, 0] });
    // in your turn a phone has more words at the top and below: the sheet makes room for them
    const less = fill([0, 0, free[2], free[3] - 88], this.w, this.h / 2 - top),
      yours = tall ? { ...all, zoom: less, y: top + (free[3] / 2 - 6) / less } : all;
    this.shots = [
      [0, near(116, 78, 0, { pitch: 40, yaw: -17, blur: 48 })],
      [TELL - 0.5, near(134, 86, 6, { pitch: 34, yaw: -12, blur: 48 })],
      [TELL + 0.9, near(200, 98, 34, { pitch: 30, yaw: -8, blur: 48 })],
      [RISE, near(206, 100, 34, { pitch: 26, yaw: -5, blur: 48 })],
      [RISE + 3, { ...low, focus: [0, 0, 0] }],
      [RISE + 3.3, low],
      [LEARN + 1.1, along(-ends, { yaw: -6 })],
      [LEARN + 4.7, along(ends, { yaw: 6 })],
      [KNOW + 1.3, all],
      [DOWN, all],
      [MORNING + 0.1, meet],
      [NEXT - 0.4, { ...meet, yaw: -3, pitch: 28 }],
      [NEXT + 2.4, last],
      [THEN - 0.2, { ...last, yaw: -10, pitch: 38 }],
      [THEN + 2.2, edge],
      [RISEN - 0.1, { ...edge, yaw: 6, pitch: 40 }],
      [END - 0.7, yours],
    ];
    this.all = all;
    return free;
  }
  /** The day that is forecast at time t; between two days the band moves on. */
  dayAt(t) {
    if (t >= END) return this.hand.day;
    return mix(mix(ONE, AGREE, glide(t, NEXT, NEXT + 1.9)), SPLIT, glide(t, THEN - 0.1, THEN + 2.1)) || ONE;
  }
  at(t, { idle = 0 } = {}) {
    const { cards, data, tall, hero, L } = this,
      day = this.dayAt(t),
      d0 = Math.min(363, Math.floor(day + 1e-6)),
      f = clamp(day - d0),
      soft = glide(f, 0.3, 0.7),
      yours = t >= NEXT,
      [hx, hy] = this.loose[hero],
      open = 1 - glide(t, RISE - 0.2, RISE + 2.6),
      // how many of the 60 days have been seen
      seen = clamp((t - LEARN - 0.75) / 0.066, 0, DAYS),
      k0 = Math.min(DAYS - 1, Math.floor(seen)),
      know = L.grow[k0].map((v, j) => mix(v, L.grow[k0 + 1][j], seen - k0)),
      now = yours ? null : this.rain(ONE, know),
      end = yours ? null : this.rain(ONE),
      a = yours && this.row(d0),
      z = yours && this.row(Math.min(364, d0 + 1));
    for (let i = 0; i < N; i++) {
      // from the first other day on, a place shows the forecast of its rank: which of the 160 it is does not matter
      const k = this.sorted[i],
        [x0, y0] = this.loose[i],
        [x1, y1] = this.slots[k],
        late = PART + 0.5 * luck(i) + 0.25 * (tall ? y1 / this.h + 0.5 : x1 / this.w + 0.5),
        u = glide(t, late, late + 1.25);
      let p, light = 0;
      if (yours) p = mix(a[k], z[k], soft);
      else {
        // the one window is dry until the forecast speaks; then it shows what was learned, and then the guess it began with
        p = i === hero ? mix(mix(0.36, end[i], glide(t, 2.1, 3.3)), now[i], glide(t, GUESS - 0.2, GUESS + 0.9)) : now[i];
      }
      if (t > MORNING && t < NEXT + 1.6) {
        // the morning: the same weather in every window
        const m = MORNING + 0.35 * luck(i, 2),
          is = glide(t, m, m + 1.1) * (1 - glide(t, NEXT + 0.1, NEXT + 1.1));
        light = is;
        p = mix(p, this.rained(ONE) ? 0.93 : 0.1, is);
      }
      // at the beginning the others make room for the one
      const far = Math.hypot(x0 - hx, y0 - hy) || 1,
        away = i === hero ? 1 : 1 + (open * 150 * Math.exp(-far / 900)) / far,
        x = mix(hx + (x0 - hx) * away, x1, u),
        y = mix(hy + (y0 - hy) * away, y1, u),
        up = 46 * (0.4 + luck(i, 4)) * Math.sin(Math.PI * u) ** 2;
      cards.set(i, { x, y, z: up, w: PANE.w, h: PANE.h, ink: 1, alpha: 1 });
      data.set([x, y, up, p, i + 1, light, 1], 7 * i);
    }
    this.days(t, day);
    return {
      cam: shot(this.shots, t), cards, floor: 1, words: this.words(t),
      windows: { n: N, data: this.high(data), clock: 40 + t + idle }, live: true,
      say: t >= END ? { text: this.told(), alpha: 1, key: 'yours' } : saying(this.lines, t),
    };
  }
  /** What is lifted is drawn last. */
  high(data) {
    const out = new Float32Array(data.length),
      order = Array.from({ length: N }, (_, i) => i).sort((i, j) => data[7 * i + 2] - data[7 * j + 2]);
    order.forEach((i, k) => out.set(data.subarray(7 * i, 7 * i + 7), 7 * k));
    return out;
  }
  /** The band: the 60 days before, and after a gap the day itself, white until it has come. */
  days(t, day) {
    const { cards, pitch, band } = this,
      d0 = Math.floor(day + 1e-6),
      f = day - d0,
      left = -this.w / 2;
    for (let j = 0; j < DAYS + 6; j++) {
      const id = N + j,
        k = j - 2, // its place: 0 to 59 before the evening, 60 the day itself
        D = d0 - DAYS + k,
        at = k - f,
        gap = 0.4 * clamp(at - DAYS + 1),
        x = left + (at + 0.5 + gap) * pitch,
        born = LEARN + 0.3 + 0.066 * k,
        u = part(t, born, born + 0.4),
        edge = clamp(at + 1) * clamp(DAYS + 1.2 - at),
        come = t < NEXT ? (k === DAYS ? glide(t, LEARN + 4.6, LEARN + 5.2) : k > DAYS ? 0 : clamp(u * 5)) : 1,
        rained = this.rained(Math.max(D, -this.first)),
        // the day itself has a picture once it has come
        known = k < DAYS || t >= END ? 1 : t >= NEXT ? 1 : glide(t, MORNING, MORNING + 0.8);
      cards.set(id, {
        x, y: band, z: 70 * (1 - glide(u, -0.6, 1)), w: pitch * 0.9, h: this.tile, axis: Math.PI / 2, turn: -0.4 * (1 - glide(u, 0, 1)),
        front: picture(0, rained), ink: known, pw: 0.94, ph: 0.97, alpha: come * edge, shade: 0.8,
      });
    }
  }
  words(t) {
    const [x, y] = this.loose[this.hero],
      alpha = clamp(Math.min((t - TELL - 0.4) / 0.4, (RISE + 0.5 - t) / 0.4)),
      { tall } = this,
      out = [];
    if (alpha > 0) {
      const [u, v, align] = tall ? [x, y + PANE.h / 2 + 24, 0.5] : [x + PANE.w / 2 + 11, y + 3, 0];
      out.push({ s: '62%', x: u, y: v, size: 20, alpha, align }, { s: 'rain', x: u + (tall ? 0 : 0.6), y: v + 14, size: 11, alpha, align, colour: 'ink2' });
    }
    // what the band is
    const told = glide(t, LEARN + 0.8, LEARN + 1.4);
    if (told > 0) out.push({ s: '60 days of weather', x: -this.w / 2 + 2, y: this.band - this.tile / 2 - 11, size: tall ? 38 : 27, alpha: told });
    return out;
  }

  /* ---------- your turn: pull the days ---------- */
  told() {
    const day = Math.round(this.hand.day),
      n = this.yes(day),
      snow = this.W.snow.includes(this.first + day),
      after = this.rained(day) ? (snow ? 'It snowed.' : 'It rained.') : 'It stayed dry.',
      line = `${this.date(day)}: ${b(n)}${this.tall ? '' : ' of 160'} say rain.`;
    if (this.tall && !this.touched) return `Pull the days. ${line}`;
    return `${this.touched ? '' : 'Pull the days. '}${line} ${after}`;
  }
  tick(dt, t) {
    const h = this.hand;
    if (t < END) {
      Object.assign(h, { day: SPLIT, speed: 0 });
      return false;
    }
    if (h.held) return false;
    if (Math.abs(h.speed) > 1.2) {
      // the band runs on after the hand, and comes to rest on a day
      h.day = clamp(h.day + h.speed * dt, 0, 364);
      h.speed *= Math.exp(-dt * 2.4);
      return true;
    }
    h.speed = 0;
    const to = h.to ?? Math.round(h.day),
      gap = to - h.day;
    if (Math.abs(gap) < 0.004) {
      if (h.day !== to) h.day = to;
      if (h.to !== undefined || h.ran) this.speak?.();
      h.to = undefined;
      h.ran = false;
      return false;
    }
    h.day += gap * (1 - Math.exp(-dt * 7));
    return true;
  }
  hover(e, lens, t) {
    return t >= END ? 'grab' : '';
  }
  down(e, lens, t) {
    if (t < END) return false;
    Object.assign(this.hand, { held: true, from: e.clientX, day0: this.hand.day, speed: 0, last: [performance.now(), this.hand.day], to: undefined });
    return true;
  }
  move(e, lens) {
    const h = this.hand,
      now = performance.now();
    h.day = clamp(h.day0 - (e.clientX - h.from) / (this.pitch * lens.see(0, 0)[2]), 0, 364);
    const dt = (now - h.last[0]) / 1000;
    if (dt > 0.02) {
      h.speed = mix(h.speed, (h.day - h.last[1]) / dt, 0.6);
      h.last = [now, h.day];
    }
    if (Math.abs(h.day - h.day0) > 0.5) this.touched = true;
  }
  up() {
    const h = this.hand;
    h.held = false;
    h.ran = true;
    if (performance.now() - h.last[0] > 90) h.speed = 0;
    h.speed = clamp(h.speed, -90, 90);
  }
  tap(e, lens, t) {
    return t >= END;
  }
  key(e, t) {
    const d = { ArrowUp: 1, ArrowDown: -1 }[e.key];
    if (t < END || !d) return false;
    this.go(d);
    return true;
  }
  go(d) {
    const h = this.hand;
    h.to = clamp((h.to ?? Math.round(h.day)) + d, 0, 364);
    h.speed = 0;
    this.touched = true;
    this.speak?.();
  }
  /** The card of the home sheet turns into the first window. */
  get door() {
    const [x, y] = this.loose[this.hero];
    return { x, y, w: PANE.w };
  }
}
