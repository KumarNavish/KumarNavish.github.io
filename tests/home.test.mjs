// The home page: the photograph with the four works, and the moving pictures beside the questions.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { read, root } from './files.mjs';
import * as c from '../modules/content.mjs';
globalThis.matchMedia ??= () => ({ matches: false });
globalThis.document ??= { title: '', querySelector: () => null, querySelectorAll: () => [] };
const { PIECES, THINGS } = await import('../modules/pieces.mjs');
const { nearest } = await import('../modules/rooms.mjs');
const ids = [...c.projects, ...c.papers].map((p) => p.id),
  file = (name) => new URL(name, root),
  weight = (name) => statSync(file(name)).size;

test('each of the four works lies on the photograph: it can be pressed, says its question, and has a short film that fits its place', () => {
  const index = read('index.html'),
    all = [...index.matchAll(/<a class="thing" href="#([\w-]+)"[\s\S]*?<\/a>/g)];
  assert.deepEqual(all.map((m) => m[1]), c.projects.map((p) => p.id));
  let sum = 0;
  for (const [k, { id, question }] of c.projects.entries()) {
    assert.ok(all[k][0].includes(`>${question}</span>`) && all[k][0].includes(`src="data/home/${id}.mp4"`) && all[k][0].includes('preload="none"'), id);
    for (const corners of [THINGS[id].wide, THINGS[id].tall]) assert.ok(corners.split(' ').length >= 8 && corners.split(' ').every((v) => v >= 0 && v <= 100), id);
    const [x, y, w, h] = PIECES[id],
      b = readFileSync(file(`data/home/${id}.mp4`)),
      f = film(b);
    assert.ok(x + w <= 100 && y + h <= 100 && Math.abs(f.w / f.h - (w / h) * 1.6) < 0.03, id);
    assert.ok(f.long > 1 && f.long < 2.5 && b.indexOf('moov') < b.indexOf('mdat'), id);
    sum += b.length;
  }
  assert.ok(sum < 300e3, String(sum));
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
      shape = 3 / 2;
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
    fetched = [],
    pic = () => {
      const li = { addEventListener() {}, dataset: { id: 'memory' } },
        v = { play: () => (calls.push('play'), Promise.resolve()), pause() {} };
      return { querySelector: () => v, closest: () => li, classList: { add() {}, remove() {} }, getBoundingClientRect: () => ({ top: 100, height: 600 }) };
    },
    was = [globalThis.document, globalThis.matchMedia],
    now = { document: { title: '', hidden: false, addEventListener() {}, querySelector: () => ({ hidden: false, classList: { contains: () => false } }), querySelectorAll: () => [pic()] }, matchMedia: () => ({ matches: reduced }), addEventListener() {}, innerHeight: 900, IntersectionObserver: class { observe() {} }, requestAnimationFrame: (f) => (f(), 1) };
  Object.assign(globalThis, now);
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { connection: { saveData } } });
  // `still` is read once, so the module is asked for anew
  const code = read('modules/rooms.mjs').replace("import { $, still } from './frame.mjs';", 'const $ = (s) => document.querySelector(s), still = matchMedia();').replace("import * as table from './home.mjs';", '');
  (await import('data:text/javascript,' + encodeURIComponent(code + `//${reduced}${saveData}`))).start((id) => fetched.push(id));
  await new Promise((done) => setTimeout(done, 800));
  [globalThis.document, globalThis.matchMedia] = was;
  return [calls.length, ...fetched];
}
test('a click on the picture reaches the question, whose link lies under it', () => {
  assert.match(read('site.css'), /\n\.pic \{[^}]*pointer-events: none/);
});

test('a picture is fetched one and a half windows before it is seen', () => {
  assert.match(read('modules/rooms.mjs'), /loading = 'eager'[\s\S]*rootMargin: '150% 0px'/);
});

test('a work is fetched while its picture plays; with reduced motion, or where data is to be saved, neither happens', async () => {
  assert.deepEqual(await played({}), [1, 'memory']);
  assert.deepEqual(await played({ reduced: true }), [0]);
  assert.deepEqual(await played({ saveData: true }), [0]);
});

test('the first screen is light: under 450 KB before anything is chosen', () => {
  const files = ['index.html', 'site.css', 'film.css', 'assets/fraunces.woff2', 'assets/dm-sans.woff2', 'data/home/table.webp', ...['app', 'frame', 'address', 'home', 'rooms', 'stage', 'film', 'nature', 'known'].map((m) => `modules/${m}.mjs`)];
  const sum = (list, f) => list.reduce((a, name) => a + f(name), 0),
    text = (f) => /\.(html|css|mjs|json)$/.test(f);
  for (const f of files) assert.ok(existsSync(file(f)), f);
  assert.ok(sum(files, weight) < 450e3, String(sum(files, weight)));
  // as it is sent, text packed: then also with the first stills below, which a browser fetches early because they are near
  const stills = c.projects.slice(0, 2).map(({ id }) => `data/loops/${id}.webp`),
    sent = sum([...files, ...stills], (f) => (text(f) ? gzipSync(readFileSync(file(f))).length : weight(f)));
  assert.ok(sent < 450e3, String(sent));
});
