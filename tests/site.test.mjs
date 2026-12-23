// The page: its words, its links, and that nothing lies around that it does not use.
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { html } from '../scripts/build.mjs';
import { mail } from '../modules/render.mjs';
import { place } from '../modules/address.mjs';
import { opened } from '../modules/open.mjs';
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
  assert.ok(index.length < 30000);
});

test('the words are in the page itself', () => {
  const words = [c.name, c.role, c.group, c.question, c.email, ...c.projects.map((p) => p.question)];
  for (const p of c.papers) words.push(p.ask, p.shows, p.title, p.venue, p.authors.join(', '));
  for (const b of c.built) words.push(b.title, b.text);
  for (const p of c.places) words.push(p.name, p.what);
  for (const [year, , name] of c.works) words.push(String(year), name);
  for (const w of words) assert.ok(plain.includes(w), w);
});

test('a project without data is a question and nothing else', () => {
  for (const p of c.projects) {
    assert.equal(index.includes(`href="#${p.id}"`), !!p.data, p.id);
    assert.equal(index.includes(`id="${p.id}-page"`), !!p.data, p.id);
    if (p.data) assert.ok(existsSync(new URL('data/' + p.data, root)));
  }
});

test('links: https, places that exist, and mail that names only the question', () => {
  const ids = new Set([...index.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]));
  const open = c.projects.filter((p) => p.data).map((p) => p.id);
  for (const [, url] of index.matchAll(/ href="([^"]*)"/g)) {
    if (url.startsWith('#')) assert.ok(url === '#' || ids.has(url.slice(1)) || open.includes(url.slice(1).split('/')[0]), url);
    else if (url.startsWith('mailto:')) assert.ok(url === 'mailto:' + c.email || c.projects.some((p) => url === mail(p.question)), url);
    else if (!url.startsWith('https://')) assert.ok(existsSync(new URL(url, root)), url);
  }
  for (const id of open) assert.equal(index.split(mail(c.projects.find((p) => p.id === id).question)).length, 3);
  for (const [, file] of read('site.css').matchAll(/url\((assets[^)]+)\)/g)) assert.ok(existsSync(new URL(file, root)), file);
});

test('every id the modules ask for is in the page', () => {
  for (const f of readdirSync(new URL('modules/', root)))
    for (const [, id] of read('modules/' + f).matchAll(/\$\('#([\w-]+)/g)) assert.ok(index.includes(`id="${id}"`), `${f}: ${id}`);
  for (const { id: f, key } of c.projects.filter((p) => p.data && !p.main))
    for (const [, id] of (read(`modules/${f}.mjs`) + read('modules/sheet.mjs')).matchAll(/(?:page|this)\.(?:\$|rect)\('([\w-]+)'\)/g))
      assert.ok(index.includes(`id="${key}-${id}"`), `${f}: ${key}-${id}`);
});

test('addresses, new and old', () => {
  const open = ['distillation', 'majority'];
  const cases = {
    '': {},
    '#distillation': { project: 'distillation', step: 0 },
    '#distillation/3': { project: 'distillation', step: 2 },
    '#majority/9': { project: 'majority', step: 3 },
    '#memory/2': { section: 'current' },
    '#published': { section: 'published', native: true },
    '#papers': { section: 'published' },
    '#read/natural-gradient': { section: 'published' },
    '#read/majority': { project: 'majority', step: 0 },
    '#applied': { section: 'built' },
    '#work/safepin': { section: 'built' },
    '#signed-drift': { section: 'current' },
    '#path-basel': { section: 'background' },
    '#research': { section: 'current' },
    '#project/anything': { section: 'current' },
    '#top': { section: 'top' },
    '#no-such-place': {},
  };
  for (const [hash, want] of Object.entries(cases)) assert.deepEqual(place(hash, open), want, hash);
  assert.deepEqual(place('#memory/2', [...open, 'memory']), { project: 'memory', step: 1 });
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

test('the years: every work once, in its year, with a picture that exists', () => {
  const ids = [...c.projects, ...c.papers, ...c.built].map((p) => p.id);
  assert.deepEqual(c.works.map(([, id]) => id).sort(), ids.sort());
  for (const [year, id] of c.works) {
    const p = c.papers.find((p) => p.id === id);
    if (p) assert.ok(p.venue.includes(year), id);
  }
  for (const [, src] of index.matchAll(/ src="([^"]+webp)"/g)) assert.ok(existsSync(new URL(src, root)), src);
});

test('nothing lies around that the site does not use', () => {
  const own = Object.keys(opened);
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
      ...own.map((id) => `${id}.css`),
      'favicon.svg',
      'index.html',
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
  for (const f of readdirSync(new URL('modules/', root))) assert.ok(sources.includes(f) || c.projects.some((p) => p.data && f === p.id + '.mjs'), f);
  for (const f of readdirSync(new URL('assets/', root))) assert.ok(sources.includes(f), f);
  for (const f of readdirSync(new URL('assets/works/', root))) assert.ok(index.includes(f), f);
  for (const f of readdirSync(new URL('data/', root))) assert.ok(c.projects.some((p) => p.data === f) || sources.includes(f), f);
});
