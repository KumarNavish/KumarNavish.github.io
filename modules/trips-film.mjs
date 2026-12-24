/* How do we know that all these time notes fit together? A watch goes round the world over three cities, is set by a note in each, and is an hour wrong when it
 * is back. So a note is wrong. The clocks of the cities may be set as one likes: the red on a line is how much its note does not fit the clocks at its two ends,
 * an hour always equally long. Whoever turns a clock takes red from the one line and gives it to the next,
 *
 *     along a round trip all red together, with its sign, is what the watch is wrong at home,
 *
 * so it only goes round and round as long as the notes stay (train). What must stay at best is one number: the smallest eigenvalue of the normalized Laplacian.
 * Then all eight cities, 17 notes and 160 round trips, and the same number. In the end three photos that are joined to a wide picture: their notes are angles,
 * and nothing else is different. A pure function of time. Every trip begins now, by the clock of Basel; flying takes
 * no time. */
import { Cards, clamp, mix, picture } from './stage.mjs';
import { chance, glide, part, saying, shot } from './film.mjs';
import { Dials, between, height, onGlobe, turned } from './globe.mjs';
import { BLUE, Hour, PALE, RED, Round, large, white } from './round.mjs';
import { coast, crown, dice, dolly, drawn, reach, shove, spring, swing } from './nature.mjs';
import { sink } from './turn.mjs';
import { eight, face, fitted, hours, least, time, tripsOf } from './clocks.mjs';

const b = (s) => `<b>${s}</b>`,
  CW = 48, // a place in the sheet
  CH = 62,
  SMALL = 17, // the radius of a watch there
  NEAR = 34, // of the watch that we go with
  CLOCK = [28, 19], // and of the clock of a city: with one round trip, and with all of them
  BESIDE = NEAR + CLOCK[0] + 9,
  HOUR = 74, // so long is an hour of red
  READ = 1.42, // so long nothing moves after a sentence came
  after = (t, more = 0) => +(t + READ + more).toFixed(2),
  LEAVE = 2.42,
  LEGS = [[after(LEAVE), after(LEAVE) + 1.3]], // the globe is pushed three times; a city comes to the watch each time
  NOTE = LEGS[0][1] + 0.95, // what the first note says; then the watch is set
  SET = [after(NOTE, 0.05)];
LEGS.push([SET[0] + 0.75, SET[0] + 1.75]);
SET.push(LEGS[1][1] + 0.15);
const SOUTH = SET[1] + 0.42; // the next two notes
LEGS.push([after(SOUTH), after(SOUTH) + 1]);
SET.push(LEGS[2][1] + 0.15);
const RED_ = SET[2] + 0.5, // it is turned over: so much is it wrong
  WRONG = RED_ + 0.7,
  AWAY = after(WRONG, 0.05), // the watch is taken away, and the camera goes back over the three cities
  ROUND = AWAY + 1.6,
  HOUR_ = ROUND + 0.05, // the red hour comes
  LIES = HOUR_ + 0.65,
  TRY = after(LIES), // here the visitor turns the clocks, or the film does it: São Paulo first
  FIRST = TRY + 0.1,
  STAYS = FIRST + 1.4,
  BARE = after(STAYS), // the tags swing in: nothing is left but three clocks and the red hour
  WHY = BARE + 0.42,
  SECOND = after(WHY), // the clock of New York is turned, slowly
  GOES = SECOND + 1.82, // and without a word the hour goes round
  GONE_ROUND = GOES + 2.24,
  EVEN = GONE_ROUND + 0.06, // the red is shared out evenly
  NUMBER = EVEN + 0.95,
  BEST = NUMBER + 0.2,
  TAGS = after(BEST), // the notes are there again
  FIX = [[TAGS + 0.15, TAGS + 0.6]], // an old note: the hand pulls at the thread, and lets go
  TRUE = FIX[0][1] + 0.1,
  GONE = TRUE + 1.3,
  PULL = after(GONE), // the camera goes back once more
  WIDE = PULL + 1.45,
  THREADS = PULL + 0.95, // the other threads are pulled
  LAND = WIDE - 0.3, // the watches of all the trips are put down
  MANY = LAND + 2,
  KNOWS = MANY - 0.65; // the number of all notes, and the red on the one that is still wrong
FIX.push([after(MANY, 0.34), after(MANY, 0.34) + 0.4]);
const ALL = FIX[1][1] + 1.84,
  PHOTOS = after(ALL), // the camera goes on to three photos
  TURNS = PHOTOS + 1.5,
  JOIN = after(TURNS), // they are turned and pushed together
  FITS = JOIN + 1.32,
  END = +after(FITS, 0.1).toFixed(1),
  OVER = [0.35, 1.8], // in your turn the camera goes back to the globe: when
  TILTS = [-12, 8, -7], // so many degrees the three photos lie askew
  MID = [79, 0], // what the globe has on top in the end: both lines of Tokyo are seen, and the last old one
  OLD = 0.62, // and where on it its tag hangs
  NEARBY = 19, // so many degrees before the city its tag hangs
  HINT = 3; // in your turn the line with the tag is pulled once
export const SHARE = 0.56; // so much of the wide picture is on each photo: any two of them overlap
export const T = { LEGS, SET, NOTE, SOUTH, RED: RED_, WRONG, AWAY, ROUND, LIES, TRY, STAYS, BARE, WHY, SECOND, GOES, GONE_ROUND, EVEN, NUMBER, BEST, FIX, GONE, PULL, WIDE, THREADS, LAND, MANY, KNOWS, ALL, PHOTOS, TURNS, JOIN, FITS, END };
export const number = (v) => (v < 5e-10 ? '0' : v < 0.0005 ? 'under 0.001' : v.toFixed(3));
/** From 0 to 1 with nearly the same speed all the way: a fifth to start, a fifth to stop. */
const steady = (t, a, z, q = 0.2) => {
  const u = part(t, a, z);
  return (u < q ? (u * u) / 2 / q : u > 1 - q ? 1 - q - ((1 - u) ** 2) / 2 / q : u - q / 2) / (1 - q);
};
/** What a note says to somebody who goes this way: the hours, and later or earlier. */
const said = (h) => (h ? `${Math.abs(h) % 1 ? Math.floor(Math.abs(h)) + '\u00bd' : Math.abs(h)} h|${h > 0 ? 'later' : 'earlier'}` : 'same|time'),
  NAME = 'cannot be settled',
  BASEL = 0,
  YORK = 1,
  PAULO = 3;

/** A heavy thing that is pushed at a and stands still at z: how much of its way it has come. */
const PUSH = shove({ to: [1000, 0], push: 2.2 }),
  rolls = (t, a, z) => PUSH.at(part(t, a, z) * PUSH.T).done;
const TIGHT = swing({ swings: 4.2, loss: 0.3 }), // a thread that is pulled tight
  HANG = swing({ swings: 2.4, loss: 0.62 }), // a tag that swings out
  CLOCKS = swing({ swings: 5, loss: 0.55 }); // the hands of a clock that a finger sets
/** A watch is set from e0 hours wrong to e1, notch by notch, and turned over when that makes it right or wrong. at(t): how wrong it shows,
 * how far it is turned over (0: the dark side is up, 1: the light one). */
function anew(e0, e1) {
  const turns = !e0 !== !e1,
    run = crown(e1 - e0, 0.07),
    first = turns && e1 ? 0.26 : 0, // it is first turned to its light side, or last to its dark one
    over = turns ? (e1 ? 0 : run.T * 0.8) : 0;
  return {
    T: turns ? (e1 ? first + run.T : over + 0.34) : run.T,
    at(t) {
      const u = turns ? part(t, over, over + 0.34) ** 1.5 : 1;
      return { e: e0 + run.at(t - first), side: e1 ? u : turns ? 1 - u : 0 };
    },
  };
}

export class Trips extends Round {
  /** start: what time it is in Basel, in hours */
  constructor(start) {
    const N = super(eight()).N;
    this.trips = tripsOf(N);
    this.n = this.trips.length;
    this.hero = this.trips.findIndex((c) => c.join() === [BASEL, YORK, PAULO].join());
    this.route = this.trips[this.hero];
    this.loop = this.route.map((v, i) => this.link(v, this.route[(i + 1) % 3])[0]); // its three lines
    // the two old notes: the one of the first trip, and the one that is found with all trips
    this.old = N.links.map((_, k) => k).filter((k) => N.old[k] !== N.right[k]).sort((x, y) => this.loop.includes(y) - this.loop.includes(x));
    this.dials = new Dials(N.city.length + this.n + 1);
    this.cards = new Cards(9); // three tags, the three photos of the end, and the lines between them
    // the notes when all trips come: one is corrected; then both; and how wrong every watch is with them
    const one = [...N.old];
    one[this.old[0]] = N.right[this.old[0]];
    this.stages = [one, N.right];
    this.errors = this.stages.map((h) => this.trips.map((c) => N.wrong(c, h)));
    this.hour = N.wrong(this.route, N.old);
    // the three cities by themselves
    const ring = this.route.map((v) => N.city[v]),
      links = this.loop.map((k) => [N.links[k], k]);
    this.three = { city: ring, links: links.map(([l]) => ({ ...l, s: this.route.indexOf(l.s), t: this.route.indexOf(l.t) })), right: links.map(([, k]) => N.right[k]), old: links.map(([, k]) => N.old[k]) };
    this.three.angles = (h) => this.three.links.map((l, k) => [l.s, l.t, 30 * h[k]]);
    this.must = least(this.three, this.three.old);
    // the way of the red hour: Basel, São Paulo, New York, Basel
    this.track = [[BASEL, PAULO], [PAULO, YORK], [YORK, BASEL]].map(([v, w]) => ({ to: w, k: this.link(v, w)[0], there: this.link(v, w)[1] }));
    // everything that a tag can say
    this.tags = [...new Set([...N.links.flatMap((l, k) => Array.from({ length: 13 }, (_, i) => said(N.right[k] + i - 6))), ...this.loop.map((k) => said(-N.old[k])), ...this.loop.map((k) => said(-N.right[k])), ...TILTS.map((a, i) => `${Math.abs(a - TILTS[(i + 1) % 3])}\u00b0|`)])];
    this.mine = null; // how the visitor has set the clocks in the try
    this.again();
    this.hand = {};
    this.fresh();
    this.length = END;
    this.chapters = [
      { name: 'What it does', at: 0, still: SET[0] - 0.05 },
      { name: 'The problem', at: LEGS[2][0], still: AWAY - 0.05 },
      { name: 'Try it', at: ROUND, still: BARE - 0.05 },
      { name: 'Why', at: BARE, still: SECOND + 0.9 },
      { name: 'The idea', at: EVEN, still: PULL - 0.05 },
      { name: 'The test', at: PULL, still: END - 0.25 },
      { name: 'Your turn', at: END },
    ];
    this.asked = AWAY + 0.5;
    this.tries = [{ at: TRY, done: () => this.trial.acts > 2 && !this.trial.held && this.trial.time > this.trial.since + 5 }];
    this.depart(start ?? N.start);
    this.frame(1440, 900);
  }
  /** Your turn as it begins: the notes are right, as in the film's last picture, and the line from Basel to Tokyo is at hand. */
  fresh() {
    const { N } = this,
      k = this.link(BASEL, 6)[0];
    Object.assign(this.hand, { h: [...N.right], q: [...N.right], pick: k, at: 0.62, lon: MID[0], lat: MID[1], pull: 0, v: 0, moved: false, time: 0, since: 0, runs: [], held: false, go: null, ready: false });
    this.touched = this.keys = false;
  }
  /** The try as it begins: the clocks show the real time. */
  again() {
    this.trial = { turn: this.N.city.map(() => 0), pos: this.N.links.map(() => 0), want: null, to: null, held: null, acts: 0, time: 0, since: 0, pick: -1 };
  }
  /** All trips begin at this time. */
  depart(start) {
    const { N } = this;
    N.start = start;
    this.lines = [
      [LEAVE, LEGS[0][0] + 0.9, 'You fly round the world with a watch.<br>A note tells you how to set it.'],
      [NOTE, LEGS[1][0] + 0.2, 'New York is six hours behind Basel.<br>So you turn the watch six hours back.'],
      [SOUTH, LEGS[2][0] + 0.2, 'The next flight: two hours later.<br>The flight home: five hours later.'],
      [WRONG, AWAY + 0.4, 'Back home, your watch is one hour wrong.<br>How can we know if all notes fit?'],
      [LIES, TRY + 0.01, 'Here are the three cities and their notes.<br>The wrong hour lies on one line.'],
      [STAYS, BARE + 0.2, 'We turn the clock of São Paulo.<br>The hour only moves to the next line.'],
      [WHY, GOES + 0.5, 'Because what one line loses, the next gets,<br>the hour can never leave the circle.'],
      [BEST, TAGS + 0.4, 'So all clocks settle as well as they can.<br>What stays, per note, is one number.'],
      [GONE, PULL + 0.4, 'Now we correct the wrong note.<br>Nothing red stays, and the number is 0.'],
      [MANY, FIX[1][0] + 0.4, `All eight cities make ${b(this.n)} round trips.<br>${b(this.errors[0].filter(Boolean).length)} do not fit, so it is not 0.`],
      [ALL, PHOTOS + 0.1, 'One more note is corrected: now it is 0.<br>We proved it for all cities linked by notes.'],
      [TURNS, JOIN + 0.2, 'A phone joins photos to one wide picture.<br>Each pair of photos says how far to turn.'],
      [FITS, END, 'The same number is 0 when all turns fit.<br>So nobody must check them round by round.'],
    ];
  }
  /** Where the globe and the sheet lie, for a window of this size, and the shots. */
  frame(w, h) {
    const free = this.lay(w, h, 16 * CW, 10 * CH, 74),
      { tall, sheet, globe: g } = this,
      { near } = this.lenses(),
      one = near(470, 236, tall ? 26 : 38, tall ? -20 : -8, { pitch: 34, yaw: 0, blur: 24 });
    // over the middle of the three cities
    const sum = this.route.map((v) => onGlobe(this.N.city[v].lon, this.N.city[v].lat)).reduce((a, p) => a.map((v, i) => v + p[i]), [0, 0, 0]);
    this.mid3 = [(Math.atan2(sum[1], sum[0]) * 180) / Math.PI, (Math.atan2(sum[2], Math.hypot(sum[0], sum[1])) * 180) / Math.PI - 9];
    // the three clocks fill the free part: over them the note of the first line, under them the name of São Paulo, beside them the number
    const m = turned(...this.mid3),
      at = this.route.map((v) => this.over(m, this.N.city[v].lon, this.N.city[v].lat)),
      [x0, x1, y0, y1] = [0, 0, 1, 1].map((i, k) => Math[k % 2 ? 'max' : 'min'](...at.map((p) => p[i]))),
      R = CLOCK[0] * (tall ? 1.25 : 1),
      zoom = tall ? (free[2] - 66) / (x1 - x0 + 2 * R) : (free[3] - Math.min(156, 0.34 * free[3])) / (y1 - y0 + 2 * R),
      middle = [(x0 + x1) / 2 - g.x, (y0 + y1) / 2 - g.y],
      off = [-middle[0] * zoom, -middle[1] * zoom + (tall ? 40 : 4)],
      three = { x: g.x - off[0] / zoom, y: g.y - off[1] / zoom, z: g.z + 0.72 * g.r, zoom, pitch: 0, yaw: 0, blur: 0 };
    this.one = one;
    this.three_ = three;
    // the three photos lie farther down the table
    const { end } = this;
    this.wide = tall ? (0.66 * free[2]) / end.zoom : Math.min((0.5 * free[2]) / end.zoom, free[3] / 1.12 / end.zoom);
    this.photo = { ...end, y: end.y + (1.2 * h) / end.zoom };
    this.shots = [[0, one], [AWAY + 0.2, one], [ROUND, three], [PULL, three], [WIDE, end], [PHOTOS, end], [TURNS - 0.03, this.photo]];
    this.look = [[0, this.photo], [OVER[0], this.photo], [OVER[1], end]];
    this.big = this.type * (tall ? 2.2 : 3);
    this.over_ = [sheet[0] + 8 * CW - 2, sheet[1] - 5 * CH - 14]; // where the number ends
    // the number stands in the middle of the circle that it is about
    const mid = [0, 1].map((k) => at.reduce((q, p) => q + p[k], 0) / 3);
    this.inside_ = { x: mid[0], y: mid[1] - (tall ? 2 : 4), size: 0.27 * (x1 - x0) };
    this.put();
    return free;
  }
  col = (k) => k % 16;
  row = (k) => Math.floor(k / 16);
  place(k) {
    return [this.sheet[0] + (this.col(k) - 7.5) * CW, this.sheet[1] + 5 * CH + (this.row(k) - 9.5) * CH];
  }
  /** Who is moved when. The watches come from under the globe, handful after handful, the farthest first; each is pushed and stops by friction. */
  put() {
    const { globe: g, tall } = this,
      roll = dice(23),
      from = tall ? [0, 0.45] : [0.5, 0],
      heaps = new Map();
    for (let k = 0; k < this.n; k++) {
      const key = tall ? Math.floor(this.col(k) / 4) + 4 * Math.floor(this.row(k) / 2) : Math.floor(this.col(k) / 2) + 8 * Math.floor((this.row(k) + 1 - (Math.floor(this.col(k) / 2) % 2)) / 4);
      heaps.set(key, [...(heaps.get(key) ?? []), k]);
    }
    const far = (l) => l.reduce((a, k) => a + (tall ? this.place(k)[1] : this.place(k)[0]), 0) / l.length,
      order = [...heaps.values()].map((l) => [far(l) + roll.between(-60, 60), l]).sort((a, c) => c[0] - a[0]),
     every = 1.35 / order.length;
    this.lands = [];
    order.forEach(([, some], j) => {
      const hand = [g.x + g.r * (from[0] + (tall ? roll.between(-0.4, 0.4) : 0)), g.y + g.r * (from[1] + (tall ? 0 : roll.between(-0.4, 0.4)))];
      const mid = [0, 1].map((i) => some.reduce((a, k) => a + this.place(k)[i], 0) / some.length),
        push = roll.between(1.6, 3.6);
      // in the hand they lie close together
      for (const k of some) {
        const [X, Y] = this.place(k),
          x = hand[0] + 0.5 * (X - mid[0]),
          y = hand[1] + 0.5 * (Y - mid[1]),
          m = shove({ to: [X - x, Y - y], push: push * roll.between(0.85, 1.15), turn: roll.between(-0.4, 0.4), spin: roll.between(-0.035, 0.035) }),
          at = LAND + 0.05 + every * j + roll.between(0, 0.05);
        this.lands[k] = { at, T: at + m.T, spin: m.at(m.T).spin, pose: (t) => ((o) => [x + o.x, y + o.y, o.spin])(m.at(t - at)) };
      }
    });
    // which watches are set anew after the correction, and when: a hand goes from one to the next
    const who = this.walk(...this.errors),
      gap = 0.85 / who.length;
    this.anew = new Map(who.map((k, j) => [k, { at: FIX[1][1] + 0.2 + gap * j, run: anew(this.errors[0][k], this.errors[1][k]) }]));
  }
  /** The watches that a change concerns, in the order of a hand that always takes the next one near by. */
  walk(was, will) {
    const left = this.trips.map((_, k) => k).filter((k) => was[k] !== will[k]),
      out = [];
    let [x, y] = this.place(144);
    while (left.length) {
      const d = left.map((k) => ((p) => Math.hypot(p[0] - x, p[1] - y) + 26 * chance(k, 3))(this.place(k))),
        [k] = left.splice(d.indexOf(Math.min(...d)), 1);
      [x, y] = this.place(k);
      out.push(k);
    }
    return out;
  }
  /** How watch k lies in the sheet at time t of the film: how wrong it shows, which side is up. */
  shows(k, t) {
    const a = this.anew.get(k);
    if (a && t >= a.at) return a.run.at(t - a.at);
    const e = this.errors[0][k];
    return { e, side: +!!e };
  }
  /** The same in your turn. */
  yours(k) {
    const { runs, time } = this.hand,
      r = runs[k];
    if (this.calm) {
      const e = this.N.wrong(this.trips[k], this.hand.h);
      return { e, side: +!!e };
    }
    return r ? r.run.at(time - r.at) : { e: 0, side: 0 };
  }
  /** How many watches lie in the sheet with their light side up. */
  bad(t) {
    return this.trips.filter((_, k) => t >= this.lands[k].at && this.shows(k, t).side > 0.5).length;
  }
  /** Hours of all notes at time t. A note is corrected as its thread is pulled, and the clocks follow in the same moment. */
  notes(t) {
    if (t >= END) return this.calm ? this.hand.h : this.hand.q;
    const { old, right } = this.N;
    return old.map((h, k) => {
      const i = this.old.indexOf(k);
      return i < 0 ? h : mix(h, right[k], this.mends(i, t));
    });
  }
  mends(i, t) {
    return clamp(reach(t - FIX[i][0] - 0.15, 1.2, 0));
  }
  least(h) {
    const key = h.join();
    return this.seen?.[0] === key ? this.seen[1] : (this.seen = [key, least(this.N, h)])[1];
  }
  /** How the clocks of the cities are set when the notes fit best, and what still does not fit. */
  fit(h) {
    const key = h.join();
    return this.best?.[0] === key ? this.best[1] : (this.best = [key, fitted(this.N, h)])[1];
  }
  /** The red hour as a thing of its length that goes round: its end is x hours of the way from Basel. The part of it that has passed a city is what the clock of
   * this city was turned. Gives how the clocks are set, and where the red lies on each line. */
  train(x) {
    const { track, ways, globe: g } = this,
      r = CLOCK[0] * (this.tall ? 1.25 : 1),
      turn = this.N.city.map(() => 0),
      pos = this.N.links.map(() => 0.5);
    let from = 0,
      now = -1;
    for (let i = 0; from < x + 1; i++) {
      const { to, k, there } = track[i % 3],
        whole = (ways[k].long * Math.PI * g.r * 1.06) / 180,
        long = (whole * (1 - 2 * Math.min(0.3, (0.92 * r) / whole))) / HOUR,
        u = clamp((x - from) / (long - 1));
      if (x < from + long) now = now < 0 ? i : now;
      if (now < 0 || i <= now + 1) pos[k] = there ? u : 1 - u;
      from += long;
      turn[to] -= clamp(x + 1 - from) * this.hour;
    }
    return { turn, pos };
  }
  /** The middle of line i on the way of the red hour, i counted from Basel. */
  halfway(i) {
    const { track, ways, globe: g } = this,
      r = CLOCK[0] * (this.tall ? 1.25 : 1);
    let from = 0;
    for (let j = 0; ; j++) {
      const whole = (ways[track[j % 3].k].long * Math.PI * g.r * 1.06) / 180,
        long = (whole * (1 - 2 * Math.min(0.3, (0.92 * r) / whole))) / HOUR;
      if (j === i) return from + (long - 1) / 2;
      from += long;
    }
  }
  /** How far the red hour is on its way at time t: first through São Paulo, slowly through New York, then once round. */
  along(t) {
    const [a, c, d] = [1, 2, 5].map((i) => this.halfway(i));
    if (t < SECOND) return a * glide(t, FIRST, FIRST + 1.35);
    if (t < GOES) return mix(a, c, steady(t, SECOND, GOES));
    return mix(c, d, steady(t, GOES, GONE_ROUND));
  }
  /** By how many hours each clock is set away from the real time, at time t of the film; the clocks of the try are in `mine`. */
  turns(t) {
    const none = this.N.city.map(() => 0),
      go = (from, to, u) => from.map((v, i) => mix(v, to[i], u));
    if (t < TRY) return none;
    if (t < STAYS && this.mine) return go(this.mine.turn, this.train(this.halfway(1)).turn, reach(t - FIRST, 1.35, 0));
    const at = this.train(this.along(t)).turn;
    if (t < EVEN) return at;
    // Basel stays, and the hour is shared by the three lines
    const best = none.map((_, i) => at[BASEL] - (i === YORK ? 1 / 3 : i === PAULO ? 2 / 3 : 0) * this.hour);
    return go(go(at, best, reach(t - EVEN, 1, 0)).map((v, i) => (this.route.includes(i) ? v : 0)), none, this.mends(0, t));
  }
  /** How many hours the note k does not fit the clocks at its two ends. */
  rest(k, turn, h) {
    const { s, t, real } = this.N.links[k];
    return turn[t] - turn[s] + real - h[k];
  }
  /** Where the red lies on line k at time t of the film: 0 at its first end, 1 at the other. */
  lies(k, t) {
    const { s, t: e } = this.N.links[k];
    if (!this.loop.includes(k)) return 0.5;
    if (t < STAYS && this.mine && t > TRY) return mix(this.mine.pos[k], this.train(this.halfway(1)).pos[k], reach(t - FIRST, 1.35, 0));
    const at = this.train(t < TRY ? 0 : this.along(t)).pos[k];
    // the line that gets its share from both sides
    return t < EVEN ? at : mix(s === PAULO || e === PAULO ? 0.5 : at, 0.5, reach(t - EVEN, 1, 0));
  }
  /** What the globe has on top at time t. */
  middle(t) {
    const { city } = this.N,
      home = [city[0].lon, city[0].lat];
    if (t < PULL) {
      let at = home;
      LEGS.forEach(([a, z], i) => {
        if (t >= a) at = this.fly(this.route[i], this.route[(i + 1) % 3], rolls(t, a + 0.12, z)).slice(0, 2);
      });
      return t > AWAY ? between(at, this.mid3, dolly(part(t, AWAY + 0.2, ROUND))) : at;
    }
    if (t < END) return between(this.mid3, MID, dolly(part(t, PULL, WIDE)));
    const h = this.hand,
      g = h.go;
    if (g?.to) return between(g.from, g.to, rolls(h.time, g.at, g.at + g.T));
    if (g) return [g.lon.at(h.time - g.at), g.lat.at(h.time - g.at)];
    return [h.lon, h.lat];
  }
  /** How the clock of a city lies on the globe: twelve is up the page, and it leans towards us, so that it can be read. */
  leans(m, lon, lat) {
    const n = this.over(m, lon, lat)[3],
      q = [n[0], n[1], Math.max(0.2, n[2]) + 1.4],
      l = Math.hypot(...q),
      [x, y, z] = q.map((v) => v / l),
      k = Math.hypot(1 - x * x, x * y, x * z),
      [ax, ay, az] = [(1 - x * x) / k, (-x * y) / k, (-x * z) / k];
    return { ax, ay, az, bx: y * az - z * ay, by: z * ax - x * az, bz: x * ay - y * ax };
  }
  at(t, { idle = 0, calm = false, trying = null } = {}) {
    this.idle = idle;
    this.calm = calm;
    this.trying_ = trying === 0;
    if (trying === null && t < TRY - 0.01) {
      this.mine = null;
      if (this.trial.time) this.again();
    }
    const { N, dials, globe: g, hand, tall, trial, route, loop } = this,
      yours = t >= END,
      cam = yours ? (calm ? this.end : shot(this.look, hand.time)) : shot(this.shots, t),
      m = turned(...this.middle(t)),
      notes = this.notes(t),
      words = [],
      px = 1 / cam.zoom,
      off = dolly(part(t, AWAY + 0.2, ROUND)), // 0: with the watch, 1: over the three cities
      back = dolly(part(t, PULL, WIDE)), // 1: the whole globe and the sheet
      crowd = part(back, 0.3, 0.8), // the other cities
      bare = reach(t - BARE, 0.4, 0) - reach(t - TAGS, 0.4, 0), // 1: the tags are away
      size = tall ? CLOCK.map((v) => 1.25 * v) : CLOCK,
      r = mix(...size, back),
      hint = this.trying_ && !trial.acts && !calm && idle > HINT ? 0.1 * Math.sin(5 * (idle - HINT)) * clamp(1 - (idle - HINT) / 1.4) : 0,
      turn = this.trying_ ? trial.turn.map((v, i) => v + (i === PAULO ? hint : 0)) : yours ? (calm ? this.fit(hand.h).turn : hand.turn ?? this.turns(END - 0.001)) : this.turns(t);
    /* the cities and their clocks: the three of the first trip, later all of them */
    this.near = [];
    N.city.forEach((c, i) => {
      const own = N.start + c.h - 1 + turn[i],
        mine = route.includes(i),
        here = mine ? 1 : crowd,
        n = this.over(m, c.lon, c.lat)[3],
        lies = this.leans(m, c.lon, c.lat),
        // it leans, so its lower edge must not go into the ground
        up = lies.bx * n[0] + lies.by * n[1] + lies.bz * n[2],
        [x, y, z] = this.over(m, c.lon, c.lat, 0.02 + (Math.hypot(up, lies.ax * n[0] + lies.ay * n[1] + lies.az * n[2]) * r + (0.55 * r * r) / g.r) / g.r);
      dials.set(i, { x, y, z, r, ...lies, hour: Hour(own), minute: ((own % 1) + 1) % 1, wrong: 0, off: 0, dark: 0, strap: 0, up: 2, shade: 0.8, alpha: here });
      if (mine) this.near[i] = [x, y, z, r];
      const letters = mix(mix(tall ? 22 : 32, tall ? 19 : 27, off), tall ? 14 : 19, back) * px,
        clear = here * clamp((n[2] - 0.08) * 12) * mix(clamp((n[2] - 0.9) * 20), 1, off),
        // with three cities the names keep clear of the lines
        wide = 0.52 * letters * c.n.length,
        aside = i === BASEL ? (tall ? [0, -r - 0.35 * letters] : [r + 0.5 * wide + 0.4 * letters, 0.3 * letters]) : i === YORK ? [-0.3 * r, -r - 0.4 * letters] : [0, 1.12 * r + 0.85 * letters],
        under = [0, 1.12 * r + 0.85 * letters],
        u = mine ? off * (1 - back) : 0;
      if (clear > 0) words.push({ s: c.n, x: x + mix(under[0], aside[0], u), y: y + mix(under[1], aside[1], u), z: z - 0.02 * r, size: letters, align: 0.5, alpha: clear, top: off > 0.5 });
    });
    /* the threads, and the red on them: an hour is always equally long */
    const flown = LEGS.map(([a, z]) => rolls(t, a + 0.12, z)),
      reds = [];
    let later = 0;
    g.turn = m;
    const threads = N.links.map((l, k) => {
      const j = loop.indexOf(k),
        there = j >= 0 && l.s === route[j],
        o = { colour: BLUE.map((v, i) => mix(v, PALE[i], j < 0 ? 0.75 : 0.6 * back)), alpha: 1, width: j < 0 ? 1.5 : mix(3, 1.8, back), from: 0, to: 1, sway: 0 };
      if (j >= 0) {
        // the watch takes the thread with it, loose; there it is pulled tight
        // the first line lies there from the beginning
        const out = j === loop.indexOf(this.track[2].k) ? 1 : flown[j];
        Object.assign(o, { alpha: +(out > 0.001), sway: out === 1 && flown[j] < 1 ? 0 : 0.06 * (1 - TIGHT.at(t - LEGS[j][1])) });
        [o.from, o.to] = there ? [0, out] : [1 - out, 1];
      } else {
        const n = 0.03 * later++ + 0.03 * chance(k),
          at = THREADS + n;
        o.to = reach(t - at, 0.36, 0);
        o.alpha = +(o.to > 0.001);
        o.sway = 0.03 * (1 - TIGHT.at(t - at - 0.3));
      }
      if (yours && k === hand.pick) Object.assign(o, { colour: BLUE, width: 3 });
      // the red
      const whole = (this.ways[k].long * Math.PI * g.r * 1.06) / 180,
        edge = Math.min(0.3, (0.92 * r) / whole),
        shown = t < HOUR_ ? 0 : j >= 0 ? reach(t - HOUR_, 0.6, 0) : reach(t - KNOWS, 0.5, 0),
        rest = Math.abs(yours && !calm && hand.rest ? hand.rest[k] : yours ? this.fit(notes).rest[k] : this.rest(k, turn, notes)) * shown,
        long = Math.min(1 - 2 * edge, (rest * HOUR) / whole),
        from = edge + (1 - 2 * edge - long) * (this.trying_ ? trial.pos[k] : t >= PULL ? 0.5 : this.lies(k, t));
      reds.push({ colour: RED, alpha: +(rest > 0.004), width: mix(tall ? 8 : 12, tall ? 5 : 7, back), from, to: from + long, sway: o.sway });
      return o;
    });
    g.links = [...threads, ...reds];
    /* the paper tags beside the threads: what a note says */
    for (let i = 0; i < 9; i++) this.cards.set(i, { alpha: 0 });
    this.tag = this.phone_ = null;
    this.off = [];
    g.pull = null;
    if (t < PULL + 0.4)
      LEGS.forEach(([, z], i) => {
        const [k, fwd] = this.link(route[i], route[(i + 1) % 3]),
          // the first note is there before you leave, and goes with you
          near = i ? 1 - NEARBY / this.ways[k].long : mix(0.27, 1 - NEARBY / this.ways[k].long, flown[0]),
          u = mix(fwd ? near : 1 - near, 0.5, off),
          from = i ? z : 1.5,
          hang = HANG.at(t - from) * (1 - bare) * (1 - part(t, PULL, PULL + 0.3) ** 2),
          mended = k === this.old[0],
          a = FIX[0][0],
          pull = mended && t > a ? 26 * (t < FIX[0][1] ? reach(t - a, FIX[0][1] - a, 0) : 1 - TIGHT.at(t - FIX[0][1])) : 0;
        if (t > from) this.slip(i, { k, u, s: (fwd ? 1 : -1) * Math.round(notes[k]), hang, aside: off * (tall ? 30 : 46), pull, size: mix(tall ? 22 : 30, tall ? 18 : 27, off) * px, pitch: cam.pitch }, m, px);
        if (mended && t >= a && t < FIX[0][1] + TIGHT.T) g.pull = this.pulled;
      });
    else if (t > MANY && t < PHOTOS) {
      const k = this.old[1],
        [a, z] = FIX[1],
        pull = 26 * (t < z ? reach(t - a, z - a, 0) : 1 - TIGHT.at(t - z));
      if (t > a - 0.38) this.slip(0, { k, u: OLD, s: Math.round(notes[k]), hang: HANG.at(t - a + 0.38) * (1 - part(t, z + 1.2, z + 1.5) ** 2), pull, size: (tall ? 17 : 21) * px }, m, px);
      if (t >= a && t < z + TIGHT.T) g.pull = this.pulled;
    }
    if (yours) {
      const tug = this.touched || calm ? 0 : 26 * (idle < HINT + 0.4 ? reach(idle - HINT, 0.4, 0) : 1 - TIGHT.at(idle - HINT - 0.4));
      this.slip(0, { k: hand.pick, u: hand.at, s: hand.h[hand.pick], hang: calm ? 1 : hand.ready ? HANG.at(hand.time - hand.since) : 0, pull: hand.pull + tug, size: (tall ? 15 : 20) * px }, m, px);
      g.pull = this.pulled;
    }
    if (yours ? !calm && hand.time < OVER[1] : t > PHOTOS) this.prints(yours ? END : t, words, px);
    // no name behind a tag
    if (back > 0.5)
      for (const [a, c, z, half] of this.tagged())
        for (const w of words) if (w.z && Math.abs(w.x - a) < half * 2 && Math.abs(w.y - c - 0.02 * z) < half * 1.2) w.alpha = 0;
    /* the watch we go with; then a hand takes it away */
    const w = N.city.length;
    if (t < AWAY + 0.45) {
      const walk = N.walk(route);
      let hour = walk[0],
        up = 0,
        out = 1;
      LEGS.forEach(([a, z], i) => {
        if (t < a) return;
        hour = walk[i] + crown(walk[i + 1] - walk[i], 0.07).at(t - SET[i]);
        // a hand lifts it, holds it over the city that comes, and puts it down
        const lift = reach(t - a, 0.4, 0),
          down = part(t, z - 0.12, z);
        up = (0.05 + this.fly(route[i], route[(i + 1) % 3], flown[i])[2]) * lift * (1 - down * down);
        out = 1 - 0.75 * lift * (1 - reach(t - z + 0.45, 0.45, 0));
      });
      const red = anew(0, this.hour).at(t - RED_),
        gone = t < AWAY ? { x: 0, y: 0 } : drawn([90, 640], 0.45).at(t - AWAY);
      this.watch(w + this.n, NEAR, { x: g.x + BESIDE * out + gone.x, y: g.y + gone.y, z: this.top + (0.016 + up) * g.r, spin: 0, up: 3 + up * g.r, strap: 2.15, e: t < RED_ ? 0 : this.hour, side: red.side, wedge: red.e, hour: t < RED_ ? hour : undefined });
    } else dials.set(w + this.n, { alpha: 0 });
    for (let k = 0; k < this.n; k++) {
      const l = this.lands[k];
      if (t < l.at) dials.set(w + k, { alpha: 0 });
      else {
        const [x, y, spin] = yours || t >= l.T ? [...this.place(k), l.spin] : l.pose(t);
        this.watch(w + k, SMALL, { x, y, z: 1.2 + (t < l.T ? 0.004 * k : 0), spin, up: 1.2, strap: 1.55, ...(yours ? this.yours(k) : this.shows(k, t)) });
      }
    }
    /* the one number: beside the three cities, then over the sheet */
    const first = part(t, NUMBER, NUMBER + 0.25) * (1 - part(t, PULL, PULL + 0.25)),
      second = yours ? 1 : part(t, KNOWS, KNOWS + 0.25) * +(t < TURNS);
    if (first > 0) {
      const { x, y, size: big } = this.inside_,
        v = least(this.three, loop.map((k) => notes[k]));
      large(words, number(v), x, y, big, { z: this.three_.z, colour: v < 5e-10 ? 'blue' : 'red', alpha: first, top: true });
      words.push({ s: NAME, x, y: y - 0.86 * big, z: this.three_.z, size: 0.25 * big, align: 0.5, colour: v < 5e-10 ? 'blue' : 'red', alpha: first, top: true });
    }
    if (second > 0) {
      const v = this.least(yours ? notes : this.counted(t)),
        [x, y] = this.over_;
      words.push({ s: number(v), x, y, size: this.big, align: 1, colour: v < 5e-10 ? 'blue' : 'red', alpha: second });
      words.push({ s: NAME, x: x - 16 * CW + 6, y, size: 0.42 * this.big, colour: v < 5e-10 ? 'blue' : 'red', alpha: second });
    }
    const tell = this.trying_ ? this.guess() : yours ? this.tell() : null,
      say = tell ? { text: tell, alpha: 1, key: this.aloud(tell), loud: this.aloud(tell) } : saying(this.lines, t);
    return { cam, globe: g, ...(this.phone_ && { phone: this.phone_ }), dials, cards: this.cards, words, say, live: (yours || this.trying_) && !calm && !this.touched && idle < HINT + 2, layer: this.layer, white: sink(white(tall, Math.max(back, 0.68 * off)), this.low, glide(t, END - 0.6, END)) };
  }
  /** Three photos of one wide view lie askew. The notes between them say how far to turn; then a hand turns them and pushes them together. */
  prints(t, words, px) {
    const { wide: W, photo, tall } = this,
      H = 0.62 * W,
      x0 = photo.x,
      y0 = photo.y,
      far = tall ? [[-0.4, 0.56], [0, -0.5], [0.42, 0.6]] : [[-0.68, 0.17], [0, -0.17], [0.68, 0.19]],
      at = far.map(([x, y], i) => {
        const u = clamp(reach(t - JOIN - [0.22, 0, 0.4][i], 0.9, 0.02));
        return [x0 + W * mix(x, (i - 1) * (0.5 - SHARE / 2), u), y0 + W * mix(y, tall ? 0.06 : 0.02, u), (TILTS[i] * (1 - u) * Math.PI) / 180];
      }),
      size = (tall ? 19 : 24) * px,
      gone = 1 - reach(t - JOIN, 0.3, 0);
    at.forEach(([x, y, spin], i) => {
      this.cards.set(3 + i, { x, y, z: 2 + i, w: SHARE * W, h: H, spin, axis: 0, turn: 0, shade: gone, edge: gone, alpha: 1, ink: 1, front: picture(1, i) });
      const j = (i + 1) % 3,
        [X, Y] = at[j],
        long = Math.hypot(X - x, Y - y);
      this.cards.set(6 + i, { x: (x + X) / 2, y: (y + Y) / 2, z: 0.6, w: long, h: 2.4 * px, spin: Math.atan2(Y - y, X - x), axis: 0, turn: 0, shade: 0, alpha: +(gone > 0.02), ink: 1, front: picture(1, 3) });
      if (gone > 0.02) this.cards.set(i, { x: (x + X) / 2, y: (y + Y) / 2, z: 9, w: size * 2.62, h: size * 2.32, axis: Math.PI / 2, turn: (90 * (1 - gone) * Math.PI) / 180, shade: 0, alpha: 1, ink: 1, front: picture(0, this.tags.indexOf(`${Math.abs(TILTS[i] - TILTS[j])}\u00b0|`)) });
    });
    this.phone_ = { x: x0, y: y0 + (tall ? 0.06 : 0.02) * W, z: -5, w: W + 14, h: H + 14, r: 20, under: true };
    const alpha = part(t, FITS - 0.3, FITS - 0.05),
      big = 0.17 * W;
    if (alpha > 0) {
      words.push({ s: NAME, x: x0 - 0.08 * big, y: y0 - H / 2 - (tall ? 0.16 : 0.09) * W, size: 0.42 * big, align: 1, colour: 'blue', alpha });
      words.push({ s: '0', x: x0 + 0.3 * big, y: y0 - H / 2 - (tall ? 0.16 : 0.09) * W, size: big, colour: 'blue', alpha });
    }
  }
  /** The notes for the number: it follows when the last watch is set anew. */
  counted(t) {
    const k = this.old[1],
      end = Math.max(...[...this.anew.values()].map((o) => o.at + o.run.T));
    return this.stages[0].map((h, i) => (i === k ? mix(h, this.N.right[k], part(t, end, end + 0.25)) : h));
  }
  /** A watch of radius R lies there, or is being turned over about its strap. side: 0 dark, 1 light. */
  watch(i, R, { x, y, z, spin, up, strap, e, side, hour, wedge = e }) {
    const start = this.N.start,
      a = Math.PI * side - (side >= 0.5 ? Math.PI : 0),
      r = R * Math.abs(Math.sin(a)),
      [c, s] = [Math.cos(spin), Math.sin(spin)];
    this.dials.set(i, {
      x, y, z: z + r, r: R, ax: c * Math.cos(a), ay: s * Math.cos(a), az: Math.sin(a), bx: -s, by: c, bz: 0,
      strap, alpha: 1, hour: Hour(hour ?? start + e), minute: (((start + e) % 1) + 1) % 1, wrong: hour === undefined ? -wedge : 0, off: 0, dark: side >= 0.5 ? 0 : 1, up: up + r, shade: 1,
    });
  }
  /** Tag i, at u of thread k: what its note says, how far it has swung out (0: seen from its edge), how far it lies beside the thread, away from the middle
   * of the globe, and how far the hand pulls it up the page, both in pixels. */
  slip(i, { k, u, s, hang, aside = 0, pull = 0, size, pitch = 0 }, m, px) {
    const w = this.ways[k],
      g = this.globe,
      [x0, y0, z, n] = this.over(m, ...w.at(u), height(w, u) + 0.02),
      l = Math.hypot(x0 - g.x, y0 - g.y) || 1,
      x = x0 + ((x0 - g.x) / l) * aside * 1.25 * px,
      y = y0 + ((y0 - g.y) / l) * aside * px,
      by = -pull * px,
      alpha = clamp((n[2] + 0.02) * 12) * +(Math.abs(hang) > 0.02);
    if (alpha > 0.5) this.off.push(by);
    this.pulled = { k, u, by: [0, by, 0] };
    this.tag = [x, y + by, z];
    this.cards.set(i, { x, y: y + by, z: z + 1.5, w: size * 2.62, h: size * 2.32, axis: Math.PI / 2, turn: ((90 * (1 - hang) + 0.8 * pitch) * Math.PI) / 180, shade: 0, alpha, front: picture(0, Math.max(0, this.tags.indexOf(said(s)))), ink: 1 });
  }
  /** Where the tags lie: x, y, z, and half their width. */
  tagged() {
    return [0, 1, 2].map((i) => this.cards.read(i)).filter((c) => c.alpha > 0.5).map((c, i) => [c.x, c.y - this.off[i], c.z, c.w / 2]);
  }

  /** The card of the home sheet, a watch, turns into the one that we go with. */
  get door() {
    const { x, y } = this.globe;
    return { x: x + BESIDE, y, z: this.top, w: 3.2 * NEAR };
  }

  /* ---------- the try: the clocks of the three cities ---------- */
  /** How many minutes are red on the three lines together. */
  red(turn = this.trial.turn) {
    return Math.round(60 * this.loop.reduce((a, k) => a + Math.abs(this.rest(k, turn, this.N.old)), 0));
  }
  guess() {
    const { acts, pick, turn } = this.trial,
      all = this.red();
    if (!acts) return 'Turn the clocks. Can you make<br>all the red go away?';
    if (all > 61) return 'Now more than one hour is red.<br>Try the other way.';
    return turn.some((v) => Math.abs(v) > 0.02) ? 'The red moves to another line.<br>Together it is still one hour.' : 'The red is back. It is still one hour.';
  }
  /** After the try the film goes on from there. */
  drop() {
    const { turn, pos } = this.trial;
    this.mine = turn.some((v) => v) ? { turn: [...turn], pos: [...pos] } : null;
    this.trying_ = false;
    this.again();
  }
  /** The red on the lines of this clock comes to it. */
  calls(v) {
    const { N, trial } = this;
    trial.want = trial.pos.map((p, k) => (N.links[k].s === v ? 0 : N.links[k].t === v ? 1 : p));
    // where there is nothing yet, it need not come from anywhere
    trial.pos = trial.pos.map((p, k) => (Math.abs(this.rest(k, trial.turn, N.old)) < 0.004 ? trial.want[k] : p));
  }
  /** Clock v goes by so many hours, by itself: after a tap, or a key. */
  sets(v, by) {
    const { trial } = this;
    this.calls(v);
    trial.to = { v, at: clamp((trial.to?.v === v ? trial.to.at : trial.turn[v]) + by, -3, 3) };
    trial.acts++;
    trial.since = trial.time;
    this.touched = true;
  }

  /* ---------- your turn: the notes of all lines ---------- */
  /** How many watches are wrong with these notes. */
  wrong(h) {
    return this.trips.filter((c) => this.N.wrong(c, h)).length;
  }
  tell() {
    const { N } = this,
      { h, moved } = this.hand,
      n = this.wrong(h),
      other = N.links.map((_, k) => k).filter((k) => h[k] !== N.right[k]);
    if (!moved) return 'All 160 round trips fit. Pull a line to change<br>its note. Can the number stay at 0?';
    if (n) {
      const first = `The number is not 0: ${b(n)} round trip${n === 1 ? ' does' : 's do'} not fit.`,
        [k] = other,
        lone = [N.links[k].s, N.links[k].t].find((v) => N.links.filter((l) => l.s === v || l.t === v).length === 2);
      return other.length === 1 && lone !== undefined ? `${first}<br>Now change ${N.city[lone].n}'s other note.` : first;
    }
    if (!other.length) return 'The number is 0: all 160 round trips fit.';
    // all notes fit, but not to the real time: some clocks are set differently
    const { turn } = this.fit(h),
      off = turn.map((v) => Math.round(2 * face(v - turn[0])) / 2),
      who = off.map((_, i) => i).filter((i) => off[i]);
    return `The number is 0 again: all 160 round trips fit.<br>${who.length === 1 ? `${N.city[who[0]].n}'s clock just goes ${hours(off[who[0]])} ${off[who[0]] > 0 ? 'ahead' : 'behind'}.` : 'Only some clocks are set differently now.'}`;
  }
  /** What is read aloud: with the keys also which clock or line it is, and what it says. */
  aloud(text) {
    const { N } = this;
    let who = '';
    if (this.trying_ && this.trial.pick >= 0) {
      const v = this.trial.pick;
      who = `${N.city[v].n}: ${time(N.start + N.city[v].h - 1 + (this.trial.to?.v === v ? this.trial.to.at : this.trial.turn[v]))}. `;
    } else if (!this.trying_ && this.keys) {
      const { pick, h } = this.hand,
        l = N.links[pick],
        s = h[pick];
      who = `${N.city[l.t].n}: ${s ? `${hours(s)} ${s > 0 ? 'ahead of' : 'behind'}` : 'the same time as'} ${N.city[l.s].n}. `;
    }
    return (who + text).replace(/<br>/g, ' ').replace(/<\/?b>/g, '');
  }
  tick(dt, t) {
    if (this.trying_) return this.ticks(dt);
    const h = this.hand;
    if (t < END) {
      if (h.time) this.fresh();
      return false;
    }
    h.time += dt;
    if (this.calm) {
      h.q = [...h.h];
      h.pull = 0;
      return false;
    }
    // first the sentence to keep goes to its place; then the tag swings out
    if (!h.ready && h.time < OVER[1] + 0.1) return true;
    if (!h.ready) this.follow();
    let live = h.time - h.since < HANG.T || h.runs.some((r) => h.time < r.at + r.run.T);
    const near = (v, to) => (Math.abs(to - v) < 0.003 ? to : ((live = true), v + (to - v) * (1 - Math.exp(-dt * 10)))),
      best = this.fit(h.h);
    h.q = h.q.map((v, k) => near(v, h.h[k]));
    h.turn = (h.turn ?? best.turn).map((v, i) => near(v, v + face(best.turn[i] - v)));
    h.rest = (h.rest ?? best.rest).map((v, k) => near(v, best.rest[k]));
    if (!h.held && (h.pull || h.v)) {
      [h.pull, h.v] = spring([h.pull, h.v], 0, dt, 4.2, 0.3);
      if (Math.abs(h.pull) < 0.2 && Math.abs(h.v) < 6) h.pull = h.v = 0;
      live = true;
    }
    if (h.go) {
      if (h.time > h.go.at + h.go.T) {
        [h.lon, h.lat] = this.middle(t);
        h.go = null;
      }
      live = true;
    }
    return live;
  }
  ticks(dt) {
    const h = this.trial;
    h.time += dt;
    let live = h.acts > 0 && h.time < h.since + 5.2;
    if (h.want) h.pos = h.pos.map((p, k) => (Math.abs(p - h.want[k]) < 0.004 ? h.want[k] : ((live = true), p + (h.want[k] - p) * (1 - Math.exp(-dt * 13)))));
    if (h.to) {
      const d = h.to.at - h.turn[h.to.v];
      h.turn[h.to.v] += Math.sign(d) * Math.min(Math.abs(d), dt * 0.55);
      if (!d) h.to = null;
      live = true;
    }
    return live;
  }
  /** Every watch that the notes now make wrong in another way is set anew, one after the other. */
  follow() {
    const h = this.hand;
    if (!h.ready) h.since = h.time;
    h.ready = true;
    const was = this.trips.map((_, k) => h.runs[k]?.to ?? 0),
      will = this.trips.map((c) => this.N.wrong(c, h.h)),
      who = this.walk(was, will),
      gap = Math.min(0.045, 1.2 / who.length);
    who.forEach((k, j) => {
      h.runs[k] = { at: h.time + 0.12 + gap * j, run: anew(Math.round(this.yours(k).e), will[k]), to: will[k] };
    });
  }

  /* ---------- the hand ---------- */
  /** The clock of the first trip that is under the pointer, or -1. */
  clock(e, lens) {
    const near = this.route.map((v) => {
      const [x, y, z, r] = this.near[v],
        [a, c, k] = lens.see(x, y, z);
      return [Math.hypot(a - e.clientX, c - e.clientY) / Math.max(34, r * k * 1.25), v];
    });
    const [d, v] = near.sort((a, c) => a[0] - c[0])[0];
    return d < 1 ? v : -1;
  }
  /** The line under a point of the screen: [which, how far along it], or 'globe', or null. */
  find(e, lens) {
    const m = this.globe.turn,
      own = this.tag && lens.see(...this.tag);
    if (own && Math.abs(own[0] - e.clientX) < 40 && Math.abs(own[1] - e.clientY) < 24) return [this.hand.pick, this.hand.at];
    let best = null,
      far = 26;
    this.ways.forEach((w, k) => {
      for (let u = 0.12; u < 0.89; u += 0.02) {
        const [x, y, z, n] = this.over(m, ...w.at(u), height(w, u));
        if (n[2] < 0.12) continue;
        const [a, c] = lens.see(x, y, z),
          d = Math.hypot(a - e.clientX, c - e.clientY);
        if (d < far) [far, best] = [d, [k, u]];
      }
    });
    return best ?? (this.onBall(e, lens) ? 'globe' : null);
  }
  /** Another thread: its tag swings out. */
  choose(k, u) {
    const h = this.hand;
    Object.assign(h, { pick: k, at: u, since: h.time, pull: 0, v: 0 });
  }
  hover(e, lens, t) {
    if (this.trying_) return this.clock(e, lens) >= 0 ? 'grab' : '';
    if (t < END) return '';
    const f = this.find(e, lens);
    // the line under the mouse shows its note
    if (e.pointerType === 'mouse' && Array.isArray(f) && f[0] !== this.hand.pick) this.choose(...f);
    return f === 'globe' ? 'grab' : f ? 'ns-resize' : '';
  }
  down(e, lens, t) {
    if (this.trying_) {
      const v = this.clock(e, lens);
      if (v < 0) return false;
      const [x, y] = lens.see(...this.near[v]),
        h = this.trial;
      this.calls(v);
      Object.assign(h, { to: null, pick: -1, held: { v, x, y, last: Math.atan2(e.clientY - y, e.clientX - x), from: [e.clientX, e.clientY], far: 0 } });
      this.touched = true;
      return true;
    }
    const f = t >= END && this.find(e, lens),
      h = this.hand;
    if (!f) return false;
    [h.lon, h.lat] = this.middle(t);
    h.go = null;
    h.held = true;
    h.way = [];
    this.seize(e);
    h.ball = f === 'globe';
    if (!h.ball) {
      if (f[0] !== h.pick) this.choose(...f);
      else if (!h.pull) h.at = f[1];
      h.h0 = h.h[h.pick];
      this.touched = true;
      this.keys = false;
    }
    return true;
  }
  move(e, lens) {
    if (this.trying_) {
      // the minute hand goes with the finger: once round is an hour
      const { held: o, turn } = this.trial;
      o.far = Math.max(o.far, Math.hypot(e.clientX - o.from[0], e.clientY - o.from[1]));
      if (o.far < 5 || Math.hypot(e.clientX - o.x, e.clientY - o.y) < 6) return;
      const a = Math.atan2(e.clientY - o.y, e.clientX - o.x);
      let d = a - o.last;
      d -= 2 * Math.PI * Math.round(d / 2 / Math.PI);
      o.last = a;
      turn[o.v] = clamp(turn[o.v] + d / 2 / Math.PI, -3, 3);
      if (!this.trial.acts) this.trial.acts = 1;
      this.trial.since = this.trial.time;
      return;
    }
    const h = this.hand,
      [x, y] = h.from;
    if (h.ball) {
      this.spin(e, lens);
      h.way.unshift([e.timeStamp, h.lon, h.lat]);
      h.way.length = Math.min(h.way.length, 12);
      this.touched ||= Math.hypot(e.clientX - x, e.clientY - y) > 4;
      return;
    }
    // every 22 pixels are an hour
    const n = Math.round((y - e.clientY) / 22);
    h.pull = 110 * Math.tanh((y - e.clientY) / 110); // the farther, the harder it pulls back
    if (h.h0 + n !== h.h[h.pick]) this.set(h.h0 + n);
  }
  set(v) {
    const h = this.hand;
    // at most six hours either way: on the face of a clock no watch can be more wrong
    h.h[h.pick] = clamp(v, this.N.right[h.pick] - 6, this.N.right[h.pick] + 6);
    h.moved = true;
    this.follow();
  }
  up(e) {
    if (this.trying_) {
      const { held: o, turn } = this.trial,
        h = this.trial;
      h.held = null;
      if (o.far >= 5) {
        h.acts++;
        h.since = h.time;
      } else {
        // only touched: 20 minutes on, the way in which the red does not get longer
        const more = (by) => this.red(turn.map((v, i) => v + (i === o.v ? by : 0)));
        this.sets(o.v, more(1 / 3) <= more(-1 / 3) ? 1 / 3 : -1 / 3);
      }
      return;
    }
    const h = this.hand;
    h.held = false;
    if (!h.ball) return;
    // the globe is heavy: it goes on as fast as it was turned, and friction stops it
    const old = h.way.findLast(([t]) => e?.timeStamp - t < 100),
      dt = old ? (e.timeStamp - old[0]) / 1000 : 0;
    if (dt < 0.012 || this.calm) return;
    const v = [clamp((h.lon - old[1]) / dt, -400, 400), clamp((h.lat - old[2]) / dt, -400, 400)],
      all = Math.hypot(...v);
    if (all < 6) return;
    const go = (x, s, a, z) => ((c) => (c.back ? { T: 0, at: () => x } : c))(coast({ x, v: s, stop: (150 * Math.abs(s)) / all || 1, a, b: z })),
      [lon, lat] = [go(h.lon, v[0], -Infinity, Infinity), go(h.lat, v[1], -60, 70)];
    h.go = { at: h.time, lon, lat, T: Math.max(lon.T, lat.T) };
  }
  tap() {
    return false;
  }
  /** In the try 1, 2, 3 choose a clock, up and down turn it by 20 minutes; in your turn up and down change the note. */
  key(e, t) {
    const d = { ArrowUp: 1, ArrowDown: -1 }[e.key];
    if (this.trying_) {
      const h = this.trial;
      if (/^[123]$/.test(e.key)) h.pick = this.route[+e.key - 1];
      else if (d) this.sets((h.pick = h.pick < 0 ? PAULO : h.pick), d / 3);
      else return false;
      return true;
    }
    if (t < END) return false;
    if (d) {
      this.touched = this.keys = true;
      this.set(this.hand.h[this.hand.pick] + d);
    }
    return !!d;
  }
  next() {
    const h = this.hand,
      k = (h.pick + 1) % this.ways.length,
      to = this.ways[k].at(0.5),
      from = this.middle(END);
    this.choose(k, 0.5);
    h.go = { at: h.time, from, to: [to[0], clamp(to[1], -40, 40)], T: 1.1 };
    this.touched = this.keys = true;
  }
}
