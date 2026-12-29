import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs'; import { createHash } from 'node:crypto';
import path from 'node:path';
import { questions, film, works, steps } from '../scripts/words.mjs';
const root = path.resolve(import.meta.dirname, '..'), read = (f) => fs.readFileSync(path.join(root, f), 'utf8'), has = (f) => fs.existsSync(path.join(root, f)), html = read('index.html');

test('every file the pages name is there', () => {
  for (const f of ['index.html', 'photos.html', '404.html']) for (const [, u] of read(f).matchAll(/(?:href|src)="([^"#]+)"/g)) { if (/^https?:/.test(u)) assert.match(u, /^https:/); else assert.ok(u === '/' || has(u.replace(/^\//, '').replace(/\?v=.*/, '')), `${f}: ${u}`); }
  for (const [, u] of read('page.css').matchAll(/url\(([^)]+)\)/g)) assert.ok(has(u), u);
  for (const f of fs.readdirSync(path.join(root, 'modules'))) for (const [, u] of read(`modules/${f}`).matchAll(/from '(\.[^']+)'/g)) assert.ok(has(path.join('modules', u)), `${f}: ${u}`);
  for (const f of ['data/words.txt', 'data/squares.json', 'data/points.json', 'data/birds.json', 'data/kept.webp', 'data/others.webp', 'data/three.webp', 'data/small.webp', 'assets/og.jpg']) assert.ok(has(f), f);
});
test('every link inside the page leads somewhere', () => { for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(id === 'top' || html.includes(`id="${id}"`), id); });
test('the first page asks four questions, and each opens a page of its own', () => {
  const home = html.match(/<div id="home">.*?<\/div>/s)[0], links = [...home.matchAll(/<a href="#(\w+)"><span class="pic"><\/span><span class="q"><b>(.*?)<\/b>/g)].map((m) => [m[1], m[2]]);
  assert.deepEqual(links, questions.map(([id, q]) => [id, q])); assert.equal(links.length, 4); assert.deepEqual([...html.matchAll(/<section class="say ask" id="(\w+)" [^>]*><h2>(.*?)<\/h2>/g)].map((m) => [m[1], m[2]]), links);
  assert.deepEqual([...html.matchAll(/<a href="#(\w+)" data-r="(\d)"><b>(.*?)<\/b>/g)].map((m) => [m[1], m[3]]), links); assert.match(read('modules/page.mjs'), new RegExp(`ROOMS = \\[${links.map(([id]) => `'${id}'`).join(', ')}\\]`));
});
test('every work has six steps', () => {
  assert.deepEqual(steps, ['Known', 'Found', 'Why', 'Predicted', 'Tested', 'Now']); assert.equal(works.length, 3); for (const sheets of works) assert.equal(sheets.length, 6);
  assert.deepEqual([...html.matchAll(/data-stop="(\d+)"/g)].map((m) => +m[1]), [...Array(21).keys()]);
});
test('without scripts the page is plain text that can be read', () => {
  assert.match(html, /<body class="still">/); assert.match(read('page.css'), /\.still \.say \{[^}]*visibility: visible/);
  for (const [, inner] of html.matchAll(/<section class="say[^>]*>(.*?)<\/section>/g)) for (const [, t] of inner.matchAll(/<(?:h1|h2|p)[^>]*>(.*?)<\/(?:h1|h2|p)>/g)) assert.ok(t.trim(), `an empty line in ${inner.slice(0, 80)}`);
});
test('the film goes forward', () => { let last = -1; for (const [at] of film) { const [a, b] = at.split(' ').map(Number); assert.ok(a >= last && b > a, at); last = b; } });
test('one main heading, and every section with its own', () => { assert.equal([...html.matchAll(/<h1/g)].length, 1); for (const id of ['approach', 'papers', 'background', 'contact']) assert.match(html, new RegExp(`<section id="${id}">\\s*<h2>`)); });
test('the person is described for search engines, without the address', () => { const p = JSON.parse(html.match(/<script type="application\/ld\+json">(.*?)<\/script>/)[1]); assert.equal(p.name, 'Navish Kumar'); assert.ok(!('email' in p)); });

test('every script and the styles are asked for by their content, so an old copy is never mixed with a new page', () => {
  const v = (f) => `${f}?v=${createHash('sha256').update(fs.readFileSync(path.join(root, f))).digest('hex').slice(0, 8)}`, map = JSON.parse(html.match(/<script type="importmap">(.*?)<\/script>/)[1]).imports;
  for (const f of fs.readdirSync(path.join(root, 'modules'))) assert.equal(map[`./modules/${f}`], `./${v(`modules/${f}`)}`, `${f}: npm run build`);
  assert.ok(html.includes(`href="${v('page.css')}"`), 'page.css: npm run build'); assert.ok(html.includes(`src="${v('modules/page.mjs')}"`)); assert.ok(html.indexOf('importmap') < html.indexOf('modulepreload'));
});
