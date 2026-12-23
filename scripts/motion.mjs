// Reads a film, 60 pictures a second, and says how it moves: node scripts/motion.mjs birds (or all).
// For every sentence: does the camera stand, do the things lie still while it comes, and for how long after; then the moves of the camera,
// how many cards move at once, and how many of their movements are one and the same.
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { points } from '../modules/nature.mjs';
import { lens } from '../modules/stage.mjs';

const DT = 1 / 60,
  STILL = 0.06, // pixels from one picture to the next: less is not seen
  INK = 0.004; // of a print's strength
/** Numbers of everything a film draws besides cards and words, one after the other. */
function numbers(v, out = [], deep = 0) {
  if (typeof v === 'number') out.push(v);
  else if (ArrayBuffer.isView(v?.data ?? v)) for (const x of v.data ?? v) out.push(x); // a list like Cards, too
  else if (Array.isArray(v) && deep < 5) for (const x of v) numbers(x, out, deep + 1);
  else if (v && typeof v === 'object' && Object.getPrototypeOf(v) === Object.prototype && deep < 5) for (const k in v) numbers(v[k], out, deep + 1);
  return out;
}
const KNOWN = ['cam', 'cards', 'words', 'say', 'live', 'later', 'white', 'floor'],
  corners = (l, o) => points(o).filter((_, i) => [0, 2, 12, 14].includes(i)).map((p) => l.see(...p));

export function motion(film, w = 1440, h = 900) {
  const free = film.frame(w, h) ?? [0, 0, w, h],
    frames = [],
    paths = [],
    going = new Map(),
    facing = new Set(film.facing); // cards that turn with the camera, always towards us: that is no movement of theirs
  let old = null;
  for (let k = 0; k * DT < film.length; k++) {
    const t = k * DT,
      s = film.at(t),
      l = lens(s.cam, w, h, free),
      view = [[0, 0], [w, 0], [0, h], [w, h]].map(([x, y]) => l.see(...(old?.l ?? l).touch(x, y))),
      cards = [s.cards ?? []].flat().flatMap((c) => Array.from({ length: c.n }, (_, i) => c.read(i))),
      other = numbers(Object.fromEntries(Object.entries(s).filter(([key]) => !KNOWN.includes(key)))),
      now = { t, say: s.say?.text ? s.say : null, camera: 0, moving: 0, inks: 0, other: 0, l, words: (s.words ?? []).map((q) => [q.s + '|' + q.colour, q.alpha ?? 1]) };
    if (old) {
      now.camera = Math.max(...view.map((p, i) => Math.hypot(p[0] - [0, w, 0, w][i], p[1] - [0, 0, h, h][i])));
      now.other = +(other.length !== old.other.length || other.some((v, i) => Math.abs(v - old.other[i]) > 1e-3 * (1 + Math.abs(v))));
      cards.forEach((c, i) => {
        const b = old.cards[i],
          path = going.get(i);
        let moves = false;
        if (b && c.alpha > 0.02 && b.alpha > 0.02) {
          const like = ['x', 'y', 'z', 'spin', 'turn', 'bend', 'curl', 'w', 'h'].every((key) => c[key] === b[key]);
          if (!like || c.ink !== b.ink || c.vx !== b.vx || c.vy !== b.vy || c.vw !== b.vw) {
            const P = corners(l, c),
              seen = P.some(([x, y]) => x > 0 && x < w && y > 0 && y < h);
            if (seen) {
              moves = !like && !facing.has(i) && P.some((p, j) => ((q) => Math.hypot(p[0] - q[0], p[1] - q[1]))(corners(l, b)[j]) > STILL);
              const px = P[0][2] * c.w;
              now.inks += +(Math.abs(c.ink - b.ink) > INK || ['vx', 'vy', 'vw'].some((key) => Math.abs(c[key] - b[key]) * px > STILL));
            }
          }
        }
        now.moving += +moves;
        if (moves) {
          if (!path) going.set(i, [b]);
          going.get(i).push(c);
        } else if (path) {
          paths.push(path);
          going.delete(i);
        }
      });
    }
    old = { cards, other, l };
    frames.push(now);
  }
  // the sentences
  const said = [];
  frames.forEach((f, k) => {
    const key = f.say?.key;
    if (key === undefined || said.at(-1)?.key === key) return;
    let full = k;
    while (frames[full + 1]?.say?.key === key && frames[full].say.alpha < 0.99) full++;
    const busy = (q) => (q.camera > STILL ? 'camera' : q.moving ? 'cards' : q.inks ? 'prints' : q.other ? 'other things' : '');
    let end = full;
    while (frames[end + 1] && !busy(frames[end + 1])) end++;
    said.push({ key, at: +f.t.toFixed(2), text: f.say.text.replace(/<[^>]+>/g, ' ').trim(), comes: [...new Set(frames.slice(k, full + 1).map(busy).filter(Boolean))], rest: +((end - full) * DT).toFixed(2), next: frames[end + 1] ? busy(frames[end + 1]) : '' });
  });
  // moves of the camera, by themselves or with something else
  const camera = [];
  let both = 0;
  for (const f of frames) {
    if (f.camera <= STILL) continue;
    if (camera.length && f.t - camera.at(-1)[1] < 0.1) camera.at(-1)[1] = f.t;
    else camera.push([f.t, f.t]);
    both += +(f.moving + f.inks > 0);
  }
  // two movements are the same if each picture of one is like the one of the other
  const long = paths.filter((p) => p.length > 5),
    shape = (p) => Array.from({ length: 9 }, (_, i) => p[Math.round((i / 8) * (p.length - 1))]).map((c) => [c.x - p[0].x, c.y - p[0].y, c.z - p[0].z, 40 * (Math.cos(c.turn) - Math.cos(p[0].turn)), 40 * (c.spin - p[0].spin)]),
    S = long.map(shape),
    like = (a, b) => a.every((v, i) => v.every((q, j) => Math.abs(q - b[i][j]) < 1.5)),
    alike = S.filter((a, i) => S.some((b, j) => j !== i && long[i].length === long[j].length && like(a, b))).length;
  return {
    sentences: said, camera: camera.map((c) => c.map((v) => +v.toFixed(2))).filter(([a, z]) => z - a > 0.05), together: +(both * DT).toFixed(2),
    most: Math.max(...frames.map((f) => f.moving)), mostPrints: Math.max(...frames.map((f) => f.inks)), movements: long.length, alike,
    still: +(frames.filter((f) => f.camera <= STILL && !f.moving && !f.inks && !f.other).length / frames.length).toFixed(2),
  };
}

/* ---------- from the command line ---------- */
const root = new URL('../', import.meta.url),
  json = (p) => JSON.parse(readFileSync(new URL('data/' + p, root), 'utf8')),
  unzip = (p) => new Uint8Array(gunzipSync(readFileSync(new URL('data/' + p, root)))),
  use = (name) => import(`../modules/${name}.mjs`);
export const films = {
  birds: async () => new (await use('birds-film')).Birds(json('memory/memory.json'), new Uint8Array(readFileSync(new URL('data/memory/lesson.bin', root))), json('memory/trainings.json')),
  pizza: async () => new (await use('drift-film')).Pizza(json('drift/drift.json')),
  cups: async () => new (await use('cups-film')).Vote(json('majority.json')),
  note: async () => {
    const { Gap } = await use('gap'),
      gaps = json('distillation.json').map((d) => new Gap(d));
    return new (await use('notes-film')).Notes(gaps, gaps.findIndex((g) => g.s === 'She called her mother every'));
  },
  rain: async () => new (await use('rain-film')).Rain(json('weather.json'), json('natural-gradient/starts.json')),
  boston: async () => {
    const f = new (await use('city-film')).Deliveries(json('published.json').boston);
    f.onstreets((await use('published-maths')).streets(unzip('streets.bin').buffer));
    return f;
  },
  clocks: async () => new (await use('trips-film')).Trips(),
  party: async () => new (await use('leave-film')).Leave(),
  words: async () => new (await use('words-film')).Words(json('published.json').words),
};
if (import.meta.url === `file://${process.argv[1]}`) {
  const want = process.argv[2] ?? 'birds';
  for (const name of want === 'all' ? Object.keys(films) : [want]) {
    const m = motion(await films[name]());
    console.log(`\n${name}: ${m.camera.length} camera moves ${m.camera.map(([a, z]) => `${a}-${z}`).join(', ')}; ${m.together} s of them with something else. At most ${m.most} cards and ${m.mostPrints} prints at once. ${m.alike} of ${m.movements} movements alike. Still for ${Math.round(100 * m.still)}% of the time.`);
    for (const s of m.sentences) console.log(`${String(s.at).padStart(6)}  ${s.comes.length ? 'NOT ALONE: ' + s.comes.join(', ') : s.rest < 1.19 ? 'too short a rest' : 'ok'}  rest ${s.rest}${s.next ? ', then ' + s.next : ''}  ${s.text}`);
  }
}
