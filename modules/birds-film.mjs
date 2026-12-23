/* The film of the birds, as a pure function of time. Print strength = how sure the AI is of the right bird, exactly as measured;
 * between two measured moments a print develops or bleaches, and only the measured ones are counted.
 * Two sheets lie on the table: A, learned from always the same photo, and B, the same photos, a new view at every look. How things move: nature.mjs.
 * In the end one photo lies there with a frame for the hand, and beside it a print of it for each of the two AIs. The visitor may put in a photo of
 * their own: `own` is then a small class of 17 photos, theirs and 16 of ours, which two very small AIs (learn.mjs) learn while they are watched.
 * data/memory is described in memory.mjs. */
import { Cards, clamp, fill, mix, picture } from './stage.mjs';
import { chance, freePart, part, saying, shot } from './film.mjs';
import { coast, develop, drawn, layOut, letGo, reach, spring, turnOver } from './nature.mjs';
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
const b = (n) => `<b>${n}</b>`,
  plain = (s) => s.replace(/<\/?(?:b|br|button)(?: type="button")?>/g, '');
// these words are the button that opens the photo
export const PUT = '<button type="button">Put in your own photo</button>';
/** The part of a white card that a photo covers: it keeps its proportions. */
const fits = (r) => {
  const w = W - 2 * BORDER,
    h = H - 2 * BORDER;
  return r > w / h ? [w / W, w / r / H] : [(h * r) / W, h / H];
};
/* The visitor's photo is learned beside 16 of ours, no two of one kind. */
export const CLASS = 17;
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
/* One thing at a time: the camera, or things, or words. A sentence comes when all is at rest, and nothing moves for READ seconds from then on. */
const LOOKS = [1, 2, 3, 4, LAST], // the measured moments the first sheet goes through
  VIEWED = [1, 3, 4, LAST], // and the second; at the last one both look at the whole photo
  READ = 1.4,
  OVER = 0.46, // so long the hand turns, then the print falls
  after = (t, more = 0) => +(t + READ + more).toFixed(2);
const FIRST = 2.4, // An AI learns birds from flashcards.
  PALE = after(FIRST), // the photo bleaches: the AI does not know it yet
  UNKNOWN = PALE + 0.8, // At first it does not know this one.
  TURN = [after(UNKNOWN), after(UNKNOWN) + 1.1, after(UNKNOWN) + 2.62, after(UNKNOWN) + 3.42], // over, back; over, back
  SEEN = [TURN[1] + 0.8, TURN[3] + 0.8], // the two numbers
  SURER = SEEN[1], // Each look makes it surer.
  BACK = after(SURER), // the camera goes back over the empty table
  LAY = BACK + 1.5, // the others are laid out
  LEARN = LAY + 2.84, // they lie still, and the birds appear
  KNOWN = LEARN + 2.75, // Soon it is sure about ...
  DOWN = after(KNOWN), // the camera goes down to one print
  ASK = DOWN + 1.4, // Now move the camera a little.
  SHIFT = after(ASK), // a hand moves the frame
  FADE = SHIFT + 0.82, // and the bird bleaches
  LOST = FADE + 0.61, // It no longer knows the bird.
  UP = after(LOST),
  ALL = UP + 1.4, // the same for all
  COUNT = ALL + 1.02, // Unsure about ... It had learned the photo, not the bird.
  OVERTO = after(COUNT, 0.3), // over to both sheets
  AGAIN = OVERTO + 1.4, // Start again, with a new view each time.
  VIEWS_ = after(AGAIN), // the frames move and the birds appear
  ALL2 = VIEWS_ + 1.55, // the same move
  LASTLY = ALL2 + 1.02,
  END = +after(LASTLY).toFixed(1);
export const T = { FIRST, PALE, UNKNOWN, TURN, SEEN, SURER, BACK, LAY, LEARN, KNOWN, DOWN, ASK, SHIFT, FADE, LOST, UP, ALL, COUNT, OVERTO, AGAIN, VIEWS: VIEWS_, ALL2, LASTLY, END };
const WHOLE = [0, 0, 1, 1],
  LESSON = TOLD.length - 1, // its last report
  WATCH = 4.2, // the visitor's photo is learned in at least so many seconds, so that it can be followed
  RISE = 0.9, // in the end the sentence to keep goes up first, then the camera goes over to the desk
  THERE = 3.2,
  AWAY = 0.36; // so long the hand takes to draw three prints away
/** Words come and go in a fifth of a second. */
const word = (t, a, z = Infinity) => clamp(Math.min((t - a) / 0.2, z === Infinity ? 1 : (z - t) / 0.2));

export class Birds {
  /** D: memory.json; grid: how sure both AIs are of every view, in 255 parts: [way of learning][photo][view] */
  constructor(D, grid) {
    this.D = D;
    this.grid = grid;
    this.n = D.lab.length;
    this.hero = D.example;
    this.cards = new Cards(2 * this.n + 6); // the two sheets; on the desk the photo and its two prints, and those that are just drawn away
    // they lie as they came to hand, the one print last
    const order = [...D.lab.keys()].sort((x, y) => (x === this.hero) - (y === this.hero) || chance(x * 7, 1) - chance(y * 7, 1));
    this.rank = [];
    order.forEach((i, k) => (this.rank[i] = k));
    this.shape = D.shape;
    this.fit = D.shape.map(fits);
    for (let k = 0; k < 6; k++) this.cards.set(2 * this.n + k, { alpha: 0 });
    // the part of the photo that was looked at, at each of the measured moments
    this.views = [null, ...D.box.map((all) => all.map(([x, y, w, h]) => [x / 128, y / 128, w / 128, h / 128]))];
    this.moved = box(MOVED);
    // how the one print is turned over: with every turn it comes to lie a little differently
    const lies = [0.012, -0.014, 0.009, -0.006, 0.013];
    this.turns = [11, 4, 23, 8].map((seed, k) => turnOver({ seed, to: k % 2 ? 1 : -1, seconds: OVER - 0.03 * (k > 1), from: lies[k], rest: lies[k + 1], back: k % 2 === 1, w: W, h: H }));
    this.lies = lies;
    // what the visitor holds: the frame, z x y; the view that counts; the bird; how strong the two prints are just now
    this.hand = {};
    this.let();
    this.length = END;
    this.chapters = [
      { name: 'One flashcard', at: 0, still: BACK - 0.05 },
      { name: 'By heart', at: BACK, still: DOWN - 0.05 },
      { name: 'Move the camera', at: DOWN, still: OVERTO - 0.05 },
      { name: 'A new view each time', at: OVERTO, still: END - 0.05 },
      { name: 'Your turn', at: END },
    ];
    this.frame(1440, 900);
    const all = this.n,
      unsure = all - this.sureOf(0, true);
    // from, to, the words; and what is read aloud, where that is another
    this.lines = [
      [FIRST, PALE + 0.6, 'An AI learns birds from flashcards.'],
      [UNKNOWN, TURN[0] + 0.6, 'At first it does not know this bird.'],
      [SURER, BACK + 0.6, 'It gets surer each time it looks.'],
      [KNOWN, DOWN + 0.6, `Soon it is sure about ${b(this.sureOf(0))} of ${all} photos.`],
      [ASK, SHIFT + 0.6, 'Now we move the camera a little.'],
      [LOST, UP + 0.6, 'It no longer knows the bird.'],
      [COUNT, OVERTO + 0.35, `Now it is unsure about ${b(unsure)} of ${all}.<br>It had learned the photos, not the birds.`],
      [AGAIN, VIEWS_ + 0.6, 'Another AI sees a new view each time.'],
      // the last sentence stands in two halves under the two sheets; here it is only read aloud
      [LASTLY, END, '', `After the same move, the first AI is unsure about ${unsure} birds, the second about ${all - this.sureOf(1, true)}.`],
    ];
  }
  /** Where the sheets lie and how the shots are framed in a window of this size. */
  frame(w, h) {
    const tall = w < 0.8 * h;
    Object.assign(this, { tall, W: w, H: h, cols: tall ? 10 : 15 });
    this.rows = Math.ceil(this.n / this.cols);
    this.w = this.cols * CW - 8;
    this.h = this.rows * CH - 8;
    this.x = new Float64Array(this.n);
    this.y = new Float64Array(this.n);
    this.spin = new Float64Array(this.n);
    for (let i = 0; i < this.n; i++) {
      // beside the one print, the last of them all, the table is free: for itself and for its number
      const k = this.rank[i] + (i === this.hero);
      // laid by hand: not one lies exactly in its row
      this.x[i] = ((k % this.cols) + 0.5 - this.cols / 2) * CW + 6.4 * (chance(i, 3) - 0.5);
      this.y[i] = (Math.floor(k / this.cols) + 0.5 - this.rows / 2) * CH + 5.6 * (chance(i, 5) - 0.5);
      this.spin[i] = 0.088 * (chance(i, 7) - 0.5);
    }
    this.spin[this.hero] = this.lies[4];
    this.free = freePart(w, h);
    // the second sheet: beside the first, where it is not seen yet; on a tall picture below it
    const all = (this.whole = { y: tall ? 0 : 26, zoom: fill(this.free, this.w, this.h + (tall ? 0 : 76)), blur: 0 });
    this.side = tall ? [0, this.h + 420] : [this.w + clamp(w / all.zoom / 2 - this.w / 2 + 20, 130, 820), 0];
    this.grow = tall ? 1 : clamp(Math.min(w / 1440, h / 900), 0.75, 1.2); // letters go with the window
    this.film();
    this.lay();
    return this.free;
  }
  film() {
    const { free, tall, hero, side } = this,
      x = this.x[hero],
      y = this.y[hero],
      // on a tall picture the number stands under the card, not beside it
      near = (w, h, thin, dx, dy, o) => ({ x: x + (tall ? 0 : dx), y: y + dy + (tall ? 14 : 0), zoom: fill(free, tall ? thin : w, h), focus: [x, y + (tall ? 22 : 0), 0], ...o, blur: o.blur * (tall ? 0.6 : 1) }),
      one = near(204, 122, 136, 27, -7, { pitch: 44, yaw: 14, blur: 55 }),
      all = this.whole,
      two = near(222, 134, 150, 33, 1, { pitch: 34, yaw: -9, blur: 60 }),
      // both sheets with their words
      both = tall ? { x: 0, y: side[1] / 2 + 40, zoom: fill(free, this.w, 2 * this.h + 420 + 400), blur: 0 } : { x: side[0] / 2, y: 8, zoom: fill(free, side[0] + this.w, this.h + 260), blur: 0 };
    this.shots = [[0, one], [BACK, one], [BACK + 1.5, all], [DOWN, all], [DOWN + 1.4, two], [UP, two], [UP + 1.4, all], [OVERTO, all], [OVERTO + 1.4, both]];
    this.zoom = both.zoom;
    // the desk of "Your turn" lies further down on the table, where it is not seen from the sheets
    const below = tall ? side[1] + this.h / 2 : this.h / 2,
      seen = both.y + (this.H - free[1] - free[3] / 2) / both.zoom;
    this.place_ = [both.x, Math.max(below, seen) + 420];
    this.look_ = [[0, both], [RISE, both], [THERE, { x: this.place_[0], y: this.place_[1], zoom: this.desk().zoom, blur: 0 }]];
  }
  /** The other 157 are laid out from the edge of the table where the visitor sits, by two hands. */
  lay() {
    const { free } = this,
      all = this.shots[2][1],
      edge = (this.H - 110 - free[1] - free[3] / 2) / all.zoom, // here the picture ends
      ids = [...this.x.keys()].filter((i) => i !== this.hero),
      wide = Math.min(this.w * 0.3, (0.4 * this.W) / all.zoom),
      moves = layOut(ids.map((i) => [this.x[i], this.y[i]]), { hands: [[wide, edge + 130], [-wide, edge + 130]], every: 0.165, size: 12, seed: 8, start: -0.02 });
    this.laid = [];
    ids.forEach((i, k) => (this.laid[i] = moves[k]));
  }
  far(i) {
    return Math.hypot(this.x[i] - this.x[this.hero], this.y[i] - this.y[this.hero]);
  }
  /** How the one print lies while it is turned over; k: which turn it is, u: seconds into it. */
  turned(t) {
    const k = TURN.findLastIndex((a) => t >= a);
    if (k < 0) return { spin: this.lies[0], z: 0, turn: 0, bend: 0, curl: 0, axis: 0, x: 0, y: 0 };
    return this.turns[k].at(t - TURN[k]);
  }
  /** How strong card i of the first sheet is at time t, before the camera moves: { ink, rough }. The measured moments, one after the other, each card
   * in its own time; between two of them it develops. */
  learned(i, t) {
    const from = LEARN + 0.55 * chance(i, 2),
      late = i === this.hero ? 2 : 0; // it was looked at before
    let ink = this.knew(0, i, late),
      rough = 0;
    for (let k = late; k < LOOKS.length; k++) {
      const u = develop(t - from - 0.33 * k, 0, 1, 0.85);
      ink += (this.knew(0, i, LOOKS[k]) - this.knew(0, i, k ? LOOKS[k - 1] : 0)) * u.ink;
      rough = Math.max(rough, u.rough);
    }
    return { ink, rough };
  }
  /** Card i of the second sheet: at every look the frame goes to a new part of the photo, and the print answers. { ink, rough, view }. */
  viewed(i, t) {
    let ink = this.knew(1, i, 0),
      rough = 0,
      view = WHOLE;
    VIEWED.forEach((m, k) => {
      const at = VIEWS_ + 0.28 * k + 0.16 * chance(i, 4) + 0.03 * chance(i, k),
        go = reach(t - at, 0.3, 0.03),
        u = develop(t - at - 0.1, 0, 1, 0.42),
        next = m === LAST ? WHOLE : this.views[m][i];
      if (t > at) view = view.map((v, q) => mix(v, next[q], go));
      ink += (this.knew(1, i, m) - this.knew(1, i, k ? VIEWED[k - 1] : 0)) * u.ink;
      rough = Math.max(rough, u.rough);
    });
    return { ink, rough, view };
  }
  /** The small move of the camera over card i, 0 to 1 and a little back; and how far the answer to it, with how uneven it is. */
  shift(sheet, i, t) {
    if (!sheet && i === this.hero) return [t < SHIFT ? 0 : reach(t - SHIFT, 0.78, 0.09), develop(t - FADE, 0, 1, 0.6)];
    const at = (sheet ? ALL2 : ALL) + 0.36 * chance(i, 6);
    return [t < at ? 0 : reach(t - at, 0.36, 0.06), develop(t - at - 0.2, 0, 1, 0.44)];
  }
  /** How sure the AI of a sheet is of photo i, once it has learned everything: of the whole one, or of the view v. */
  of(sheet, i, v = 0) {
    return this.grid[(sheet * this.n + i) * VIEWS + v] / 255;
  }
  /** What the hand has before it: the visitor's own class, or our birds. */
  get on() {
    return this.own ?? this;
  }
  /** How sure it is there: the same as of() for whichever it is; while the visitor's photo is being learned, what was told last. */
  says(k, i, { s, row, col } = this.hand.now) {
    const { own } = this;
    if (!own) return this.of(k, i, viewAt(s, row, col));
    if (own.grid[k] && own.at >= LESSON) return own.grid[k][i * VIEWS + viewAt(s, row, col)] / 255;
    const now = own.told[k][Math.floor(own.at)];
    return !now ? 0 : i ? now.sure[i] : own.settled ? now.map[row * SIDE + col] : now.sure[0];
  }
  /** The same at the look m. While it learns, the second AI looks at a new part of the photo every time; at the end both see the whole one. */
  knew(sheet, i, m) {
    return m === LAST ? this.of(sheet, i) : (sheet ? this.D.new : this.D.same)[m][i];
  }
  /** The same after the small move. */
  after(sheet, i) {
    return this.of(sheet, i, viewAt(STEP.s, STEP.row, STEP.col));
  }
  /** Of how many photos the AI of a sheet is sure, before and after the move. */
  sureOf(sheet, moved = false) {
    let n = 0;
    for (let i = 0; i < this.n; i++) n += (moved ? this.after(sheet, i) : this.of(sheet, i)) >= SURE;
    return n;
  }
  at(t, { idle = Infinity, calm = false } = {}) {
    const { cards, hero, n } = this,
      yours = t >= END,
      since = (this.since = yours ? (calm ? Infinity : idle) : -1);
    for (let i = 0; i < n; i++) {
      const [pw, ph] = this.fit[i],
        one = i === hero,
        lies = one ? this.turned(t) : t < LAY + this.laid[i].start ? null : this.laid[i].at(t - LAY);
      for (let sheet = 0; sheet < 2; sheet++) {
        const id = sheet * n + i,
          [dx, dy] = sheet ? this.side : [0, 0];
        // the second sheet is laid out with the first, where the camera does not look
        if (!lies || (sheet && one && t < LAY)) {
          cards.set(id, { alpha: 0 });
          continue;
        }
        const turned = one && !sheet,
          o = { ...lies, len: lies.len ?? 0.5, w: W, h: H, pw, ph, front: picture(0, i), back: picture(1, i), shade: 1, alpha: 1, own: 1.7 * i, cut: 0, frame: 0, film: 1 };
        if (turned) {
          o.x += this.x[i];
          o.y += this.y[i];
        } else {
          o.x = dx + (one ? this.x[i] : lies.x);
          o.y = dy + (one ? this.y[i] : lies.y);
          o.spin = this.spin[i] + (one ? 0 : lies.spin);
          if (one) Object.assign(o, { z: 0, turn: 0, bend: 0, curl: 0, axis: 0 });
        }
        let view = WHOLE,
          now;
        if (sheet) {
          now = this.viewed(i, t);
          view = now.view;
        } else if (one && t < LEARN) {
          // first the photo as it is, then as the AI knows it: it has changed when it is turned back
          now = t < PALE + 0.8 ? develop(t - PALE, 1, this.knew(0, i, 0), 0.8) : { ink: this.knew(0, i, t < TURN[1] ? 0 : t < TURN[3] ? 1 : 2), rough: 0 };
        } else {
          now = this.learned(i, t);
          if (one) o.frame = clamp((t - DOWN) / 0.4) * (1 - clamp((t - UP) / 0.4));
        }
        const [go, tell] = this.shift(sheet, i, t);
        if (go) {
          view = this.moved.map((v, k) => mix(WHOLE[k], v, go));
          o.cut = Math.max(0.72 * clamp(go), tell.ink);
          now = { ink: mix(now.ink, this.after(sheet, i), tell.ink), rough: tell.rough };
        } else if (sheet) o.cut = clamp((t - VIEWS_) / 0.1);
        [o.vx, o.vy, o.vw, o.vh] = view;
        o.ink = now.ink;
        o.rough = now.rough;
        if (turned && this.big?.hero) Object.assign(o, this.big.hero);
        cards.set(id, o);
      }
    }
    this.desktop(yours);
    const a = this.ready;
    return {
      cam: shot(yours ? this.look_ : this.shots, yours ? since : t), cards, words: this.words(t), floor: 1, live: yours && (since < THERE + 0.3 || this.hand.time < this.stay),
      say: yours ? { text: this.means(), loud: plain(this.means()), alpha: a, key: 'yours' } : saying(this.lines, t),
    };
  }

  /* ---------- the desk of your turn ---------- */
  /** Where the photo i and its two prints lie, in the middle of a free part of this window: { zoom, photo, prints: [[x, y]], size, label }. */
  desk(i = this.hand.pick, from = this.on) {
    const { tall, grow, free } = this,
      px = [free[2], free[3] - (tall ? 84 : 14)], // on a tall picture more lines stand under it
      ratio = from.shape[i],
      small = tall ? Math.min(0.44 * px[0], 0.27 * px[1] * (W / H)) : Math.min(0.2 * px[0], ((px[1] - 34) / 2) * (W / H), 290),
      zoom = small / W,
      gap = tall ? 24 : 46 * grow,
      text = tall ? 0 : 222 * grow,
      room = tall ? [px[0], px[1] - (small * H) / W - 96 - gap] : [px[0] - small - text - gap - 18, px[1]],
      rim = 0.045 * Math.min(...room),
      wide = Math.min(room[0] - rim, (room[1] - rim) * ratio),
      w = wide + rim,
      h = wide / ratio + rim,
      all = w + gap + small + 18 + text,
      left = -all / 2,
      row = Math.min((px[1] - (small * H) / W) / 2, 0.6 * small),
      up = -px[1] / 2 + (tall ? -42 : -5),
      photo = { x: (tall ? 0 : left + w / 2) / zoom, y: (tall ? up + h / 2 + (room[1] - h) / 2 : -5) / zoom, w: w / zoom, h: h / zoom, pw: wide / w, ph: wide / ratio / h },
      prints = [-1, 1].map((k) => (tall ? [(k * (px[0] - small)) / 2 / zoom, (up + room[1] + gap + (small * H) / W / 2) / zoom] : [(left + w + gap + small / 2) / zoom, (k * row - 5) / zoom]));
    for (const p of prints) p.forEach((v, k) => (p[k] = v + (this.place_?.[k] ?? 0)));
    photo.x += this.place_?.[0] ?? 0;
    photo.y += this.place_?.[1] ?? 0;
    return { zoom, photo, prints, size: (tall ? 16 : 19 * grow) / zoom, big: (tall ? 24 : 34 * grow) / zoom };
  }
  /** The large photo. */
  large(i = this.hand.pick) {
    return this.desk(i).photo;
  }
  /** Under which name the large photo of a bird is kept. */
  name(i, from = this.on) {
    const id = from === this ? i : from.ids[i];
    return id < 0 ? 'mine' : id === this.hero ? 'hero' : 'pick' + id;
  }
  /** The three as they lie: what each card needs, without how it moves. */
  three() {
    const { hand, on } = this,
      i = hand.pick,
      { photo, prints } = this.desk(),
      [pw, ph] = on.fit[i],
      [vx, vy, vw, vh] = box(hand),
      pic = { front: on === this ? picture(0, i) : on.front[i], back: -1, ...this.big?.[this.name(i)] },
      flat = { z: 0, axis: 0, turn: 0, bend: 0, curl: 0, wash: 0, alpha: 1, shade: 1, edge: 1 },
      held = this.own ? this.own.settled : 1;
    return [
      { ...flat, ...pic, ...photo, spin: 0.004, ink: 1, rough: 0, film: 0, vx, vy, vw, vh, cut: 0.6 * held, frame: held },
      ...prints.map(([x, y], k) => {
        const p = hand.shown[k],
          off = Math.abs(p - this.goal(k));
        return { ...flat, ...pic, x, y, w: W, h: H, pw, ph, spin: k ? -0.013 : 0.011, vx: 0, vy: 0, vw: 1, vh: 1, cut: 0, frame: 0, ink: p, rough: Math.min(1, 3 * off), own: 3 + 2 * k + i, film: 1 };
      }),
    ];
  }
  /** What a print is on its way to: how sure its AI is; while it learns, from one report to the next. */
  goal(k) {
    const { own, hand } = this,
      { at } = own ?? {};
    if (!own || at >= LESSON || hand.pick) return this.says(k, hand.pick);
    const { told } = own,
      [a, z] = [0, 1].map((d) => told[k][Math.min(told[k].length - 1, Math.floor(at) + d)]);
    return a ? mix(a.sure[0], z.sure[0], at % 1) : 0;
  }
  desktop(there) {
    const { cards, n, hand } = this;
    if (!there && !this.busy) return;
    this.busy = there;
    const three = there ? this.three() : [];
    for (let k = 0; k < 3; k++) {
      if (!there) {
        cards.set(2 * n + k, { alpha: 0 });
        cards.set(2 * n + 3 + k, { alpha: 0 });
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
      cards.set(2 * n + k, o);
      const old = hand.old?.[k],
        go = old && drawn([[-30, 0, 24][k], hand.way], AWAY - 0.03 * k, [0.05, -0.04, 0.07][k]).at(hand.time - 0.03 * k);
      cards.set(2 * n + 3 + k, go && hand.time < AWAY ? { ...old, x: old.x + go.x, y: old.y + go.y, spin: old.spin + go.spin } : { alpha: 0 });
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
    Object.assign(hand, { old, put, way: far, time: 0, shown: this.own ? [0, 0] : [this.goal(0), this.goal(1)] });
  }
  /** The visitor's photo is there. front: pictures of the 17 (theirs first); ids: which of our birds the others are; shape: width by height. */
  bring({ front, ids, shape }) {
    this.exchange(() => {
      const own = { n: CLASS, front, ids: [-1, ...ids], shape: [shape, ...ids.map((i) => this.D.shape[i])], at: 0, told: [[], []], grid: [], settled: 0 };
      own.fit = own.shape.map(fits);
      this.own = own;
      this.let();
    });
  }
  /** What learn.mjs tells of one of the two. */
  hear(k, now) {
    if (now.grid) this.own.grid[k] = now.grid;
    else this.own.told[k].push(now);
  }
  /** Back to our birds. */
  dismiss() {
    if (this.own)
      this.exchange(() => {
        this.own = null;
        this.let();
      });
  }
  get learning() {
    return !!this.own && this.own.settled === 0;
  }
  let() {
    // the visitor's own photo begins with the frame in the middle
    const mine = !!this.own;
    Object.assign(this.hand, { ...MOVED, ...(mine ? { x: 0.5, y: 0.5 } : 0), held: null, fly: null, v: { x: 0, y: 0, z: 0 }, now: mine ? { s: STEP.s, row: 4, col: 4 } : STEP, pick: mine ? 0 : this.hero, moved: false, old: null, put: null, time: 0 });
    this.hand.shown = [0, 1].map((k) => (mine ? 0 : this.says(k, this.hand.pick)));
  }
  /** The frame is at z, x, y. */
  place(o) {
    this.sorry = '';
    const h = this.hand,
      now = nearest(Object.assign(h, o));
    if (now.s === h.now.s && now.row === h.now.row && now.col === h.now.col) return;
    Object.assign(h, { now, moved: true });
  }
  /** The class learns at a pace that can be watched (never ahead of what was really told), and answers. */
  lesson(dt) {
    const { own } = this;
    if (!own || own.settled === 1) return false;
    const heard = Math.min(...own.told.map((l) => l.length)) - 1;
    if (heard > own.at) {
      own.at = Math.min(heard, own.at + (dt * LESSON) / WATCH);
      return true;
    }
    if (own.at < LESSON || !own.grid[0] || !own.grid[1]) return false; // whoever teaches wakes the page
    own.settled = Math.min(1, own.settled + dt / 0.25);
    if (own.settled === 1) this.told?.();
    return true;
  }
  /** Moves on what was set going; true while something moves. */
  tick(dt, t) {
    const h = this.hand;
    if (t < END) {
      if (h.moved || h.put || h.pick !== this.hero) this.let();
      return false;
    }
    let live = false;
    if (h.put && h.time < this.stay + 0.3) {
      h.time += dt;
      live = true;
    } else live = this.lesson(dt);
    // the prints follow what their AIs say
    for (const k of [0, 1]) {
      const to = this.goal(k);
      if (h.shown[k] === to) continue;
      h.shown[k] = Math.abs(to - h.shown[k]) < 0.002 ? to : mix(h.shown[k], to, 1 - Math.exp(-dt * 8));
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
  spot(e, lens) {
    const [x, y] = lens.touch(e.clientX, e.clientY),
      p = this.large(),
      u = (x - p.x) / (p.w * p.pw) + 0.5,
      v = (y - p.y) / (p.h * p.ph) + 0.5;
    return Math.abs(u - 0.5) < 0.56 && Math.abs(v - 0.5) < 0.56 ? [u, v] : null;
  }
  /** Which part of the frame is under the pointer: [1 or -1, 1 or -1] for a corner, 'all' for its inside, or null. */
  grip(e, lens) {
    const at = this.spot(e, lens);
    if (!at) return null;
    const [x, y, w] = box(this.hand),
      p = this.large(),
      one = lens.see(p.x, p.y)[2],
      size = p.w * p.pw * one, // of the photo on the screen
      high = p.h * p.ph * one,
      near = e.pointerType === 'touch' ? 34 : 22;
    for (const a of [-1, 1])
      for (const b_ of [-1, 1]) if (Math.hypot((at[0] - x - (a > 0 ? w : 0)) * size, (at[1] - y - (b_ > 0 ? w : 0)) * high) < near) return [a, b_];
    return 'all';
  }
  /** The hand can take the frame: all lies still. */
  free_(t) {
    return t >= END && !this.learning && this.ready > 0;
  }
  hover(e, lens, t) {
    if (!this.free_(t)) return '';
    const g = this.grip(e, lens);
    return g === 'all' ? 'grab' : g ? (g[0] === g[1] ? 'nwse-resize' : 'nesw-resize') : '';
  }
  down(e, lens, t) {
    if (!this.free_(t)) return false;
    const g = this.grip(e, lens),
      h = this.hand;
    if (!g) return false;
    Object.assign(h, { held: { grip: g, at: this.spot(e, lens), box: box(h), way: [[e.timeStamp, h.x, h.y]] }, fly: null, v: { x: 0, y: 0, z: 0 } });
    return true;
  }
  move(e, lens) {
    // the frame goes with the finger, and never leaves the photo
    const { hand } = this,
      p = this.large(),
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
    const h = this.hand,
      { grip, way } = h.held;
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
  tap(e, lens, t) {
    return t >= END;
  }
  choose(i) {
    const h = this.hand;
    if (i === h.pick) return;
    this.sorry = '';
    this.exchange(() => (h.pick = i));
    if (!this.own) this.fetch?.(i);
    else if (i) this.fetch?.(this.own.ids[i]);
    this.told?.();
  }
  key(e, t) {
    if (!this.free_(t)) return false;
    const { s, row, col } = this.hand.now;
    // with the frame chosen by keyboard the arrows move it by one measured place, plus and minus change its size
    if (e.target.id === 'f-turn') {
      const by = { ArrowLeft: [0, 0, -1], ArrowRight: [0, 0, 1], ArrowUp: [0, -1, 0], ArrowDown: [0, 1, 0], '-': [1, 0, 0], '+': [-1, 0, 0], '=': [-1, 0, 0] }[e.key];
      if (!by) return false;
      const k = clamp(s + by[0], 0, SIZES.length - 1);
      this.hand.fly = null;
      this.place({ z: SIZES[k], x: clamp((col + by[2]) / (SIDE - 1)), y: clamp((row + by[1]) / (SIDE - 1)) });
      this.told?.();
      return true;
    }
    const d = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (d) this.choose((this.hand.pick + d + this.on.n) % this.on.n);
    return !!d;
  }
  /** What the large photo is called. */
  called(i = this.hand.pick) {
    const { D, own } = this;
    return !own ? D.names[D.lab[i]] : i ? D.names[D.lab[own.ids[i]]] : 'Your photo';
  }
  /** The sentence for the hand: what to do, then what happened. */
  means() {
    const { hand, own } = this,
      { s } = hand.now;
    if (this.sorry) return this.sorry;
    if (this.learning) return 'Two small AIs are learning your photo.';
    if (!own && !hand.moved && hand.pick === this.hero) return `${PUT}, then move the frame. Which AI still knows the bird?`;
    const [first, second] = [0, 1].map((k) => this.says(k, hand.pick) >= KNOWS);
    if (first && second) {
      if (!s) return 'Both AIs know the whole photo. Pull a corner.';
      for (const k of [0, 1])
        for (let row = 0; row < SIDE; row++) for (let col = 0; col < SIDE; col++) if (this.says(k, hand.pick, { s, row, col }) < KNOWS) return 'Both AIs still know it. Now move the frame.';
      return 'Both AIs know this one from every view.';
    }
    if (second) return 'Only the AI with new views still knows it.';
    return first ? 'Here only the first AI knows it.' : 'Here neither AI knows it.';
  }
  /** What lies there, in words. */
  tell() {
    const { now, pick } = this.hand;
    if (this.sorry || this.learning) return this.means();
    const p = [0, 1].map((k) => percent(this.says(k, pick)));
    return `${plain(this.means())} ${this.called()}, ${now.s ? `a frame of ${Math.round(100 * SIZES[now.s])}% of the photo, column ${now.col + 1} and row ${now.row + 1} of 9` : 'the whole photo'}. Always the same photo: ${p[0]} sure. A new view each time: ${p[1]} sure.`;
  }

  /* ---------- words on the floor ---------- */
  number(p, alpha) {
    const x = this.x[this.hero],
      y = this.y[this.hero],
      { tall } = this,
      [u, v, align] = tall ? [x, y + H / 2 + 23, 0.5] : [x + W / 2 + 11, y + 3, 0];
    return [
      { s: percent(p), x: u, y: v, size: 17, alpha, align },
      { s: 'sure', x: u + (tall ? 0 : 0.5), y: v + 13, size: 10, alpha, align, colour: 'ink2' },
    ];
  }
  /** The number beside the one card: the old one goes, the new one comes; nothing is counted up. */
  words(t) {
    const out = [],
      { hero, tall, w, h } = this;
    if (t >= END) return this.labels();
    for (const [a, z, p] of [
      [UNKNOWN, TURN[0] + 0.2, this.knew(0, hero, 0)],
      [SEEN[0], TURN[2] + 0.1, this.knew(0, hero, 1)],
      [SEEN[1], BACK + 0.3, this.knew(0, hero, 2)],
      [ASK, SHIFT + 0.2, this.of(0, hero)],
      [LOST, UP + 0.3, this.after(0, hero)],
    ]) {
      const alpha = word(t, a, z);
      if (alpha > 0) out.push(...this.number(p, alpha));
    }
    // what the two sheets are; under them the sentence of the last chapter
    const names = word(t, AGAIN),
      told = word(t, LASTLY),
      size = (this.grow * (tall ? 19 : 28)) / this.zoom;
    if (names > 0)
      ['Always the same photo', 'A new view each time'].forEach((s, k) => {
        const [x, y] = [k * this.side[0] - (tall ? 0 : w / 2), k * this.side[1]],
          align = tall ? 0.5 : 0;
        out.push({ s, x, y: y - h / 2 - 0.62 * size, size, align, alpha: names });
        if (told > 0) out.push({ s: `${k ? 'Unsure' : 'After the move: unsure'} about ${this.n - this.sureOf(k, true)}`, x, y: y + h / 2 + 1.45 * size, size, align, colour: 'red', alpha: told });
      });
    return out;
  }
  /** Beside each print: which AI it is, and how sure. */
  labels() {
    const { prints, size, big } = this.desk(),
      { tall } = this,
      alpha = this.ready;
    return prints.flatMap(([x, y], k) => {
      const p = percent(this.says(k, this.hand.pick)),
        lines = k ? ['A new view', 'each time'] : ['Always the', 'same photo'],
        left = x + (tall ? -W / 2 : W / 2 + 18 / this.desk().zoom),
        top = tall ? y + H / 2 + 1.5 * size : y - 1.05 * size;
      return [...lines.map((s, j) => ({ s, x: left, y: top + 1.18 * j * size, size, alpha })), { s: `${p} sure`, x: left, y: top + 1.18 * size + (tall ? 1.25 : 1.2) * big, size: big, alpha }];
    });
  }
  /** The card of the home sheet turns into this one. */
  get door() {
    return { x: this.x[this.hero], y: this.y[this.hero], w: W };
  }
}
let takes; // how the photo and its two prints are put down
