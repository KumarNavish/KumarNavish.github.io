// The home page: the table of birds, with real numbers, and the moving pictures beside the questions.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import { read, root } from './files.mjs';
import { STEP, viewAt, VIEWS } from '../modules/birds-film.mjs';
import * as c from '../modules/content.mjs';
globalThis.matchMedia ??= () => ({ matches: false });
globalThis.document ??= { title: '', querySelector: () => null, querySelectorAll: () => [] };
const { which, strength, LASTS, N } = await import('../modules/home.mjs');
const { nearest } = await import('../modules/rooms.mjs');
const ids = [...c.projects, ...c.papers].map((p) => p.id),
  file = (name) => new URL(name, root),
  weight = (name) => statSync(file(name)).size,
  { look, ink } = JSON.parse(read('data/home/memory.json'));

test('the birds on the table are as sure as measured: of the learned photos, and after the small move', () => {
  const grid = gunzipSync(readFileSync(file('tests/data/birds.bin'))),
    corner = viewAt(STEP.s, STEP.row, STEP.col),
    sure = (l) => new Set(look.filter((_, k) => l[k] >= 0.9)).size;
  assert.ok(look.length === N && ink.length === 2 && ink.every((l) => l.length === N));
  assert.equal(new Set(look).size, 158);
  [0, corner].forEach((v, k) => ink[k].forEach((p, i) => assert.ok(Math.abs(p - grid[look[i] * VIEWS + v] / 255) < 6e-4)));
  assert.deepEqual(ink.map(sure), [155, 41]);
});

test('every round lays each print once; it bleaches from the one strength to the other, without a jump, and then rests', () => {
  for (const round of [0, 1, 7]) assert.equal(new Set(Array.from({ length: N }, (_, i) => which(i, round))).size, N);
  for (const i of [0, 55, 159]) {
    assert.deepEqual(strength(0.97, 0.1, i, 0), { ink: 0.97, rough: 0 });
    let was = 0.97;
    for (let t = 0; t < LASTS + 0.5; t += 1 / 60) {
      const s = strength(0.97, 0.1, i, t).ink;
      assert.ok(Math.abs(s - was) < 0.08, `${i} ${t}`);
      was = s;
    }
    const end = strength(0.97, 0.1, i, LASTS);
    assert.ok(Math.abs(end.ink - 0.1) < 1e-6 && end.rough < 1e-6);
  }
});

/** The size of the picture in an mp4, and its length in seconds. */
function film(b) {
  const head = b.indexOf('mvhd') + 4,
    track = b.indexOf('tkhd'),
    end = track - 4 + b.readUInt32BE(track - 4);
  return { w: b.readUInt32BE(end - 8) / 65536, h: b.readUInt32BE(end - 4) / 65536, long: b.readUInt32BE(head + 16) / b.readUInt32BE(head + 12) };
}
test('every work has a loop and a still: small, 4 to 7 seconds, in the shape of its place, ready to play before all of it is there', () => {
  for (const id of ids) {
    const b = readFileSync(file(`data/loops/${id}.mp4`)),
      { w, h, long } = film(b),
      shape = c.projects.some((p) => p.id === id) ? 3 / 2 : 5 / 3;
    assert.ok(b.length < 450e3 && weight(`data/loops/${id}.webp`) < 90e3, id);
    assert.ok(long >= 4 && long <= 7, `${id} ${long}`);
    assert.ok(Math.abs(w / h - shape) < 0.01, `${id} ${w} ${h}`);
    assert.ok(b.indexOf('moov') < b.indexOf('mdat') && b.includes('avc1'), id);
  }
});

test('only the picture nearest to the middle plays, and only if a good part of it is seen', () => {
  const at = (...tops) => tops.map((top) => ({ top, height: 600 }));
  assert.equal(nearest(at(-500, 150, 800), 900), 1);
  assert.equal(nearest(at(-300, 420), 900), 1);
  assert.equal(nearest(at(700, 1400), 900), -1);
  assert.equal(nearest([], 900), -1);
});

/** What the page does for this visitor: which of its pictures play. */
async function played({ reduced = false, saveData = false }) {
  const calls = [],
    pic = () => {
      const li = { addEventListener() {} },
        v = { play: () => (calls.push('play'), Promise.resolve()), pause() {} };
      return { querySelector: () => v, closest: () => li, classList: { add() {}, remove() {} }, getBoundingClientRect: () => ({ top: 100, height: 600 }) };
    },
    was = [globalThis.document, globalThis.matchMedia],
    now = { document: { title: '', hidden: false, addEventListener() {}, querySelector: () => ({ hidden: false, classList: { contains: () => false } }), querySelectorAll: () => [pic()] }, matchMedia: () => ({ matches: reduced }), addEventListener() {}, innerHeight: 900, requestAnimationFrame: (f) => (f(), 1) };
  Object.assign(globalThis, now);
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { connection: { saveData } } });
  // `still` is read once, so the module is asked for anew
  const code = read('modules/rooms.mjs').replace("import { $, still } from './frame.mjs';", 'const $ = (s) => document.querySelector(s), still = matchMedia();').replace("import * as table from './home.mjs';", '');
  (await import('data:text/javascript,' + encodeURIComponent(code + `//${reduced}${saveData}`))).start();
  [globalThis.document, globalThis.matchMedia] = was;
  return calls.length;
}
test('a click on the picture reaches the question, whose link lies under it', () => {
  assert.match(read('site.css'), /\n\.pic \{[^}]*pointer-events: none/);
});

test('with reduced motion, or where data is to be saved, no picture plays', async () => {
  assert.equal(await played({}), 1);
  assert.equal(await played({ reduced: true }), 0);
  assert.equal(await played({ saveData: true }), 0);
});

test('the first screen is light: under 450 KB before anything is chosen', () => {
  const files = ['index.html', 'site.css', 'film.css', 'assets/fraunces.woff2', 'assets/dm-sans.woff2', 'data/home/memory.webp', 'data/home/memory.json', ...['app', 'frame', 'address', 'home', 'rooms', 'stage', 'film', 'nature', 'known'].map((m) => `modules/${m}.mjs`)];
  const sum = (list, f) => list.reduce((a, name) => a + f(name), 0),
    text = (f) => /\.(html|css|mjs|json)$/.test(f);
  for (const f of files) assert.ok(existsSync(file(f)), f);
  assert.ok(sum(files, weight) < 450e3, String(sum(files, weight)));
  // as it is sent, text packed: then also with the stills that a browser fetches early because they are near
  const stills = c.projects.map(({ id }) => `data/loops/${id}.webp`),
    sent = sum([...files, ...stills], (f) => (text(f) ? gzipSync(readFileSync(file(f))).length : weight(f)));
  assert.ok(sent < 450e3, String(sent));
});
