/* Can writing show who speaks up against hate? A pure function of time. Two crowds: blue are people who answered hate, red are people who posted it. Somebody new
 * writes about religion, and nobody can tell from this one word. Then words are hung on a beam. Every word weighs the same, but
 *
 *     it hangs as far from the middle as one side writes about it more often than the other: at log2(b / a),
 *
 * a and b being how often those write about the topic who answer hate, and those who post it. What a word does to the beam is its weight times this
 * distance, so the beam adds up the logarithms, that is, it multiplies "so many times as often" for all words that hang there. A beam whose own weight lies
 * a little under its middle comes to rest at the angle tan(angle) = PULL * sum. This is a simple example, and not the program that was right for 78 of 100.
 * a and b are read off a figure of the group's earlier preprint. No hateful post is shown: the one in the film lies there covered. */
import { Cards, clamp, mix, picture } from './stage.mjs';
import { chance, freePart, glide, saying, shot } from './film.mjs';
import { fitting, margins, sink, turnPart } from './turn.mjs';
import { brought, reach, spring, swing } from './nature.mjs';
import { TALL } from './folk.mjs';

export const PULL = 0.14,
  WIDE = 6, // the pictures of the words
  ANSWERED = 1239, // so many people were in the collection
  POSTED = 548,
  RIGHT = 78; // of 100, by the program
const BLUE = [0.247, 0.357, 0.753],
  RED = [0.812, 0.208, 0.09],
  PALE = [0.73, 0.79, 0.95], // nobody knows yet
  INK = [0.13, 0.17, 0.36],
  THREAD = [0.42, 0.49, 0.74],
  LOW = 62, // so far the camera goes down
  LEVEL = { Pride: 1, Religion: 2, Terrorism: 3, Leader: 4, Government: 1, Law: 3, Ridicule: 1, 'Negative emotion': 4, Hate: 2, Swearing: 1, Envy: 2 }, // how long the thread is
  FIRST = 'Religion',
  FAR = 'Swearing',
  MORE = ['Law', 'Leader', 'Government'],
  START = ['Religion', 'Law', 'Swearing']; // what hangs there when the visitor comes
/* ---------- the times ---------- */
/* One thing at a time: the camera, or things, or words. A sentence comes when all is at rest, and nothing moves for READ seconds from then on. */
const READ = 1.42,
  after = (t, more = 0) => +(t + READ + more).toFixed(2),
  FLY = 0.95, // so long a word is on its way to the beam
  SWINGS = swing({ swings: 1.1, loss: 0.62 }),
  HATE = 2.45, // Someone posts hate.
  HELP = after(HATE, 0.2), // somebody comes with an answer
  REPLY = HELP + 0.95,
  ANSWER = REPLY + 1.0,
  BACK = after(ANSWER, 0.15),
  CROWD = BACK + 1.65, // the two crowds
  IN = after(CROWD, 0.35),
  COME = IN + 1.45, // somebody new
  NEW = COME + 1.3,
  TRY = after(NEW, 0.05), // here the visitor pushes the person to a side; else the film does it, and back
  BOTH = TRY + 2.35,
  BEAM = after(BOTH, 0.25),
  HANG = BEAM + 1.3,
  LITTLE = HANG + FLY + SWINGS.T,
  SWEAR = after(LITTLE, 0.15),
  PULLS = SWEAR + FLY + SWINGS.T,
  MANY = after(PULLS, 0.2),
  EACH = 0.34,
  SIDE = MANY + 2 * EACH + FLY + SWINGS.T,
  OUT = after(SIDE, 0.1),
  TOLD = OUT + 1.6,
  HUNDRED = TOLD + 1.55,
  WRONG = after(HUNDRED, 0.25),
  HOME = after(WRONG, 0.15),
  JOIN = HOME + 1.55,
  LAST = JOIN + 1.75,
  END = +after(LAST, 0.9).toFixed(1),
  RISE = 0.9; // in the end the sentence to keep goes up first, then the camera goes over to the visitor's beam
export const T = { HATE, HELP, ANSWER, BACK, CROWD, IN, COME, NEW, TRY, BOTH, BEAM, HANG, LITTLE, SWEAR, PULLS, MANY, SIDE, OUT, TOLD, HUNDRED, WRONG, HOME, JOIN, LAST, END };
const word = (t, a, z = Infinity) => clamp(Math.min((t - a) / 0.2, z === Infinity ? 1 : (z - t) / 0.2)),
  mix3 = (a, b, u) => a.map((v, i) => mix(v, b[i], u)),
  b = (s) => `<b>${s}</b>`,
  PLAIN = { Leader: 'leaders', Swearing: 'swear words', 'Negative emotion': 'bad feelings' };

export class Words {
  /** words: [topic, how often those write about it who answer, and those who post]; wide(s): the width of s in letters' heights */
  constructor(words, wide = (s) => 0.53 * s.length) {
    this.words = words;
    this.n = words.length;
    this.arm = words.map(([, a, p]) => Math.log2(p / a)); // below 0: to those who answer
    this.long = words.map(([s]) => wide(s));
    this.of = (name) => words.findIndex(([w]) => w === name);
    this.tags = new Cards(2 * this.n); // each in ink, and once more in the colour of its side
    this.notes = new Cards(5); // the covered post, and four answers
    this.facing = Array.from({ length: 2 * this.n }, (_, i) => i);
    this.length = END;
    this.chapters = [
      { name: 'A post', at: 0, still: BACK - 0.05 },
      { name: 'Two groups', at: BACK, still: BEAM - 0.05 },
      { name: 'The beam', at: BEAM, still: OUT - 0.05 },
      { name: '100 people', at: OUT, still: HOME - 0.05 },
      { name: 'Answers', at: HOME, still: END - 0.3 },
      { name: 'Your turn', at: END },
    ];
    this.lines = [
      [HATE, HELP + 0.4, 'Someone posts hate about others.<br>We keep the words covered.'],
      [ANSWER, BACK + 0.5, 'The network can delete it.<br>Or somebody can answer.'],
      [CROWD, IN + 0.5, `Blue: ${b('1,239')} people who answered hate.<br>Red: ${b(POSTED)} people who posted it.`],
      [NEW, TRY + 0.01, 'Somebody new writes about religion.'],
      [BOTH, BEAM + 0.5, 'Blue writes about religion<br>a little more often than red.'],
      [LITTLE, SWEAR + 0.4, 'So we hang the word near the middle.<br>It pulls to blue, but only a little.'],
      [PULLS, MANY + 0.4, `Red swears ${this.times(this.of(FAR))} times as often.<br>This word hangs far out and pulls to red.`],
      [SIDE, OUT + 0.5, 'No word decides alone.<br>All together, they show a side.'],
      [HUNDRED, WRONG - 0.2, `A program looks at words and activity.<br>It is right about ${b(RIGHT)} of 100 people.`],
      [WRONG, HOME + 0.15, 'It is wrong about the pale ones.<br>So it gives a hint, never a verdict.'],
      [LAST, END, 'It could help to find people who may answer.<br>That was not tested yet.'],
    ];
    this.tries = [{ at: TRY, done: () => this.me.side && this.me.stood > 3.4 }];
    this.me = { x: 0, v: 0, side: 0, stood: 0, held: null }; // whom the visitor pushes
    this.left = 0; // where the visitor has left the person
    // whom the program tells rightly: 78 of the 100, spread evenly
    this.luck = Array.from({ length: 100 }, (_, i) => i).sort((p, q) => chance(p, 4) - chance(q, 4));
    this.good = new Set(this.luck.slice(0, RIGHT));
    this.frame(1440, 900);
    this.reset();
  }
  /** How many times as often the side that leads writes about topic i. */
  times(i) {
    return (2 ** Math.abs(this.arm[i])).toFixed(1);
  }
  /** The angle at which the beam rests under these words; above 0 its right end is lower. */
  rest(list) {
    return Math.atan(PULL * list.reduce((a, i) => a + this.arm[i], 0));
  }

  /* ---------- where everything is ---------- */
  frame(w, h) {
    const tall = (this.tall = w < 0.8 * h),
      free = (this.free = freePart(w, h)),
      turn = turnPart(w, h);
    this.margin = margins(turn, h);
    this.unit = tall ? 196 : 742; // so long is 1 on the beam
    this.half = tall ? 142 : 540;
    this.type = tall ? 13.4 : 30; // of the letters on a word
    this.high = 1.72 * this.type;
    this.wide = this.long.map((l) => (l + 1.05) * this.type);
    this.gap = tall ? 33 : 65; // from one level to the next
    this.lead = tall ? 16 : 30; // from the beam to the first
    this.top = tall ? 292 : 425; // how high the beam hangs
    this.big = tall ? 0.85 : 1.6; // the one person
    this.reachs = tall ? 118 : 455; // so far to the side the visitor can push
    // where the words stand that do not hang
    const most = tall ? 352 : 1010,
      between = tall ? 7 : 16,
      rows = [[]];
    let at = 0;
    [...this.words.keys()].forEach((i) => {
      if (at + this.wide[i] > most) {
        rows.push([]);
        at = 0;
      }
      rows.at(-1).push(i);
      at += this.wide[i] + between;
    });
    this.shelf = [];
    this.rowY = (k) => (tall ? 84 : 165) + k * (tall ? 64 : 124);
    rows.forEach((r, k) => {
      let x = -(r.reduce((a, i) => a + this.wide[i] + between, 0) - between) / 2;
      for (const i of r) {
        this.shelf[i] = [x + this.wide[i] / 2, this.rowY(k), this.high / 2];
        x += this.wide[i] + between;
      }
    });
    this.rows = rows.length;
    // the crowds: the places nearest to the middle of a long round field
    const S = tall ? [26, 30] : [36, 42],
      crowd = (n, side, wideness, deepness) => {
        const a = wideness,
          d = deepness,
          x0 = side * ((tall ? 235 : 655) + a),
          y0 = tall ? -820 : -300,
          all = [];
        for (let j = -80; j <= 80; j++)
          for (let i = -60; i <= 60; i++) {
            const k = (i + 60) * 161 + j + 80,
              x = (i + (j & 1) / 2 + 0.72 * (chance(k, 1) - 0.5)) * S[0],
              y = (j + 0.6 * (chance(k, 2) - 0.5)) * S[1];
            all.push([Math.hypot(x / a, y / d) * (1 + 0.07 * chance(k, 3)), x + x0 + side * (tall ? 0.12 : 0.24) * Math.max(0, d - y), y + y0, k]); // farther back they stand wider apart, so that the middle stays free
          }
        return all.sort((p, q) => p[0] - q[0]).slice(0, n).map(([, x, y, k]) => [x, y, 0, (tall ? 0.72 : 1) * (0.92 + 0.16 * chance(k, 5)), ...mix3(side < 0 ? BLUE : RED, [1, 1, 1], 0.14 * chance(k, 6)), 1]);
      };
    this.crowd = tall ? [...crowd(ANSWERED, -1, 290, 1080), ...crowd(POSTED, 1, 195, 740)] : [...crowd(ANSWERED, -1, 560, 1060), ...crowd(POSTED, 1, 370, 720)];
    const xs = this.crowd.map((p) => p[0]),
      ys = this.crowd.map((p) => p[1]);
    this.edge = Math.max(...ys);
    // the post lies before them, and before that stand the 100
    this.Y = tall ? 600 : 700;
    this.at100 = this.Y + 1050;
    this.post = tall ? 190 : 200;
    const cols = tall ? 10 : 20,
      dx = tall ? 38 : 58,
      dy = tall ? 62 : 92;
    this.people = Array.from({ length: 100 }, (_, i) => [((i % cols) - (cols - 1) / 2) * dx + 9 * (chance(i, 7) - 0.5), this.at100 + Math.floor(i / cols) * dy + 12 * (chance(i, 8) - 0.5)]);
    const box = (x, y, Y, z) => [[-x, y, z], [x, y, z], [-x, Y, 0], [x, Y, 0]],
      last = this.at100 + (100 / cols - 1) * dy,
      see = (cam, points, where = [free[0], free[1] + 6, free[2], free[3] - (tall ? 44 : 40)]) => fitting({ blur: 0, yaw: 0, ...cam }, points, where, w, h, free),
      near = see({ pitch: 50 }, box(tall ? 178 : 250, this.Y - (tall ? 170 : 128), this.Y + (tall ? 190 : 140), tall ? 60 : 78)),
      far = see({ pitch: 56 }, [[Math.min(...xs) - 20, -500, 0], [Math.max(...xs) + 20, -500, 0], [0, Math.min(...ys), 60], [0, this.Y + 90, 0]]),
      mine = see({ pitch: LOW }, [[-(tall ? 176 : 620), 0, this.top], [tall ? 176 : 620, 0, this.top], [0, 0, this.top + (tall ? 58 : 172)], [0, this.rowY(this.rows - 1), 0]], turn.box),
      many = see({ pitch: 54 }, box(((cols - 1) / 2) * dx + 30, this.at100, last + 20, TALL));
    this.shots = [[0, near], [BACK, near], [BACK + 1.63, far], [IN, far], [IN + 1.6, mine], [OUT, mine], [OUT + 1.6, many], [HOME, many], [HOME + 1.53, near]];
    this.look = [[0, near], [RISE, near], [RISE + 1.9, mine]];
    this.mine = mine;
    this.label = turn.two / mine.zoom;
    this.under = tall ? 520 : 760; // from here a hand brings something: under the picture
    return free;
  }
  /** The home sheet's card turns into the covered post. */
  get door() {
    return { x: 0, y: this.Y, w: this.post };
  }
  /** The place on the beam where word i has its thread, at this angle. */
  hook(i, angle, up = 0) {
    const d = this.arm[i] * this.unit;
    return [d * Math.cos(angle), 0, this.top + up - d * Math.sin(angle)];
  }
  /** The middle of word i when it hangs. */
  hung(i, angle, up = 0) {
    const [x, y, z] = this.hook(i, angle, up);
    return [x, y, z - (this.lead + (LEVEL[this.words[i][0]] - 1) * this.gap) - this.high / 2];
  }

  /* ---------- the film ---------- */
  /** Where the new person stands. */
  walks(t, trying) {
    if (trying) return this.me.x;
    if (t < TRY) return 0;
    const back = (from, at) => mix(from, 0, reach(t - at, 1, 0));
    if (this.left) return back(this.left, TRY + 0.1);
    return t < TRY + 1.25 ? -this.reachs * reach(t - TRY, 1, 0) : back(-this.reachs, TRY + 1.25);
  }
  /** When the words of the film hang on the beam. */
  get story() {
    return (this.story_ ??= [[this.of(FIRST), HANG], [this.of(FAR), SWEAR], ...MORE.map((s, k) => [this.of(s), MANY + EACH * k])].map(([i, go]) => ({ i, go, on: go + FLY })));
  }
  /** The angle of the beam in the film: each word lets it swing to its next rest. */
  tilt(t) {
    let angle = 0,
      was = 0;
    this.story.forEach(({ on }, k) => {
      const next = this.rest(this.story.slice(0, k + 1).map((s) => s.i));
      angle += (next - was) * SWINGS.at(t - on);
      was = next;
    });
    return angle;
  }
  at(t, { trying = null } = {}) {
    const { tall, tags, notes } = this,
      yours = t >= END,
      clock = this.hand.clock,
      all = [],
      rods = [],
      words = [];
    this.trying_ = trying === 0;
    if (trying === null && t < TRY - 0.01) this.left = 0;
    this.tags.data.fill(0);
    /* the post, and those who answer it */
    const near = !yours || clock < RISE + 2;
    this.scene(t, near, all);
    /* the crowds; somebody new between them */
    const up = yours ? 900 * (1 - reach(clock - RISE - 0.5, 1.5, 0)) : t < BEAM ? null : 900 * (1 - reach(t - BEAM, 1.25, 0));
    if ((t > COME && t < OUT + 1.6) || (yours && clock > RISE)) {
      const come = yours ? 1 : reach(t - COME, 1.15, 0),
        x = yours ? 0 : this.walks(t, trying === 0),
        y = mix(this.under, this.personY, come);
      all.push([x, y, 0, this.big, ...PALE, 1]);
      this.person = [x, y];
    }
    const angle = yours ? this.hand.angle : this.tilt(t);
    if (yours) this.board(angle, up, rods, words);
    else if (t > COME && t < OUT + 1.6) this.film(t, trying === 0, angle, up ?? 0, rods, words);
    if (up !== null && up < 899 && (yours || t < OUT + 1.6)) this.beam(angle, up, rods);
    /* a hundred people, and whom the program tells rightly */
    if (!yours && t > OUT && t < HOME + 1.6)
      this.people.forEach(([x, y], i) => all.push([x, y, 0, tall ? 0.72 : 1, ...mix3(PALE, INK, this.good.has(i) ? glide(t, TOLD + 0.9 * chance(i, 9), TOLD + 0.45 + 0.9 * chance(i, 9)) : 0), 1]));
    if (!yours) this.verdicts(t, words);
    if (trying === 0 && !this.me.side && !this.me.held) this.arrows(rods);
    const say = trying === 0 ? { text: this.guess(), alpha: 1, key: this.guess() } : yours ? { text: this.tell(), alpha: 1, key: this.aloud(), loud: this.aloud() } : saying(this.lines, t);
    return {
      cam: yours ? shot(this.look, clock) : shot(this.shots, t),
      cards: [notes, tags], words, say,
      folk: { still: this.crowd, all, rods },
      live: trying === 0 && !this.me.side,
      ...(yours ? { white: this.white(clock) } : {}),
    };
  }
  /** White under the sentence to keep and over the words for the hand: it comes while the camera is on its way. */
  white(clock) {
    const { top, bottom, soft } = this.margin,
      u = glide(clock, RISE, RISE + 1.2);
    return sink({ top: top * u, bottom: this.tall ? 142 : 132, soft: 36 }, bottom, u);
  }
  /** Where the one person stands: under the middle of the beam. */
  get personY() {
    return this.tall ? 6 : 24;
  }
  /** Under one dark figure of the front row and under one pale one: what the colour means. */
  verdicts(t, words) {
    const alpha = word(t, HUNDRED - 0.25, HOME + 0.25),
      n = this.tall ? 10 : 20,
      row = [...Array(n).keys()].map((k) => 100 - n + k),
      from = this.tall ? 1 : 4,
      pale = row.find((i, k) => k >= from + 2 && !this.good.has(i)),
      dark = row.filter((i) => i < pale - (this.tall ? 1 : 2) && this.good.has(i)).at(-1);
    if (alpha > 0)
      for (const [i, s, colour] of [[dark, 'right', 'ink'], [pale, 'wrong', 'blue']])
        words.push({ s, x: this.people[i][0], y: this.people[i][1] + (this.tall ? 40 : 64), size: this.tall ? 22 : 38, align: 0.5, colour, stand: true, top: true, alpha });
  }
  /** The covered post, and four people who answer: one at the beginning, three more in the end. */
  scene(t, near, all) {
    const { notes, Y, post: W, tall } = this,
      s = W / 200,
      ink = glide(t, 1.35, 2.2);
    if (!near) return [0, 1, 2, 3, 4].forEach((i) => notes.set(i, { alpha: 0 }));
    notes.set(0, { x: 0, y: Y, z: 0, w: W, h: 0.75 * W, spin: 0.012, front: picture(1, 0), ink, alpha: 1 });
    const who = tall ? [[-128, 74, -72, 124], [126, 82, 74, 132], [-138, -92, -72, -104], [136, -98, 74, -108]] : [[-206, 40, -136, 88], [204, 48, 138, 94], [-196, -82, -140, -14], [198, -78, 144, -12]];
    who.forEach(([px, py, cx, cy], i) => {
      const go = i ? JOIN + 0.16 * (i - 1) : HELP,
        put = i ? JOIN + 0.55 + 0.17 * (i - 1) : REPLY;
      if (t > go) {
        const u = reach(t - go, 0.95, 0),
          side = Math.sign(px);
        all.push([mix(px + side * 420, px, u) * s, Y + mix(py + 60, py, u) * s, 0, (tall ? 0.95 : 1.12) * s, ...BLUE, 1]);
      }
      if (t < put) return notes.set(1 + i, { alpha: 0 });
      const m = brought({ w: 92 * s, h: 58 * s, seed: 31 + i, far: 420 }).at(t - put);
      notes.set(1 + i, { bend: 0, turn: 0, axis: 0, ...m, x: cx * s + m.x, y: Y + cy * s + m.y, z: m.z + 0.5 + i, spin: m.spin + [0.07, -0.06, 0.1, -0.09][i], w: 92 * s, h: 58 * s, front: picture(1, 1 + i), alpha: 1, ink: 1 });
    });
  }
  /** Word i with its middle at a place, upright and turned to the eye. dyed: how much of the colour of its side it has. */
  tag(i, [x, y, z], dyed = 0, more = {}) {
    const o = { x, y, z, w: this.wide[i], h: this.high, axis: Math.PI / 2, turn: (LOW * Math.PI) / 180, bend: 0, spin: 0, ink: 1, shade: 0, edge: 1, back: -1, vw: 1, vh: 1, pw: (this.high * WIDE) / this.wide[i], ph: 1, ...more };
    this.tags.set(i, { ...o, front: picture(0, i), alpha: 1 });
    this.tags.set(i + this.n, { ...o, z: z + 0.02, y: y + 0.02, front: picture(0, i + this.n), alpha: dyed, frame: 0 });
  }
  thread(rods, a, c, wide = 0.55) {
    rods.push([...a, ...c, this.tall ? 0.7 * wide : wide, ...THREAD, 1]);
  }
  beam(angle, up, rods) {
    const { half, tall, top } = this,
      r = tall ? 2.1 : 4.6,
      z = top + up,
      end = (d) => [d * Math.cos(angle), 0, z - d * Math.sin(angle)];
    rods.push([0, 0, z, 0, 0, z + 1500, tall ? 0.7 : 1.1, ...THREAD, 1], [...end(-half), ...end(0), r, ...BLUE, 1], [...end(0), ...end(half), r, ...RED, 1]);
    for (const [d, k, c] of [[-half, 1.8, BLUE], [half, 1.8, RED], [0, 2.3, INK]]) rods.push([...end(d), ...end(d), k * r, ...c, 1]);
  }
  /** The words in the film: the first comes with the person, and all fly to their places on the beam. */
  film(t, trying, angle, up, rods, words) {
    const [x, y] = this.person,
      over = [x, y, this.big * TALL + (this.tall ? 26 : 44) + this.high / 2];
    this.story.forEach(({ i, go, on }, k) => {
      const u = clamp(reach(t - go, FLY, 0)),
        from = k ? [0.5 * this.arm[i] * this.unit, this.under, this.high / 2] : over;
      if (k && t < go) return;
      const to = this.hung(i, angle, up),
        at = from.map((v, q) => mix(v, to[q], u));
      if (u > 0) this.thread(rods, [at[0], at[1], at[2] + this.high / 2], u < 1 ? [at[0], at[1], at[2] + this.high / 2 + (this.hook(i, angle)[2] - to[2] - this.high / 2) * clamp(1.4 * u)] : this.hook(i, angle));
      else this.thread(rods, [x, y, this.big * TALL], [x, y, at[2] - this.high / 2]);
      this.tag(i, at, glide(t, on - 0.35, on + 0.1));
      const say = word(t, on + 0.5, k ? MANY + 0.2 : SWEAR + 0.2);
      if (t > on && k < 2) this.mark(i, angle, words, say);
    });
    const a = word(t, COME + 1, OUT + 0.3);
    this.sides(words, a);
  }
  /** How many times as often, over the place where the word hangs. */
  mark(i, angle, words, alpha, named) {
    if (alpha <= 0) return;
    const d = this.arm[i],
      side = Math.sign(d),
      size = this.label * (this.tall ? 0.92 : 1.05),
      s = (named ? `${this.words[i][0]}: ` : '') + (named && this.tall ? `${this.times(i)}×` : `${this.times(i)} times as often`),
      wide = 0.49 * s.length * size,
      // over the hook, but beside the thread in the middle and not beyond the end of the beam
      x = side * clamp(Math.abs(d) * this.unit, wide / 2 + 0.6 * size, Math.max(this.half - wide / 2 + size, wide / 2 + 0.6 * size)),
      high = Math.max(...[-1, 1].map((q) => -(x + (q * wide) / 2) * Math.tan(angle)));
    words.push({ s, x, y: 0, z: this.top + high + 0.62 * size, size, align: 0.5, colour: side > 0 ? 'red' : 'blue', stand: true, top: true, alpha });
  }
  /** Whose side is whose. */
  sides(words, alpha) {
    if (alpha <= 0) return;
    const x = this.tall ? 176 : 600,
      y = this.tall ? -14 : 16;
    words.push({ s: 'answer hate', x: -x, y, size: this.label, colour: 'blue', stand: true, top: true, alpha }, { s: 'post hate', x, y, size: this.label, align: 1, colour: 'red', stand: true, top: true, alpha });
  }
  /** Two arrows on the floor beside the person: it can be pushed. */
  arrows(rods) {
    const [x, y] = this.person,
      s = this.big,
      r = 1.5 * s;
    for (const k of [-1, 1]) {
      const a = [x + k * 34 * s, y + 4, 2],
        z = [x + k * (this.tall ? 60 : 74) * s, y + 4, 2];
      rods.push([...a, ...z, r, ...BLUE, 1], ...[-1, 1].map((q) => [...z, z[0] - k * 13 * s, y + 4 + q * 17 * s, 2, r, ...BLUE, 1]));
    }
  }
  guess() {
    const { side } = this.me,
      n = this.times(this.of(FIRST));
    if (side < 0) return `Perhaps. Blue writes about religion<br>only ${b(n)} times as often as red.`;
    if (side > 0) return 'Perhaps. But blue writes about religion<br>even a little more often than red.';
    return 'Would this person answer hate, or post it?<br>Push the person to a side.';
  }
  /** After the try the film goes on from there. */
  drop() {
    this.left = this.me.x;
    this.me = { x: 0, v: 0, side: 0, stood: 0, held: null };
    this.trying_ = false;
  }

  /* ---------- your turn ---------- */
  reset() {
    const start = START.map(this.of);
    this.hand = {
      clock: 0, angle: this.rest(start), v: 0, pick: -1, last: -1, held: null, touched: false,
      items: this.words.map((_, i) => ({ on: start.includes(i), for: 9, from: null })),
    };
  }
  get hanging() {
    return this.hand.items.flatMap((o, i) => (o.on ? [i] : []));
  }
  /** Where word i is now: { at, thread: how much of it is out }. */
  place(i, angle, up = 0) {
    const o = this.hand.items[i],
      { held } = this.hand;
    if (held?.i === i && held.at) return { at: held.at, thread: held.thread };
    const to = o.on ? this.hung(i, angle, up) : this.shelf[i],
      u = o.from ? clamp(reach(o.for, 0.75, 0)) : 1;
    return { at: u < 1 ? to.map((v, k) => mix(o.from.at[k], v, u)) : to, thread: u < 1 ? mix(o.from.thread, +o.on, u) : +o.on, there: u >= 1 };
  }
  board(angle, up, rods, words) {
    const { hand } = this;
    hand.items.forEach((o, i) => {
      const { at, thread, there } = this.place(i, angle, up),
        from = [at[0], at[1], at[2] + this.high / 2],
        hook = this.hook(i, angle, up),
        long = this.lead + (LEVEL[this.words[i][0]] - 1) * this.gap;
      if (thread > 0.01) this.thread(rods, from, o.on && there ? hook : [from[0], from[1], from[2] + long * thread]);
      this.tag(i, at, clamp(1.6 * thread - 0.6), { frame: +(hand.pick === i) });
    });
    const { last } = hand;
    if (last >= 0 && hand.items[last].on) this.mark(last, angle, words, word(hand.items[last].for, 0.8), true);
    this.sides(words, word(hand.clock, RISE + 1.6));
  }
  /** The visitor hangs word i up or takes it down. */
  turn(i, on = !this.hand.items[i].on, from) {
    const { hand } = this,
      p = this.place(i, hand.angle);
    hand.items[i] = { on, for: 0, from: from ?? { at: p.at, thread: p.thread } };
    hand.last = i;
    hand.touched = true;
  }
  /** What hangs there, counted together: so many times as typical for one side. */
  get together() {
    return this.hanging.reduce((a, i) => a + this.arm[i], 0);
  }
  tell() {
    const { hand } = this,
      list = this.hanging,
      sum = this.together,
      n = (2 ** Math.abs(sum)).toFixed(1),
      who = sum < 0 ? 'answer hate' : 'post hate';
    if (!hand.touched) return 'What does this person write about?<br>Hang up more words, or take some down.';
    if (!list.length) return 'No word hangs there.<br>So the beam says nothing.';
    if (Math.abs(sum) < 0.14) return `The words pull equally to both sides.<br>They do not tell who would answer.`;
    if (list.length === 1) return `People who ${who} write ${b(n)} times as often<br>about ${PLAIN[this.words[list[0]][0]] ?? this.words[list[0]][0].toLowerCase()}. One word is only a weak hint.`;
    return `Together these ${b(list.length)} words are ${b(n)} times as typical<br>of people who ${who}. A hint, never a verdict.`;
  }
  aloud() {
    const { pick, items } = this.hand,
      who = pick >= 0 ? `${this.words[pick][0]}: ${items[pick].on ? 'on the beam' : 'not on the beam'}. ` : '';
    return (who + this.tell()).replace(/<br>/g, ' ').replace(/<\/?b>/g, '');
  }
  tick(dt, t) {
    const { hand, me } = this;
    if (this.trying_ && !me.held && me.side) {
      [me.x, me.v] = spring([me.x / 100, me.v / 100], (me.side * this.reachs) / 100, dt, 0.9, 1).map((q) => 100 * q);
      me.stood += dt;
      return true;
    }
    if (t < END) {
      if (hand.clock) this.reset();
      return false;
    }
    let live = hand.clock < RISE + 3;
    hand.clock += dt;
    const pulls = hand.items.flatMap((o, i) => ((o.on ? o.for > 0.66 : o.for < 0.12 && o.from?.thread > 0.9) && !(hand.held?.i === i && hand.held.at) ? [i] : [])),
      to = this.rest(pulls);
    for (const o of hand.items) {
      if (o.for < 1.2) live = true;
      o.for += dt;
    }
    if (hand.angle !== to || hand.v) {
      [hand.angle, hand.v] = spring([hand.angle, hand.v], to, dt, 0.75, 0.34);
      live = true;
    }
    return live;
  }

  /* ---------- the hand ---------- */
  /** The word under the pointer, or -1. */
  find(e, lens) {
    let best = [1, -1];
    this.words.forEach((_, i) => {
      const [x, y, k] = lens.see(...this.place(i, this.hand.angle).at),
        d = Math.max(Math.abs(e.clientX - x) / ((k * this.wide[i]) / 2 + 5), Math.abs(e.clientY - y) / ((k * this.high) / 2 + 5));
      if (d < best[0]) best = [d, i];
    });
    return best[1];
  }
  onPerson(e, lens) {
    const [x, y, k] = lens.see(this.me.x, this.personY, 0.5 * this.big * TALL + 30);
    return Math.abs(e.clientX - x) < Math.max(70, 60 * k) && Math.abs(e.clientY - y) < Math.max(90, 90 * k);
  }
  hover(e, lens, t) {
    if (this.trying_) return this.onPerson(e, lens) ? 'grab' : '';
    return t >= END && this.hand.clock > RISE + 1.9 && this.find(e, lens) >= 0 ? 'grab' : '';
  }
  down(e, lens, t) {
    if (this.trying_) {
      if (!this.onPerson(e, lens)) return false;
      this.me.held = { from: e.clientX, x: this.me.x, k: lens.see(0, this.personY, 0)[2] };
      this.me.side = 0;
      this.me.stood = 0;
      return true;
    }
    if (!this.hover(e, lens, t)) return false;
    const i = this.find(e, lens),
      p = this.place(i, this.hand.angle),
      [x, y, k] = lens.see(...p.at);
    this.hand.pick = -1;
    this.hand.held = { i, dx: x - e.clientX, dy: y - e.clientY, X: e.clientX, Y: e.clientY, k, thread: p.thread };
    return true;
  }
  move(e, lens) {
    const { me } = this,
      { held } = this.hand;
    if (me.held) return void (me.x = clamp(me.held.x + (e.clientX - me.held.from) / me.held.k, -this.reachs, this.reachs));
    if (!held || (!held.at && Math.hypot(e.clientX - held.X, e.clientY - held.Y) < 7)) return;
    held.at = lens.hold(e.clientX + held.dx, e.clientY + held.dy, held.k);
    held.high = e.clientY + held.dy < lens.see(0, this.rowY(0), this.high)[1] - 0.6 * this.high * held.k;
  }
  up(e, lens) {
    const { me, hand } = this,
      { held } = hand;
    if (me.held) {
      me.held = null;
      me.v = 0;
      if (Math.abs(me.x) > 0.06 * this.reachs) me.side = Math.sign(me.x);
      else me.x = 0;
      return;
    }
    hand.held = null;
    if (!held) return;
    if (held.at) this.turn(held.i, held.high, { at: held.at, thread: held.thread });
    else this.turn(held.i);
  }
  /** By keyboard: in the try left and right push; then up and down choose a word, and Enter or the button hangs it up or takes it down. */
  key(e, t) {
    if (this.trying_) {
      const s = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (s) Object.assign(this.me, { side: s, stood: 0 });
      return !!s;
    }
    const d = { ArrowDown: 1, ArrowUp: -1 }[e.key];
    if (t < END || !d) return false;
    this.hand.pick = (this.hand.pick + d + this.n + +(this.hand.pick < 0 && d < 0)) % this.n;
    return true;
  }
  /** The button: hangs up or takes down the chosen word. */
  press() {
    if (this.hand.pick < 0) this.hand.pick = this.hand.items.findIndex((o) => !o.on);
    this.turn(Math.max(0, this.hand.pick));
  }

  /* ---------- pictures ---------- */
  /** The word is in the middle of a picture WIDE times as wide as high, of which its card shows a part. First all in ink on white, then all on the colour of their side. */
  paintWord(k, c, w, h) {
    const i = k % this.n,
      dyed = k >= this.n,
      px = h / 1.72;
    c.fillStyle = dyed ? (this.arm[i] < 0 ? '#4e6bc9' : '#ff3e18') : '#fff';
    c.fillRect(0, 0, w, h);
    c.fillStyle = dyed ? '#fff' : '#14182b';
    c.font = `400 ${px}px Fraunces`;
    c.textAlign = 'center';
    c.fillText(this.words[i][0], w / 2, h / 2 + 0.31 * px);
    c.textAlign = 'left';
  }
  /** 0: the covered post; 1 to 4: answers. Nothing on them can be read. */
  paintNote(k, c, w, h) {
    const bar = (x, y, l, t) => {
      c.beginPath();
      c.roundRect(x * w, y * h, l * w, t * h, 0.2 * t * h);
      c.fill();
    };
    c.fillStyle = k ? '#e9eefc' : '#fff';
    c.fillRect(0, 0, w, h);
    c.fillStyle = k ? '#3f5bc0' : '#cf3517';
    if (!k) {
      c.beginPath();
      c.arc(0.145 * w, 0.2 * h, 0.075 * h * 1.15, 0, 7);
      c.fill();
      bar(0.235, 0.165, 0.24, 0.07);
      for (const [y, ...l] of [[0.4, 0.2, 0.13, 0.27, 0.12], [0.56, 0.11, 0.3, 0.2, 0.11], [0.72, 0.24, 0.16]]) l.reduce((x, v) => (bar(x, y, v, 0.105), x + v + 0.025), 0.08);
    } else for (const [y, ...l] of [[[0.2, 0.18, 0.3, 0.2], [0.45, 0.32, 0.14, 0.26], [0.7, 0.22, 0.2]], [[0.2, 0.3, 0.12, 0.28], [0.45, 0.14, 0.36], [0.7, 0.3, 0.12]], [[0.2, 0.14, 0.24, 0.3], [0.45, 0.4, 0.18]], [[0.2, 0.26, 0.26, 0.14], [0.45, 0.16, 0.2, 0.3], [0.7, 0.36]]][k - 1]) l.reduce((x, v) => (bar(x, y, v, 0.1), x + v + 0.035), 0.1);
  }
}
