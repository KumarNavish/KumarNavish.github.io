// The birds: every number the page says, counted again from the data, and the credits of every photo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, statSync } from 'node:fs';
import { read, root } from './files.mjs';
const D = JSON.parse(read('data/memory/memory.json')),
  last = D.arms.stored.p.length - 1,
  wrong = (said, is) => said.filter((p, i) => p !== is[i]).length,
  unsure = (p) => p.filter((x) => 1 - x > 0.1).length;

test('158 flashcards and 120 new photos, with the counted results', () => {
  assert.deepEqual([D.names.length, D.lab.length, D.labU.length, Math.round(D.looksMean[last])], [200, 158, 120, 58]);
  const { stored, fresh } = D.arms;
  assert.deepEqual([stored, fresh].map((a) => [wrong(a.pred[last], D.lab), wrong(a.predU[last], D.labU)]), [[0, 94], [1, 82]]);
  assert.deepEqual([stored, fresh].map((a) => [unsure(a.p[last]), unsure(a.crop[last])]), [[2, 116], [7, 5]]);
});

test('the bird shown large: a crop that is not mirrored, and a large fall', () => {
  const i = D.example;
  assert.equal(D.box[last][i][4], 0);
  assert.ok(D.arms.stored.p[last][i] > 0.98 && D.arms.stored.crop[last][i] < 0.01);
});

test('every photo is there and has author, link and licence', () => {
  assert.equal(statSync(new URL('data/memory/photos.bin', root)).size, D.bytes.reduce((a, b) => a + b));
  for (const i of D.lab.keys()) assert.ok(existsSync(new URL(`data/memory/large/${i}.webp`, root)), String(i));
  const rows = [
    ...read('data/memory/credits.html').matchAll(
      /<li><a href="https:\/\/www\.inaturalist\.org\/observations\/\d+">[^<]+<\/a> by [^<]+, <a href="https:\/\/creativecommons\.org\/[^"]+">(CC BY 4\.0|CC0 1\.0)<\/a><\/li>/g,
    ),
  ];
  assert.equal(rows.length, D.bytes.length);
});
