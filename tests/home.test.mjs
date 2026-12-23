// The sheet of the home page: every work is a side of 160 cards, with real numbers, and what a card shows depends on the time alone.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { read, root } from './files.mjs';
import { STEP, viewAt, VIEWS } from '../modules/birds-film.mjs';
import * as c from '../modules/content.mjs';
globalThis.matchMedia ??= () => ({ matches: false });
globalThis.document ??= { title: '', querySelector: () => null };
const { moments, steps, strength, lasts, N } = await import('../modules/home.mjs');
const ids = [...c.projects, ...c.papers].map((p) => p.id),
  side = (id) => JSON.parse(read(`data/home/${id}.json`));

/** Width and height of a webp file. */
function size(id) {
  const b = readFileSync(new URL(`data/home/${id}.webp`, root)),
    kind = b.toString('latin1', 12, 16);
  if (kind === 'VP8 ') return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
  const at = kind === 'VP8L' ? 21 : 0,
    v = b.readUInt32LE(at);
  assert.ok(at, kind);
  return [(v & 0x3fff) + 1, ((v >> 14) & 0x3fff) + 1];
}

test('every work is a side: 160 cards, pictures that are there, strengths between 0 and 1', () => {
  for (const id of ids) {
    const d = side(id),
      [w, h] = size(id),
      count = 16 * Math.round(h / ((w / 16) * 0.75));
    assert.ok(d.card >= 0 && d.card < N);
    assert.ok(d.first === undefined || (d.first >= 0 && d.first < count));
    for (const list of [d.moments]) {
      assert.equal(list[0].at, 0);
      for (const m of moments(list)) {
        assert.ok(m.at < 5.01 && m.look.length === N && m.ink.length === N, id);
        assert.ok(m.look.every((k) => Number.isInteger(k) && k >= -1 && k < count) && m.ink.every((v) => v >= 0 && v <= 1), id);
      }
      assert.ok(moments(list)[0].look[d.card] >= 0, id);
    }
  }
});

test('the birds on the home page are as sure as measured: of the learned photos, after the small move, of the learned ones again', () => {
  const grid = gunzipSync(readFileSync(new URL('tests/data/birds.bin', root))),
    corner = viewAt(STEP.s, STEP.row, STEP.col),
    M = moments(side('memory').moments),
    photo = M[0].look,
    sure = (l) => new Set(photo.filter((_, k) => l[k] >= 0.9)).size;
  assert.equal(new Set(photo).size, 158);
  [0, corner, 0].forEach((v, k) => M[k].ink.forEach((p, i) => assert.ok(Math.abs(p - grid[photo[i] * VIEWS + v] / 255) < 6e-4)));
  const words = c.projects.find((p) => p.id === 'memory').caption;
  assert.equal(words, `This AI knows ${sure(M[0].ink)} of 158 birds, and only ${sure(M[1].ink)} after a small camera move.`);
});

test('pizza: always 60 in full colour', () => {
  for (const m of moments(side('drift').moments)) assert.equal(m.ink.filter((v) => v === 1).length, 60);
});

test('on the table a side changes a little at a time: a few prints get another one put on them, what only goes back is left out, then all rests', () => {
  const order = Array.from({ length: N }, (_, i) => i);
  for (const id of ids) {
    const M = moments(side(id).moments),
      S = steps(M, order),
      end = lasts(S);
    assert.deepEqual([S[0].look, S[0].ink, S[0].put], [M[0].look, M[0].ink, []]);
    assert.ok(end < 7.5, `${id} ${end}`);
    S.slice(1).forEach((s, k) => {
      assert.ok(s.put.length <= 44, `${id} ${s.put.length}`);
      const m = M.find((m) => m.at === s.at);
      // a picture changes only under a new print, and what is seen is always what the work says of this place
      s.look.forEach((v, i) => assert.ok(s.put.includes(i) ? v === m.look[i] && v !== S[k].look[i] : v === S[k].look[i], `${id} ${i}`));
      s.ink.forEach((v, i) => v !== S[k].ink[i] && assert.equal(v, m.ink[i]));
    });
    for (const i of [0, 55, 159]) {
      const from = Math.max(0, S.findLastIndex((s) => s.put.includes(i)));
      assert.deepEqual(strength(S, i, 0, from), { ink: S[from].ink[i], rough: 0 });
      let was = strength(S, i, 0, from).ink;
      for (let t = 0; t < end + 0.5; t += 1 / 60) {
        const { ink } = strength(S, i, t, from);
        assert.ok(Math.abs(ink - was) < 0.08, `${id} ${i} ${t}`);
        was = ink;
      }
      assert.deepEqual(strength(S, i, end, from), strength(S, i, 99, from));
      assert.ok(Math.abs(was - S.at(-1).ink[i]) < 1e-6 && strength(S, i, end, from).rough < 1e-6);
      assert.equal(strength(S, i, 99, from, -1).ink, S[from].ink[i]); // another work came before anything began
    }
  }
});

test('the first screen is light: under 450 KB before anything is chosen', () => {
  const files = ['index.html', 'site.css', 'film.css', 'assets/fraunces.woff2', 'assets/dm-sans.woff2', `data/home/${c.projects[0].id}.webp`, `data/home/${c.projects[0].id}.json`, ...['app', 'frame', 'address', 'home', 'stage', 'film', 'nature', 'known'].map((m) => `modules/${m}.mjs`)];
  const all = files.map((f) => (assert.ok(existsSync(new URL(f, root)), f), statSync(new URL(f, root)).size)).reduce((a, b) => a + b);
  assert.ok(all < 450e3, String(all));
});

test('the 41 food photos that only the home page shows have author, title and link', () => {
  const rows = [...read('data/home/credits.html').matchAll(/<li><a href="https:\/\/[^"]+">[^<]+<\/a> by [^<]+, [^<]+<\/li>/g)];
  assert.equal(rows.length, 41);
  assert.ok(read('CREDITS.md').includes('data/home/credits.html'));
});
