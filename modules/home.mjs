/* The home page: a table beside the words, seen from low over it, and on it 160 prints of one work. The camera stands still. Now and then unseen hands lay the
 * prints of the next work over them, handful after handful; then all rests, and only what the work itself shows happens: some prints bleach, some get another
 * one put on them. What is covered is taken off the pile, so it never grows; while nothing moves nothing is drawn. The table follows the reader to the published
 * papers, and is what the camera goes down to when a film begins. README-stage.md says what a side is made of. */
import { $, still, load, loadJSON } from './frame.mjs';
import { Cards, camera, clamp, keepUp, lens, mix, picture, stage, travel } from './stage.mjs';
import { chance, glide, part, veiled } from './film.mjs';
import { dealt, develop, dolly, layOut } from './nature.mjs';

export const N = 160;
const CW = 96, // a place on the table, in units of the floor, and a print on it
  CH = 72,
  W = 88,
  H = 66,
  COLS = 16,
  ROWS = N / COLS,
  OWN = 4, // the sets of pictures before it belong to the film that is open
  FEW = 22, // so many prints get another one put on them at most
  BATH = 1.3, // so long a print bleaches or develops
  CALM = 0.8, // when the last print lies, all rests so long before something happens
  STAY = 5.4, // and so long a work lies there before the next one is laid over it
  BACK = 1.9,
  now = () => performance.now() / 1000;

/* ---------- a side, as a pure function of time ---------- */
/** The moments of a side with everything written out: { at, look, ink }. */
export function moments(list) {
  let look = Array(N).fill(-1),
    ink = Array(N).fill(1);
  return list.map((m) => ({ at: m.at, look: (look = m.look ?? look), ink: (ink = m.ink ?? ink) }));
}
const same = (a, b) => a.look.every((v, i) => v === b.look[i]) && a.ink.every((v, i) => Math.abs(v - b.ink[i]) < 0.02);
/** What happens on the table after a work was laid: steps { at, look, ink, put }. put: the places that get another print; where a work would change them all it is
 * the nearest few of them, the others stay as they are. What would only go back to the beginning is left out. order: the places, the nearest first. */
export function steps(M, order) {
  const out = [{ at: 0, look: M[0].look, ink: M[0].ink, put: [] }];
  for (const m of M.slice(1)) {
    const was = out.at(-1);
    if (same(m, M[0])) continue;
    let put = order.filter((i) => m.look[i] !== was.look[i]);
    if (put.length > 2 * FEW) put = put.slice(0, FEW);
    const on = new Set(put);
    out.push({ at: m.at, put, look: was.look.map((v, i) => (on.has(i) ? m.look[i] : v)), ink: m.ink.map((v, i) => (on.has(i) || m.look[i] === was.look[i] ? v : was.ink[i])) });
  }
  return out;
}
/** When something begins on place i in a step: every print has its own moment. */
const begins = (s, i) => 0.62 * s.at + 1.1 * chance(i, 2);
/** How strong the print on place i is, `t` seconds after all lay still: { ink, rough }. from: the step with which this print came; what would begin after
 * `until` does not begin, because another work was laid by then. */
export function strength(S, i, t, from = 0, until = Infinity) {
  let o = { ink: S[from].ink[i], rough: 0 };
  for (let k = from + 1; k < S.length; k++) {
    if (S[k].put.includes(i) || Math.abs(S[k].ink[i] - S[k - 1].ink[i]) < 1e-9 || begins(S[k], i) > until) continue;
    const u = develop(t - begins(S[k], i), 0, 1, BATH);
    o = { ink: mix(o.ink, S[k].ink[i], u.ink), rough: Math.max(o.rough, u.rough) };
  }
  return o;
}
/** All that happens is over so long after all lay still. */
export const lasts = (S) => (S.length > 1 ? 0.62 * S.at(-1).at + 1.1 + BATH : 0);

/* ---------- the table ---------- */
// where the prints lie: not one exactly in its row. A new one comes to lie exactly over the one before, so that this can be taken away
const X = Float64Array.from({ length: N }, (_, i) => ((i % COLS) + 0.5 - COLS / 2) * CW + 3.6 * (chance(i, 3) - 0.5)),
  Y = Float64Array.from({ length: N }, (_, i) => (Math.floor(i / COLS) + 0.5 - ROWS / 2) * CH - 40 + 3.2 * (chance(i, 5) - 0.5)),
  SPIN = Float64Array.from({ length: N }, (_, i) => 0.044 * (chance(i, 7) - 0.5)),
  ORDER = [...X.keys()].sort((a, b) => Math.hypot(X[a], Y[a]) - Math.hypot(X[b], Y[b])),
  hero = ORDER[0]; // the one to which the camera goes down
const sides = {}; // by the id of the work: { set, steps, card, first, ready }
const places = []; // where the table can stand: { slot, ids, chosen, box }
let room,
  onside = () => {},
  here = 0,
  last = 0,
  // on every place the prints that lie and fly there, the lowest first: { side, step (FIRST: the first thing of its film), move: { start, T, at(t) } or nothing }
  pile = Array.from({ length: N }, () => []),
  lies = {}, // when the last print of a side was down
  shown = null, // the side that is up, or coming
  since = 0, // when it lay there
  held = false,
  ready_ = false, // the first pictures are there
  slide = null, // on its way from one place to the other
  dive = null,
  pale = null, // since when all but the one bleach, because a film begins
  way = null, // back from a film
  running = false,
  timer = 0,
  hands = 0, // how often something was laid: never the same way twice
  raf = 0;
const FIRST = -1;

const side = (id) => (sides[id] ??= { set: OWN + Object.keys(sides).length });
/** Fetches a side; what has come is on the prints. */
export const ready = (id) =>
  (side(id).coming ??= Promise.all([loadJSON(`home/${id}.json`), load(`home/${id}.webp`).then((b) => createImageBitmap(new Blob([b], { type: 'image/webp' })))])
    .then(([d, all]) => {
      const s = side(id),
        w = Math.round(all.width / 16),
        h = Math.round((w * 3) / 4),
        n = 16 * Math.round(all.height / h),
        set = stage().pictures(s.set, { width: w, height: h, count: n });
      for (let i = 0; i < n; i++) set.set(i, (c) => c.drawImage(all, (i % 16) * w, Math.floor(i / 16) * h, w, h, 0, 0, w, h));
      set.ready();
      all.close();
      Object.assign(s, { steps: steps(moments(d.moments), ORDER), card: d.card, first: d.first, ready: true });
      again();
    })
    .catch((e) => {
      side(id).coming = null;
      throw e;
    }));

/** Where the hands are: on the visitor's side of the table, just outside the window. */
function edge() {
  const { box } = places[here],
    l = lens(over(), innerWidth, innerHeight, box.free),
    [x, , w] = box.free;
  return [0.8, 0.25].map((k) => l.touch(x + k * w, innerHeight + 30).slice(0, 2));
}
/** Hands lay prints on these places, from the moment `at`. Returns when the last one lies. */
function put(id, step, list, at, o) {
  const moves = layOut(list.map((i) => [X[i], Y[i]]), { hands: edge(), seed: ++hands, start: at, ...o });
  list.forEach((i, k) => pile[i].push({ side: id, step, move: moves[k] }));
  return Math.max(at, ...moves.map((m) => m.T));
}
/** What has not begun is forgotten. */
const forget = (t) => pile.forEach((p, i) => (pile[i] = p.filter((q) => !q.move || q.move.start <= t)));
/** A work is laid on the table, over what lies there. */
function turnTo(id, t = now()) {
  if (shown === id) return;
  if (sides[shown]) sides[shown].until = now() - (lies[shown] ?? Infinity) - CALM;
  shown = id;
  pale = null;
  forget(now());
  // at first the pictures of a side are fetched; until then nothing is laid
  side(id).wants = t + 0.05;
  since = Infinity;
  ready(id).catch(() => {});
}
function lay(t) {
  const s = sides[shown];
  if (!s?.ready || !s.wants || t < s.wants) return;
  s.wants = 0;
  s.until = Infinity;
  since = lies[shown] = put(shown, 0, [...X.keys()], t, { every: 0.2, size: 14 });
  s.steps.forEach((q, k) => q.put.length && put(shown, k, q.put, since + CALM + 0.62 * q.at, { every: 0.24, size: 3 }));
}
/** The print q on place i: what is on it, and where it is just now. */
function print(q, i, t) {
  const s = sides[q.side],
    o = q.move && t < q.move.T ? q.move.at(t) : { x: X[i], y: Y[i], z: 0, spin: 0, axis: 0, turn: 0, bend: 0, curl: 0 };
  o.spin += SPIN[i];
  let look = -1,
    shown_ = { ink: 1, rough: 0 };
  if (s?.ready) {
    if (q.step === FIRST) look = s.first ?? s.steps[0].look[s.card];
    else {
      look = s.steps[q.step].look[i];
      shown_ = strength(s.steps, i, still.matches ? 99 : t - (lies[q.side] ?? -99) - CALM, q.step, s.until);
      if (pale !== null && i !== hero) {
        const u = develop(t - pale - 0.35 * chance(i, 4), 0, 1, 0.8);
        shown_ = { ink: shown_.ink * (1 - u.ink), rough: Math.max(shown_.rough, u.rough) };
      }
    }
  }
  return { ...o, w: W, h: H, ...shown_, own: 1.7 * i, front: look < 0 ? -1 : picture(s.set, look), alpha: 1, shade: 1 };
}
const CARDS = new Cards(6 * N),
  owner = new Int16Array(6 * N); // the place of each
let count = 0,
  moving = false;
/** Puts all prints where they are at time t. */
function set(t) {
  count = 0;
  moving = false;
  for (let i = 0; i < N; i++) {
    const p = pile[i],
      top = p.findLastIndex((q) => !q.move || t >= q.move.T);
    if (top > 0) p.splice(0, top); // all under it is covered
  }
  for (let deep = 0, any = true; any; deep++) {
    any = false;
    for (let i = 0; i < N; i++) {
      const p = pile[i],
        q = p[deep];
      if (!q) continue;
      any = true;
      if (q.move && t < q.move.start) {
        if (q.move.start - t < 0.4) moving = true;
        continue;
      }
      if (count >= 6 * N) continue;
      const o = print(q, i, t),
        next = p[deep + 1]?.move;
      if ((q.move && t < q.move.T) || (o.rough > 0 && !still.matches)) moving = true;
      if (next && t > next.T - 0.12) o.shade = clamp((next.T - t) / 0.12); // two shadows in one place would be darker
      CARDS.set(count, o);
      owner[count++] = i;
    }
  }
}
const cards = () => ({ n: count, data: CARDS.data });

/* ---------- where it lies on the page ---------- */
const phone = () => innerWidth < 700;
/** The place of a slot in the canvas, the canvas on the page, and where cards may be seen. */
function measure(k) {
  const p = places[k],
    r = p.slot.getBoundingClientRect(),
    w = document.documentElement.clientWidth,
    h = innerHeight,
    top = Math.round(r.top + scrollY + r.height / 2 - h / 2),
    y = r.top + scrollY - top,
    // the words above it: the sentence, and on the first screen the small line under it
    words = Math.max(...[...p.slot.parentNode.querySelectorAll(k ? '.sent' : '.sent,.p')].map((e) => e.getBoundingClientRect().bottom)) + scrollY - top;
  return (p.box = {
    top,
    y: r.top + scrollY,
    free: [r.left, y, r.width, r.height],
    // on a wide window the words stand at the left and above, on a phone above and below
    white: phone() ? { top: y + 8, bottom: h - y - r.height + 8, soft: 54 } : { left: r.left, top: words + 10, soft: 0.1 * h },
  });
}
/** The camera: it stands low over the prints, sharp in the middle of what is seen. */
const over = (h = innerHeight) => {
  const zoom = phone() ? h / 844 * 1.16 : (h / 900) * 1.95;
  return camera({ zoom, pitch: 52, yaw: -13, blur: phone() ? 20 : 29, focus: [0, 0, 0] });
};
function resize() {
  if (!running) return;
  stage().size(document.documentElement.clientWidth, innerHeight);
  places.forEach((_, k) => measure(k));
  follow(true);
  again();
}
/** The sheet lies where more of its place can be seen. */
function follow(atOnce) {
  if (way) return;
  const seen = places.map(({ slot }) => {
    const r = slot.getBoundingClientRect();
    return Math.max(0, Math.min(r.bottom, innerHeight) - Math.max(r.top, 0)) / (r.height || 1);
  });
  const to = seen[1 - here] > seen[here] + 0.15 ? 1 - here : here;
  if (to === here) return;
  const t = now(),
    from = here;
  here = to;
  slide = atOnce || still.matches ? null : { from, at: t };
  const p = places[here];
  if (here === 1) ready(p.chosen).catch(() => {});
  if (still.matches) swap(p.chosen);
  else turnTo(p.chosen, atOnce ? t : t + 1); // when the table is there
  onside(p.chosen, here);
  again();
}

/* ---------- drawing ---------- */
/** The white at the edges, `a` of it. */
const whiter = (white, a) => a > 0.01 && { ...Object.fromEntries(Object.entries(white).map(([k, v]) => [k, v * a])), clear: true };
function draw() {
  raf = 0;
  clearTimeout(timer);
  if (!running || document.hidden) return;
  const t = now(),
    r = places[here].slot.getBoundingClientRect(),
    box = dive ? places[here].box : measure(here);
  keepUp(last ? t - last : 0);
  lay(t);
  set(t);
  let { free, white, top } = box,
    cam = over(),
    live = moving || !!dive || !!way || !!slide,
    room_ = 1; // how much of the white at the edges is there
  // the white above follows the height of the words
  if (!dive) {
    const high = places[here].high ?? white.top,
      to = white.top;
    white.top = places[here].high = still.matches || Math.abs(high - to) < 0.5 ? to : mix(high, to, 1 - Math.exp(-(last ? Math.min(0.05, t - last) : 0.016) * 6));
    live ||= white.top !== to;
  }
  if (slide) {
    const u = dolly(part(t, slide.at, slide.at + 1.15)),
      a = places[slide.from].box;
    if (u >= 1) slide = null;
    else {
      top = mix(a.top, top, u);
      free = free.map((v, i) => mix(a.free[i], v, u));
    }
  }
  let state = { cam, cards: cards(), floor: 1 };
  if (way) {
    // back from a film: the way of the film's camera to this place, the film going, the table coming
    const u = part(t, way.at, way.at + BACK),
      { door } = way;
    if (u >= 1) {
      way = null;
      stage().guest = null;
      document.documentElement.classList.remove('returning');
    } else {
      const off = top - scrollY,
        then = way.free.map((v, i) => v - (i === 1 ? off : 0)),
        go = dolly(u);
      cam = travel(camera(way.state.cam), there(cam, door), go);
      free = free.map((v, i) => mix(then[i], v, go));
      state = veiled(way.state, 1 - part(go, 0.01, 0.22), sheetAt(door, part(go, 0.2, 0.3)));
      Object.assign(state, { cam, floor: 1 });
      room_ = glide(go, 0.45, 1);
    }
  }
  if (dive) {
    // until the film is there: slowly at first, towards the one print
    const s = 1.9 * (t - dive.at),
      u = 1 - (1 + s) * Math.exp(-s);
    state.cam = dive.cam = { ...cam, x: mix(cam.x, X[hero], 0.4 * u), y: mix(cam.y, Y[hero], 0.4 * u), zoom: cam.zoom * (1 + 0.25 * u) };
    dive.white = room_ = 1 - glide(t, dive.at, dive.at + 0.9);
  }
  room.style.translate = `0 ${dive ? 0 : top}px`;
  document.documentElement.classList.toggle('risen', !(way && t < way.at + BACK * 0.8));
  // scrolled up, the lower edge of the picture is seen: it fades too
  const gone = dive ? 0 : clamp(scrollY - top, 0, 110);
  state.white = [whiter(white, room_), gone > 1 && !phone() && { bottom: 0.2 * gone + 1, soft: gone, clear: true }].filter(Boolean);
  stage().show(state, free);
  last = live ? t : 0;
  if (still.matches && !way) return;
  // the next side of the current work, once this one has said its thing
  const seen = r.bottom > 0 && r.top < innerHeight,
    next = since + Math.max(STAY, CALM + lasts(sides[shown]?.steps ?? []) + 1.4);
  if (here === 0 && !held && !dive && !way && seen) {
    const { ids } = places[0],
      to = ids[(ids.indexOf(shown) + 1) % ids.length];
    if (t > since) ready(to).catch(() => {}); // fetched when this one lies
    if (t >= next && sides[to]?.ready) {
      places[0].chosen = to;
      turnTo(to, t);
      onside(to, 0);
      live = true;
    }
  }
  if (live || sides[shown]?.wants) raf = sides[shown]?.ready || live ? requestAnimationFrame(draw) : 0;
  else if (seen) {
    // nothing moves now: the picture gets as fine as it can be, and the table waits for what comes next
    if (keepUp(null)) stage().show(state, free);
    const starts = pile.flatMap((p) => p.filter((q) => q.move?.start > t).map((q) => q.move.start - 0.05)),
      s = sides[shown]?.steps ?? [],
      inks = s.slice(1).flatMap((q, k) => q.ink.flatMap((v, i) => (Math.abs(v - s[k].ink[i]) > 1e-9 && lies[shown] + CALM + begins(q, i) > t ? [lies[shown] + CALM + begins(q, i)] : []))),
      wake = Math.min(...starts, ...inks, here === 0 && !held && next > t ? next : here === 0 && !held ? t + 0.5 : Infinity);
    if (wake < Infinity) timer = setTimeout(again, Math.max(20, 1000 * (wake - t)));
  }
}
const again = () => running && ready_ && !document.hidden && (raf ||= requestAnimationFrame(draw));

/* ---------- from the table to a film and back: the print in the middle lies exactly where the film's first thing is ---------- */
const DOOR = { x: 0, y: 0, w: W };
/** A camera over the table, as one over the film's floor. */
function there(c, door) {
  const k = door.w / W,
    at = ([x, y, z]) => [door.x + (x - X[hero]) * k, door.y + (y - Y[hero]) * k, (door.z ?? 0) + (z || 0) * k],
    [x, y, z] = at([c.x, c.y, c.z]);
  return { ...c, x, y, z, zoom: c.zoom / k, focus: c.focus && at(c.focus) };
}
const moved = new Cards(6 * N);
/** The prints on the film's floor. alpha: of all but the one; own: of the one, which comes to lie as straight as the film's first thing. */
function sheetAt(door, alpha, own = alpha, straight = 0) {
  const k = door.w / W;
  for (let i = 0; i < count; i++) {
    const c = CARDS.read(i),
      one = owner[i] === hero,
      a = one ? own : alpha;
    moved.set(i, { ...c, x: door.x + (c.x - X[hero]) * k, y: door.y + (c.y - Y[hero]) * k, z: (door.z ?? 0) + c.z * k, w: c.w * k, h: c.h * k, spin: one ? c.spin * (1 - straight) : c.spin, alpha: c.alpha * a, shade: door.z ? 0 : c.shade * glide(a, 0.5, 1) });
  }
  return { n: count, data: moved.data };
}
/** A question was chosen: a print of the first thing of the film is put on the one in the middle, all others bleach, and the camera goes down to it. Answers
 * at once; the film may still be on its way. */
export function begin(id) {
  if (!running || still.matches) return null;
  const k = places.findIndex((p) => p.ids.includes(id)),
    r = places[k].slot.getBoundingClientRect(),
    t = now();
  if (r.bottom < -innerHeight || r.top > 2 * innerHeight) return null;
  if (k !== here) {
    here = k;
    slide = null;
  }
  measure(k);
  places[k].chosen = id;
  forget(t);
  if (shown) side(shown).wants = 0;
  shown = id;
  if (!pile[hero].some((q) => q.side === id && q.step === FIRST)) {
    const [x, y] = edge()[0],
      m = dealt([X[hero] - x, Y[hero] - y], 1);
    pile[hero].push({ side: id, step: FIRST, move: { start: t, T: t + m.T, at: (s) => ((o) => ((o.x += X[hero]), (o.y += Y[hero]), (o.z += 1.2), o))(m.at(s - t)) } });
  }
  const free = [r.left, r.top, r.width, r.height],
    { white } = places[k].box;
  places[k].box = { ...places[k].box, free, white: phone() ? { top: r.top + 8, bottom: innerHeight - r.bottom + 8, soft: 54 } : { ...white, top: Math.max(1, places[k].high ?? white.top) - scrollY + places[k].box.top } };
  room.classList.add('film');
  way = null;
  pale = t;
  dive = { id, at: t, cam: over(), white: 1 };
  ready_ = true;
  again();
  return {
    /** What the film's player needs to come from here. */
    from(door = DOOR) {
      const from = dive;
      rest();
      return {
        cam: there(camera(from.cam), door),
        free,
        floor: 1,
        /** The table while the camera comes in, 0 to 1. */
        sheet(come) {
          set(now());
          return sheetAt(door, 1 - part(come, 0.5, 0.8), 1 - part(come, ...(door.fade ?? [0.86, 0.98])), glide(come, 0.3, 0.8));
        },
        /** What is left of the white at the edges. */
        white: (come) => whiter(places[k].box.white, from.white * (1 - glide(come, 0, 0.4))),
      };
    },
  };
}
/** Another page has the canvas now. */
export function rest() {
  cancelAnimationFrame(raf);
  clearTimeout(timer);
  raf = 0;
  running = false;
  dive = slide = way = null;
}
/** A work lies on the table and has said its thing. */
function lying(id) {
  shown = id;
  lies[id] = -99;
  Object.assign(side(id), { wants: 0, until: Infinity });
  const s = sides[id]?.steps ?? [];
  pile = Array.from({ length: N }, (_, i) => [{ side: id, step: Math.max(0, s.findLastIndex((q) => q.put.includes(i))) }]);
}
/** The film is left. film: { state, free, door } to come back from, or nothing. */
export function back(id, film) {
  const t = now(),
    k = Math.max(0, places.findIndex((p) => p.ids.includes(id)));
  here = k;
  dive = slide = pale = null;
  room.classList.remove('film', 'away');
  running = ready_ = true;
  last = 0;
  if (id) {
    places[k].chosen = id;
    onside(id, k);
    // all lies there at rest, and in the middle the first thing of the film
    const there_ = () => {
      if (shown === id && since <= now() + BACK) lying(id);
      if (!still.matches) pile[hero] = [{ side: id, step: FIRST }];
      again();
    };
    since = t + 1;
    shown = id;
    there_();
    if (!sides[id]?.ready) ready(id).then(() => shown === id && !dive && pile[hero][0]?.step === FIRST && there_(), () => {});
    way = film && !still.matches ? { ...film, door: film.door ?? DOOR, at: t } : null;
  } else if (!shown) turnTo(places[0].chosen);
  if (!way) stage().guest = null;
  // the camera comes back to a sheet that fills the window from top to bottom: only there the canvas covers all of it
  if (id) {
    const middle_ = () => {
      const r = places[k].slot.getBoundingClientRect();
      if (Math.abs(r.top + r.height / 2 - innerHeight / 2) > 0.1 * innerHeight) places[k].slot.scrollIntoView({ block: 'center', behavior: 'instant' });
    };
    middle_();
    // the browser puts the page back to where it was a moment later
    addEventListener('scroll', middle_);
    setTimeout(() => removeEventListener('scroll', middle_), 200);
  }
  stage().size(document.documentElement.clientWidth, innerHeight);
  places.forEach((_, j) => measure(j));
  again();
}

/* ---------- choosing ---------- */
function swap(id) {
  lying(id);
  ready(id).then(() => shown === id && lying(id), () => {});
  room.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 350, easing: 'ease' });
}
/** Lays a work on the table, and keeps it there until let_(). */
export function point(id) {
  const k = places.findIndex((p) => p.ids.includes(id));
  if (!running) return onside(id, k); // no room to draw in, or a film is open
  held = true;
  places[k].chosen = id;
  ready(id).catch(() => {});
  if (k === here && shown !== id) {
    still.matches ? swap(id) : turnTo(id);
    again();
  }
  onside(id, k);
}
export function let_() {
  held = false;
  since = Math.max(since, now() - STAY + 3); // a moment more, then it goes on
  again();
}
/** hosts: [{ slot, ids }]; onsideup(id, k): the table shows this work in place k. quiet: without the way in. */
export function start(hosts, onsideup, quiet) {
  room = $('#room');
  onside = onsideup;
  places.push(...hosts.map((h) => ({ ...h, chosen: h.ids[0] })));
  if (!stage().gl) document.documentElement.classList.add('flat');
  places.forEach((p, k) => onside(p.chosen, k));
  if (!stage().gl) return;
  hosts.flatMap((h) => h.ids).forEach(side);
  room.append(stage().canvas);
  addEventListener('resize', resize);
  addEventListener('scroll', () => running && !dive && (follow(), again()), { passive: true });
  document.addEventListener('visibilitychange', () => {
    last = 0;
    again();
  });
  document.fonts?.ready.then(() => resize());
  if (quiet) return;
  running = true;
  room.classList.remove('away');
  resize();
  const begins_ = () => {
    if (ready_) return;
    ready_ = true;
    performance.mark('sheet');
    still.matches ? swap(places[here].chosen) : turnTo(places[here].chosen);
    again();
  };
  // the hands begin as soon as the first pictures are there
  ready(places[0].ids[0]).then(begins_, begins_);
}
