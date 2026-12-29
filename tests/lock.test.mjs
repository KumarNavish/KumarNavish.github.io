// The address must not be readable, and wrong photos must not open it. That the right ones do cannot be tested here, because they are not written down in this repository.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { open, SEALED, PHOTOS } from '../modules/lock.mjs';
const root = path.resolve(import.meta.dirname, '..'), files = fs.readdirSync(root, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => path.relative(root, path.join(f.parentPath, f.name))).filter((f) => !/^(\.git|node_modules)\//.test(f));

test('no file holds an e-mail address', () => {
  for (const f of files) { if (/\.(webp|jpg)$/.test(f)) continue; const s = fs.readFileSync(path.join(root, f), 'latin1'); assert.doesNotMatch(s, /[\w.+-]+(@|&#64;|&commat;|\s?[[(]at[\])]\s?)[\w-]+\.[a-z]{2,}/i, f); assert.doesNotMatch(s, /mailto:[a-z]/, f); }
});
test('the address is not merely written in another alphabet', () => {
  for (const s of [SEALED.text, SEALED.salt, SEALED.iv]) assert.doesNotMatch(Buffer.from(s, 'base64').toString('latin1'), /@|unibas|navish/i);
  assert.equal(Buffer.from(SEALED.text, 'base64').length, 64 + 16, 'padded, so its length tells nothing');
});
test('wrong photos leave it folded, and every try costs computing', async () => {
  assert.ok(SEALED.rounds >= 1e6); assert.equal(PHOTOS, 16);
  for (const wrong of [[], [...Array(PHOTOS).keys()]]) assert.equal(await open(wrong), null);
});
test('the page does not tell how many photos are right', () => {
  const contact = fs.readFileSync(path.join(root, 'index.html'), 'utf8').match(/<section id="contact">.*?<\/section>/s)[0]; assert.match(contact, /Touch every photo/); assert.doesNotMatch(contact.replace(/<[^>]+>/, ''), />[^<]*\b(\d+|two|three|four|five|six|seven|eight|nine|ten)\b/i);
});
