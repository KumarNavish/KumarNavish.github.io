// The birds: the data of the page is whole, and every photo has its credits.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, statSync } from 'node:fs';
import { read, root } from './files.mjs';
const D = JSON.parse(read('data/memory/memory.json')),
  size = (f) => statSync(new URL(f, root)).size,
  sum = (l) => l.reduce((a, b) => a + b);

test('120 practised photos of 20 kinds of birds, beside each another photo of the same kind, each with its chances', () => {
  assert.deepEqual([D.names.length, D.lab.length, D.old.length, new Set(D.old).size], [20, 158, 120, 120]);
  for (const list of [D.lab, D.shape, D.bytes]) assert.equal(list.length, 158);
  for (const list of [D.fresh.bytes, D.fresh.shape, D.moved, ...D.crops]) assert.equal(list.length, 120);
  assert.equal(new Set(D.old.map((i) => D.lab[i])).size, 20);
  assert.equal(D.once.length, D.birds.length);
  for (const s of [...D.once, D.often, D.onceViews, D.oftenViews]) {
    assert.deepEqual([s.old.length, s.new.length, s.right.length], [120, 120, 120]);
    assert.ok([...s.old, ...s.new].every((p) => p >= 0 && p <= 1) && /^[01]+$/.test(s.right));
    // more than half sure of the right bird: it is named right
    s.new.forEach((p, i) => assert.ok(p <= 0.501 || s.right[i] === '1', String(i)));
  }
  assert.equal(D.names[D.lab[D.example]], 'Tree Swallow');
  assert.equal(D.old.at(-1), D.example);
});

test('every photo is there and has author, link and licence', () => {
  assert.equal(size('data/memory/photos.bin'), sum(D.bytes));
  assert.equal(size('data/memory/fresh.bin'), sum(D.fresh.bytes));
  for (const i of [D.example, ...D.meet.map(([i]) => i)]) assert.ok(existsSync(new URL(`data/memory/large/${i}.webp`, root)), String(i));
  const rows = [
    ...read('data/memory/credits.html').matchAll(
      /<li><a href="https:\/\/www\.inaturalist\.org\/observations\/\d+">[^<]+<\/a> by [^<]+, <a href="https:\/\/creativecommons\.org\/[^"]+">(CC BY 4\.0|CC0 1\.0)<\/a><\/li>/g,
    ),
  ];
  assert.equal(rows.length, D.bytes.length + D.fresh.bytes.length);
});
