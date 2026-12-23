// The sheets of the drift page against the counts of the experiment, and the credits of every photo.
import test from 'node:test';
import assert from 'node:assert/strict';
import { read } from './files.mjs';
const D = JSON.parse(read('data/drift/drift.json')),
  pizzas = (l) => l.filter((i) => D.names[D.kind[i]] === 'Pizza').length;

test('sixty different photos on every sheet, with the counted pizzas', () => {
  for (const l of [...D.left, ...D.moved]) assert.equal(new Set(l).size, 60);
  assert.deepEqual(D.left.map(pizzas), [22, 16, 19, 19, 20, 16]);
  assert.deepEqual(D.kept, [0, 1, 2, 5, 10, 20, 30]);
  assert.deepEqual(D.moved.map(pizzas), [11, 15, 19, 26, 25, 28, 27]);
});

test('every photo is on a sheet and has author, title and link', () => {
  assert.equal(new Set([...D.left, ...D.moved].flat()).size, D.kind.length);
  const rows = [...read('data/drift/credits.html').matchAll(/<li><a href="https:\/\/[^"]+">[^<]+<\/a> by [^<]+, [^<]+<\/li>/g)];
  assert.equal(rows.length, D.kind.length);
});
