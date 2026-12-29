import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { film, works, rows, steps } from '../scripts/words.mjs';
const root = path.resolve(import.meta.dirname, '..'), read = (f) => fs.readFileSync(path.join(root, f), 'utf8'), has = (f) => fs.existsSync(path.join(root, f)), html = read('index.html');

test('every file the pages name is there', () => {
  for (const f of ['index.html', 'photos.html', '404.html']) for (const [, u] of read(f).matchAll(/(?:href|src)="([^"#]+)"/g)) { if (/^https?:/.test(u)) assert.match(u, /^https:/); else assert.ok(u === '/' || has(u.replace(/^\//, '')), `${f}: ${u}`); }
  for (const [, u] of read('page.css').matchAll(/url\(([^)]+)\)/g)) assert.ok(has(u), u);
  for (const f of fs.readdirSync(path.join(root, 'modules'))) for (const [, u] of read(`modules/${f}`).matchAll(/from '(\.[^']+)'/g)) assert.ok(has(path.join('modules', u)), `${f}: ${u}`);
  for (const f of ['data/words.txt', 'data/squares.json', 'data/points.json', 'data/birds.json', 'data/kept.webp', 'data/others.webp', 'assets/og.jpg']) assert.ok(has(f), f);
});
test('every link inside the page leads somewhere', () => { for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(['top', 'works'].includes(id) || html.includes(`id="${id}"`), id); });
test('four works with six steps each', () => {
  assert.equal(rows.length, 4); assert.deepEqual(steps, ['Known', 'Found', 'Why', 'Predicted', 'Tested', 'Now']); assert.equal(works.length, 3); for (const [, , sheets] of works) assert.equal(sheets.length, 6);
  assert.deepEqual([...html.matchAll(/data-stop="(\d+)"/g)].map((m) => +m[1]), [...Array(22).keys()]); assert.equal([...html.matchAll(/class="open"/g)].length, 24);
  works.forEach(([question], i) => assert.equal(question, rows[i + 1]));
});
test('without scripts the page is plain text that can be read', () => {
  assert.match(html, /<body class="still">/); assert.match(html, /<section class="say side sheet" id="works"/); assert.match(read('page.css'), /\.still \.say \{[^}]*visibility: visible/);
  for (const [, inner] of html.matchAll(/<section class="say[^>]*>(.*?)<\/section>/g)) for (const [, t] of inner.matchAll(/<(?:h1|h2|p)[^>]*>(.*?)<\/(?:h1|h2|p)>/g)) assert.ok(t.trim(), `an empty line in ${inner.slice(0, 80)}`);
});
test('the film goes forward', () => { let last = 0; for (const [at] of film) { const [a, b] = at.split(' ').map(Number); assert.ok(a >= last && b > a, at); last = b; } });
test('one main heading, and every section with its own', () => { assert.equal([...html.matchAll(/<h1/g)].length, 1); for (const id of ['papers', 'background', 'contact']) assert.match(html, new RegExp(`<section id="${id}">\\s*<h2>`)); });
test('the person is described for search engines, without the address', () => { const p = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1]); assert.equal(p.name, 'Navish Kumar'); assert.ok(!('email' in p)); });
