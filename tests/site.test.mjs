// The page: its words, its links, and that nothing lies around that it does not use.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { html } from '../scripts/build.mjs';
import { mail, pages } from '../modules/render.mjs';
import { place } from '../modules/address.mjs';
import { filmTime, KEEP } from '../modules/film.mjs';
globalThis.matchMedia ??= () => ({ matches: false });
globalThis.document ??= { title: '', querySelector: () => null };
const { Known } = await import('../modules/known.mjs');
import * as c from '../modules/content.mjs';
import { read, root } from './files.mjs';

const index = read('index.html');
const plain = index
  .replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ')
  .replace(/<[^>]*>/g, ' ')
  .replace(/&amp;/g, '&')
  .replace(/\s+/g, ' ');

test('index.html is what the build writes, and small', () => {
  assert.equal(index, html());
  assert.ok(index.length < 64000);
});

test('the words are in the page itself', () => {
  const words = [c.name, c.role, c.question, c.email, ...c.projects.map((p) => p.question)];
  for (const p of c.papers) words.push(p.ask, ...[p.measured].flat(), p.paper, p.title, p.venue, p.authors.join(', '));
  for (const p of c.places) words.push(`${p.from} to ${p.to ?? 'now'}`, p.name, p.what);
  for (const w of words) assert.ok(plain.includes(w), w);
});

test('every film has one short sentence to keep, in its page', () => {
  for (const p of [...c.projects, ...c.papers]) {
    assert.ok(p.keep.split(' ').length <= 12 && /[.]$/.test(p.keep), p.id);
    assert.ok(pages().split(`<div id="${p.id}-page`)[1].split('</main>')[0].includes(`<p class="keep">${p.keep}</p>`), p.id);
  }
});

test('the sentence to keep stands on the last picture of the film; then it is your turn', () => {
  assert.deepEqual([0, 7.5, 9.99].map((t) => filmTime(t, 10)), [0, 7.5, 9.99]);
  for (const t of [10, 11, 10 + KEEP - 0.01]) assert.ok(filmTime(t, 10) < 10 && filmTime(t, 10) > 9.99);
  assert.equal(filmTime(10 + KEEP, 10), 10);
  assert.equal(KEEP, 3.4);
});

const HOME = index.split('id="room"')[0],
  roomOf = (id) => HOME.split(`<li class="room" data-id="${id}">`)[1].split('</li>')[0];
test('every work has its room: question, hook, one link, a loop with its still', () => {
  assert.equal(HOME.split('class="room"').length - 1, c.projects.length + c.papers.length);
  for (const p of [...c.projects, ...c.papers]) {
    const room = roomOf(p.id);
    assert.ok(room.includes(`href="#${p.id}">${p.question ?? p.ask}</a>`) && room.includes(`<p class="hook">${p.hook}</p>`), p.id);
    assert.equal(room.split('href="#').length, 2, p.id);
    const video = room.match(/<video [^>]*>/)[0];
    for (const s of [`src="data/loops/${p.id}.mp4"`, ' muted', ' loop', ' playsinline', 'preload="none"']) assert.ok(video.includes(s), `${p.id} ${s}`);
    assert.ok(room.match(/<img [^>]*>/)[0].includes(`src="data/loops/${p.id}.webp"`) && room.includes('class="pic" aria-hidden="true"'), p.id);
  }
});

test('a hook is short and does not tell what the film finds; the sentence to keep is hidden until the film has been seen', () => {
  for (const p of [...c.projects, ...c.papers]) {
    assert.ok(p.hook.split(' ').length <= 16 && /[.?]$/.test(p.hook) && !/[\u2013\u2014]/.test(p.hook), p.id);
    assert.ok(!p.hook.includes(p.keep) && roomOf(p.id).includes(`<p class="keep">${p.keep}</p>`), p.id);
  }
  assert.match(read('site.css'), /#home \.room:not\(\.known\) \.keep,[^{}]*\{\s*visibility: hidden/);
});

test('what was seen is known, once new, on this computer; and also where nothing may be kept', () => {
  let box = null;
  const kept = { get: () => box, set: (s) => (box = s) },
    a = new Known(kept);
  a.learn('drift');
  a.learn('drift');
  assert.deepEqual([[...a.all], [...a.fresh]], [['drift'], ['drift']]);
  const b = new Known(kept);
  assert.deepEqual([[...b.all], [...b.fresh]], [['drift'], []]);
  const no = () => {
      throw Error('not here');
    },
    d = new Known({ get: no, set: no });
  d.learn('memory');
  assert.deepEqual([...d.all], ['memory']);
  assert.deepEqual([...new Known({ get: () => '{"a":1}', set: no }).all], []);
});

test('every paper has its page: question, authors, venue, links and what the paper says', () => {
  const all = pages();
  for (const p of c.papers) {
    assert.ok(index.includes(`id="${p.id}-page"`), p.id);
    const page = all.split(`<div id="${p.id}-page`)[1].split('</main>')[0];
    assert.ok(page.startsWith('" class="project film-page"'));
    for (const s of [p.ask, p.authors.join(', '), p.venue, p.about, 'In technical terms: ' + p.paper, ...p.links.map(([, u]) => u)]) assert.ok(page.includes(s), s);
    assert.ok(!page.includes('mailto:'));
    assert.deepEqual(place(`#${p.id}/5`, [p.id], [p.id]), { project: p.id, step: 4 });
  }
});

test('every project has a page and data', () => {
  for (const p of c.projects) {
    assert.ok(index.includes(`href="#${p.id}"`) && index.includes(`id="${p.id}-page"`), p.id);
    assert.ok(existsSync(new URL('data/' + p.data, root)));
  }
});

test('links: https, places that exist, and mail that names only the question', () => {
  const ids = new Set([...index.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]));
  const open = [...c.projects, ...c.papers].map((p) => p.id);
  for (const [, url] of index.matchAll(/ href="([^"]*)"/g)) {
    if (url.startsWith('#')) assert.ok(url === '#' || ids.has(url.slice(1)) || open.includes(url.slice(1).split('/')[0]), url);
    else if (url.startsWith('mailto:')) assert.ok(url === 'mailto:' + c.email || c.projects.some((p) => url === mail(p.question)), url);
    else if (!url.startsWith('https://')) assert.ok(existsSync(new URL(url, root)), url);
  }
  for (const p of c.projects) assert.equal(index.split(mail(p.question)).length, 3);
  for (const [, file] of read('site.css').matchAll(/url\((assets[^)]+)\)/g)) assert.ok(existsSync(new URL(file, root)), file);
});

test('every id the modules ask for is in the page', () => {
  for (const f of readdirSync(new URL('modules/', root)).filter((f) => f.endsWith('.mjs')))
    for (const [, id] of read('modules/' + f).matchAll(/\$\('#([\w-]+)/g)) assert.ok(index.includes(`id="${id}"`), `${f}: ${id}`);
  for (const { id: f, key } of [...c.projects, ...c.papers])
    for (const [, id] of read(`modules/${f}.mjs`).matchAll(/getElementById\('([\w-]+)'\)/g)) assert.ok(id.startsWith(key + '-') && index.includes(`id="${id}"`), `${f}: ${id}`);
});

test('addresses, new and old', () => {
  const open = ['distillation', 'majority'];
  const cases = {
    '': {},
    '#distillation': { project: 'distillation', step: -1 },
    '#distillation/1': { project: 'distillation', step: 0 },
    '#distillation/3': { project: 'distillation', step: 2 },
    '#majority/9': { project: 'majority', step: 3 },
    '#memory/2': { section: 'current' },
    '#published': { section: 'published', native: true },
    '#papers': { section: 'published' },
    '#read/natural-gradient': { section: 'published' },
    '#read/majority': { project: 'majority', step: -1 },
    '#built': { section: 'background' },
    '#applied': { section: 'background' },
    '#work/anything': { section: 'background' },
    '#signed-drift': { section: 'current' },
    '#path-basel': { section: 'background' },
    '#research': { section: 'current' },
    '#project/anything': { section: 'current' },
    '#top': { section: 'top' },
    '#no-such-place': {},
  };
  for (const [hash, want] of Object.entries(cases)) assert.deepEqual(place(hash, open), want, hash);
  assert.deepEqual(place('#memory/2', [...open, 'memory']), { project: 'memory', step: 1 });
  assert.deepEqual(place('#memory/5', [...open, 'memory'], ['memory']), { project: 'memory', step: 4 });
});

test('what machines read: title, description, picture, person', () => {
  assert.match(index, /<html lang="en">/);
  assert.match(index, /<title>Navish Kumar/);
  assert.match(index, /<meta name="description" content="[^"]{60,200}">/);
  const og = readFileSync(new URL('assets/og.png', root));
  assert.deepEqual([og.readUInt32BE(16), og.readUInt32BE(20)], [1200, 630]);
  const person = JSON.parse(index.match(/ld\+json">(.*?)<\/script>/)[1]);
  assert.deepEqual(Object.keys(person).sort(), ['@context', '@type', 'affiliation', 'alumniOf', 'jobTitle', 'name', 'sameAs', 'url']);
  assert.ok(read('sitemap.xml').includes(c.site) && read('robots.txt').includes('sitemap.xml'));
});

test('the places follow each other without a gap, the newest first, and every picture exists', () => {
  c.places.forEach((p, k) => assert.equal(p.to, c.places[k - 1]?.from, p.name));
  for (const [, src] of index.matchAll(/ src="([^"]+webp)"/g)) assert.ok(existsSync(new URL(src, root)), src);
});

test('nothing lies around that the site does not use', () => {
  assert.deepEqual(
    readdirSync(root)
      .filter((f) => f !== '.git' && f !== 'node_modules')
      .sort(),
    [
      '.github',
      '.nojekyll',
      '404.html',
      'CREDITS.md',
      'LICENSE',
      'README.md',
      'assets',
      'data',
      'favicon.svg',
      'index.html',
      'film.css',
      'modules',
      'package.json',
      'robots.txt',
      'scripts',
      'site.css',
      'sitemap.xml',
      'tests',
    ].sort(),
  );
  const sources =
    readdirSync(new URL('modules/', root))
      .map((f) => read('modules/' + f))
      .join('') +
    index +
    read('site.css') +
    read('CREDITS.md') +
    read('scripts/build.mjs');
  for (const f of readdirSync(new URL('modules/', root)).filter((f) => f !== 'README-stage.md')) assert.ok(sources.includes(f) || [...c.projects, ...c.papers].some((p) => f === p.id + '.mjs'), f);
  for (const f of readdirSync(new URL('assets/', root))) assert.ok(sources.includes(f), f);
  for (const f of readdirSync(new URL('data/loops/', root))) assert.ok(index.includes(`data/loops/${f}`), f);
  assert.deepEqual(readdirSync(new URL('data/home/', root)).sort(), ['phone.webp', 'table.webp', ...c.projects.map((p) => p.id + '.mp4')].sort());
  for (const f of readdirSync(new URL('data/', root))) assert.ok(c.projects.some((p) => p.data === f) || sources.includes(f), f);
});

test('without the room every film has a picture and a sentence for each chapter', async () => {
  for (const { id } of [...c.projects, ...c.papers]) {
    const text = read(`modules/${id}.mjs`),
      // a film on the table keeps its sentences in its own module
      from = text.match(/town: true/) && text.match(/import {[^}]*\bbeats\b[^}]*} from '\.\/([\w-]+)\.mjs'/)?.[1],
      list = from ? (await import(`../modules/${from}.mjs`)).beats : text.match(/stills: \[\n([\s\S]*?)\n  \]/)[1].trim().split('\n');
    assert.ok(list.length > 2, id);
    list.forEach((_, i) => assert.ok(existsSync(new URL(`data/${id}/still-${i + 1}.webp`, root)), `${id} ${i + 1}`));
  }
});
