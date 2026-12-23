// The questions: every number the page shows, counted again from the answers.
import test from 'node:test';
import assert from 'node:assert/strict';
import { read } from './files.mjs';

const D = JSON.parse(read('data/majority.json')),
  N = 160,
  R = 32;
const gold = D.q.map((q) => q[2]);
const verdict = (a, b, c) => (a === b || a === c ? a : b === c ? b : null);
const row = (s, q, j) => s.slice((q * 3 + j) * R, (q * 3 + j + 1) * R);
const count = (rows, right) => {
  let ok = 0,
    bad = 0;
  for (let k = 0; k < rows[0].length; k++) {
    const v = verdict(rows[0][k], rows[1][k], rows[2][k]);
    if (v === right) ok++;
    else if (v) bad++;
  }
  return [ok, bad];
};

test('160 questions, three AIs, 32 answers each', () => {
  assert.equal(D.q.length, N);
  assert.equal(D.draws.length, N * 3 * R);
  assert.equal(new Set(D.q.map(([q]) => q)).size, N);
  for (const [q, options, right, why] of D.q) {
    assert.ok(q && why && new Set(options).size === 5 && options.every((o) => o.length <= 11));
    assert.ok('ABCDE'.includes(right));
  }
});

test('the best order only moves an AI’s answers, and no order has more right verdicts', () => {
  for (let q = 0; q < N; q++) {
    const now = [0, 1, 2].map((j) => row(D.draws, q, j)),
      best = [0, 1, 2].map((j) => row(D.best, q, j));
    for (let j = 0; j < 3; j++) assert.equal([...now[j]].sort().join(''), [...best[j]].sort().join(''));
    // two of three rows must be right in a column: at most half of all right answers, at most what two rows hold
    const n = now.map((r) => [...r].filter((a) => a === gold[q]).length),
      s = n[0] + n[1] + n[2];
    const most = Math.min(R, Math.floor(s / 2), s - Math.max(...n));
    assert.equal(count(best, gold[q])[0], most, `question ${q}`);
    assert.ok(count(now, gold[q])[0] <= most);
  }
});

test('25 settings: the round keeps its promise and changes as many votes as the page says', () => {
  assert.equal(D.plans.length, 25);
  for (const p of D.plans) {
    let ok = 0,
      bad = 0,
      changed = 0;
    for (let q = 0; q < N; q++) {
      const v = verdict(...p.new.slice(3 * q, 3 * q + 3));
      if (v === gold[q]) ok++;
      else if (v) bad++;
      for (let j = 0; j < 3; j++) changed += p.new[3 * q + j] !== p.old[3 * q + j];
    }
    assert.ok(ok + bad >= (p.c / 100) * N, `${p.c} ${p.a}`);
    assert.ok(bad <= (p.a / 100) * (ok + bad) + 1e-9, `${p.c} ${p.a}`);
    assert.equal(changed, Math.floor(p.D * N + 1e-6));
  }
  // asking for more never costs less
  for (const p of D.plans) for (const o of D.plans) if (o.c >= p.c && o.a <= p.a) assert.ok(o.D >= p.D - 1e-6);
});

test('the numbers in the headlines', () => {
  const round = [0, 0],
    now = [0, 0],
    best = [0, 0];
  for (let q = 0; q < N; q++) {
    const rows = (s) => [0, 1, 2].map((j) => row(s, q, j));
    const add = (to, [a, b]) => ((to[0] += a), (to[1] += b));
    add(
      round,
      count(
        rows(D.draws).map((r) => r[0]),
        gold[q],
      ),
    );
    add(now, count(rows(D.draws), gold[q]));
    add(best, count(rows(D.best), gold[q]));
  }
  assert.deepEqual(round, [148 - 18, 18]);
  assert.deepEqual([now, best].flat().map((x) => +(x / R).toFixed(2)), [128.22, 18.69, 131.09, 15.81]);
  assert.equal(Math.floor(D.plans.find((p) => p.c === 90 && p.a === 5).D * N + 1e-6), 8);
});

test('counted differently, 3 more questions are usually right, and none is lost', () => {
  const usually = (s) =>
    gold.map((g, q) => {
      const n = {};
      for (let k = 0; k < R; k++) {
        const v = verdict(...[0, 1, 2].map((j) => s[(q * 3 + j) * R + k]));
        if (v) n[v] = (n[v] ?? 0) + 1;
      }
      return Object.entries(n).every(([v, k]) => v === g || k < (n[g] ?? 0)) && !!n[g];
    });
  const a = usually(D.draws),
    b = usually(D.best);
  assert.equal(a.filter(Boolean).length, 141);
  assert.equal(b.filter(Boolean).length, 144);
  assert.ok(a.every((right, q) => !right || b[q]));
});
