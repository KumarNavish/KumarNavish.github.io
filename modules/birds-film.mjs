/* The film of the birds, as a pure function of time. An app on a phone names birds. Print strength = how sure it is of the right bird, exactly as measured;
 * between two measured moments a print develops or bleaches, and only the measured ones are counted. Red = what is missing to it, 1 less the sureness:
 * so much a practised photo can still change the memory, for the app is corrected only as far as it is wrong. Every such change runs over the table as a ring.
 * Two sheets lie on the table: photos that are kept and practised, and other photos of the same birds in the same places. They lie as far apart as the gap:
 * how much surer the app is of what it practises. A handle says how much it practises. How things move: nature.mjs.
 * In "Your turn" one photo lies there with a frame for the hand and a handle for the practice; the very small program of learn.mjs has learned it, or
 * learns it while it is watched. data/memory is described in memory.mjs. */
import { Cards, clamp, fill, mix, picture } from './stage.mjs';
import { chance, freePart, glide, part, saying, shot } from './film.mjs';
import { coast, develop, drawn, layOut, letGo, reach, spring } from './nature.mjs';
import { dice, TOLD, SIDE, SIZES, viewAt, VIEWS } from './learn.mjs';
import { margins, settle, sink, turnPart } from './turn.mjs';
import { PHONE } from './phone.mjs';
export { SIDE, SIZES, viewAt, VIEWS };

export const HEART = 0.9; // from here on the page says that it knows a view by heart
const CW = 96, // a cell of a sheet, in units of the floor
  CH = 72,
  W = 88, // a card on it, and its white border
  H = 66,
  BORDER = 3.2;
export const N = 120, // photos on each sheet
  LINE = 1.18; // a gap wider than this: new cuts help
const FIRST = N - 2, // the photo that the app names right, a tree swallow, and beside it the one it names wrong
  HERO = N - 1,
  OTHER = N + FIRST, // and another photo of the same bird, on the other sheet
  MEET = 2 * N, // where the new birds lie in the list of cards, then the desk, then the kept and the other photo in the close view
  DESK = MEET + 4,
  CLOSE = DESK + 6,
  PAIRS = CLOSE + 2; // then the sheets of the other trainings, seen from far away: two for each
/** gap[i]: how wide the gap was in training i; gain[i]: how many more photos in 100 it had right with new cuts (below 0: fewer).
 * Is the gap right about it: past the line new cuts help, before it they hurt? */
export const judged = ({ gap, gain }) => gap.map((g, i) => g > LINE === gain[i] >= 0);
export const percent = (p) => (p < 0.01 ? 'under 1%' : p > 0.995 ? 'over 99%' : Math.round(100 * p) + '%');
/** The measured view that lies nearest to a frame of size z at x, y (0 to 1: how much of its way it has gone). */
export const nearest = ({ z, x, y }) => {
  const s = SIZES.reduce((a, v, k) => (Math.abs(v - z) < Math.abs(SIZES[a] - z) ? k : a), 0);
  return { s, row: s ? Math.round(clamp(y) * (SIDE - 1)) : 4, col: s ? Math.round(clamp(x) * (SIDE - 1)) : 4 };
};
const box = ({ z, x, y }) => [x * (1 - z), y * (1 - z), z, z];
// the small move of the camera that all photos make in the film: 6 parts in 100 nearer, into the lower right corner
export const STEP = { s: 2, row: 8, col: 8 },
  MOVED = { z: SIZES[STEP.s], x: 1, y: 1 };
const plain = (s) => s.replace(/<br>/g, ' ').replace(/<\/?b>/g, '');
/** The part of a white card that a photo covers: it keeps its proportions. */
const fits = (r) => {
  const w = W - 2 * BORDER,
    h = H - 2 * BORDER;
  return r > w / h ? [w / W, w / r / H] : [(h * r) / W, h / H];
};
/* A photo is learned beside 16 of ours, no two of one kind, and none of its own. */
export const CLASS = 17;
export function classmates(lab, seed, but = -1) {
  const roll = dice(seed),
    kinds = [...new Set(lab)].filter((k) => k !== but),
    from = (list) => list.splice(Math.floor(roll() * list.length), 1)[0];
  return Array.from({ length: CLASS - 1 }, () => {
    const kind = from(kinds);
    return from([...lab.keys()].filter((i) => lab[i] === kind));
  });
}

/* ---------- the times ---------- */
/* One thing at a time: the camera, or things, or words. A sentence comes when all is at rest, and nothing moves for READ seconds from then on. */
const READ = 1.4,
  after = (t, more = 0) => +(t + READ + more).toFixed(2);
const COME = 1.35, // the phone is held over the first photo
  NAMED = COME + 0.88, // and the name is there
  SHOWN = NAMED + 0.24, // You show a photo, it says the name.
  NEXT = after(SHOWN), // on to the next photo
  WRONG = NEXT + 0.86, // a wrong name: the photo is red
  LEARN = WRONG + 0.66, // three times the mistake changes the memory a little, and the red goes
  EACH = 0.34,
  CHANGED = LEARN + 1.6, // When it is wrong, its memory changes a little.
  GONE = after(CHANGED), // the phone is taken away
  BACK = GONE + 0.33, // the camera goes back over the empty table
  LAY = BACK + 1.48, // both sheets are laid out
  ASKED = LAY + 2.06, // all are shown to the app, column after column: what it does not know gets red, or pale
  KEPT = ASKED + 1.3, // It keeps a few and practises them.
  RUN = after(KEPT, 0.04), // 180 new kinds of birds are learned
  LESSON = 0.3,
  FEWER = RUN + 2.38, // Why does it forget birds it still practises?
  RAIL = after(FEWER),
  TRY = RAIL + 0.05, // Let it practise more.
  PULL = 1.1, // so long the hand of the film pulls
  HEARTED = TRY + PULL + 0.12, // The kept photos are perfect, the others got worse.
  DOWN = after(HEARTED), // two photos of one bird are drawn out of the sheets,
  THERE_ = DOWN + 1.83, // and the camera finds them lying alone
  HEART_ = THERE_ + 0.12, // Because it knows this photo by heart, it makes no mistake here.
  PUTS = after(HEART_), // a new bird is put beside them, red
  ONLY = PUTS + 0.9, // No mistake, no change. Only the new birds change it now.
  PUSH = after(ONLY), // and without a word they do, one after the other
  EVERY = 0.55,
  ASK = PUSH + 3 * EVERY + 0.36, // a frame on the kept photo,
  SHIFT = ASK + 0.16, // it is cut differently, and is red again
  CUTS = SHIFT + 0.88, // now it changes the memory, cut after cut
  AGAIN = CUTS + 1.73, // So we cut the old photo differently.
  UP = after(AGAIN),
  ALL = UP + 1.67, // the same for all
  NEW = ALL + 0.34, // new cuts, time after time
  BETTER = NEW + 1.34, // 35 instead of 20
  LESS = after(BETTER), // the hand pulls back
  HURT = LESS + 0.99, // After little practice they confuse it.
  RULE = after(HURT), // a line is laid from sheet to sheet: a small gap
  WIDE = RULE + 0.36, // the hand pulls again, and the line grows: a wide gap
  WHEN = WIDE + 1.06, // The gap tells us
  FAR = after(WHEN), // the camera goes far up: our two sheets are one training of many
  JUDGE = FAR + 2.42, // where the gap was wrong, they get red
  RIGHT = JUDGE + 0.94, // this gap told us right in 226
  END = +after(RIGHT).toFixed(1);
export const T = { COME, NAMED, SHOWN, NEXT, WRONG, LEARN, CHANGED, GONE, BACK, LAY, ASKED, KEPT, RUN, FEWER, RAIL, TRY, HEARTED, DOWN, HEART_, PUTS, ONLY, PUSH, ASK, SHIFT, CUTS, AGAIN, UP, ALL, NEW, BETTER, LESS, HURT, WIDE, RULE, WHEN, FAR, JUDGE, RIGHT, END };
const WHOLE = [0, 0, 1, 1],
  LAST = TOLD.length - 1,
  WATCH = 3.4, // a photo is learned in at least so many seconds, so that it can be followed
  RISE = 0.9, // in the end the sentence to keep goes up first, then the camera goes over to the desk
  THERE = 4.4,
  AWAY = 0.36; // so long the hand takes to draw three prints away
/** Words come and go in a fifth of a second. */
const word = (t, a, z = Infinity) => clamp(Math.min((t - a) / 0.2, z === Infinity ? 1 : (z - t) / 0.2));
/** How far the ring of a change has come: { r, wide, alpha }, u seconds after the push; far: how far it goes. */
const ring = (u, far) => {
  const v = clamp(u / 0.9);
  return { r: 0.1 * far + 0.9 * far * (1 - (1 - v) ** 2), wide: 0.05 * far + 0.09 * far * v, alpha: v > 0 && v < 1 ? 0.62 * (1 - v) ** 1.4 * clamp(v / 0.06) : 0 };
};
const count = (s) => s.right.split('1').length - 1;

export class Birds {
  /** D: memory.json; trainings: trainings.json; lesson: how sure the very small AI is of every view of the example, after each number of looks in TOLD, in 255 parts */
  constructor(D, lesson, trainings) {
    this.D = D;
    const right = judged(trainings);
    // in the order of their gaps, the smallest first
    this.trainings = { right: right.filter(Boolean).length, all: right.length, list: trainings.gap.map((gap, i) => ({ gap, right: right[i] })).sort((a, b) => a.gap - b.gap) };
    this.hero = D.example;
    this.cards = new Cards(PAIRS + 2 * trainings.gap.length);
    this.fit = D.shape.map(fits);
    this.fitNew = D.fresh.shape.map(fits);
    for (let k = 0; k < 8; k++) this.cards.set(DESK + k, { alpha: 0 });
    this.crops = D.crops.map((all) => all.map(([x, y, w, h]) => [x / 128, y / 128, w / 128, h / 128]));
    this.moved = box(MOVED);
    this.u = this.u0 = 0; // how far the visitor has pulled the handle in the film
    this.stood = 0;
    this.first = { id: this.hero, shape: D.shape[this.hero], fit: this.fit[this.hero], at: LAST, grids: TOLD.map((_, k) => lesson.subarray(k * VIEWS, (k + 1) * VIEWS)) };
    this.hand = {};
    this.on = this.first;
    this.let();
    this.length = END;
    this.asked = RAIL;
    this.chapters = [
      { name: 'What it does', at: 0, still: GONE - 0.05 },
      { name: 'The problem', at: GONE, still: RAIL - 0.05 },
      { name: 'Try it', at: RAIL, still: DOWN - 0.05 },
      { name: 'Why', at: DOWN, still: PUSH - 0.25 },
      { name: 'The idea', at: ASK, still: LESS - 0.05 },
      { name: 'The test', at: FAR, still: END - 0.3 },
      { name: 'Your turn', at: END },
    ];
    this.tries = [{ at: TRY, done: () => this.u > 0.985 && this.stood > 1.8 }];
    this.frame(1440, 900);
    const { once, often, onceViews, oftenViews } = D,
      n = [once[0], once.at(-1), often, oftenViews, onceViews].map(count);
    this.n = n;
    this.lines = [
      [SHOWN, NEXT + 0.25, 'This app names birds.<br>You show a photo, it says the name.'],
      [CHANGED, GONE + 0.2, 'When it is wrong, its memory<br>changes a little. So it learns.'],
      [KEPT, RUN + 0.25, 'It cannot store every old photo.<br>It keeps a few and practises them.'],
      [FEWER, RAIL + 0.2, 'New birds change the same memory.<br>Why does it forget birds it still practises?'],
      [HEARTED, DOWN + 0.25, 'Now the kept photos are perfect. But other<br>photos of these birds got even worse.'],
      [HEART_, PUTS + 0.2, 'Because it knows this photo by heart,<br>it makes hardly any mistake here.'],
      [ONLY, PUSH, 'Hardly a mistake, hardly a change.<br>Only the new birds change its memory now.'],
      [AGAIN, UP + 0.25, 'So we move the frame: a new cut.<br>Now it makes mistakes again, and learns.'],
      [BETTER, LESS + 0.25, `With a new cut each time,<br>${n[3]} others are right instead of ${n[2]}.`],
      [HURT, RULE + 0.25, 'But too early,<br>new cuts only confuse it.'],
      [WHEN, FAR + 0.25, 'The gap between the two sheets tells us:<br>small, leave the photo; wide, cut it differently.'],
      [RIGHT, END, `In ${this.trainings.right} of ${this.trainings.all} trainings, the gap told us<br>rightly if new cuts help.`],
    ];
  }

  /* ---------- the place ---------- */
  /** Where the sheets lie and how the shots are framed in a window of this size. */
  frame(w, h) {
    const tall = w < 0.8 * h,
      free = freePart(w, h);
    Object.assign(this, { tall, W: w, H: h, free, turn: turnPart(w, h), unit: tall ? 76 : 130 });
    const open = this.D.gap[1] * this.unit,
      over = tall ? 80 : h < 500 ? 24 : 36, // pixels for the words over and under the sheets
      under = tall ? 88 : h < 500 ? 62 : 84;
    let best = null;
    for (const cols of [10, 12, 15]) {
      const sw = cols * CW - 8,
        sh = (N / cols) * CH - 6,
        z = tall ? Math.min(free[2] / sw, (free[3] - over - under) / (2 * sh + open)) : Math.min(free[2] / (2 * sw + open), (free[3] - over - under) / sh);
      if (!best || z > best.z) best = { cols, sw, sh, z };
    }
    Object.assign(this, best);
    this.both = { x: 0, y: (under - over) / 2 / this.z, zoom: this.z, blur: 0 };
    // by hand: no card lies exactly in its row
    this.spin = Array.from({ length: N }, (_, i) => 0.088 * (chance(i, 7) - 0.5));
    this.spinNew = Array.from({ length: N }, (_, i) => 0.088 * (chance(i, 11) - 0.5));
    this.spin[HERO] = 0.012;
    this.spin[FIRST] = -0.014;
    // the other trainings: two sheets each, as large as ours and as far apart as their gap was. Ours lies alone after the last one
    const all = this.trainings.all,
      most = this.trainings.list.at(-1).gap * this.unit,
      cell = tall ? [1.2 * this.sw, 2 * this.sh + 1.02 * most] : [2 * this.sw + 1.02 * most, 1.34 * this.sh],
      head = tall ? 62 : 46,
      foot = tall ? 16 : 30,
      room = [free[2], free[3] - head - foot];
    let far = null;
    for (let cols = 4; cols < 40; cols++) {
      const rows = Math.ceil((all + 2) / cols),
        zoom = Math.min(room[0] / (cols * cell[0]), room[1] / (rows * cell[1]));
      if (!far || zoom > far.zoom) far = { cols, rows, zoom };
    }
    const own = [far.cols - 1, far.rows - 1], // the place of ours
      place = (i) => [((i % far.cols) - own[0]) * cell[0], (Math.floor(i / far.cols) - own[1]) * cell[1]],
      mid = [(-(far.cols - 1) / 2) * cell[0], (-(far.rows - 1) / 2) * cell[1]];
    this.field = { ...far, cell, place, mid };
    this.tests = { ...this.both, zoom: far.zoom, x: mid[0], y: mid[1] - (head - foot) / 2 / far.zoom };
    // and under them the place where three prints lie alone
    const Y = this.both.y + ((tall ? 0.72 : 0.9) * h) / this.z;
    this.alone = tall ? { kept: [-50, Y - 64], other: [0, Y + 46], met: [50, Y - 64], W: 232, H: 250, y: Y + 2 } : { kept: [-96, Y + 16], other: [0, Y - 48], met: [96, Y + 16], W: 292, H: 146, y: Y + 1 };
    this.film();
    this.lay();
    return free;
  }
  /** Where photo k of a sheet lies when the gap is g wide. */
  spot(sheet, k, g) {
    const { cols, sw, sh, tall } = this,
      x = ((k % cols) + 0.5) * CW - 4 - sw / 2 + 6.4 * (chance(k + sheet * 131, 3) - 0.5),
      y = (Math.floor(k / cols) + 0.5) * CH - 3 - sh / 2 + 5.6 * (chance(k + sheet * 131, 5) - 0.5),
      far = (sheet ? 1 : -1) * ((tall ? sh : sw) + g * this.unit) * 0.5;
    return tall ? [x, y + far] : [x + far, y];
  }
  film() {
    const { free, tall, both, tests, alone, W: w, H: h } = this,
      [x, y] = this.spot(0, FIRST, this.D.gap[0]),
      [X] = this.spot(0, HERO, this.D.gap[0]),
      phone = (this.phone_ = tall ? { w: 114, h: 216, off: [0, 54], view: [0, -54, 95, 76] } : { w: 240, h: 114, off: [58, 0], view: [-58, 0, 95, 76] }),
      left = x + phone.off[0] - phone.w / 2,
      right = X + phone.off[0] + phone.w / 2,
      one = { x: (left + right) / 2, y: y + phone.off[1], zoom: fill(free, right - left + 14, phone.h + (tall ? 20 : 44)), pitch: tall ? 24 : 32, yaw: tall ? 3 : 7, blur: 16, focus: [(x + X) / 2, y, 6] },
      why = { x: 0, y: alone.y, zoom: fill(free, alone.W, alone.H), pitch: tall ? 24 : 36, yaw: tall ? 0 : -3, blur: 12, focus: [0, alone.kept[1], 0] };
    this.shots = [[0, one], [BACK, one], [BACK + 1.46, both], [DOWN + 0.22, both], [DOWN + 1.83, why], [UP, why], [UP + 1.66, both], [FAR, both], [FAR + 2.4, tests]];
    const zoom = this.desk().zoom,
      // small, in the white under the field: the camera goes down to it
      place = [tests.x, tests.y + (h - (tall ? 60 : 62) - free[1] - free[3] / 2) / tests.zoom];
    this.place_ = place;
    this.look_ = [[0, tests], [RISE, tests], [THERE, settle(this.turn, free, this.turn.box[2] / zoom, this.turn.box[3] / zoom, { x: place[0], y: place[1], blur: 0 })]];
  }
  /** All but the two prints are laid out from the edge of the table where the visitor sits, by two hands. */
  lay() {
    const { free, both, tall } = this,
      edge = both.y + (this.H - 110 - free[1] - free[3] / 2) / both.zoom, // here the picture ends
      g = this.D.gap[0],
      ids = Array.from({ length: 2 * N }, (_, i) => i).filter((i) => i !== HERO && i !== FIRST).sort((a, b) => chance(a * 7, 1) - chance(b * 7, 1)),
      wide = Math.min(0.28 * this.W, 460) / both.zoom,
      moves = layOut(ids.map((i) => this.spot(+(i >= N), i % N, g)), { hands: [[wide, edge + 130], [-wide, edge + 130]], every: tall ? 0.088 : 0.1, size: 16, seed: 8, start: -0.02 });
    this.laid = [];
    ids.forEach((i, k) => (this.laid[i] = moves[k]));
  }

  /* ---------- how strong the prints are ---------- */
  /** How far the handle is pulled: 0 a little practice, 1 sixteen times as much. */
  pulled(t, trying) {
    if (trying === 0) return this.u;
    if (t < TRY) return 0;
    if (t < LESS) return mix(this.u0, 1, glide(t, TRY, TRY + PULL));
    return t < WIDE ? 1 - glide(t, LESS, LESS + 0.96) : glide(t, WIDE, WIDE + 0.94);
  }
  /** Photo k of a sheet as it is known after all the birds, when the handle is at u; views: the AI has seen a new view each time. */
  known(sheet, k, u, views) {
    const { D } = this,
      key = sheet ? 'new' : 'old',
      e = glide(u, 0.1 + 0.4 * chance(k + sheet, 2), 0.5 + 0.4 * chance(k + sheet, 2));
    return views ? mix(D.onceViews[key][k], D.oftenViews[key][k], e) : mix(D.once.at(-1)[key][k], D.often[key][k], e);
  }
  /** { ink, rough, red, view, cut } of photo k at time t. */
  print(sheet, k, t, u) {
    const { D } = this,
      key = sheet ? 'new' : 'old',
      two = !sheet && k >= FIRST,
      o = { ink: 0, rough: 0, red: sheet ? 0 : 1, view: WHOLE, cut: 0 },
      go = (d, T_) => {
        const a = develop(d, 0, 1, T_);
        o.rough = Math.max(o.rough, a.rough);
        return a.ink;
      };
    if (t < TRY) {
      // laid down it is a photo like any other; then the app is asked for its name
      const asked = go(t - ASKED - 0.7 * ((k % this.cols) / this.cols) - 0.12 * chance(k + sheet * 7, 4), 0.5);
      o.ink = mix(1, D.once[0][key][k], asked);
      if (two) {
        // first the photo as it is; the wrong name makes it red, and it is learned look after look
        o.ink = 1;
        if (k === HERO) {
          o.ink = mix(1, D.first[0], go(t - WRONG, 0.55));
          for (let j = 1; j < 4; j++) o.ink += (D.first[j] - D.first[j - 1]) * go(t - LEARN - EACH * (j - 1) - 0.08, 0.5);
        }
        o.ink = mix(o.ink, D.once[0].old[k], asked);
      }
      for (let j = 1; j < D.once.length; j++) o.ink += (D.once[j][key][k] - D.once[j - 1][key][k]) * go(t - RUN - 0.34 - LESSON * (j - 1) - 0.2 * chance(k + sheet * 7, 2), 0.45);
      return o;
    }
    o.ink = this.known(sheet, k, u, false);
    if (t > ALL && !sheet) {
      // every kept photo is cut differently, and red comes back
      const at = ALL + 0.3 * chance(k, 6),
        way = reach(t - at, 0.36, 0.06),
        tell = go(t - at - 0.14, 0.45);
      if (way && t < NEW + 2) {
        o.view = this.moved.map((v, q) => mix(WHOLE[q], v, way));
        o.cut = Math.max(0.72 * clamp(way), tell);
        o.ink = mix(o.ink, D.moved[k], tell);
        // then other cuts, time after time, and at last the whole photo
        [...this.crops, null].forEach((c, j) => {
          const a = NEW + 0.27 * j + 0.13 * chance(k, 4 + j),
            e = reach(t - a, 0.29, 0.03);
          if (t > a) o.view = o.view.map((v, q) => mix(v, (c?.[k] ?? WHOLE)[q], e));
        });
      }
    }
    if (t > NEW) {
      const e = go(t - NEW - 0.2 - 0.36 * chance(k + sheet, 8), 0.95);
      o.ink = mix(o.ink, mix(this.known(sheet, k, u, true), this.known(sheet, k, u, false), glide(t, WIDE + 0.15, WIDE + 0.85)), e);
      if (e >= 1) o.rough = 0;
      if (!sheet) o.cut *= 1 - e;
    }
    return o;
  }

  at(t, { idle = Infinity, calm = false, trying = null } = {}) {
    const { cards, D } = this,
      yours = t >= END,
      since = (this.since = yours ? (calm ? Infinity : idle) : -1);
    this.trying_ = trying === 0;
    if (t < TRY - 0.01 && trying === null) this.u0 = 0;
    const u = this.pulled(t, trying),
      gap = mix(D.gap[0], D.gap[1], u),
      near = !yours || since < THERE;
    this.now = { t, u, gap };
    for (let i = 0; i < 2 * N; i++) {
      const sheet = +(i >= N),
        k = i % N,
        hero = i === HERO || i === FIRST,
        lies = hero ? { z: 0, axis: 0, turn: 0, bend: 0, curl: 0, spin: 0 } : t < LAY + this.laid[i].start ? null : this.laid[i].at(t - LAY);
      if (!lies || !near) {
        cards.set(i, { alpha: 0 });
        continue;
      }
      const [x, y] = this.spot(sheet, k, gap),
        [x0, y0] = this.spot(sheet, k, D.gap[0]),
        [pw, ph] = sheet ? this.fitNew[k] : this.fit[D.old[k]],
        { view, ...p } = this.print(sheet, k, t, u);
      const o = { ...lies, len: lies.len ?? 0.5, x: hero ? x : lies.x + x - x0, y: hero ? y : lies.y + y - y0, spin: lies.spin + (sheet ? this.spinNew : this.spin)[k], w: W, h: H, pw, ph, front: sheet ? picture(1, k) : picture(0, D.old[k]), back: -1, shade: 1, alpha: 1, own: 1.7 * i, frame: 0, film: 1, ...p };
      [o.vx, o.vy, o.vw, o.vh] = view;
      // these two are drawn out of the sheets; while the camera is there they come back
      if ((i === HERO || i === OTHER) && t > DOWN && t < UP) {
        const go = drawn([(i === HERO ? 0.1 : -0.3) * x, 1.2 * (this.H / this.z)], 0.46, i === HERO ? 0.05 : -0.06).at(t - DOWN - (i === HERO ? 0 : 0.07));
        o.x += go.x;
        o.y += go.y;
        o.spin += go.spin;
        o.z = 1;
        o.alpha = +(t < DOWN + 0.55);
      }
      if (hero) {
        const seen = i === HERO ? word(t, NEXT + 0.75, GONE + 0.2) : word(t, NAMED - 0.1, NEXT + 0.1);
        o.frame = seen;
        Object.assign(o, this.big?.[i === HERO ? 'hero' : 'first']);
      }
      cards.set(i, o);
    }
    this.three_(t);
    this.others(t);
    this.desktop(yours);
    const a = this.ready;
    return {
      cam: shot(yours ? this.look_ : this.shots, yours ? since : t), cards, floor: 1,
      words: yours ? this.labels() : this.words(t, u, trying),
      strips: this.strips(t, u, yours),
      ...(t < BACK && { phone: this.phoneAt(t) }),
      ripples: yours ? [] : this.rings(t),
      live: yours && (since < THERE + 0.3 || this.hand.time < this.stay),
      say: yours ? { text: this.means(), loud: plain(this.means()), alpha: a, key: this.touched ? this.means() : 'yours' } : trying === 0 ? { text: this.trial(), alpha: 1, key: this.trial() } : saying(this.lines, t),
      // the question stands over the picture
      ...(!yours && t > RAIL && { white: { top: this.tall ? 84 : 62, bottom: this.tall ? 142 : 132, soft: this.tall ? 8 : 10 } }),
      ...(yours && this.tall && { white: this.white(part(Math.min(since, 9), 0, 0.5)) }),
    };
  }
  white(u) {
    return sink({ ...margins(this.turn, this.H), top: 0, bottom: 142, soft: 34 }, margins(this.turn, this.H).bottom, u);
  }
  /** The phone over the table: it comes, goes on to the next photo and is taken away. */
  phoneAt(t) {
    if (t < COME) return null;
    const { w, h, off, view } = this.phone_,
      g = this.D.gap[0],
      a = this.spot(0, FIRST, g),
      z = this.spot(0, HERO, g),
      come = 1 - reach(t - COME, 0.86, 0.02),
      on = reach(t - NEXT, 0.8, 0.015),
      go = drawn(this.tall ? [420, 160] : [640, 260], 0.42, 0.16).at(t - GONE);
    return { x: mix(a[0], z[0], on) + off[0] + go.x + come * (this.tall ? 330 : 560), y: mix(a[1], z[1], on) + off[1] + go.y + come * 190, z: 5, w, h, view, spin: 0.14 * come + go.spin };
  }
  /** Every change of the memory runs over the table, from the photo that made it: [x, y, radius, width, strength]. */
  rings(t) {
    const out = [],
      put = (at, [x, y], far, much = 1) => {
        const o = ring(t - at, far);
        if (o.alpha > 0) out.push([x, y, o.r, o.wide, o.alpha * much]);
      },
      { alone, D } = this;
    for (let j = 0; j < 3; j++) put(LEARN + EACH * j, this.spot(0, HERO, D.gap[0]), this.tall ? 150 : 210, 0.9 - 0.2 * j);
    for (let j = 0; j < 5; j++) put(RUN + LESSON * j + 0.26, [0, 0], this.tall ? 900 : 1100, 0.7);
    for (let j = 0; j < 3; j++) {
      put(PUSH + EVERY * j + 0.04, alone.met, 190);
      put(CUTS + 0.4 * j, alone.kept, 190);
    }
    return out;
  }
  /** The new birds: put down between the sheets, one after the other; and in the close view beside the kept photo and the other photo of its bird. */
  three_(t) {
    const { cards, D, tall, alone } = this,
      card = { w: W, h: H, back: -1, film: 1, alpha: 1, shade: 1, cut: 0, frame: 0 },
      close = t > DOWN + 0.4 && t < UP + 1.2;
    puts ??= [0, 1, 2, 3].map((k) => letGo({ w: W, h: H, z: 24 + 2 * k, lean: [[0.08, -0.06, 0.11, -0.1][k], 0.06], v: [[-50, 60, 30, -70][k], -430 + 30 * k, -100], whirl: [0.4 - 0.2 * k, 0.3, 0.2 * k - 0.3], slows: 5200 }));
    D.meet.forEach(([id, p], k) => {
      const i = MEET + k,
        [pw, ph] = this.fit[id],
        move = puts[k],
        from = close ? (k ? PUSH + EVERY * k - 0.32 : PUTS + 0.12) : RUN + LESSON * k + (k ? 0.12 : 0.1);
      if (t < from - 0.14 || t > UP + 1.2 || (close && k > 2)) return cards.set(i, { alpha: 0 });
      const o = move.at(t - from),
        [x, y] = close ? alone.met : [0, 0],
        off = [[0, 0], [6, -6], [-5, -3], [4, -8]][k],
        // each is learned in its turn; the last one stays red
        learned = close ? (k < 2 ? develop(t - PUSH - EVERY * k - 0.1, p, 0.86, 0.5) : { ink: p, rough: 0 }) : develop(t - from - 0.3, p, 0.86, 0.45),
        red = develop(t - from - 0.22, 1, p, 0.5);
      cards.set(i, { ...card, ...o, x: x + o.x + off[0], y: y + o.y + off[1], z: Math.max(o.z, 0.45 + 0.5 * k), spin: o.spin + [0.02, -0.045, 0.05, 0.03][k], pw, ph, front: picture(0, id), ...this.big?.['pick' + id], ink: t < from + 0.75 && close && !k ? red.ink : learned.ink, rough: t < from + 0.75 && close && !k ? red.rough : learned.rough, red: 1, own: 3 * k });
    });
    for (const k of [0, 1]) if (!close) cards.set(CLOSE + k, { alpha: 0 });
    if (!close) return;
    // the kept photo: known by heart, until it is cut differently
    const go = (d, T_) => develop(d, 0, 1, T_),
      way = reach(t - SHIFT, 0.62, 0.07),
      tell = go(t - SHIFT - 0.42, 0.5),
      calm = go(t - CUTS - 1.0, 0.4);
    let view = this.moved.map((v, q) => mix(WHOLE[q], v, way));
    this.crops.forEach((c, j) => t > CUTS + 0.4 * j - 0.24 && j < 2 && (view = view.map((v, q) => mix(v, c[HERO][q], reach(t - CUTS - 0.4 * (j + 1) + 0.24, 0.3, 0.03)))));
    const [vx, vy, vw, vh] = view,
      known = mix(D.often.old[HERO], D.moved[HERO], tell.ink);
    cards.set(CLOSE, { ...card, x: alone.kept[0], y: alone.kept[1], z: 0, spin: -0.022, pw: this.fit[this.hero][0], ph: this.fit[this.hero][1], front: picture(0, this.hero), ...this.big?.hero, vx, vy, vw, vh, cut: tell.ink * 0.9, frame: clamp((t - ASK) / 0.2), red: 1, ink: known, rough: tell.rough * (1 - calm.ink), own: 7 });
    // the other photo of this bird: every new bird takes something from it, every new cut gives something back
    const [had, lost, won] = this.sure;
    let ink = had,
      rough = 0;
    for (let j = 0; j < 3; j++) {
      const a = go(t - PUSH - EVERY * j - 0.24, 0.6),
        b = go(t - CUTS - 0.4 * j - 0.24, 0.55);
      ink += ((lost - had) / 3) * a.ink + ((won - lost) / 3) * b.ink;
      rough = Math.max(rough, a.rough, b.rough);
    }
    const [pw, ph] = this.fitNew[FIRST];
    cards.set(CLOSE + 1, { ...card, x: alone.other[0], y: alone.other[1], z: 0, spin: 0.016, pw, ph, front: picture(1, FIRST), ...this.big?.other, ink, rough, red: 0, own: 5, vx: 0, vy: 0, vw: 1, vh: 1 });
  }
  /** How sure the app is of that other photo: after the first 20 kinds, after all 200, and after all 200 with new cuts. */
  get sure() {
    return [this.D.once[0], this.D.often, this.D.oftenViews].map((o) => o.new[FIRST]);
  }
  /* ---------- words, the handle, the blue line ---------- */
  /** The handle of the film: the line and how far it is pulled. */
  get rail() {
    const { tall, sw, sh, z, now } = this,
      q = (n) => n / z,
      g = (now?.gap ?? this.D.gap[0]) * this.unit;
    return tall
      ? { a: -sw / 2 + q(124), b: sw / 2 - q(122), y: -sh - this.D.gap[1] * this.unit * 0.5 - q(24), q }
      : { a: Math.min(-g / 2 - sw + q(148), -g / 2 - q(260)), b: -g / 2 - q(152), y: sh / 2 + q(this.H < 500 ? 36 : 46), q };
  }
  strips(t, u, yours) {
    const out = [];
    if (yours) this.track(out, this.desk().rail, this.hand.at / LAST, 1);
    else {
      const a = this.trying_ ? 1 : word(t, RAIL, DOWN + 0.2) + word(t, UP + 1.4, FAR + 0.22),
        r = this.rail;
      if (a > 0) this.track(out, { ...r, d: (this.tall ? 30 : 28) / this.z, thin: 2.4 / this.z }, u, a);
    }
    if (t > RULE && t < FAR + 2.4) this.ruler(out, t);
    return out;
  }
  /** From sheet to sheet, as long as the gap. */
  ruler(out, t) {
    const { z, tall, unit } = this,
      long = this.now.gap * unit,
      q = 1 / z, // a pixel
      a = tall ? Math.PI / 2 : 0,
      from = -long / 2 + 7 * q,
      len = (long - 14 * q) * reach(t - RULE, 0.36, 0.02),
      at = (u) => (tall ? { x: 0, y: from + u } : { x: from + u, y: 0 }),
      flat = { colour: 'ink', spin: a, thick: 1.2, shade: 0.6, alpha: 1 },
      wid = 3.4 * q;
    out.push({ s: [{ ...at(0), len, wid, ...flat }, { ...at(0), len: wid, wid: 26 * q, ...flat }, { ...at(Math.max(0, len - wid)), len: wid, wid: 26 * q, ...flat }] });
  }
  /** The other trainings: two sheets each, as far apart as the gap was. Those where the gap was wrong get red. */
  others(t) {
    const { cards, sw, sh, unit, tall, sheets } = this,
      there = t > FAR && this.since < THERE;
    this.trainings.list.forEach(({ gap, right }, i) => {
      const [x, y] = this.field.place(i),
        far = ((tall ? sh : sw) + gap * unit) / 2,
        wash = right ? 0 : 0.85 * glide(t, JUDGE + 0.5 * chance(i, 5), JUDGE + 0.35 + 0.5 * chance(i, 5));
      for (const k of [0, 1])
        cards.set(PAIRS + 2 * i + k, there ? { x: x + (tall ? 0 : (2 * k - 1) * far), y: y + (tall ? (2 * k - 1) * far : 0), z: 0, w: sw, h: sh, front: sheets?.[k] ?? -1, ink: 1, wash, alpha: 1, shade: 1, pw: 1, ph: 1 } : { alpha: 0 });
    });
  }
  track(out, { a, b, y, d, thin }, u, alpha) {
    out.push({
      s: [
        { x: a, y, len: b - a, wid: thin, colour: 'line', thick: 0, shade: 0, alpha },
        { x: a, y, len: Math.max(0.01, u * (b - a)), wid: thin, colour: 'blue', thick: 0, shade: 0, alpha },
        { x: mix(a, b, u) - d / 2, y, len: d, wid: d, colour: 'blue', ends: 1, thick: d * 0.14, alpha },
      ],
    });
  }
  words(t, u, trying) {
    const out = [],
      { tall, sw, sh, z, n } = this,
      q = (px) => px / z;
    // what the app says
    if (t < BACK + 0.2 && t > COME) {
      const p = this.phoneAt(t),
        [x, y] = tall ? [0, 26] : [2, 5],
        c = Math.cos(p.spin),
        s_ = Math.sin(p.spin),
        put = (s, dx, dy, o) => out.push({ s, x: p.x + c * dx - s_ * dy, y: p.y + s_ * dx + c * dy, z: p.z + PHONE.thick, spin: p.spin, top: true, align: tall ? 0.5 : 0, ...o });
      put('Bird app', x, y - (tall ? 24 : 30), { size: 7.6, colour: 'blue' });
      const right = word(t, NAMED, NEXT + 0.1) + word(t, LEARN + 2 * EACH + 0.2),
        wrong = word(t, WRONG - 0.1, LEARN + 2 * EACH + 0.02);
      if (right > 0) put('Tree Swallow', x, y, { size: tall ? 14.5 : 16, alpha: right });
      if (wrong > 0) put('Cliff Swallow', x, y, { size: tall ? 14.5 : 16, alpha: wrong, colour: 'red' });
      if (wrong > 0) put('wrong', x, y + 14, { size: 9.5, alpha: word(t, WRONG + 0.3, LEARN + 2 * EACH + 0.02), colour: 'red' });
    }
    // the three that lie alone
    if (t > DOWN + 1 && t < UP + 1) {
      const { kept, other, met, W: wide } = this.alone,
        zoom = this.shots[4][1].zoom,
        size = (tall ? 14 : this.H <= 760 ? 17 : 20) / zoom,
        [had, lost, won] = this.sure,
        put = (s, [x, y], row, alpha, colour = 'ink') => alpha > 0 && out.push({ s, x, y: y + H / 2 + (row ? 2.5 : 1.25) * size, size: row ? size * 1.08 : size, align: 0.5, alpha, colour }),
        there = word(t, THERE_, UP + 0.1),
        off = CUTS + 1.3;
      put('the kept photo', kept, 0, there);
      put(`${percent(this.D.often.old[HERO])} sure`, kept, 1, word(t, THERE_, SHIFT + 0.4));
      put(`${percent(this.D.moved[HERO])} sure`, kept, 1, word(t, SHIFT + 0.75, UP + 0.1), 'red');
      put(tall ? 'another of this bird' : 'another photo of this bird', other, 0, there);
      put(`${percent(had)} sure`, other, 1, word(t, THERE_, PUSH + 0.3));
      put(`${percent(lost)} sure`, other, 1, word(t, PUSH + 3 * EVERY, CUTS + 0.3));
      put(`${percent(won)} sure`, other, 1, word(t, off, UP + 0.1), 'blue');
      const red = word(t, PUTS + 0.72, UP + 0.1);
      put('a new bird', met, 0, red);
      put(`${percent(this.D.meet[0][1])} sure`, met, 1, red, 'red');
      return out;
    }
    if (t > FAR + 1.5) {
      const { cell, cols, rows, zoom, mid } = this.field,
        { right, all } = this.trainings,
        size = (tall ? 17 : 22) / zoom,
        x = (cols * cell[0]) / 2 - 0.08 * cell[0],
        y = mid[1] - (rows * cell[1]) / 2 - (tall ? 12 : 14) / zoom;
      out.push({ s: `${all} trainings`, x: mid[0] - x, y, size, alpha: word(t, FAR + 2, JUDGE + 0.7) }, { s: `the gap was right: ${right}`, x: mid[0] - x, y, size, alpha: word(t, JUDGE + 0.9) }, { s: `wrong: ${all - right}`, x: mid[0] + x, y, size, colour: 'red', align: 1, alpha: word(t, JUDGE + 0.9) });
      out.push({ s: 'ours', x: 0, y: (tall ? this.sh + (this.D.gap[1] * this.unit) / 2 : this.sh / 2) + 13 / zoom, size: 13 / zoom, align: 0.5, alpha: word(t, FAR + 2) });
      return out;
    }
    const on = trying === 0 ? 1 : word(t, KEPT - 0.3, DOWN + 0.2) + word(t, UP + 1.4, FAR + 0.22);
    if (on <= 0) return out;
    const g = this.now.gap * this.unit,
      size = q(tall ? 15 : this.W < 1200 || this.H <= 760 ? 18 : 21),
      large = q(tall ? 20 : this.W < 1200 || this.H <= 760 ? 26 : 32),
      names = ['Photos it keeps and practises', 'Other photos of the same birds'],
      // how many it names right: the old number goes, the new one comes; nothing is counted up
      told = trying === 0 ? (u < 0.02 ? n[1] : u > 0.985 ? n[2] : null) : null,
      counts = trying === 0 ? [[told, 1]] : [[n[0], word(t, KEPT - 0.3, RUN + 0.4)], [n[1], word(t, FEWER - 0.25, TRY + 0.2)], [n[2], word(t, HEARTED - 0.2, NEW + 0.2)], [n[3], word(t, BETTER - 0.25, LESS + 0.2)], [n[4], word(t, HURT - 0.2, WIDE + 0.1)], [n[2], word(t, WIDE + 0.8)]];
    const under = tall ? sh + g / 2 : sh / 2,
      right = tall ? 0 : g / 2;
    if (tall) {
      out.push({ s: names[0], x: -sw / 2, y: this.rail.y - q(28), size, alpha: on }, { s: names[1], x: -sw / 2, y: under + q(20), size, alpha: on });
    } else names.forEach((s, k) => out.push({ s, x: k ? right : -g / 2 - sw, y: -sh / 2 - q(13), size, alpha: on }));
    const y = under + q(tall ? 46 : this.H < 500 ? 42 : 48),
      less = q(tall ? 13 : this.W < 1200 || this.H <= 760 ? 15 : 17),
      beside = (s, a) => a > 0 && out.push({ s, x: tall ? sw / 2 : right + sw, y, size: less, align: 1, alpha: a * on });
    for (const [c, a] of counts) if (c !== null && a > 0) out.push({ s: `${c} of ${N} right`, x: tall ? -sw / 2 : right, y, size: large, alpha: a * on });
    // what the count is compared with
    beside(`${this.D.birds[0]} names to choose from`, trying === 0 ? 0 : word(t, KEPT - 0.3, RUN + 0.4));
    beside(`${this.D.birds.at(-1)} names to choose from`, trying === 0 ? 0 : word(t, FEWER - 0.25, TRY + 0.2));
    beside(`${n[2]} with the same photos`, word(t, BETTER - 0.25, LESS + 0.2));
    beside(`${n[1]} with the same photos`, word(t, HURT - 0.2, WIDE + 0.1));
    const gap = word(t, RULE + 0.25, FAR + 0.22);
    if (gap > 0) for (const [s, a] of [['small gap', word(t, RULE + 0.15, WIDE + 0.35)], ['wide gap', word(t, WIDE + 0.75, FAR + 0.22)]]) out.push({ s, x: tall ? q(16) : 0, y: q(tall ? 5 : -14), size: s[0] === 's' ? q(tall ? 15 : 22) * Math.min(1, 1.3 * z) : large, align: tall ? 0 : 0.5, alpha: a });
    const red = trying === 0 ? 0 : word(t, KEPT - 0.3, RAIL + 0.1);
    if (red > 0) out.push({ s: 'the redder, the less sure of the name', x: tall ? sw / 2 : -g / 2 - sw / 2, y: tall ? this.rail.y + q(4) : y, size: less, align: tall ? 1 : 0.5, colour: 'red', alpha: red });
    const r = this.rail,
      a = trying === 0 ? 1 : word(t, RAIL, DOWN + 0.2) + word(t, UP + 1.4, FAR + 0.22),
      small = q(tall ? 13 : 16);
    if (a > 0) out.push({ s: 'practice: a little', x: r.a - q(tall ? 20 : 24), y: r.y + 0.3 * small, size: small, align: 1, alpha: a }, { s: '16 times as much', x: r.b + q(tall ? 20 : 26), y: r.y + 0.3 * small, size: small, alpha: a });
    return out;
  }
  trial() {
    const { u, n } = this;
    if (u > 0.985) return `The kept photos are perfect now. But only<br>${n[2]} others are right, not ${n[1]}.`;
    return this.pulled_ ? 'The kept photos lose their red.<br>What do the others do?' : 'Should it practise more?<br>Pull the blue handle to the right.';
  }

  /* ---------- the desk of your turn ---------- */
  /** Where the photo, its two prints and the handle lie: { zoom, photo, prints: [[x, y]], rail, size, big }. */
  desk(on = this.on) {
    const { tall, turn } = this,
      [, , w, h] = turn.box,
      ratio = on.shape,
      P = this.place_ ?? [0, 0];
    if (!tall && h < 240) {
      // a phone held sideways: all four beside each other
      const low = h - 52,
        small = (low * W) / H,
        zoom = small / W,
        each = Math.max(132, small + 18),
        wide = Math.min((h - 6) * ratio, w - 2 * each - 150),
        pw = wide + 6,
        rail = Math.min(200, w - pw - 2 * each - 44),
        left = -(pw + 2 * each + 44 + rail) / 2,
        at = (x, y) => [P[0] + x / zoom, P[1] + y / zoom],
        [x, y] = at(left + pw / 2, 0),
        [a, ry] = at(left + pw + 2 * each + 44, low / 2 - h / 2);
      return { zoom, under: true, photo: { x, y, w: pw / zoom, h: (wide / ratio + 6) / zoom, pw: wide / pw, ph: wide / ratio / (wide / ratio + 6) }, prints: [0, 1].map((k) => at(left + pw + 24 + k * each + small / 2, (low - h) / 2)), size: 16 / zoom, big: 19 / zoom, less: 13 / zoom, rail: { a, b: a + rail / zoom, y: ry, d: 28 / zoom, thin: 2.4 / zoom } };
    }
    const foot = tall ? 62 : 78, // the handle and its words
      high = h - foot,
      small = tall ? Math.min(0.4 * w, 0.25 * high * (W / H)) : Math.min(0.21 * w, ((high - 34) / 2) * (W / H), 290),
      zoom = small / W,
      low = (small * H) / W,
      gap = tall ? 20 : 52,
      text = tall ? 0 : 190,
      room = tall ? [w, high - low - 58 - gap] : [w - small - text - gap - 18, high],
      rim = 0.04 * Math.min(...room),
      wide = Math.min(room[0] - rim, (room[1] - rim) * ratio),
      pw = wide + rim,
      ph = wide / ratio + rim,
      all = tall ? w : pw + gap + small + 18 + text,
      left = -all / 2,
      top = -h / 2,
      row = Math.min((high - low) / 2, 0.62 * low + 12),
      at = (x, y) => [P[0] + x / zoom, P[1] + y / zoom],
      px = tall ? 0 : left + pw / 2,
      [x, y] = at(px, top + (tall ? room[1] / 2 : high / 2)),
      half = tall ? 0.42 * w : Math.max(pw, 420) / 2,
      [a, ry] = at(tall ? -half : left, top + high + (tall ? 22 : 34)),
      prints = [-1, 1].map((k) => (tall ? at((k * (w - small)) / 2, top + room[1] + gap + low / 2) : at(left + pw + gap + small / 2, top + high / 2 + k * row)));
    return { zoom, under: tall, photo: { x, y, w: pw / zoom, h: ph / zoom, pw: wide / pw, ph: wide / ratio / ph }, prints, size: turn.two / zoom, big: (tall ? 21 : 27) / zoom, less: turn.less / zoom, rail: { a, b: a + (2 * half) / zoom, y: ry, d: (tall ? 30 : 28) / zoom, thin: 2.4 / zoom } };
  }
  /** The three as they lie: what each card needs, without how it moves. */
  three() {
    const { hand, on } = this,
      { photo, prints } = this.desk(),
      [pw, ph] = on.fit,
      [vx, vy, vw, vh] = box(hand),
      pic = { front: on.id < 0 ? -1 : picture(0, on.id), back: -1, ...this.big?.[this.name()] },
      flat = { z: 0, axis: 0, turn: 0, bend: 0, curl: 0, wash: 0, alpha: 1, shade: 1, edge: 1, red: 0 };
    return [
      { ...flat, ...pic, ...photo, spin: 0.004, ink: 1, rough: 0, film: 0, vx, vy, vw, vh, cut: 0.6, frame: 1 },
      ...prints.map(([x, y], k) => {
        const p = hand.shown[k],
          off = Math.abs(p - this.goal(k));
        return { ...flat, ...pic, x, y, w: W, h: H, pw, ph, spin: k ? -0.013 : 0.011, ...(k ? { vx, vy, vw, vh, cut: 1 } : { vx: 0, vy: 0, vw: 1, vh: 1, cut: 0 }), frame: k, ink: p, red: 1, rough: Math.min(1, 3 * off), own: 3 + 2 * k, film: 1 };
      }),
    ];
  }
  /** Under which name the large photo is kept. */
  name({ id } = this.on) {
    return id < 0 ? 'mine' : id === this.hero ? 'hero' : 'pick' + id;
  }
  /** How sure the AI is of the whole photo (0) and of the part in the frame (1), after as many looks as the handle says. */
  goal(k) {
    const { on, hand } = this,
      { s, row, col } = hand.now,
      g = on.grids[Math.min(Math.round(hand.at), on.grids.length - 1)];
    return g ? g[k ? viewAt(s, row, col) : 0] / 255 : 0;
  }
  get looks() {
    return TOLD[Math.round(this.hand.at)];
  }
  desktop(there) {
    const { cards, hand } = this;
    if (!there && !this.busy) return;
    this.busy = there;
    const three = there ? this.three() : [];
    for (let k = 0; k < 3; k++) {
      if (!there) {
        cards.set(DESK + k, { alpha: 0 });
        cards.set(DESK + 3 + k, { alpha: 0 });
        continue;
      }
      // the new ones are put down one after the other, when the hand has drawn the old ones away
      const o = three[k],
        put = hand.put?.[k];
      if (put && hand.time < put.start + put.move.T) {
        const m = put.move.at(hand.time - put.start);
        Object.assign(o, m, { x: o.x + m.x, y: o.y + m.y, spin: o.spin + m.spin });
        if (hand.time < put.start - put.move.ahead(put.far)) o.alpha = 0;
      }
      cards.set(DESK + k, o);
      const old = hand.old?.[k],
        go = old && drawn([[-30, 0, 24][k], hand.way], AWAY - 0.03 * k, [0.05, -0.04, 0.07][k]).at(hand.time - 0.03 * k);
      cards.set(DESK + 3 + k, go && hand.time < AWAY ? { ...old, x: old.x + go.x, y: old.y + go.y, spin: old.spin + go.spin } : { alpha: 0 });
    }
  }
  /** How far the words are there: all has come to rest. */
  get ready() {
    return Math.min(word(this.since, THERE), this.hand.put ? word(this.hand.time, this.stay) : 1);
  }
  /** When everything has been put down. */
  get stay() {
    return this.hand.put ? Math.max(...this.hand.put.map((p) => p.start + p.move.T)) : -1;
  }
  /** Three others come: `change` says which. The ones that lie there are drawn away to the edge of the table, the new ones put down from there. */
  exchange(change) {
    const old = this.three(),
      { hand } = this;
    change();
    const { photo, zoom } = this.desk(),
      far = this.H / 2 / zoom + photo.h / 2;
    takes ??= [
      letGo({ w: 210, h: 150, z: 30, lean: [0.05, 0.075], v: [40, -520, -120], whirl: [0.3, 0.2, 0.12], slows: 5200 }),
      letGo({ w: W, h: H, z: 26, lean: [-0.09, 0.07], v: [-60, -430, -100], whirl: [-0.6, 0.4, -0.3], slows: 5200 }),
      letGo({ w: W, h: H, z: 30, lean: [0.12, 0.04], v: [70, -380, -80], whirl: [0.5, -0.5, 0.4], slows: 5200 }),
    ];
    let start = AWAY - 0.08;
    const put = takes.map((move, k) => ({ move, far, start: (start = Math.max(start + 0.16, AWAY - 0.06 + move.ahead(far) + 0.17 * k)) }));
    Object.assign(hand, { old, put, way: far, time: 0, shown: [this.goal(0), this.goal(1)] });
  }
  /** A photo is there and will be learned. id: which of ours it is, or -1; front: its picture; shape: width by height. */
  bring({ id, shape }) {
    this.exchange(() => {
      this.on = { id, shape, fit: fits(shape), at: -1, grids: [] };
      this.let();
    });
  }
  /** What learn.mjs tells. */
  hear(now) {
    this.on.grids.push(now.grid);
  }
  get learning() {
    return this.on.at < LAST;
  }
  let() {
    const done = !this.learning;
    Object.assign(this.hand, { z: SIZES[done ? 3 : 4], x: 0.5, y: 0.5, now: { s: done ? 3 : 4, row: 4, col: 4 }, held: null, fly: null, v: { x: 0, y: 0, z: 0 }, at: done ? LAST : 0, old: null, put: null, time: 0 });
    this.touched = false;
    this.hand.shown = [this.goal(0), this.goal(1)];
  }
  /** The frame is at z, x, y. */
  place(o) {
    this.sorry = '';
    const h = this.hand,
      now = nearest(Object.assign(h, o));
    if (now.s === h.now.s && now.row === h.now.row && now.col === h.now.col) return;
    Object.assign(h, { now });
    this.touched = true;
  }
  /** It learns at a pace that can be watched (never ahead of what was really told), and the handle goes along. */
  lesson(dt) {
    const { on, hand } = this;
    if (!this.learning) return false;
    const heard = on.grids.length - 1;
    if (heard <= on.at) return false; // whoever teaches wakes the page
    on.at = Math.min(heard, Math.max(0, on.at) + (dt * LAST) / WATCH);
    hand.at = on.at;
    if (on.at === LAST) this.told?.();
    return true;
  }
  /** Moves on what was set going; true while something moves. */
  tick(dt, t) {
    const h = this.hand;
    this.stood += dt;
    if (this.slide_ && !this.pull) {
      // let go halfway, the handle goes to the nearer end: only there was it measured
      const to = +(this.u > 0.45);
      this.u = Math.abs(to - this.u) < 0.004 ? to : mix(this.u, to, 1 - Math.exp(-dt * 7));
      this.slide_ = this.u !== to;
      this.stood = 0;
      return true;
    }
    if (t < END) {
      if (this.touched || h.put || this.on !== this.first) {
        this.on = this.first;
        this.let();
      }
      return false;
    }
    let live = false;
    if (h.put && h.time < this.stay + 0.3) {
      h.time += dt;
      live = true;
    } else live = this.lesson(dt);
    // the prints follow what the AI says
    for (const k of [0, 1]) {
      const to = this.goal(k);
      if (h.shown[k] === to) continue;
      h.shown[k] = Math.abs(to - h.shown[k]) < 0.002 ? to : mix(h.shown[k], to, 1 - Math.exp(-dt * 9));
      live = true;
    }
    if (!this.learning && h.held?.grip !== 'rail' && h.at !== Math.round(h.at)) {
      const to = Math.round(h.at);
      h.at = Math.abs(to - h.at) < 0.01 ? to : mix(h.at, to, 1 - Math.exp(-dt * 14));
      live = true;
    }
    if (h.held) return live;
    // let go, the frame keeps its speed and is stopped by friction on a measured place; a small rest is drawn there as by a spring
    const { s, row, col } = h.now,
      to = { z: SIZES[s], x: s ? col / (SIDE - 1) : h.x, y: s ? row / (SIDE - 1) : h.y };
    if (h.fly) {
      h.fly.t += dt;
      this.place({ x: h.fly.x.at(h.fly.t), y: h.fly.y.at(h.fly.t) });
      if (h.fly.t >= Math.max(h.fly.x.T, h.fly.y.T)) h.fly = null;
      return true;
    }
    for (const key of ['z', 'x', 'y']) {
      if (h[key] === to[key] && !h.v[key]) continue;
      [h[key], h.v[key]] = spring([h[key], h.v[key]], to[key], dt);
      live = true;
    }
    return live;
  }
  /** Where a point of the screen lies on the large photo: 0 to 1 across it. */
  spot_(e, lens) {
    const [x, y] = lens.touch(e.clientX, e.clientY),
      p = this.desk().photo,
      u = (x - p.x) / (p.w * p.pw) + 0.5,
      v = (y - p.y) / (p.h * p.ph) + 0.5;
    return Math.abs(u - 0.5) < 0.56 && Math.abs(v - 0.5) < 0.56 ? [u, v] : null;
  }
  /** Which part of the frame is under the pointer: [1 or -1, 1 or -1] for a corner, 'all' for its inside, or null. */
  grip(e, lens) {
    const at = this.spot_(e, lens);
    if (!at) return null;
    const [x, y, w] = box(this.hand),
      p = this.desk().photo,
      one = lens.see(p.x, p.y)[2],
      size = p.w * p.pw * one, // of the photo on the screen
      high = p.h * p.ph * one,
      near = e.pointerType === 'touch' ? 34 : 22;
    for (const a of [-1, 1])
      for (const b_ of [-1, 1]) if (Math.hypot((at[0] - x - (a > 0 ? w : 0)) * size, (at[1] - y - (b_ > 0 ? w : 0)) * high) < near) return [a, b_];
    return 'all';
  }
  /** The hand can take hold: all lies still. */
  free_(t) {
    return t >= END && !this.learning && this.ready > 0;
  }
  /** Is the pointer on the handle of this rail, which is pulled so far? */
  knob(e, lens, { a, b, y }, u) {
    const [x, v] = lens.see(mix(a, b, u), y);
    return Math.hypot(x - e.clientX, v - e.clientY) < (e.pointerType === 'touch' ? 30 : 24);
  }
  hover(e, lens, t) {
    if (this.trying_) return this.knob(e, lens, this.rail, this.u) ? 'ew-resize' : '';
    if (!this.free_(t)) return '';
    if (this.knob(e, lens, this.desk().rail, this.hand.at / LAST)) return 'ew-resize';
    const g = this.grip(e, lens);
    return g === 'all' ? 'grab' : g ? (g[0] === g[1] ? 'nwse-resize' : 'nesw-resize') : '';
  }
  down(e, lens, t) {
    if (this.trying_) {
      if (!this.knob(e, lens, this.rail, this.u)) return false;
      // the sheets move under the hand: what counts is how far the hand has gone
      this.pull = { x: e.clientX, u: this.u, long: (this.rail.b - this.rail.a) * this.z };
      this.pulled_ = this.slide_ = true;
      return true;
    }
    if (!this.free_(t)) return false;
    const h = this.hand;
    if (this.knob(e, lens, this.desk().rail, h.at / LAST)) {
      h.held = { grip: 'rail' };
      return true;
    }
    const g = this.grip(e, lens);
    if (!g) return false;
    Object.assign(h, { held: { grip: g, at: this.spot_(e, lens), box: box(h), way: [[e.timeStamp, h.x, h.y]] }, fly: null, v: { x: 0, y: 0, z: 0 } });
    return true;
  }
  move(e, lens) {
    if (this.pull) {
      this.u = clamp(this.pull.u + (e.clientX - this.pull.x) / this.pull.long);
      this.stood = 0;
      return;
    }
    const { hand } = this;
    if (!hand.held) return;
    if (hand.held.grip === 'rail') {
      const { a, b } = this.desk().rail,
        was = Math.round(hand.at);
      hand.at = LAST * clamp((lens.touch(e.clientX, e.clientY)[0] - a) / (b - a));
      if (Math.round(hand.at) !== was) this.touched = true;
      return;
    }
    // the frame goes with the finger, and never leaves the photo
    const p = this.desk().photo,
      { grip, at, box: [x, y, w], way } = hand.held,
      [px, py] = lens.touch(e.clientX, e.clientY),
      dx = (px - p.x) / (p.w * p.pw) + 0.5 - at[0],
      dy = (py - p.y) / (p.h * p.ph) + 0.5 - at[1];
    if (grip === 'all') {
      const room = 1 - w;
      this.place(room > 0.001 ? { x: clamp((x + dx) / room), y: clamp((y + dy) / room) } : {});
      way.push([e.timeStamp, hand.x, hand.y]);
      return;
    }
    // a corner is pulled; the one across from it stays
    const [a, b_] = grip,
      X = a > 0 ? x : x + w,
      Y = b_ > 0 ? y : y + w,
      z = clamp(w + (a * dx + b_ * dy) / 2, SIZES.at(-1), Math.min(a > 0 ? 1 - X : X, b_ > 0 ? 1 - Y : Y)),
      room = 1 - z;
    this.place({ z, x: room > 0.001 ? clamp((a > 0 ? X : X - z) / room) : 0.5, y: room > 0.001 ? clamp((b_ > 0 ? Y : Y - z) / room) : 0.5 });
  }
  up(e) {
    if (this.pull) return (this.pull = null);
    const h = this.hand;
    if (!h.held) return;
    const { grip, way } = h.held;
    h.held = null;
    // how fast it was in the last tenth of a second
    if (grip === 'all' && e?.timeStamp && h.now.s) {
      const old = way.find(([t]) => e.timeStamp - t < 100),
        dt = old ? (e.timeStamp - old[0]) / 1000 : 0,
        v = dt > 0.012 ? [(h.x - old[1]) / dt, (h.y - old[2]) / dt] : [0, 0],
        all = Math.hypot(...v),
        room = 1 - SIZES[h.now.s];
      // the less room there is, the larger a step of x: friction is the same on the photo
      if (all * room > 0.05) {
        const go = (x, s) => coast({ x, v: s, stop: (2.2 / room) * (Math.abs(s) / all), a: 0, b: 1, near: (q) => Math.round(q * (SIDE - 1)) / (SIDE - 1) });
        h.fly = { t: 0, x: go(h.x, v[0]), y: go(h.y, v[1]) };
        for (const k of ['x', 'y']) if (h.fly[k].back) h.fly[k] = { T: 0, at: () => h[k] };
      }
    }
    this.told?.();
  }
  /** After the try: the hand of the film goes on from where the visitor left the handle. */
  drop() {
    this.u0 = this.u;
    this.u = this.stood = 0;
    this.pull = null;
    this.pulled_ = this.slide_ = false;
  }
  tap(e, lens, t) {
    return t >= END;
  }
  key(e, t) {
    const by = { ArrowLeft: [0, 0, -1], ArrowRight: [0, 0, 1], ArrowUp: [0, -1, 0], ArrowDown: [0, 1, 0], '-': [1, 0, 0], '+': [-1, 0, 0], '=': [-1, 0, 0] }[e.key];
    if (this.trying_ && by?.[2]) {
      this.u = clamp(this.u + 0.5 * by[2]);
      this.pulled_ = this.slide_ = true;
      return true;
    }
    if (!this.free_(t) || e.target.id !== 'f-turn') return false;
    const h = this.hand,
      { s, row, col } = h.now,
      more = { p: 1, P: 1, o: -1, O: -1 }[e.key];
    if (more) {
      h.at = clamp(Math.round(h.at) + more, 0, LAST);
      this.touched = true;
    } else if (by) {
      // the arrows move the frame by one measured place, plus and minus change its size
      const k = clamp(s + by[0], 0, SIZES.length - 1);
      h.fly = null;
      this.place({ z: SIZES[k], x: clamp((col + by[2]) / (SIDE - 1)), y: clamp((row + by[1]) / (SIDE - 1)) });
    } else return false;
    this.told?.();
    return true;
  }
  /** What the large photo is called. */
  get called() {
    return this.on.id < 0 ? 'Your photo' : this.D.names[this.D.lab[this.on.id]];
  }
  /** The sentence for the hand: what to do, then what happened. */
  means() {
    if (this.sorry) return this.sorry;
    if (this.learning) return 'A small program now learns this photo.<br>Watch how the red goes.';
    if (!this.touched) return 'Move the frame. The redder a cut,<br>the more it can teach.';
    const [whole, view] = [this.goal(0), this.goal(1)];
    if (!this.looks) return 'It has never seen this photo.<br>Every cut teaches it.';
    if (whole < HEART) return 'The photo itself still teaches.<br>No new cut is needed yet.';
    if (view >= HEART) return 'This cut is known by heart.<br>It teaches almost nothing.';
    return view >= 0.5 ? 'The program half knows this cut.<br>It still teaches a little.' : 'It is not sure of this cut.<br>So the photo teaches again.';
  }
  /** What lies there, in words. */
  tell() {
    const { now } = this.hand;
    if (this.sorry || this.learning) return plain(this.means());
    return `${plain(this.means())} ${this.called}, practised ${this.looks} times. The whole photo: ${percent(this.goal(0))} sure. ${now.s ? `The frame, ${Math.round(100 * SIZES[now.s])}% of the photo, column ${now.col + 1} and row ${now.row + 1} of 9` : 'The frame, the whole photo'}: ${percent(this.goal(1))} sure.`;
  }
  /** Beside each print: what it is, and how sure the AI is of it; under the handle: how often the photo was practised. */
  labels() {
    const { prints, size, big, rail, zoom, under } = this.desk(),
      alpha = this.ready,
      n = this.looks,
      s = `practised ${n} times`,
      x = clamp(mix(rail.a, rail.b, this.hand.at / LAST), rail.a + 78 / zoom, rail.b - 78 / zoom);
    return [
      ...prints.flatMap(([x, y], k) => {
        const left = x + (under ? -W / 2 : W / 2 + 18 / zoom),
          top = under ? y + H / 2 + 1.25 * size : y - 0.1 * size;
        return [{ s: k ? 'Your cut' : 'The photo', x: left, y: top, size, alpha }, { s: `${percent(this.goal(k))} sure`, x: left, y: top + 1.15 * big, size: big, alpha }];
      }),
      { s, x, y: rail.y + (under ? 34 : 36) / zoom, size, align: 0.5, alpha, colour: 'blue' },
    ];
  }
  /** The first photo that is shown to the app. */
  get door() {
    const [x, y] = this.spot(0, FIRST, this.D.gap[0]);
    return { x, y, w: W };
  }
}
let takes, puts; // how prints are put down
