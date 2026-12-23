/* The home page: 160 cards on the floor beside the words, seen from low over them, and every work is another side of them. The camera
 * glides along them all the time; the sheet has no end, because the card that leaves at one edge comes back at the other, unseen.
 * It follows the reader to the published papers, and is what the camera dives into when a film begins. README-stage.md says what a side
 * is made of. */
import { $, still, load, loadJSON } from './frame.mjs';
import { Cards, camera, clamp, flip, keepUp, lens, mix, picture, stage, travel } from './stage.mjs';
import { chance, glide, part, veiled } from './film.mjs';

export const N = 160;
const CW = 96, // a place on the sheet, in units of the floor, and a card on it
  CH = 72,
  W = 88,
  H = 66,
  COLS = 16,
  ROWS = N / COLS,
  WIDE = COLS * CW, // after so much the sheet begins again
  DEEP = ROWS * CH,
  OWN = 4, // the sets of pictures before it belong to the film that is open
  STAY = 7.4, // so long a side stays
  RISE = 3.4, // so long the camera takes to its place at the start
  TURN = 0.95, // so long a card takes to turn over
  WAVE = 0.95, // and so much later the last one starts
  BACK = 1.9,
  SPEED = 7, // of the camera along the sheet, in units of the floor a second
  now = () => performance.now() / 1000;

/* ---------- a side, as a pure function of time ---------- */
/** The moments of a side with everything written out: { at, look, ink, melt }. */
export function moments(list) {
  let look = Array(N).fill(-1),
    ink = Array(N).fill(1);
  return list.map((m) => ({ at: m.at, look: (look = m.look ?? look), ink: (ink = m.ink ?? ink), melt: m.how === 'melt' }));
}
/** Card i, `s` seconds after the side came up: which picture, how strong, how far it has turned, and what melts into it. late: 0 to 1. */
export function card(M, i, s, late) {
  let o = { look: M[0].look[i], ink: M[0].ink[i], u: 0, turns: 0, over: -1, melt: 0 };
  for (let k = 1; k < M.length; k++) {
    const m = M[k],
      was = M[k - 1],
      other = m.look[i] !== was.look[i],
      again = Math.abs(m.ink[i] - was.ink[i]) > 0.02,
      at = m.at + late * (m.melt ? 0.7 : 0.6);
    if (s < at) break;
    if (m.melt && other) {
      const u = glide(s, at, at + 0.9);
      o = u < 1 ? { ...o, over: m.look[i], melt: u } : { ...o, look: m.look[i], ink: m.ink[i] };
      continue;
    }
    if (!other && !again) {
      o = { ...o, ink: m.ink[i] };
      continue;
    }
    // another picture: over to the other side. The same one again: all the way round, and stronger or weaker when it is back
    const u = part(s, at, at + 0.85),
      done = u >= 0.5;
    o = { look: done ? m.look[i] : was.look[i], ink: done ? m.ink[i] : was.ink[i], u: u < 1 ? u : 0, turns: u < 1 ? (other ? 1 : 2) : 0, over: -1, melt: 0 };
  }
  return o;
}
/** Half a turn shows the other side: from the middle on it is the front again, seen from the other way round. */
const turned = (u, turns, hop) => {
  const p = flip(u, W, turns, hop);
  return turns === 1 && u >= 0.5 ? { ...p, turn: p.turn - Math.PI, bend: -p.bend } : p;
};

/* ---------- the sheet ---------- */
const sides = {}; // by the id of the work: { set, moments, card, late, ready }
const places = []; // where it can lie: { slot, ids, chosen, box }
let room,
  onside = () => {},
  here = 0,
  glided = 0, // how far the camera has come along the sheet
  last = 0,
  X = new Float64Array(N), // where the cards lie now
  Y = new Float64Array(N),
  cards = new Cards(2 * N),
  // every card has the side it shows, the picture of it, and the turns that are still to come: { side, seat, turns: [{ side, seat, at }] }
  pile = Array.from({ length: N }, (_, i) => ({ side: null, seat: i, turns: [] })),
  born = {}, // when a side came up
  shown = null, // the side that is up, or coming
  since = 0,
  held = false,
  rise = Infinity, // when the camera started
  slide = null, // on its way from one place to the other
  dive = null,
  way = null, // back from a film
  running = false,
  raf = 0;
const sway = { x: 0, y: 0, tx: 0, ty: 0 };

const side = (id) =>
  (sides[id] ??= {
    set: OWN + Object.keys(sides).length,
    late: Array.from({ length: N }, (_, i) => chance(i)),
  });
/** Fetches a side; what has come is on the card. */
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
      Object.assign(s, { moments: moments(d.moments), card: d.card, first: d.first, ready: true });
      again();
    })
    .catch((e) => {
      side(id).coming = null;
      throw e;
    }));

const round = (v, all) => v - all * Math.floor(v / all + 0.5); // to the nearest of all places that are the same
function lay() {
  for (let i = 0; i < N; i++) {
    X[i] = glided + round(((i % COLS) + 0.5) * CW - glided, WIDE);
    Y[i] = -40 + round((Math.floor(i / COLS) + 0.5) * CH + 40, DEEP);
  }
}
/** The card that lies nearest to what the camera looks at. */
const middle = () => {
  let best = 0;
  for (let i = 1; i < N; i++) if (Math.hypot(X[i] - glided, Y[i]) < Math.hypot(X[best] - glided, Y[best])) best = i;
  return best;
};
/** When card i follows in a wave through what is seen, 0 to 1: from the front to the far end and from left to right. */
const lateNow = (i) => clamp(0.4 * clamp((X[i] - glided + 340) / 760) + 0.4 * clamp((250 - Y[i]) / 640) + 0.2 * chance(i));

/** Turns the sheet to a side. */
function turnTo(id, t = now()) {
  if (shown === id) return;
  shown = id;
  since = t;
  born[id] = t + 0.55;
  side(id).late = Array.from({ length: N }, (_, i) => lateNow(i));
  for (let i = 0; i < N; i++) turnCard(i, id, i, t + side(id).late[i] * WAVE, t);
}
function turnCard(i, id, seat, at, t) {
  const p = pile[i];
  p.turns = p.turns.filter((q) => q.at <= t); // what has not begun is forgotten
  const before = p.turns.at(-1);
  p.turns.push({ side: id, seat, at: Math.max(at, before ? before.at + TURN : 0) });
}
const FIRST = -1;
/** What card i shows of a side at time t: the picture of place `seat`, or the first thing of the film (FIRST). */
function face(id, seat, i, t) {
  const s = sides[id];
  const still_ = { look: -1, ink: 1, u: 0, turns: 0, over: -1, melt: 0 };
  if (!id || !s?.ready) return still_;
  if (seat === FIRST) return { ...still_, look: s.first ?? s.moments[0].look[s.card], set: s.set };
  const M = s.moments,
    c = still.matches ? { look: M.at(-1).look[seat], ink: M.at(-1).ink[seat], u: 0, turns: 0, over: -1, melt: 0 } : card(M, seat, t - (born[id] ?? -99), s.late[i]);
  return { ...c, set: s.set };
}
/** Puts all cards where they are at time t. */
function put(t) {
  // when everything has happened, now and then one near the middle is taken up and looked at
  const done = shown && sides[shown]?.ready ? t - born[shown] - sides[shown].moments.at(-1).at - 2 : -1,
    count = Math.floor(done / 1.9),
    one = done > 0 && !dive && !still.matches ? middle() + [1, -16, 18, -1, 15, -18][count % 6] : -1;
  for (let i = 0; i < N; i++) {
    const p = pile[i];
    while (p.turns.length && t >= p.turns[0].at + TURN) Object.assign(p, { side: p.turns[0].side, seat: p.turns.shift().seat });
    const q = p.turns[0],
      u = q ? part(t, q.at, q.at + TURN) : 0,
      up = u >= 0.5 ? q : p,
      f = face(up.side, up.seat, i, t);
    let pose = u > 0 ? turned(u, 1, 0.14 + 0.1 * chance(i, 1)) : f.turns ? turned(f.u, f.turns, 0.1 + 0.08 * chance(i, 1)) : flip(0);
    if (i === one && u === 0 && !f.turns && done - count * 1.9 < 1.5) pose = turned(part(done - count * 1.9, 0, 1.5), 2, 0.25);
    cards.set(i, { x: X[i], y: Y[i], w: W, h: H, ...pose, ink: f.ink, front: f.look < 0 ? -1 : picture(f.set, f.look), alpha: 1, shade: 1 });
    // what grows into its place lies on it
    if (f.over >= 0) cards.set(N + i, { x: X[i], y: Y[i], w: W, h: H, ...pose, ink: 1, front: picture(f.set, f.over), alpha: f.melt, shade: 0 });
    else cards.set(N + i, { alpha: 0 });
  }
}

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
/** The camera at rest: low over the cards, sharp in the middle of what is seen. */
const over = (h = innerHeight) => {
  const zoom = phone() ? h / 844 * 1.16 : (h / 900) * 1.95;
  return camera({ x: glided, zoom, pitch: 52, yaw: -13, blur: phone() ? 20 : 29, focus: [glided, 0, 0] });
};
/** Lower still and closer, where it starts. */
const low = () => {
  const c = over();
  return { ...c, x: c.x + 40, y: 60, zoom: c.zoom * 1.6, pitch: 62, yaw: -22, blur: c.blur * 1.5, focus: [c.x + 20, 40, 0] };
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
  else turnTo(p.chosen, t);
  onside(p.chosen, here);
  again();
}

/* ---------- drawing ---------- */
/** The white at the edges, `a` of it. */
const whiter = (white, a) => a > 0.01 && { ...Object.fromEntries(Object.entries(white).map(([k, v]) => [k, v * a])), clear: true };
function draw() {
  raf = 0;
  if (!running || document.hidden) return;
  const t = now(),
    dt = Math.min(0.05, t - last),
    r = places[here].slot.getBoundingClientRect(),
    box = dive ? places[here].box : measure(here),
    q = 1 - Math.exp(-dt * 2.2);
  keepUp(t - last);
  last = t;
  if (!still.matches && !dive) {
    glided += SPEED * dt;
    sway.x += (sway.tx - sway.x) * q;
    sway.y += (sway.ty - sway.y) * q;
  }
  lay();
  put(t);
  let { free, white, top } = box,
    cam = over(),
    room_ = 1; // how much of the white at the edges is there
  // the white above follows the height of the words
  if (!dive) white.top = box.top_ = places[here].high = mix(places[here].high ?? white.top, white.top, still.matches ? 1 : 1 - Math.exp(-dt * 6));
  const up = still.matches ? 1 : part(t, rise, rise + RISE);
  if (up < 1) cam = travel(low(), cam, glide(up, 0, 1));
  cam = { ...cam, yaw: cam.yaw + 1.3 * sway.x, pitch: cam.pitch + sway.y };
  if (slide) {
    const u = glide(t, slide.at, slide.at + 1.15),
      a = places[slide.from].box;
    if (u >= 1) slide = null;
    else {
      top = mix(a.top, top, u);
      free = free.map((v, i) => mix(a.free[i], v, u));
    }
  }
  let state = { cam, cards, floor: 1 };
  if (way) {
    // back from a film: the way of the film's camera to this place, the film going, the sheet coming
    const u = glide(t, way.at, way.at + BACK),
      { door, card: hero } = way;
    if (u >= 1) {
      way = null;
      stage().guest = null;
      document.documentElement.classList.remove('returning');
    } else {
      const off = top - scrollY,
        then = way.free.map((v, i) => v - (i === 1 ? off : 0));
      cam = travel(camera(way.state.cam), there(cam, door, hero), u);
      free = free.map((v, i) => mix(then[i], v, u));
      state = veiled(way.state, 1 - part(u, 0.01, 0.22), sheetAt(door, hero, part(u, 0.2, 0.3)));
      Object.assign(state, { cam, floor: 1 });
      room_ = glide(u, 0.45, 1);
    }
  }
  if (dive) {
    // until the film is there: a slow approach to the card
    const u = 1 - Math.exp(-(t - dive.at) * 1.5),
      s = dive.hero;
    state.cam = dive.cam = { ...cam, x: mix(cam.x, X[s], 0.4 * u), y: mix(cam.y, Y[s], 0.4 * u), zoom: cam.zoom * (1 + 0.25 * u) };
    dive.white = room_ = 1 - glide(t, dive.at, dive.at + 0.9);
  }
  room.style.translate = `0 ${dive ? 0 : top}px`;
  document.documentElement.classList.toggle('risen', up > 0.4 && !(way && t < way.at + BACK * 0.8));
  // scrolled up, the lower edge of the picture is seen: it fades too
  const gone = dive ? 0 : clamp(scrollY - top, 0, 110);
  state.white = [whiter(white, room_), gone > 1 && !phone() && { bottom: 0.2 * gone + 1, soft: gone, clear: true }].filter(Boolean);
  stage().show(state, free);
  // the next side of the current work, once this one has said its thing
  const seen = r.bottom > 0 && r.top < innerHeight;
  if (here === 0 && !held && !dive && !way && !still.matches && seen && t > since + STAY) {
    const { ids } = places[0],
      to = ids[(ids.indexOf(shown) + 1) % ids.length];
    ready(to).catch(() => {});
    if (sides[to]?.ready) {
      places[0].chosen = to;
      turnTo(to, t);
      onside(to, 0);
    }
  } else if (here === 0 && t > since + STAY - 4.5) {
    const { ids } = places[0];
    ready(ids[(ids.indexOf(shown) + 1) % ids.length]).catch(() => {}); // fetched when its turn comes
  }
  if (!seen && !slide && !dive && !way) return; // scrolling wakes it
  if (!still.matches || way) raf = requestAnimationFrame(draw);
}
const again = () => running && rise < Infinity && !document.hidden && (raf ||= requestAnimationFrame(draw));

/* ---------- from the sheet to a film and back: its card `hero` lies exactly where the film's first thing is ---------- */
const DOOR = { x: 0, y: 0, w: W };
/** A camera over the sheet, as one over the film's floor. */
function there(c, door, hero) {
  const k = door.w / W,
    at = ([x, y, z]) => [door.x + (x - X[hero]) * k, door.y + (y - Y[hero]) * k, (door.z ?? 0) + (z || 0) * k],
    [x, y, z] = at([c.x, c.y, c.z]);
  return { ...c, x, y, z, zoom: c.zoom / k, focus: c.focus && at(c.focus) };
}
const moved = new Cards(2 * N);
/** The cards on the film's floor. alpha: of all but the one; own: of the one. */
function sheetAt(door, hero, alpha, own = alpha) {
  const k = door.w / W;
  for (let i = 0; i < 2 * N; i++) {
    const c = cards.read(i),
      a = i % N === hero ? own : alpha;
    moved.set(i, { ...c, x: door.x + (c.x - X[hero]) * k, y: door.y + (c.y - Y[hero]) * k, z: (door.z ?? 0) + c.z * k, w: c.w * k, h: c.h * k, alpha: c.alpha * a, shade: door.z ? 0 : c.shade * glide(a, 0.5, 1) });
  }
  return moved;
}
/** A question was chosen: the card in the middle turns to the first thing of the film, all others turn white, and the camera leans
 * towards it. Answers at once; the film may still be on its way. */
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
  rise = Math.min(rise, t - RISE);
  places[k].chosen = id;
  const hero = middle();
  if (shown !== id) {
    shown = id;
    born[id] = -99;
  }
  if (pile[hero].side !== id || pile[hero].seat !== FIRST || pile[hero].turns.length) turnCard(hero, id, FIRST, t, t);
  for (let i = 0; i < N; i++) if (i !== hero) turnCard(i, null, i, t + Math.hypot(X[i] - X[hero], Y[i] - Y[hero]) / 1900 + 0.1 * chance(i), t);
  measure(k);
  const free = [r.left, r.top, r.width, r.height],
    { white } = places[k].box;
  places[k].box = { ...places[k].box, free, white: phone() ? { top: r.top + 8, bottom: innerHeight - r.bottom + 8, soft: 54 } : { ...white, top: Math.max(1, places[k].high ?? white.top) - scrollY + places[k].box.top } };
  room.classList.add('film');
  way = null;
  dive = { id, hero, at: t, cam: over(), white: 1 };
  again();
  return {
    /** What the film's player needs to come from here. */
    from(door = DOOR) {
      const { cam, white: left } = dive;
      rest();
      return {
        cam: there(camera(cam), door, hero),
        free,
        floor: 1,
        /** The sheet while the camera comes in, 0 to 1. */
        sheet(come) {
          put(now());
          return sheetAt(door, hero, 1 - part(come, 0.5, 0.8), 1 - part(come, ...(door.fade ?? [0.86, 0.98])));
        },
        /** What is left of the white at the edges. */
        white: (come) => whiter(places[k].box.white, left * (1 - glide(come, 0, 0.4))),
      };
    },
  };
}
/** Another page has the canvas now. */
export function rest() {
  cancelAnimationFrame(raf);
  raf = 0;
  running = false;
  dive = slide = way = null;
}
/** The film is left. film: { state, free, door } to come back from, or nothing. */
export function back(id, film) {
  const t = now(),
    k = Math.max(0, places.findIndex((p) => p.ids.includes(id)));
  here = k;
  dive = slide = null;
  room.classList.remove('film', 'away');
  running = true;
  rise = -99;
  last = t;
  lay();
  if (id) {
    places[k].chosen = id;
    onside(id, k);
    ready(id).catch(() => {});
    // the card in the middle has the first thing of the film; the white ones turn over again, from it outwards
    const hero = middle();
    pile.forEach((p, i) => {
      p.side = i === hero || still.matches ? id : null;
      p.seat = i === hero && !still.matches ? FIRST : i;
      // that first thing goes back to its place when it has been seen
      p.turns = still.matches ? [] : [{ side: id, seat: i, at: i === hero ? t + BACK + 1.2 : t + 0.5 + Math.hypot(X[i] - X[hero], Y[i] - Y[hero]) / 1300 + 0.1 * chance(i) }];
    });
    shown = id;
    since = t + 1;
    born[id] = -99; // it has already said its thing
    way = film && !still.matches ? { ...film, door: film.door ?? DOOR, card: hero, at: t } : null;
  }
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
  shown = id;
  born[id] = -99;
  pile.forEach((p, i) => Object.assign(p, { side: id, seat: i, turns: [] }));
  room.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: 350, easing: 'ease' });
}
/** Turns the sheet to a work, and keeps it there until let(). */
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
}
/** hosts: [{ slot, ids }]; onsideup(id, k): the sheet turns to this work in place k. quiet: without the way in. */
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
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'mouse') Object.assign(sway, { tx: clamp((e.clientX / innerWidth) * 2 - 1, -1, 1), ty: clamp((e.clientY / innerHeight) * 2 - 1, -1, 1) });
  });
  document.addEventListener('visibilitychange', again);
  document.fonts?.ready.then(() => resize());
  if (quiet) return;
  running = true;
  room.classList.remove('away');
  resize();
  const [id] = places[0].ids,
    begins = (then) => {
      if (rise < Infinity) return;
      rise = now();
      performance.mark('sheet');
      last = now();
      then();
      again();
    };
  // the sheet is there as soon as its first pictures are, already on the cards
  ready(id).then(
    () =>
      begins(() => {
        swap(places[here].chosen);
        born[shown] = now() + 0.9;
        since = now();
      }),
    () => begins(() => {}),
  );
}
