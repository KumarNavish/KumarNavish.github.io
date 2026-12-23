// Rain on glass: how drops sit, run, stop and grow, and that the story of a pane is the same however it is read.
import test from 'node:test';
import assert from 'node:assert/strict';
import { dropsAt, KEYS, Pane, take, way } from '../modules/glass.mjs';

const pane = (seed = 14) => {
    const p = new Pane(seed, { size: [0.3, 1.6], many: 62, hold: 1.62 });
    p.shower(6, 5);
    p.shower(2.5, 1.75);
    return p;
  },
  /** place and size of a drop at every kept moment */
  path = (d) => Array.from(d.times, (t, i) => ({ t, x: d.keys[i * KEYS], y: d.keys[i * KEYS + 1], r: d.keys[i * KEYS + 2] }));

test('small drops sit still, large ones run: always down, never evenly, and never the same way twice', () => {
  const all = pane().told().drops.map(path),
    far = (p) => p.at(-1).y - p[0].y,
    runs = all.filter((p) => far(p) > 15);
  assert.ok(runs.length >= 4 && runs.length <= 40, String(runs.length));
  assert.ok(all.filter((p) => far(p) < 1).length > 0.8 * all.length);
  for (const p of runs) {
    const v = p.slice(1).map((o, i) => (o.y - p[i].y) / (o.t - p[i].t || 1)).filter((_, i) => p[i + 1].t - p[i].t < 0.03);
    assert.ok(Math.max(...v.slice(2)) < 1500);
    assert.ok(Math.max(...p.map((o) => o.r)) > 1, 'only a large one runs');
  }
  // it stands and goes on again
  assert.ok(runs.some((p) => p.slice(1, -1).some((o, i) => p[i + 2].t - o.t > 0.1 && p.at(-1).y - o.y > 3)));
  const ways = runs.map((p) => p.map((o) => o.x - p[0].x));
  ways.forEach((a, i) => ways.slice(i + 1).forEach((b) => assert.notDeepEqual(a, b)));
});

test('no water comes from nowhere: what the drops hold is never more than what has fallen', () => {
  const p = new Pane(3, { many: 80 });
  let fell = 0;
  const lands = p.lands.bind(p);
  p.lands = (x, y, r, o) => {
    if (!o?.of) fell += r ** 3;
    return lands(x, y, r, o);
  };
  for (let k = 0; k < 40; k++) {
    p.shower(0.4, 0.3);
    const held = p.now.filter((d) => !d.dead).reduce((s, d) => s + d.V, 0);
    assert.ok(held <= fell * 1.02 + 1e-6, `${held} ${fell}`);
  }
});

test('after a shower all lies still; when it clears nothing is left', () => {
  const t = take(5, { size: [0.7, 2.3], many: 44, hold: 2.05 }),
    at = (s, u) => {
      const out = new Float32Array(7 * 2000);
      return [...out.subarray(0, 7 * dropsAt(s, u, out))];
    };
  for (let k = 1; k < 4; k++) {
    const r = t.wet.R[k];
    assert.ok(at(t.wet, r).length > at(t.wet, t.wet.R[k - 1]).length);
    // the clearing begins with exactly the drops that are there
    assert.deepEqual(at(t.clear[k], 0).filter((_, i) => i % 7 < 3), at(t.wet, r).filter((_, i) => i % 7 < 3));
    assert.equal(at(t.clear[k], t.clear[k].T).length, 0);
  }
  assert.deepEqual(at(t.wet, 0), []);
});

test('the way of a pane to another weather begins where it is and ends as wet as it shall be', () => {
  const t = take(6, { size: [0.7, 2.3], many: 44, hold: 2.05 });
  for (let a = 0; a < 4; a++)
    for (let b = 0; b < 4; b++) {
      const w = way(t, { on: 0, u: t.wet.R[a] }, b);
      if (a === b) assert.equal(w.length, 0);
      else if (b > a) assert.deepEqual(w, [{ on: 0, a: t.wet.R[a], b: t.wet.R[b] }]);
      else assert.deepEqual([w[0].on, w[0].a, w[0].b], [a, 0, b ? t.clear[a].H : t.clear[a].T]);
    }
});

test('the same rain every time', () => assert.deepEqual(pane().told().drops.slice(-30), pane().told().drops.slice(-30)));
