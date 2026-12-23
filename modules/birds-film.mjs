/* The film of the birds, as a pure function of time. Print strength = how sure the AI is of the right bird, exactly as measured;
 * no value in between is counted: a card changes its strength while its back is up, or when the view over it has moved.
 * Two sheets lie on the floor: A, learned from always the same photo, and B, the same photos, a new view at every look.
 * In the end the visitor may put in a photo of their own: `own` is then a small class of 17 photos, theirs and 16 of ours, which two
 * very small AIs (learn.mjs) learn while they are watched.
 * data/memory is described in memory.mjs. */
import { Cards, clamp, fill, flip, mix, picture } from './stage.mjs';
import { chance, freePart, glide, part, saying, settled, shot } from './film.mjs';
import { dice, TOLD, SIDE, SIZES, viewAt, VIEWS } from './learn.mjs';
export { SIDE, SIZES, viewAt, VIEWS };

export const SURE = 0.9, // from here on the page calls it sure
  KNOWS = 0.5; // and from here on it says that an AI knows a photo
const CW = 96, // a cell of the sheet, in units of the floor
  CH = 72,
  W = 88, // a card on it, and its white border
  H = 66,
  BORDER = 3.2,
  LAST = 5; // the last of the shown looks: everything learned
export const percent = (p) => (p < 0.01 ? 'under 1%' : p > 0.995 ? 'over 99%' : Math.round(100 * p) + '%');
/** The measured view that lies nearest to a frame of size z at x, y (0 to 1: how much of its way it has gone). */
export const nearest = ({ z, x, y }) => {
  const s = SIZES.reduce((a, v, k) => (Math.abs(v - z) < Math.abs(SIZES[a] - z) ? k : a), 0);
  return { s, row: s ? Math.round(clamp(y) * (SIDE - 1)) : 4, col: s ? Math.round(clamp(x) * (SIDE - 1)) : 4 };
};
const box = ({ z, x, y }) => [x * (1 - z), y * (1 - z), z, z];
// the small move of the camera that all 158 photos make in the film: 6 parts in 100 nearer, into the lower right corner
export const STEP = { s: 2, row: 8, col: 8 },
  MOVED = { z: SIZES[STEP.s], x: 1, y: 1 };
const b = (n) => `<b>${n}</b>`;
/** The part of a white card that a photo covers: it keeps its proportions. */
const fits = (r) => {
  const w = W - 2 * BORDER,
    h = H - 2 * BORDER;
  return r > w / h ? [w / W, w / r / H] : [(h * r) / W, h / H];
};
/* The visitor's photo is learned beside 16 of ours, no two of one kind. */
export const CLASS = 17,
  ACROSS = 5; // so many beside each other; theirs takes four places
export function classmates(lab, seed) {
  const roll = dice(seed),
    kinds = [...new Set(lab)],
    from = (list) => list.splice(Math.floor(roll() * list.length), 1)[0];
  return Array.from({ length: CLASS - 1 }, () => {
    const kind = from(kinds);
    return from([...lab.keys()].filter((i) => lab[i] === kind));
  });
}

/* ---------- the times ---------- */
const LOOKS = [1, 2, 3, 4, LAST], // the measured moments at which the sheets are shown
  FLIP = 0.86,
  EVERY = 0.7,
  PULL = 9.7, // the camera leaves the one card
  WAVE = 10.1, // the first wave of looks starts
  DIVE = 14.9, // and it comes back to the one card
  MOVE = 17.7, // the view moves
  FALL = 19.4, // what the AI now says
  WIND = 21.6, // the same for all cards
  NEXT = 26.6, // over to the second sheet
  WAVE2 = 28.4,
  EVERY2 = 0.62,
  FLIP2 = 0.62,
  WIND2 = 32,
  TAKE = 35.1, // the large print comes
  END = 36.6;
export const T = { heart: PULL, camera: DIVE, view: NEXT, end: END };
const WHOLE = [0, 0, 1, 1],
  LESSON = TOLD.length - 1, // its last report
  WATCH = 4.2; // the visitor's photo is learned in at least so many seconds, so that it can be followed

export class Birds {
  /** D: memory.json; grid: how sure both AIs are of every view, in 255 parts: [way of learning][photo][view] */
  constructor(D, grid) {
    this.D = D;
    this.grid = grid;
    this.n = D.lab.length;
    this.hero = D.example;
    this.cards = new Cards(2 * this.n + 2 + 2 * (SIDE * SIDE + 1) + 2 * CLASS + 2); // the two sheets, the print in the hand with the one before it, two maps; and the same sheets and prints for the visitor's photo
    const order = [...D.slot.keys()].sort((x, y) => D.slot[x] - D.slot[y]);
    this.rank = [];
    order.forEach((i, k) => (this.rank[i] = k));
    this.shape = D.shape;
    this.fit = D.shape.map(fits);
    this.views = [null, ...D.box.map((all) => all.map(([x, y, w, h, m]) => [m ? 1 - (x + w) / 128 : x / 128, y / 128, w / 128, h / 128, m]))];
    this.moved = box(MOVED);
    // what the visitor holds: the frame, z x y; the view that counts, the one before and how far the sheets have answered; the bird, and the one before
    this.hand = {};
    this.let();
    this.length = END;
    this.chapters = [
      { name: 'One flashcard', at: 0, still: 9.65 },
      { name: 'By heart', at: T.heart, still: 14.8 },
      { name: 'Move the camera', at: T.camera, still: 25.5 },
      { name: 'A new view each time', at: T.view, still: 34.8 },
      { name: 'Your turn', at: T.end },
    ];
    this.frame(1440, 900);
    const all = this.n;
    // from, to, the words; and what is read aloud, where a number runs in them
    this.lines = [
      [2.4, 4.4, 'An AI learns birds from flashcards.'],
      [4.5, 6.5, 'At first it does not know this one.'],
      [7.4, 9.7, 'Each look makes it surer.'],
      [12.4, 15, (t) => `Soon it is sure about ${b(this.sureOf(0, t))} of ${all} photos.`, `Soon it is sure about ${this.sureOf(0, 14.8)} of ${all} photos.`],
      [16.6, 18.7, 'Now move the camera a little.'],
      [19.7, 21.7, 'It no longer knows the bird.'],
      [22.5, 24.8, (t) => `Unsure about ${b(all - this.sureOf(0, t))} of ${all}.`, `Unsure about ${all - this.sureOf(0, 25.5)} of ${all}.`],
      [24.9, 26.9, 'It had learned the photo, not the bird.'],
      [27.8, 30.4, 'Start again, with a new view each time.'],
      // the last sentence stands in two halves under the two sheets; here it is only read aloud
      [32.1, 34.9, '', `The same move: unsure about ${all - this.sureOf(0, 34.8)} of the first, about ${all - this.sureOf(1, 34.8)} of the second.`],
    ];
  }
  /** Where the sheets lie and how the shots are framed in a window of this size. */
  frame(w, h) {
    const tall = w < 0.8 * h;
    this.tall = tall;
    this.cols = tall ? 12 : 15;
    this.rows = Math.ceil(this.n / this.cols);
    const cell = tall ? 6 * 12 + 5 : 4 * 15 + 6,
      shift = cell - this.rank[this.hero] + this.n;
    this.w = this.cols * CW - 8;
    this.h = this.rows * CH - 8;
    this.x = new Float64Array(this.n);
    this.y = new Float64Array(this.n);
    for (let i = 0; i < this.n; i++) {
      const k = (this.rank[i] + shift) % this.n;
      this.x[i] = ((k % this.cols) + 0.5 - this.cols / 2) * CW;
      this.y[i] = (Math.floor(k / this.cols) + 0.5 - this.rows / 2) * CH;
    }
    // the second sheet: beside the first, on a tall picture below it; in the visitor's hands the other way round, to make room
    this.side = tall ? [0, this.h + 330] : [this.w + 130, 0];
    this.below = tall ? [this.w + 90, 0] : [0, this.h + 170];
    // the large print and under it the two maps: left of the sheets and as high as they; on a tall picture above them
    const free = (this.free = freePart(w, h));
    this.grow = tall ? 1 : clamp(Math.min(w / 1440, h / 900), 0.75, 1.2); // letters and maps go with the window
    if (tall) {
      const pw = 2 * this.w + 90,
        map = pw * 0.15;
      this.map = { side: map, gap: pw * 0.075 };
      this.print = { w: pw, h: pw * 0.75, x: this.below[0] / 2, y: -this.h / 2 - 230 - map - pw * 0.445 };
    } else {
      const high = 2 * this.h + 170,
        zoom = free[3] / (high + 150),
        map = (96 * this.grow) / zoom,
        gap = (42 * this.grow) / zoom,
        pw = Math.min(free[2] / zoom - this.w - 150, (high - map - gap) * 1.7),
        ph = high - map - gap;
      this.map = { side: map, gap };
      this.print = { w: pw, h: ph, x: -this.w / 2 - 150 - pw / 2, y: (ph - this.h) / 2 };
    }
    this.film();
    if (this.own) this.seat();
    return free;
  }
  film() {
    const { free, tall, hero, side, print } = this,
      x = this.x[hero],
      y = this.y[hero],
      // on a tall picture the number stands under the card, not beside it
      near = (w, h, dx, dy, o) => ({ x: x + (tall ? 0 : dx), y: y + dy + (tall && dx > 10 ? 14 : 0), zoom: fill(free, tall ? 104 : w, h), focus: [x, y + (tall && dx > 10 ? 22 : 0), 0], ...o, blur: o.blur * (tall ? 0.6 : 1) }),
      all = { zoom: fill(free, this.w, this.h), blur: 60 },
      X = x + side[0],
      Y = y + side[1],
      // both sheets with their words, and then with the large print
      both = tall
        ? { x: 0, y: side[1] / 2 + 10, zoom: fill(free, this.w, 2 * this.h + 330 + 260), blur: 40 }
        : { x: side[0] / 2, y: 8, zoom: fill(free, side[0] + this.w, this.h + 260), blur: 40 },
      last = tall
        ? settled(free, tall, print.w, this.h / 2 + 260 - print.y + print.h / 2, { x: print.x, y: (print.y - print.h / 2 + this.h / 2 + 100) / 2, blur: 40 })
        : { x: (print.x - print.w / 2 + this.w / 2) / 2, y: this.below[1] / 2 - 72, zoom: fill(free, this.w / 2 - print.x + print.w / 2, 2 * this.h + 170 + 150), blur: 40 };
    this.shots = [
      [0, near(158, 80, 8, -3, { pitch: 48, yaw: 18, blur: 48 })],
      [4.1, near(198, 100, 29, -3, { pitch: 42, yaw: 12, blur: 60 })],
      [7.1, near(190, 96, 29, -2, { pitch: 38, yaw: 9, blur: 70 })],
      [PULL, near(194, 98, 29, -2, { pitch: 33, yaw: 5, blur: 70 })],
      [PULL + 4.5, all],
      [DIVE, all],
      [DIVE + 2.5, near(210, 100, 35, -2, { pitch: 30, yaw: -8, blur: 70 })],
      [WIND - 0.4, near(204, 98, 35, -2, { pitch: 27, yaw: -11, blur: 70 })],
      [WIND + 2.1, all],
      [NEXT, all],
      [NEXT + 2.4, { x: X + (tall ? 0 : 40), y: Y + 6, zoom: fill(free, tall ? 200 : 330, 176), pitch: 38, yaw: 14, blur: 60, focus: [X, Y, 0] }],
      [WAVE2 + 1.7, { x: X + (tall ? 0 : 40), y: Y + 6, zoom: fill(free, tall ? 215 : 350, 188), pitch: 35, yaw: 11, blur: 60, focus: [X, Y, 0] }],
      [WIND2 + 0.1, both],
      [TAKE, both],
      [END, last],
    ];
    this.zooms = [both.zoom, last.zoom];
  }
  far(i) {
    return Math.hypot(this.x[i] - this.x[this.hero], this.y[i] - this.y[this.hero]);
  }
  /** Card i of a sheet at time t: the measured moment it shows, and how it lies. */
  look(sheet, i, t) {
    if (!sheet && i === this.hero && t < WAVE) {
      if (t < 5.6) return { m: 0, pose: flip(0) };
      if (t < 7.15) return { m: 0, pose: flip(part(t, 5.6, 6.45), W, 1, 0.03) }; // the back is up: its name can be read
      if (t < 8.5) {
        const p = flip(part(t, 7.15, 8), W, 1, 0.03);
        return { m: 1, pose: { ...p, turn: p.turn + Math.PI } };
      }
      const u = part(t, 8.5, 9.5);
      return { m: u < 0.5 ? 1 : 2, pose: flip(u, W, 4, 0.05) };
    }
    const from = sheet ? WAVE2 : WAVE,
      every = sheet ? EVERY2 : EVERY,
      late = this.far(i) / (sheet ? 2300 : 1250) + 0.2 * chance(i);
    let m = !sheet && i === this.hero ? 2 : 0,
      pose = null;
    if (t > from)
      LOOKS.forEach((to, k) => {
        const at = from + k * every + late;
        if (t < at || to <= m) return;
        const u = part(t, at, at + (sheet ? FLIP2 : FLIP));
        if (u >= 0.5) m = to;
        if (u < 1) pose = flip(u, W, 2, 0.1 + 0.12 * chance(i, 1));
      });
    return { m, pose: pose ?? flip(0) };
  }
  /** How far the small move of the camera has come over card i, 0 to 1; and how far the answer to it. */
  gust(sheet, i, t) {
    if (!sheet && i === this.hero) return [part(t, MOVE, MOVE + 1.3), part(t, FALL, FALL + 0.7)];
    const at = (sheet ? WIND2 : WIND) + (this.x[i] / this.w + 0.5) * 1.2 + 0.3 * chance(i);
    return [part(t, at, at + 0.8), part(t, at + 0.45, at + 1.25)];
  }
  /** How sure the AI of a sheet is of photo i, once it has learned everything: of the whole one, or of the view v. */
  of(sheet, i, v = 0) {
    return this.grid[(sheet * this.n + i) * VIEWS + v] / 255;
  }
  /** What the hand has before it: the visitor's own class, or our birds. */
  get on() {
    return this.own?.to ? this.own : this;
  }
  /** How sure it is there: the same as of() for whichever it is; while the visitor's photo is being learned, what was told last. */
  says(k, i, { s, row, col } = this.hand.now) {
    const { own, on } = this;
    if (on === this) return this.of(k, i, viewAt(s, row, col));
    if (own.grid[k] && own.at >= LESSON) return own.grid[k][i * VIEWS + viewAt(s, row, col)] / 255;
    const now = own.told[k][Math.floor(own.at)];
    return !now ? 0 : i ? now.sure[i] : now.map[row * SIDE + col];
  }
  /** The same at the look m. While it learns, the second AI looks at a new part of the photo every time; at the end both see the whole one. */
  knew(sheet, i, m) {
    return m === LAST ? this.of(sheet, i) : (sheet ? this.D.new : this.D.same)[m][i];
  }
  /** How sure the AI of a sheet is of card i at time t, as measured. */
  sure(sheet, i, t) {
    return this.gust(sheet, i, t)[1] > 0 ? this.after(sheet, i) : this.knew(sheet, i, this.look(sheet, i, t).m);
  }
  after(sheet, i) {
    return this.of(sheet, i, viewAt(STEP.s, STEP.row, STEP.col));
  }
  sureOf(sheet, t) {
    let n = 0;
    for (let i = 0; i < this.n; i++) n += this.sure(sheet, i, t) >= SURE;
    return n;
  }
  /** Room around the one card: the others move away from it. */
  room(i, open) {
    const x = this.x[i],
      y = this.y[i];
    if (!open || i === this.hero) return [x, y];
    const r = this.far(i),
      k = 1 + (open * (this.tall ? 150 : 98) * Math.exp(-r / 1200)) / r;
    return [this.x[this.hero] + (x - this.x[this.hero]) * k, this.y[this.hero] + (y - this.y[this.hero]) * k];
  }
  at(t) {
    const { cards, hero, n, hand } = this,
      open = (1 - glide(t, PULL - 0.4, PULL + 2.6)) + glide(t, DIVE + 0.3, DIVE + 2.6) * (1 - glide(t, WIND - 0.5, WIND + 1.6)),
      taken = glide(t, TAKE, END - 0.1),
      yours = t >= END,
      live = yours && box(hand),
      over = this.over(t);
    for (let sheet = 0; sheet < 2; sheet++)
      for (let i = 0; i < n; i++) {
        const now = this.look(sheet, i, t),
          { m } = now,
          [x, y] = sheet ? [this.x[i] + over[0], this.y[i] + over[1]] : this.room(i, open),
          [pw, ph] = this.fit[i],
          one = !sheet && i === hero,
          o = { x, y, ...now.pose, w: W, h: H, ink: this.knew(sheet, i, m), pw, ph, cut: 0, frame: 0, front: picture(0, i), back: picture(1, i), shade: 1, alpha: sheet && t < NEXT - 1 ? 0 : 1 };
        let view = WHOLE;
        if (one) o.ink = mix(1, o.ink, glide(t, 3.6, 4.5)); // first the photo as it is, then as the AI knows it
        if (sheet && m && m < LAST) {
          // a new view at every look, and how sure it was of exactly this one
          view = this.views[m][i];
          if (view[4]) o.pw = -pw;
          o.frame = 1 - glide(t, WAVE2 + 2.2, WAVE2 + 3.2);
          o.cut = 1 - 0.14 * o.frame;
        }
        const [go, tell] = this.gust(sheet, i, t);
        if (one) o.frame = glide(t, MOVE - 0.9, MOVE - 0.4) * (1 - glide(t, WIND + 1.4, WIND + 2.2));
        if (yours) {
          view = live;
          o.cut = 1;
          o.ink = this.answer(sheet, i);
        } else if (go > 0) {
          const u = glide(go, 0, 1);
          view = this.moved.map((v, k) => mix(WHOLE[k], v, u));
          o.cut = Math.max(0.72 * glide(go, 0.3, 1), glide(tell, 0, 0.8));
          if (!one) o.frame = Math.min(1, go * 5) * (1 - glide(tell, 0.5, 1));
          o.ink = mix(o.ink, this.after(sheet, i), glide(tell, 0, 1));
        }
        [o.vx, o.vy, o.vw, o.vh] = view;
        if (one && this.big?.hero) Object.assign(o, this.big.hero);
        cards.set(sheet * n + i, o);
      }
    // a print of one photo comes up from its card and lies down beside the sheets, always in full colour; and the one before goes back
    const ours = this.own ? [this.own.before, -1] : [hand.pick, hand.old];
    [yours ? ours[0] : hero, yours ? ours[1] : -1].forEach((i, k) => {
      const take = i < 0 ? 0 : yours ? (this.own ? 1 : k ? 1 - hand.u : hand.u) : taken;
      cards.set(2 * n + k, { ...this.held(Math.max(i, 0), take, live || this.moved), alpha: +(take > 0) });
    });
    this.squares(yours ? 1 : glide(t, END - 0.6, END));
    this.pupils(yours && this.own);
    return { cam: shot(this.shots, t), cards, words: this.words(t), floor: 1, say: yours ? { text: this.means(), alpha: 1, key: 'yours' } : saying(this.lines, t) };
  }

  /** Where the second sheet lies: beside the first, and in the end the other way round. */
  over(t) {
    // first out of the way of the other sheet, then to its place
    const u = [glide(t, TAKE + 0.5, END - 0.05), glide(t, TAKE, END - 0.45)];
    return [0, 1].map((k) => mix(this.side[k], this.below[k], u[this.tall ? 1 - k : k]));
  }
  /** The large print of photo i: as large as its place lets it be, with the same white on all sides; pw, ph: the photo's part of it. */
  large(i, from = this.on) {
    const { w, h, x, y } = this.print,
      r = from.shape[i],
      rim = 0.05 * Math.min(w, h),
      wide = Math.min(w - rim, (h - rim) * r);
    return { x, y, w: wide + rim, h: wide / r + rim, pw: wide / (wide + rim), ph: wide / r / (wide / r + rim) };
  }
  /** Under which name the large photo of a bird is kept. */
  name(i) {
    return i === this.hero ? 'hero' : 'pick' + i;
  }
  /** It, as far as it has come (0 to 1), with the frame at `view`. */
  held(i, take, view) {
    const p = this.large(i, this),
      [pw, ph] = this.fit[i],
      [vx, vy, vw, vh] = view;
    return {
      ...flip(0), front: picture(0, i), back: picture(1, i), ...this.big?.[this.name(i)],
      x: mix(this.x[i], p.x, take), y: mix(this.y[i], p.y, take), z: 330 * Math.sin(Math.PI * take), w: mix(W, p.w, take), h: mix(H, p.h, take),
      pw: mix(pw, p.pw, take), ph: mix(ph, p.ph, take), vx, vy, vw, vh, ink: 1, wash: 0, alpha: 1, shade: 1, cut: 0.72, frame: take,
    };
  }
  /** Where the maps lie: one square for every place of the frame, as strong as the AI is sure there; the present one has a dark rim. */
  corner(k) {
    const { print, map } = this;
    return [print.x + (k - 1) * (print.w / 2) + (k ? map.gap / 2 : 0), print.y + print.h / 2 + map.gap];
  }
  squares(alpha) {
    const { cards, n, hand, map } = this,
      { s, row, col } = hand.now,
      one = map.side / SIDE,
      from = 2 * n + 2,
      each = SIDE * SIDE + 1;
    for (let k = 0; k < 2; k++) {
      const [x, y] = this.corner(k),
        put = (i, r, c, size, o) => cards.set(from + k * each + i, { x: x + (c + 0.5) * one, y: y + (r + 0.5) * one, w: one * size, h: one * size, shade: 0, edge: 0, ...o });
      put(0, row, col, 1.5, { front: this.dye?.ink ?? -1, alpha: alpha * +(s > 0) });
      for (let r = 0; r < SIDE; r++)
        for (let c = 0; c < SIDE; c++) put(1 + SIDE * r + c, r, c, 0.86, { front: this.dye?.blue ?? -1, ink: 0.12 + 0.88 * this.square(k, r, c), alpha: s ? alpha : 0 });
    }
  }

  /** How sure an AI is with the frame, as large as it is now, at this place. While it learns the squares fill from one report to the next. */
  square(k, row, col) {
    const { own, hand } = this,
      place = { s: hand.now.s, row, col };
    if (this.on === this || own.at >= LESSON || hand.pick) return this.says(k, hand.pick, place);
    const { at } = own,
      [a, b_] = [0, 1].map((d) => own.told[k][Math.min(own.told[k].length - 1, Math.floor(at) + d)]);
    return a ? mix(a.map[row * SIDE + col], b_.map[row * SIDE + col], at % 1) : 0;
  }

  /* ---------- your turn ---------- */
  /** The visitor's photo is there. front: pictures of the 17 (theirs first); ids: which of our birds the others are; shape: width by height. */
  bring({ front, ids, shape }) {
    const before = this.own ? this.own.before : this.hand.pick;
    this.own = { n: CLASS, front, ids: [-1, ...ids], shape: [shape, ...ids.map((i) => this.D.shape[i])], before, to: 1, in: 0, at: 0, told: [[], []], grid: [], settled: 0 };
    this.own.fit = this.own.shape.map(fits);
    this.seat();
    this.let();
  }
  /** What learn.mjs tells of one of the two. */
  hear(k, now) {
    if (now.grid) this.own.grid[k] = now.grid;
    else this.own.told[k].push(now);
  }
  /** Back to our birds. */
  dismiss() {
    if (this.own) Object.assign(this.own, { to: 0, last: this.hand.pick });
    this.let();
  }
  get learning() {
    return !!this.own?.to && this.own.settled === 0;
  }
  /** Where the 17 lie: in the place of a sheet; the visitor's own is as large as four. */
  seat() {
    const { own } = this,
      cw = Math.min(this.w / ACROSS, ((this.h / 4) * CW) / CH),
      ch = (cw * CH) / CW;
    Object.assign(own, { cw, ch, w: cw * ACROSS - (8 * cw) / CW, h: ch * 4 - (8 * cw) / CW, x: [], y: [] });
    for (let i = 0; i < CLASS; i++) {
      // the first row has three places beside the large one, the second too
      const k = i ? i - 1 : 0,
        [col, row] = !i ? [0.5, 0.5] : k < 6 ? [2 + (k % 3), Math.floor(k / 3)] : [(k - 6) % ACROSS, 2 + Math.floor((k - 6) / ACROSS)];
      own.x[i] = (col + 0.5) * cw - this.w / 2 - (4 * cw) / CW;
      own.y[i] = (row + 0.5) * ch - this.h / 2 - (4 * cw) / CW;
    }
  }
  /** The class on the floor. While it learns every card shows what the AI was just given, and how sure it was of it. */
  pupils(there) {
    const { cards, n, own, hand } = this,
      from = 2 * n + 2 + 2 * (SIDE * SIDE + 1);
    if (!there) {
      for (let i = from; i < cards.n; i++) if (cards.get(i, 'alpha')) cards.set(i, { alpha: 0 });
      return;
    }
    const come = glide(own.in, 0.35, 1),
      go = 1 - glide(own.in, 0, 0.5),
      frame = box(hand),
      rest = glide(own.settled, 0, 1),
      { at } = own;
    for (let i = 0; i < 2 * n + 2; i++) cards.set(i, { alpha: cards.get(i, 'alpha') * go, shade: go });
    for (let k = 0; k < 2; k++) {
      const { told } = own,
        [a, b_] = [0, 1].map((d) => told[k][Math.min(told[k].length - 1, Math.floor(at) + d)]),
        u = glide(at % 1, 0, 1);
      for (let i = 0; i < CLASS; i++) {
        const big = i ? 1 : 2,
          size = (own.cw / CW) * big,
          [pw, ph] = own.fit[i],
          was = a ? [0, 1, 2, 2].map((q) => mix(a.views[3 * i + q], b_.views[3 * i + q], u)) : WHOLE,
          [vx, vy, vw, vh] = was.map((v, q) => mix(v, frame[q], rest)),
          sure = a ? mix(a.sure[i], b_.sure[i], u) : 0;
        cards.set(from + k * CLASS + i, {
          x: own.x[i] + k * this.below[0], y: own.y[i] + k * this.below[1], z: 60 * (1 - come), w: W * size, h: H * size, pw, ph, vx, vy, vw, vh,
          front: i ? own.front[i] : (this.big?.mine?.front ?? own.front[0]), alpha: come, shade: come, cut: 1, frame: (1 - rest) * (k ? 1 : 0),
          // before it has begun to learn the photo is seen as it is
          ink: !own.to ? cards.get(from + k * CLASS + i, 'ink') : mix(mix(1, sure, glide(at, 0, 1)), rest ? this.answer(k, i) : 0, rest),
        });
      }
    }
    // the large print is laid down on the floor; another of the class comes from its card
    (own.to ? [hand.pick, hand.old] : [own.last, -1]).forEach((i, j) => {
      const id = from + 2 * CLASS + j;
      if (i < 0) return cards.set(id, { alpha: 0 });
      const p = this.large(i, own),
        size = (own.cw / CW) * (i ? 1 : 2),
        [pw, ph] = own.fit[i],
        take = j ? 1 - hand.u : hand.u,
        [vx, vy, vw, vh] = frame;
      cards.set(id, {
        front: own.front[i], ...this.big?.[i ? this.name(own.ids[i]) : 'mine'], vx, vy, vw, vh, cut: 0.72 * rest, frame: rest * take,
        x: mix(own.x[i], p.x, take), y: mix(own.y[i], p.y, take), z: 330 * Math.sin(Math.PI * take) + 420 * (1 - glide(own.in, 0.15, 1)), w: mix(W * size, p.w, take), h: mix(H * size, p.h, take),
        pw: mix(pw, p.pw, take), ph: mix(ph, p.ph, take), alpha: take > 0 ? glide(own.in, 0.15, 0.6) : 0, shade: glide(own.in, 0.15, 1),
      });
    });
  }
  let() {
    // the visitor's own photo begins with the frame in the middle
    const mine = this.own?.to;
    Object.assign(this.hand, { ...MOVED, ...(mine ? { x: 0.5, y: 0.5 } : 0), held: null, now: mine ? { s: STEP.s, row: 4, col: 4 } : STEP, was: null, v: 1, pick: mine ? 0 : (this.own?.before ?? this.hero), old: -1, u: 1, moved: false });
  }
  /** How strong card i of a sheet is now: the nearest measured view, or on the way to it from the one before. */
  answer(sheet, i) {
    const { now, was, v } = this.hand,
      { on } = this,
      to = this.says(sheet, i, now);
    if (v === 1 || !was) return to;
    const a = 0.5 * (on.x[i] / on.w + 0.5) + 0.1 * chance(i);
    return mix(was[sheet * on.n + i], to, glide(v, a, a + 0.4));
  }
  /** Of how many photos the AI of this sheet is unsure in this view. */
  unsure(sheet, now = this.hand.now) {
    let n = 0;
    for (let i = 0; i < this.on.n; i++) n += this.says(sheet, i, now) < SURE;
    return n;
  }
  /** The frame is at z, x, y: if another measured view is nearest now, the sheets begin to answer. */
  place(o) {
    this.sorry = '';
    const h = this.hand,
      now = nearest(Object.assign(h, o)),
      { n } = this.on;
    if (now.s === h.now.s && now.row === h.now.row && now.col === h.now.col) return;
    h.was = Float64Array.from({ length: 2 * n }, (_, i) => this.answer(+(i >= n), i % n));
    Object.assign(h, { now, v: 0, moved: true });
  }
  /** The class comes, learns at a pace that can be watched (never ahead of what was really told), and answers. */
  lesson(dt) {
    const { own } = this;
    if (!own) return false;
    const goes = (key, to, by) => own[key] !== to && ((own[key] = to > own[key] ? Math.min(to, own[key] + by) : Math.max(to, own[key] - by)), true);
    if (goes('in', own.to, dt / 1.2)) {
      if (!own.in && !own.to) this.own = null;
      return true;
    }
    const heard = Math.min(...own.told.map((l) => l.length)) - 1;
    if (heard > own.at) return goes('at', heard, (dt * LESSON) / WATCH);
    if (own.at < LESSON || !own.grid[0] || !own.grid[1]) return false; // whoever teaches wakes the page
    return goes('settled', 1, dt / 0.9) && (own.settled < 1 || (this.told?.(), true));
  }
  /** Moves on what was set going; true while something moves. */
  tick(dt, t) {
    const h = this.hand;
    if (t < END) {
      this.let();
      return false;
    }
    let live = this.lesson(dt);
    if (h.u < 1) {
      h.time = Math.min(1, h.time + dt / 0.9);
      h.u = glide(h.time, 0, 1);
      live = true;
    }
    if (h.v < 1) {
      h.v = Math.min(1, h.v + dt / 0.55);
      live = true;
    }
    // let go, the frame settles on the measured view that lies nearest
    if (!h.held) {
      const { s, row, col } = h.now,
        k = 1 - Math.exp(-dt * 9);
      for (const [key, to] of [['z', SIZES[s]], ['x', s ? col / (SIDE - 1) : h.x], ['y', s ? row / (SIDE - 1) : h.y]]) {
        if (h[key] === to) continue;
        h[key] = Math.abs(to - h[key]) < 0.0015 ? to : mix(h[key], to, k);
        live = true;
      }
    }
    return live;
  }
  /** Where a point of the screen lies on the large print: 0 to 1 across the photo. */
  spot(e, lens) {
    const [x, y] = lens.touch(e.clientX, e.clientY),
      p = this.large(this.hand.pick),
      u = (x - p.x) / (p.w * p.pw) + 0.5,
      v = (y - p.y) / (p.h * p.ph) + 0.5;
    return Math.abs(u - 0.5) < 0.62 && Math.abs(v - 0.5) < 0.62 ? [u, v] : null;
  }
  /** The card of a sheet under a point of the screen, or -1. */
  card(e, lens) {
    const [x, y] = lens.touch(e.clientX, e.clientY),
      { on } = this;
    for (let k = 0; k < 2; k++)
      for (let i = 0; i < on.n; i++) {
        const half = on === this ? 0.5 : (on.cw / CW) * (i ? 0.5 : 1);
        if (Math.abs(x - k * this.below[0] - on.x[i]) < CW * half && Math.abs(y - k * this.below[1] - on.y[i]) < CH * half) return i;
      }
    return -1;
  }
  /** The square of a map under a point of the screen: { row, col }, or null. */
  field(e, lens) {
    const [x, y] = lens.touch(e.clientX, e.clientY),
      one = this.map.side / SIDE;
    for (let k = 0; k < 2; k++) {
      const [X, Y] = this.corner(k),
        col = Math.floor((x - X) / one),
        row = Math.floor((y - Y) / one);
      if (this.hand.now.s && row >= 0 && col >= 0 && row < SIDE && col < SIDE) return { row, col };
    }
    return null;
  }
  /** Which part of the frame is under the pointer: [1 or -1, 1 or -1] for a corner, 'all' for its inside, or null. */
  grip(e, lens) {
    const at = this.spot(e, lens);
    if (!at) return null;
    const [x, y, w] = box(this.hand),
      p = this.large(this.hand.pick),
      one = lens.see(p.x, p.y)[2],
      size = p.w * p.pw * one, // of the photo on the screen
      high = p.h * p.ph * one,
      near = e.pointerType === 'touch' ? 34 : 22;
    for (const a of [-1, 1])
      for (const b_ of [-1, 1]) if (Math.hypot((at[0] - x - (a > 0 ? w : 0)) * size, (at[1] - y - (b_ > 0 ? w : 0)) * high) < near) return [a, b_];
    return 'all';
  }
  hover(e, lens, t) {
    if (t < END || this.learning) return '';
    if (this.field(e, lens)) return 'pointer';
    const g = this.grip(e, lens);
    return g === 'all' ? 'grab' : g ? (g[0] === g[1] ? 'nwse-resize' : 'nesw-resize') : this.card(e, lens) >= 0 ? 'pointer' : '';
  }
  down(e, lens, t) {
    if (t < END || this.learning) return false;
    const map = this.field(e, lens);
    if (map) {
      this.hand.held = { grip: 'map' };
      this.put(map);
      return true;
    }
    const g = this.grip(e, lens);
    if (!g) return false;
    this.hand.held = { grip: g, at: this.spot(e, lens), box: box(this.hand) };
    return true;
  }
  /** The frame goes to a place of the map. */
  put({ row, col }) {
    this.place({ x: col / (SIDE - 1), y: row / (SIDE - 1) });
  }
  move(e, lens) {
    if (this.hand.held.grip === 'map') {
      const map = this.field(e, lens);
      return map && this.put(map);
    }
    // the frame goes with the finger, and never leaves the photo
    const { hand } = this,
      p = this.large(hand.pick),
      { grip, at, box: [x, y, w] } = hand.held,
      [px, py] = lens.touch(e.clientX, e.clientY),
      dx = (px - p.x) / (p.w * p.pw) + 0.5 - at[0],
      dy = (py - p.y) / (p.h * p.ph) + 0.5 - at[1];
    if (grip === 'all') {
      const room = 1 - w;
      return this.place(room > 0.001 ? { x: clamp((x + dx) / room), y: clamp((y + dy) / room) } : {});
    }
    // a corner is pulled; the one across from it stays
    const [a, b_] = grip,
      X = a > 0 ? x : x + w,
      Y = b_ > 0 ? y : y + w,
      z = clamp(w + (a * dx + b_ * dy) / 2, SIZES.at(-1), Math.min(a > 0 ? 1 - X : X, b_ > 0 ? 1 - Y : Y)),
      room = 1 - z;
    this.place({ z, x: room > 0.001 ? clamp((a > 0 ? X : X - z) / room) : 0.5, y: room > 0.001 ? clamp((b_ > 0 ? Y : Y - z) / room) : 0.5 });
  }
  up() {
    this.hand.held = null;
    this.told?.();
  }
  tap(e, lens, t) {
    if (t < END || this.learning) return false;
    const i = this.card(e, lens);
    if (i >= 0) this.choose(i);
    return true;
  }
  choose(i) {
    const h = this.hand;
    if (i === h.pick) return;
    this.sorry = '';
    Object.assign(h, { old: h.pick, pick: i, u: 0, time: 0 });
    if (this.on === this) this.fetch?.(i);
    else if (i) this.fetch?.(this.own.ids[i]);
    this.told?.();
  }
  key(e, t) {
    if (t < END || this.learning) return false;
    const { s, row, col } = this.hand.now;
    // with the frame chosen by keyboard the arrows move it by one measured place, plus and minus change its size
    if (e.target.id === 'f-turn') {
      const by = { ArrowLeft: [0, 0, -1], ArrowRight: [0, 0, 1], ArrowUp: [0, -1, 0], ArrowDown: [0, 1, 0], '-': [1, 0, 0], '+': [-1, 0, 0], '=': [-1, 0, 0] }[e.key];
      if (!by) return false;
      const k = clamp(s + by[0], 0, SIZES.length - 1);
      this.place({ z: SIZES[k], x: clamp((col + by[2]) / (SIDE - 1)), y: clamp((row + by[1]) / (SIDE - 1)) });
      this.told?.();
      return true;
    }
    const d = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (d) this.choose((this.hand.pick + d + this.on.n) % this.on.n);
    return !!d;
  }
  /** What the large print is called. */
  called(i = this.hand.pick) {
    const { D, on } = this;
    if (on === this) return D.names[D.lab[i]];
    return i ? D.names[D.lab[on.ids[i]]] : 'Your photo';
  }
  /** The sentence for the hand: what to do, then what happened. */
  means() {
    const { hand, on } = this,
      { s } = hand.now;
    if (this.sorry) return this.sorry;
    if (this.learning) return 'Two tiny AIs learn your photo now.';
    if (on === this && !hand.moved && hand.pick === this.hero) return 'Put in your own photo, then move the frame: which AI still knows it?';
    const [first, second] = [0, 1].map((k) => this.says(k, hand.pick) >= KNOWS);
    if (first && second) {
      if (!s) return 'The whole photo: both know it. Pull a corner.';
      const all = Array.from({ length: 2 * SIDE * SIDE }, (_, q) => this.square(Math.floor(q / SIDE / SIDE), Math.floor(q / SIDE) % SIDE, q % SIDE));
      return all.every((p) => p >= KNOWS) ? 'However you move it, both know this one.' : 'Here both know it. Now find a pale square.';
    }
    if (second) return 'Only the one with new views still knows it.';
    return first ? 'Here only the first one knows it.' : 'Here neither of them knows it.';
  }
  /** What stands at the large print, in words. */
  tell() {
    const { hand, on } = this,
      { now, pick } = hand;
    if (this.sorry || this.learning) return this.means();
    const p = [0, 1].map((k) => percent(this.says(k, pick)));
    return `${this.means()} ${this.called()}, ${now.s ? `a frame of ${Math.round(100 * SIZES[now.s])}% of the photo, column ${now.col + 1} and row ${now.row + 1} of 9` : 'the whole photo'}. Always the same photo: ${p[0]} sure. A new view each time: ${p[1]} sure. Of ${on.n} ${on === this ? 'birds' : 'photos'} unsure about ${this.unsure(0)} and about ${this.unsure(1)}.`;
  }

  /* ---------- words on the floor ---------- */
  number(p, alpha) {
    const x = this.x[this.hero],
      y = this.y[this.hero],
      { tall } = this,
      [u, v, align] = tall ? [x, y + H / 2 + 23, 0.5] : [x + W / 2 + 9, y + 3, 0];
    return [
      { s: percent(p), x: u, y: v, size: 17, alpha, align },
      { s: 'sure', x: u + (tall ? 0 : 0.5), y: v + 13, size: 10, alpha, align, colour: 'ink2' },
    ];
  }
  /** The number beside the one card: the old one goes, the new one comes; nothing is counted up. */
  words(t) {
    const out = [],
      { hero, tall } = this;
    for (const [a, z, p] of [
      [4.3, 5.7, this.knew(0, hero, 0)],
      [7.65, 8.8, this.knew(0, hero, 1)],
      [9.15, PULL + 0.9, this.knew(0, hero, 2)],
      [DIVE + 1.9, FALL + 0.15, this.of(0, hero)],
      [FALL + 0.35, WIND + 0.4, this.after(0, hero)],
    ]) {
      const alpha = clamp(Math.min((t - a) / 0.35, (z - t) / 0.3));
      if (alpha > 0) out.push(...this.number(p, alpha));
    }
    // what the two sheets are; under them the sentence of the last chapter; in the visitor's hands what the two AIs say
    const names = glide(t, WIND2 - 0.7, WIND2 + 0.1),
      told = glide(t, WIND2 + 0.1, WIND2 + 0.6) * (1 - glide(t, TAKE, TAKE + 0.4)),
      yours = glide(t, END - 0.5, END),
      { hand, w, h } = this,
      over = this.over(t),
      at = shot(this.shots, t).zoom,
      last = tall ? 16 : Math.min(23, (w * this.zooms[1]) / this.grow / 20.5), // in a low window the name and the number share a short line
      size = this.grow * mix(tall ? 19 : 28, last, glide(t, TAKE, END)) / (t < TAKE ? this.zooms[0] : t < END ? at : this.zooms[1]);
    if (names > 0)
      ['Always the same photo', 'A new view each time'].forEach((s, k) => {
        const x = k * over[0] - w / 2,
          y = k * over[1] - h / 2 - 0.62 * size,
          under = k * over[1] + h / 2 + 1.45 * size,
          unsure = t >= END ? this.unsure(k) : this.n - this.sureOf(k, t),
          on = yours ? this.on : this,
          foot = k * over[1] - h / 2 + on.h + 1.45 * size;
        out.push({ s, x, y, size: on === this ? size : 0.92 * size, alpha: names * (tall ? 1 - yours : 1) }); // on a tall picture the same stands at the maps, right above
        if (told > 0) out.push({ s: `${k ? '' : 'The same move: unsure '}about ${unsure}`, x, y: under, size, colour: 'red', alpha: told });
        if (!yours) return;
        if (!this.learning) out.push({ s: `unsure about ${unsure}`, x: tall ? x : x + on.w, y: tall ? foot - 0.2 * size : y, size: on === this ? size : 0.92 * size, align: tall ? 0 : 1, colour: 'red', alpha: yours });
        // beside its map: which AI, and how sure it is
        const { side } = this.map,
          [mx, my] = this.corner(k),
          left = mx + side + (tall ? 0.6 : 0.8) * size,
          p = percent(this.says(k, hand.pick));
        if (!k && hand.now.s) out.push({ s: `Blue: with the frame here, it knows ${on === this ? 'the bird' : hand.pick ? 'the photo' : 'your photo'}.`, x: mx, y: my - (tall ? 0.55 : 0.5) * size, size: (tall ? 0.86 : 0.82) * size, colour: 'blue', alpha: yours });
        if (tall) (k ? ['A new view', 'each time'] : ['Always the', 'same photo']).forEach((s, j) => out.push({ s, x: left, y: my + (0.8 + 1.1 * j) * size, size, alpha: yours }));
        else out.push({ s, x: left, y: my + 0.36 * side, size: 0.86 * size, alpha: yours });
        out.push({ s: `${p} sure`, x: left, y: my + (tall ? 3.15 * size : 0.88 * side), size: size * (tall ? 0.94 : 1.35), alpha: yours });
      });
    return out;
  }
  /** The card of the home sheet turns into this one. */
  get door() {
    return { x: this.x[this.hero], y: this.y[this.hero], w: W };
  }
}
