// Every number that the papers show is computed again from the data, and the words of the page must say the same.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
globalThis.document = { createElement: () => ({ getContext: () => ({}) }) };
const load = async (n) => (await import(`../modules/${n}.mjs`)).default, json = (n) => JSON.parse(fs.readFileSync(new URL(`../data/${n}.json`, import.meta.url)));
const { count } = await import('../modules/vote.mjs'), [gaps, vote, stored, trust] = await Promise.all(['gaps', 'vote', 'stored', 'trust'].map(load)), points = json('points'), birds = json('birds'), sq = json('squares');
for (const p of [gaps, vote, stored, trust]) p.load(points, { heap() {} }, birds);
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8').replaceAll('<i class="m">', '').replaceAll('</i>', ''), said = (t) => assert.ok(html.includes(t), t), line = (p, c, h) => p.eq(c, h ?? p.end(c)).map((x) => typeof x === 'string' ? x : `[${x.v} ${x.s}]`).join(' ');

test('words: the row of the squirrel sentence', () => {
  const four = sq.four.reduce((s, [, side]) => s + side * side, 0), others = 182 / 16; assert.equal(four.toFixed(1), '18.4'); assert.equal(others.toFixed(1), '11.4'); assert.equal((others / (others + four)).toFixed(2), '0.38'); assert.equal((sq.area / (sq.area + four)).toFixed(2), '0.37');
  said('hold 38 percent of the chance. Counted in the full book, it is 37.'); said('The other 152,060');
});
test('words: 12,000 new gaps', () => { assert.equal(points.words.length, 24000); assert.equal(line(gaps, 4), '[1.0 lines of 16 filled] → [4 in 100 off, on average]'); assert.equal(line(gaps, 4, { t: 1 }), '[16.0 lines of 16 filled] → [38 in 100 off, on average]'); });
test('vote: places for the wrong votes', () => {
  const t = count({}); assert.deepEqual([t.bad, t.places, t.over], [400, 281, 119]); assert.equal(line(vote, 2), '[400 wrong votes] − [281 places] = [119 to be corrected]'); said('That makes 281 places.'); said('119 of them find no place');
  assert.equal(line(vote, 4), '[0 above the truth] of [3,520 checks]'); assert.equal(points.vote.length, 3520 * 6); said('In 3,520 checks the count was never too high.');
});
test('vote: the count of places against every possible spread of votes', () => {
  // as many wrong votes as possible with the promise kept, found by trying all spreads on small panels
  let cases = 0; for (const [K, h] of [[4, 3], [5, 4], [7, 5]]) for (let Q = 1; Q <= (K === 7 ? 5 : 6); Q++) for (let yes = 0; yes <= Q; yes++) for (let no = 0; yes + no <= Q; no++) {
    let best = -1; const go = (q, y, m, s) => { if (q === Q) { if (y >= yes && m <= no) best = Math.max(best, s); return; } for (let w = 0; w <= K; w++) go(q + 1, y + (K - w >= h), m + (w >= h), s + w); }; go(0, 0, 0, 0);
    assert.equal(best, (K - h) * yes + K * no + (h - 1) * (Q - yes - no)); cases++;
  } assert.ok(cases > 200);
});
test('stored photos: practice, rest and gain', () => {
  assert.deepEqual([birds.named[14], birds.named.at(-1)], [[120, 81], [120, 79]]); assert.equal(birds.rounds[14], 50); said('names 81 by then, and 79 after 400 rounds');
  assert.equal(line(stored, 1), '[1 how sure, stored] − [.47 how sure, others] = [.53 learned by heart]'); assert.equal(line(stored, 3), '[1 sure before] − [.61 after, on average] = [.39 left to learn]');
  for (let w = 0; w < 6; w++) assert.match(line(stored, 4, { w }), /^\[(0|\.001) largest miss\]/); assert.equal(birds.still[5], 6); assert.equal(line(stored, 5), '[+2.4 15 tests right of the line]  [+0.6 7 left of it]'); assert.equal(points.gain.length, 22); said('one of 22 tests');
});
test('trust: the shadow against the usual rule', () => {
  assert.equal(points.trust.length, 23); assert.equal(line(trust, 3), '[.80 shadow of A] ÷ [1.65 length of B] = [.48 best trust]'); assert.equal(line(trust, 4), '[.11 average miss]  [4 of 23 far off]'); assert.match(line(trust, 4, trust.start(4)), /^\[\.54 average miss\]/); said('missing by .11 on average instead of .54'); assert.equal(line(trust, 5), '[.97 usual trust] ÷ [8.6 1 + times ÷ 50] = [.11 trust]');
});
