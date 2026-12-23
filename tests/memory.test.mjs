// The birds: every number the page says, counted again from the data, and the credits of every photo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, statSync } from 'node:fs';
import { read, root } from './files.mjs';
const D = JSON.parse(read('data/memory/memory.json'));

test('158 flashcards of 20 birds, each with its numbers', () => {
  assert.deepEqual([D.names.length, D.lab.length, new Set(D.slot).size], [20, 158, 158]);
  for (const list of [D.lab, D.slot, D.shape, D.bytes, ...D.same, ...D.new, ...D.box]) assert.equal(list.length, 158);
  assert.deepEqual([D.same.length, D.new.length, D.box.length], [D.looks.length + 1, D.looks.length + 1, D.looks.length]);
  assert.equal(D.names[D.lab[D.example]], 'Tree Swallow');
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
