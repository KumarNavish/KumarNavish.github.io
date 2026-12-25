// The film of the marbles: the smallest number of corrections against trying everything, every picture counted, the words and the times.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { read, root } from './files.mjs';
import { freePart, KEEP, reading, TITLE } from '../modules/film.mjs';
import * as c from '../modules/content.mjs';
globalThis.matchMedia ??= () => ({ matches: false });
globalThis.document ??= { title: '', querySelector: () => null, querySelectorAll: () => [], getElementById: () => null };
const { AGREE, CHATBOTS, CHILDREN, fewest, film, RIGHT, told } = await import('../modules/majority.mjs'),
  { ACTION, openBox, Pictures, placed, plan, SHAPE, turnBox } = await import('../modules/reel.mjs');

const D = JSON.parse(read('tests/data/vote.json')),
  SAFE = 13,
  N = 80,
  file = (name) => new URL(name, root),
  /** What lies in the trays: right and wrong ones for each child, and the trays beside which a marble lies. places: [tray, hollow] or ['beside', tray]. */
  count = (places, kind) => {
    const trays = Array.from({ length: CHILDREN }, () => [0, 0]),
      beside = [];
    places.forEach(([a, b], m) => (a === 'beside' ? beside.push(b) : trays[a][kind[m] === 'r' ? 1 : 0]++));
    return { trays, beside };
  },
  sum = (a) => a.reduce((x, y) => x + y, 0),
  alone = (places) => new Set(places.map(String)).size === N; // no two marbles in one place

/* ---------- the count ---------- */
/** Every way to fill n trays with the answers of four chatbots, whatever each of them says: how many are right for each chatbot, and in how many trays
 * three agree on the right amount. Never three wrong ones. Order does not matter, neither of trays nor of chatbots. */
function reach(n) {
  const good = Array.from({ length: 16 }, (_, k) => [0, 1, 2, 3].map((j) => (k >> j) & 1)).filter((p) => CHATBOTS - sum(p) < AGREE),
    code = (r) => r.sort((a, b) => a - b).reduce((s, v) => 32 * s + v, 0);
  let now = [new Set([0])]; // now[s]: with s safe trays
  for (let t = 0; t < n; t++) {
    const next = Array.from({ length: t + 2 }, () => new Set());
    now.forEach((set, s) => {
      for (const q of set) {
        const r = [q >> 15, (q >> 10) & 31, (q >> 5) & 31, q & 31];
        for (const p of good) next[s + +(sum(p) >= AGREE)].add(code(r.map((v, j) => v + p[j])));
      }
    });
    now = next;
  }
  return now.map((set) => [...set].map((q) => [q >> 15, (q >> 10) & 31, (q >> 5) & 31, q & 31]));
}
/** The fewest answers to change if each chatbot is right `right` times: too many right ones would have to be changed, too. */
const tried = (ways, safe, right) => Math.min(...ways.slice(safe).flat().map((r) => sum(r.map((v) => Math.abs(v - right)))));

test('the smallest number of corrections is the one that trying everything finds, for every wish', () => {
  const ways = reach(CHILDREN);
  for (let safe = 0; safe <= CHILDREN; safe++) assert.equal(fewest(safe), tried(ways, safe, RIGHT / CHATBOTS), String(safe));
  assert.equal(fewest(SAFE), 13);
  // and smaller groups with every share of right answers: it is what three for a safe child and two for each other one are more than there are
  for (const n of [1, 2, 3, 4, 5]) {
    const w = reach(n);
    for (let right = 0; right <= n; right++) for (let safe = 0; safe <= n; safe++) if (CHATBOTS * right <= AGREE * safe + 2 * (n - safe)) assert.equal(tried(w, safe, right), AGREE * safe + 2 * (n - safe) - CHATBOTS * right, `${n} ${right} ${safe}`);
  }
});

test('each check passes alone: 39 of 40 right answers are enough, and 40 wrong ones fit in pairs', () => {
  assert.ok(AGREE * SAFE === 39 && 39 <= RIGHT);
  assert.ok((AGREE - 1) * CHILDREN === N - RIGHT);
  // together there is one place in each of 13 trays, and two in the others
  assert.equal(N - RIGHT - (SAFE * (CHATBOTS - AGREE) + (CHILDREN - SAFE) * (AGREE - 1)), 13);
});

/* ---------- the pictures ---------- */
test('the pictures show what the words say, marble for marble', () => {
  const { kind, after } = D;
  assert.deepEqual([[...kind].filter((k) => k === 'b').length, kind.length], [RIGHT, N]);
  for (const s of ['mixed', 'blue', 'red', 'both', 'fixed']) assert.ok(alone(D[s]) && D[s].length === N, s);
  const mixed = count(D.mixed, kind);
  assert.ok(mixed.trays.every(([a, b]) => a + b === CHATBOTS) && !mixed.beside.length);
  assert.deepEqual(mixed.trays[2], [3, 1]); // Mia, as in the first picture
  assert.ok(mixed.trays.some(([, b]) => b >= AGREE) && new Set(mixed.trays.map(String)).size === 5);
  // three blue ones in 13 trays, and one is left over
  assert.deepEqual(count(D.blue, kind).trays.map(([a]) => a), [...Array(SAFE).fill(3), 1, ...Array(6).fill(0)]);
  // two red ones in every tray
  assert.deepEqual(count(D.red, kind).trays, Array(CHILDREN).fill([2, 2]));
  // together: 13 find no place, one beside each of the 13 trays
  const both = count(D.both, kind);
  assert.deepEqual(both.trays, [...Array(SAFE).fill([3, 1]), [1, 2], ...Array(6).fill([0, 2])]);
  assert.deepEqual(both.beside.sort((a, b) => a - b), Array.from({ length: SAFE }, (_, t) => t));
  // corrected: 53 and 27, 13 children safe, nobody on a wrong amount
  const fixed = count(D.fixed, after);
  assert.deepEqual(fixed.trays, [...Array(SAFE).fill([3, 1]), ...Array(CHILDREN - SAFE).fill([2, 2])]);
  assert.deepEqual([0, 1].map((k) => sum(fixed.trays.map((t) => t[k]))), [53, 27]);
  // corrected are exactly those that lay beside
  assert.deepEqual([...after].flatMap((k, m) => (k !== kind[m] ? [m] : [])), D.both.flatMap(([a], m) => (a === 'beside' ? [m] : [])));
});

test('moving marbles changes no answer: each chatbot keeps its hollow, and is right for ten children', () => {
  for (const s of ['mixed', 'blue', 'red']) {
    D[s].forEach(([, j], m) => assert.equal(j, m % CHATBOTS, `${s} ${m}`));
    for (let j = 0; j < CHATBOTS; j++) assert.equal(D[s].filter(([, h], m) => h === j && D.kind[m] === 'b').length, 10);
  }
  // the third blue one comes back into the hollow of its chatbot, and the corrected one goes where it had been
  for (const s of ['both', 'fixed']) D[s].forEach(([a, j], m) => assert.ok(a === 'beside' || j === m % CHATBOTS));
  D.fixed.forEach((p, m) => {
    if (D.both[m][0] === 'beside') assert.equal(D.red.findIndex((q) => String(q) === String(p)) % CHATBOTS, m % CHATBOTS);
    else assert.deepEqual(p, D.both[m]);
  });
});

test('"Your turn": in each of the 21 pictures exactly as many find no place as must be corrected', () => {
  assert.equal(D.wish.length, CHILDREN + 1);
  D.wish.forEach((places, safe) => {
    const { trays, beside } = count(places, D.kind);
    assert.ok(alone(places));
    assert.equal(beside.length, fewest(safe));
    assert.deepEqual(beside.sort((a, b) => a - b), Array.from({ length: safe }, (_, t) => t));
    trays.forEach(([a, b], t) => {
      assert.ok(b <= AGREE - 1 && a + b <= CHATBOTS, `${safe}: ${t}`);
      if (t < safe) assert.ok(b === 1 && (a === AGREE || AGREE * safe > RIGHT));
      else assert.equal(b, 2);
    });
    // corrected they fill all that is empty, and then every safe child has three
    assert.equal(sum(trays.map(([a, b]) => CHATBOTS - a - b)), beside.length);
    assert.ok(trays.slice(0, safe).every(([, b]) => CHATBOTS - b >= AGREE));
    assert.ok(existsSync(file(`data/majority/wish-${String(safe).padStart(2, '0')}.webp`)));
  });
  assert.deepEqual(D.wish[SAFE], D.both);
  assert.deepEqual(D.wish[0], D.red);
});

/* ---------- the words and the times ---------- */
const plain = (s) => s.replaceAll('<br>', ' ');
const make = () => {
  const f = new Pictures({ folder: 'data/majority/', ...film, turn: () => ({ picture: 'wish-13', say: told(13) }) });
  f.frame(1440, 900);
  return f;
};
test('short plain sentences: at most two lines of nine words, no dashes, and time to read each of them', () => {
  const f = make();
  for (const s of [...film.stills.map((s) => s.say), ...Array.from({ length: CHILDREN + 1 }, (_, n) => told(n))]) {
    const lines = s.split('<br>');
    assert.ok(lines.length <= 2 && lines.every((l) => l.split(/\s+/).length <= 9), s);
    assert.ok(/[.?]$/.test(s) && !/[\u2013\u2014]| AI/.test(s), s);
  }
  assert.equal(f.lines.length, film.stills.length);
  f.lines.forEach(([a, z, s], k) => {
    assert.ok(z - a > reading(s) && a >= (f.lines[k - 1]?.[1] ?? TITLE) - 1e-9, s);
    // the picture stands still as long as the sentence is there
    for (const t of [a + 1e-6, (a + z) / 2, z - 1e-6]) assert.deepEqual([f.at(t).v, f.at(t).moves], [film.stills[k].at, false], s);
    assert.ok(f.at((a + z) / 2).say.alpha > 0.99 && f.at((a + z) / 2).over.a > 0.99);
  });
  assert.ok(f.length + KEEP < 88, `${f.length + KEEP}`);
  for (const [n, text] of [[13, '13 children safe: 13 marbles find no place. So at least 13 answers must be corrected.'], [1, '1 child safe: 1 marble finds no place. So at least 1 answer must be corrected.'], [14, '14 children safe: 14 marbles find no place. Right answers run short too. 14 must be corrected.']]) assert.equal(plain(told(n)), text);
});

test('the parts, the question at the top, and one label at a time', () => {
  const f = make();
  assert.deepEqual(f.chapters.map((q) => q.name), ['The question', '20 children', 'First check', 'Second check', 'Both together', 'The answer', 'In pairs', 'Your turn']);
  assert.ok(f.chapters.at(-1).at === f.length && f.chapters[0].at === 0);
  f.chapters.slice(0, -1).forEach((q, k) => assert.ok(q.still > q.at && q.still < f.chapters[k + 1].at && f.at(q.still).say?.alpha > 0.9, q.name));
  assert.equal(f.asked, 0); // the question is read before the film begins
  assert.equal(film.stills.filter((s) => s.tag).length, 1);
  assert.equal(parseInt(film.stills.find((s) => s.tag).tag.text), fewest(SAFE));
});

test('the video runs forwards as fast as the time, stands between, and is the same at the same time', () => {
  const f = make(),
    g = make();
  let v = f.at(0).v;
  for (let t = 0; t < f.length; t += 1 / 60) {
    const s = f.at(t);
    assert.ok(s.v - v > -1e-9 && s.v - v < 1 / 60 + 1e-6, String(t));
    v = s.v;
  }
  assert.ok(Math.abs(v - film.end) < 0.05);
  for (const t of [50, 3, 21.3, 70, 0]) assert.deepEqual(g.at(t), f.at(t));
  const { pieces } = plan(film.stills, film.end);
  pieces.forEach((p, k) => k && assert.ok(p.a === pieces[k - 1].z && p.from === pieces[k - 1].to));
  // without the video the stills follow each other, without a jump
  for (let t = 0, was = null; t < f.length; t += 1 / 60) {
    const { from, to, u } = f.at(t).slides;
    if (was && was.to !== to) assert.ok(was.u > 0.99 && (from === was.to || film.stills[from].at === film.stills[was.to].at || u === 1), String(t));
    was = { to, u };
  }
});

/* ---------- the window and the files ---------- */
test('the action lies in the free part of every window; in "Your turn" over the handle and the words', () => {
  const f = make();
  for (const [w, h] of [[1440, 900], [1920, 1080], [1366, 640], [1024, 768], [820, 1180], [390, 844], [360, 640]]) {
    f.frame(w, h);
    for (const [k, [x, y, bw, bh]] of [freePart(w, h), turnBox(w, h), openBox(w, h)].entries()) {
      const p = f.places[k],
        [a, b, c, d] = ACTION;
      assert.ok(Math.abs(p.w / p.h - SHAPE) < 1e-9);
      assert.ok(p.x + a * p.w > x - 0.01 && p.x + c * p.w < x + bw + 0.01 && p.y + b * p.h > y - 0.01 && p.y + d * p.h < y + bh + 0.01, `${w} ${h} ${k}`);
    }
  }
  // on a phone the middle fills the width
  assert.ok(placed(freePart(390, 844)).w * (ACTION[2] - ACTION[0]) > 350);
});

/** The boxes of an mp4 with this name, wherever they are. */
const box = (b, name) => b.indexOf(name) + 4;
test('the files: a small video that is ready to play early and can be entered every half second, and a still for every sentence', () => {
  const b = readFileSync(file('data/majority/reel.mp4')),
    end = box(b, 'tkhd') - 8 + b.readUInt32BE(box(b, 'tkhd') - 8),
    long = b.readUInt32BE(box(b, 'mvhd') + 16) / b.readUInt32BE(box(b, 'mvhd') + 12);
  assert.ok(b.length < 3e6, String(b.length));
  assert.ok(b.indexOf('moov') < b.indexOf('mdat') && b.includes('avc1'));
  assert.deepEqual([b.readUInt32BE(end - 8) / 65536, b.readUInt32BE(end - 4) / 65536], [1200, 750]);
  assert.ok(long > film.end && long < film.end + 1, `${long}`);
  const s = box(b, 'stss'),
    keys = Array.from({ length: b.readUInt32BE(s + 4) }, (_, k) => b.readUInt32BE(s + 8 + 4 * k));
  assert.ok(keys[0] === 1 && keys.every((k, i) => !i || k - keys[i - 1] <= 12) && keys.length > 40);
  const names = [...film.stills.map((_, k) => `still-${k + 1}.webp`), ...D.wish.map((_, n) => `wish-${String(n).padStart(2, '0')}.webp`)];
  assert.deepEqual(readdirSync(file('data/majority/')).sort(), ['reel.mp4', 'groove.webp', 'marble.webp', 'slip.webp', ...names].sort());
  for (const n of names) assert.ok(statSync(file(`data/majority/${n}`)).size < 130e3, n);
});

test('the card says what is an example, what is assumed, and the two limits', () => {
  const p = c.projects.find((q) => q.id === 'majority'),
    all = p.measured.join(' ');
  for (const s of ['an example, not advice', 'the same wrong amount', '39 for 13 children', '53 are right and 27 are wrong', '49 in 100']) assert.ok(all.includes(s), s);
  assert.ok(p.now.includes('test questions with known answers') && p.now.includes('what three do together'));
  assert.equal(AGREE * SAFE + 2 * (CHILDREN - SAFE), 53);
});
