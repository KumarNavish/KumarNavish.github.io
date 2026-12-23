// The mathematics behind the pictures of the published papers.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  hermite,
  Belief,
  normals,
  chance,
  spectrum,
  balanced,
  frustration,
  cyclesOf,
  turnOf,
  off,
  thinned,
  drawn,
  streets,
} from '../modules/published-maths.mjs';
import { inkAt, redAt } from '../modules/ink.mjs';
import { gunzipSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import { read, root } from './files.mjs';

const near = (a, b, e = 1e-9) => assert.ok(Math.abs(a - b) < e, `${a} ${b}`);
let seed = 11;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
/** A connected graph with random angles. */
const graph = (n) => {
  const l = [];
  for (let s = 0; s < n; s++) for (let t = s + 1; t < n; t++) if (t === s + 1 || rnd() < 0.6) l.push([s, t, 360 * rnd()]);
  return l;
};

test('averages over a normal are exact for powers', () => {
  const { x, w } = hermite(24),
    mean = (p) => x.reduce((s, v, i) => s + w[i] * v ** p, 0);
  [1, 0, 1, 0, 3, 0, 15].forEach((v, p) => near(mean(p), v, 1e-10));
});

/** The weather as the page uses it: two facts of a day, and what is learned on the evening of day t from the 60 days before. */
const weather = JSON.parse(read('data/weather.json')),
  wet = [...weather.wet].map(Number),
  facts = (t) => [wet[t] ? 1 : -1, (weather.warm[t] - 16) / 7, 1],
  evening = (t) => {
    const days = Array.from({ length: 60 }, (_, k) => t - 60 + k);
    return new Belief(
      days.map(facts),
      days.map((d) => wet[d + 1]),
      1,
      [0, 0, 0],
      1,
    );
  },
  dayOf = (y, m, d) => (Date.UTC(y, m - 1, d) - Date.parse(weather.from)) / 864e5;

test('the weather: every day of four years', () => {
  assert.equal(wet.length, dayOf(2015, 12, 31) + 1);
  assert.equal(weather.warm.length, wet.length);
  assert.ok(wet.every((v) => v === 0 || v === 1) && weather.warm.every((v) => v > -10 && v < 40) && weather.snow.every((t) => t < wet.length));
});

test('what is learned comes to rest where gradient and curvature say it is best', () => {
  const b = evening(dayOf(2015, 3, 13));
  for (let i = 0; i < 3000; i++) b.step(0.05);
  b.expect(true);
  for (const g of b.g) near(g, 0, 1e-8);
  const [a, c, d, e, f, g] = b.C,
    F = [
      [a, 0, 0],
      [c, d, 0],
      [e, f, g],
    ],
    H = [
      [b.H[0], b.H[1], b.H[3]],
      [b.H[1], b.H[2], b.H[4]],
      [b.H[3], b.H[4], b.H[5]],
    ];
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++) {
      let s = 0;
      for (let p = 0; p < 3; p++) for (let q = 0; q < 3; q++) s += F[p][i] * H[p][q] * F[q][j];
      near(s, i === j ? 1 : 0, 1e-7);
    }
  // and nothing near it is better
  const at = b.L;
  for (let k = 0; k < 60; k++) {
    const o = new Belief(
      b.X,
      b.y,
      1,
      b.m.map((v) => v + 0.1 * (rnd() - 0.5)),
      1,
    );
    o.C = b.C.map((v) => v * (1 + 0.1 * (rnd() - 0.5)));
    assert.ok(o.expect(true).L >= at);
  }
});

test('eigenvalues: a triangle by hand, sums for any graph', () => {
  spectrum(
    3,
    [
      [0, 1, 0],
      [1, 2, 0],
      [2, 0, 180],
    ],
    false,
  ).forEach((v, i) => near(v, [1, 1, 4][i], 1e-9));
  spectrum(
    3,
    [
      [0, 1, 90],
      [1, 2, 90],
      [2, 0, 180],
    ],
    false,
  ).forEach((v, i) => near(v, [0, 3, 3][i], 1e-9));
  for (let k = 0; k < 50; k++) {
    const l = graph(6);
    near(
      spectrum(6, l, false).reduce((a, b) => a + b, 0),
      2 * l.length,
      1e-8,
    );
    for (const v of spectrum(6, l, true)) assert.ok(v > -1e-9 && v < 2 + 1e-9);
  }
});

test('the smallest eigenvalue is 0 exactly for balanced graphs, and never above the number of vertices that must go', () => {
  for (let k = 0; k < 200; k++) {
    const n = 5;
    let l = graph(n);
    if (k % 2) {
      const at = Array.from({ length: n }, () => 360 * rnd());
      l = l.map(([s, t]) => [s, t, at[s] - at[t]]);
      assert.ok(balanced(n, l));
    }
    const least = spectrum(n, l, false)[0],
      [must, gone] = frustration(n, l);
    assert.equal(balanced(n, l), Math.abs(least) < 1e-9);
    assert.ok(least <= must + 1e-9);
    assert.ok(balanced(n, l, gone));
  }
});

test('the read values of the maps and words are complete', () => {
  const { boston, words } = JSON.parse(read('data/published.json'));
  assert.ok(boston.p.every((p) => p >= 0 && p <= 1) && ['x', 'y', 'k'].every((k) => boston[k].length === boston.p.length));
  assert.equal(words.length, 11);
});

/** The cities and notes as the page has them. */
const source = read('modules/published.mjs'),
  part = (a, b) => source.slice(source.indexOf(a), source.indexOf(b)),
  hours = Object.fromEntries(
    [...part('CITIES = {', 'START =').matchAll(/'?([A-Z][^':{\n]*)'?: \[([-\d.]+), ([-\d.]+), ([-\d.]+),/g)].map((m) => [m[1], +m[4]]),
  ),
  namesIn = (text) => [...text.match(/names = \[(.*?)\]/)[1].matchAll(/'([^']+)'/g)].map((m) => m[1]),
  tripsText = part('class Trips', 'const num ='),
  eight = namesIn(tripsText),
  /** from, to, the hours of the note, the true hours */
  notes8 = [...tripsText.matchAll(/^ +\[(\d), (\d), (-?\d)\],$/gm)].map(([, s, t, e]) => {
    const real = hours[eight[t]] - hours[eight[s]];
    return [+s, +t, real + +e, real];
  }),
  outText = part('class LeaveOut', '/* ---------- 5.'),
  seven = namesIn(outText),
  wrong7 = Object.fromEntries([...outText.matchAll(/'(\d-\d)': (-?\d)/g)].map((m) => [m[1], +m[2]])),
  notes7 = seven.flatMap((_, s) =>
    seven.slice(s + 1).map((_, k) => {
      const t = s + 1 + k,
        real = hours[seven[t]] - hours[seven[s]];
      return [s, t, real + (wrong7[`${s}-${t}`] ?? 0), real];
    }),
  ),
  angles = (l, k = 2) => l.map((n) => [n[0], n[1], 30 * n[k]]);

test('the hours of the cities are those of 23 December, and the two wrong notes those of July', () => {
  const zones = {
      Basel: 'Europe/Zurich',
      'New York': 'America/New_York',
      'Los Angeles': 'America/Los_Angeles',
      'São Paulo': 'America/Sao_Paulo',
      Nairobi: 'Africa/Nairobi',
      Kolkata: 'Asia/Kolkata',
      Tokyo: 'Asia/Tokyo',
      Sydney: 'Australia/Sydney',
    },
    ahead = (city, day) => {
      const p = Object.fromEntries(
        new Intl.DateTimeFormat('en', { timeZone: zones[city], hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' })
          .formatToParts(day)
          .map((q) => [q.type, +q.value]),
      );
      return (Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - day) / 36e5;
    };
  assert.deepEqual(Object.keys(hours).sort(), Object.keys(zones).sort());
  for (const c in zones) assert.equal(ahead(c, Date.UTC(2026, 11, 23, 9, 10)), hours[c], c);
  const bad = notes8.filter((n) => n[2] !== n[3]);
  assert.equal(bad.length, 2);
  const july = Date.UTC(2026, 6, 15);
  for (const [s, t, h] of bad) assert.equal(h, ahead(eight[t], july) - ahead(eight[s], july));
});

/** All sets of links that form one closed trip, found without walking: every city on it has two of the links, and they hang together. */
const loops = (n, links) => {
  const all = [];
  for (let m = 1; m < 1 << links.length; m++) {
    const d = Array(n).fill(0),
      up = [...Array(n).keys()],
      root = (v) => (up[v] === v ? v : (up[v] = root(up[v])));
    links.forEach(([s, t], k) => {
      if ((m >> k) & 1) {
        d[s]++;
        d[t]++;
        up[root(s)] = root(t);
      }
    });
    const on = d.map((_, v) => v).filter((v) => d[v]);
    if (on.every((v) => d[v] === 2) && new Set(on.map(root)).size === 1) all.push(m);
  }
  return all;
};
/** The hours a watch is off after a closed trip, on the face of a clock: the notes followed one by one. */
const followed = (links, m) => {
  const own = links.filter((_, k) => (m >> k) & 1),
    first = own[0][0];
  let v = first,
    sum = 0,
    last = null;
  do {
    const l = own.find((l) => l !== last && (l[0] === v || l[1] === v));
    sum += l[0] === v ? l[2] : -l[2];
    v = l[0] === v ? l[1] : l[0];
    last = l;
  } while (v !== first);
  return Math.min(((sum % 12) + 12) % 12, ((-sum % 12) + 12) % 12);
};

test('160 round trips, 80 with a wrong watch: counted again over all sets of notes', () => {
  assert.equal(notes8.length, 17);
  const again = loops(8, notes8),
    found = cyclesOf(8, angles(notes8));
  assert.equal(again.length, 160);
  assert.equal(found.length, 160);
  assert.equal(again.filter((m) => followed(notes8, m)).length, 80);
  assert.equal(found.filter((c) => off(turnOf(c, angles(notes8)))).length, 80);
  near(spectrum(8, angles(notes8), true)[0], 0.0219, 5e-5);
  // with the true hours every watch is right, and the number is 0
  assert.ok(found.every((c) => !off(turnOf(c, angles(notes8, 3)))));
  near(spectrum(8, angles(notes8, 3), true)[0], 0);
  for (let k = 0; k < 20; k++) {
    const l = graph(5);
    assert.equal(cyclesOf(5, l).length, loops(5, l).length);
    assert.equal(
      cyclesOf(5, l).every((c) => !off(turnOf(c, l))),
      balanced(5, l),
    );
  }
});

test('99 ways to leave cities out: 29 need no trying, 8 agree, counted again over all threes of cities', () => {
  assert.equal(notes7.length, 21);
  assert.deepEqual([...new Set(Object.values(wrong7).map(Math.abs))], [3]);
  assert.equal(Object.keys(wrong7).length, 8);
  const t = thinned(7, angles(notes7)),
    ways = t.ways.filter((w) => w.out <= 4),
    note = (a, b) => notes7.find((n) => n[0] === a && n[1] === b)[2];
  near(t.least, 2.056, 5e-4);
  assert.equal(t.must, 3);
  assert.equal(ways.length, 99);
  assert.equal(ways.filter((w) => w.out < 3).length, 29);
  let agree = 0;
  for (const w of ways) {
    // every two cities have a note, so all agree exactly if every three do
    const left = seven.map((_, v) => v).filter((v) => !((w.gone >> v) & 1));
    let good = true;
    for (const a of left) for (const b of left) for (const c of left) if (a < b && b < c && (note(a, b) + note(b, c) - note(a, c)) % 12) good = false;
    assert.equal(w.fits, good);
    if (good) agree++;
  }
  assert.equal(agree, 8);
  assert.deepEqual(
    ways.filter((w) => w.fits && w.out === 3).map((w) => seven.filter((_, v) => (w.gone >> v) & 1)),
    [['New York', 'São Paulo', 'Sydney']],
  );
  assert.equal(frustration(7, angles(notes7))[0], 3);
  for (let k = 0; k < 40; k++) {
    const l = graph(7),
      { least, must, ways } = thinned(7, l);
    assert.equal(ways.length, 128);
    near(least, spectrum(7, l)[0]);
    for (const w of ways) {
      const rest = l.filter(([s, u]) => !((w.gone >> s) & 1) && !((w.gone >> u) & 1));
      assert.equal(
        w.fits,
        cyclesOf(7, rest).every((c) => !off(turnOf(c, rest))),
      );
      assert.ok(w.fits ? w.out >= must : w.least > 1e-9);
    }
  }
});

test('14 March: the 160 forecasts agree with the exact chance, at the start and at the end, and 105 say rain', () => {
  const t = dayOf(2015, 3, 13),
    best = evening(t),
    b = evening(t),
    x = facts(t),
    phi = (z) => {
      let s = 0;
      for (let k = 0; k < 4000; k++) s += Math.exp(-((((k + 0.5) * z) / 4000) ** 2) / 2);
      return 0.5 + (s * z) / 4000 / Math.sqrt(2 * Math.PI);
    },
    rain = (N) => {
      const { m, C } = b;
      return normals(N).filter((z) => chance([m[0] + C[0] * z[0], m[1] + C[1] * z[0] + C[2] * z[1], m[2] + C[3] * z[0] + C[4] * z[1] + C[5] * z[2]], x) > 0.5).length;
    },
    agree = () => {
      const { m, C } = b,
        s = Math.hypot(x[0] * C[0] + x[1] * C[1] + C[3], x[1] * C[2] + C[4], C[5]),
        p = phi((x[0] * m[0] + x[1] * m[1] + m[2]) / s);
      // four standard errors
      for (const N of [160, 4000]) assert.ok(Math.abs(rain(N) / N - p) < 4 * Math.sqrt((p * (1 - p)) / N) + 0.001, `${rain(N) / N} ${p}`);
    };
  agree();
  for (let k = 0; k < 3000; k++) best.step(0.05);
  best.expect(true);
  let was = Infinity;
  for (let k = 0; k <= 4000; k++) {
    if (k % 100 === 0) {
      const gap = b.expect(true).L - best.L;
      assert.ok(gap < was && gap > -1e-9);
      was = gap;
    }
    if (k < 4000) b.step(0.002);
  }
  assert.ok(was < 1e-5);
  agree();
  assert.equal(rain(160), 105);
  assert.equal(wet[t + 1], 1);
});

test('the umbrella advice of 2015: right on 261 of 365 days, "same as today" on 257', () => {
  const z = normals(160);
  let right = 0,
    same = 0;
  for (let t = dayOf(2014, 12, 31); t < dayOf(2015, 12, 31); t++) {
    const b = evening(t),
      x = facts(t);
    // larger steps to the same place
    for (let k = 0; k < 400; k++) b.step(0.05);
    const { m, C } = b,
      yes = z.filter((z) => chance([m[0] + C[0] * z[0], m[1] + C[1] * z[0] + C[2] * z[1], m[2] + C[3] * z[0] + C[4] * z[1] + C[5] * z[2]], x) > 0.5).length;
    right += yes > 80 === !!wet[t + 1];
    same += wet[t] === wet[t + 1];
  }
  assert.deepEqual([right, same], [261, 257]);
  const words = read('modules/content.mjs');
  assert.ok(words.includes(`right on ${right} of 365 days`) && words.includes(`on ${same}.`));
});

test('fading ink: every step is lighter than the one before, and never grey', () => {
  for (const at of [inkAt, redAt]) {
    let last = 766;
    for (let k = 0; k <= 255; k++) {
      const c = at(k / 255).match(/\d+/g).map(Number),
        sum = c[0] + c[1] + c[2];
      assert.ok(sum <= last);
      last = sum;
      if (k > 30) assert.ok(Math.max(...c) - Math.min(...c) >= 20, `${k} ${c}`);
    }
  }
  assert.deepEqual([inkAt(1), inkAt(2 / 3), inkAt(0)], ['rgb(20,24,43)', 'rgb(58,74,134)', 'rgb(255,255,255)']);
});

test('Boston: every piece has streets, lines go on in the next piece, and the sheet is a fixed draw', () => {
  const { boston } = JSON.parse(read('data/published.json')),
    all = streets(new Uint8Array(gunzipSync(readFileSync(new URL('data/streets.bin', root)))).buffer);
  assert.equal(all.length, boston.p.length);
  assert.ok(all.every((l) => l.length && l.every(({ kind, at }) => kind > 0 && kind < 6 && at.length > 3)));
  // the same street point seen from two neighbouring pieces lies at the same place of the map
  const at = (j, l) => Array.from({ length: l.at.length / 2 }, (_, i) => [
      boston.x[j] * 25.357 + (l.at[2 * i] / 255) * 450,
      boston.y[j] * 25.28 + (l.at[2 * i + 1] / 255) * 450,
    ]);
  let met = 0,
    seen = 0;
  for (let j = 0; j < 795; j += 9) {
    const k = boston.x.findIndex((x, i) => Math.abs(x - boston.x[j] - 14.3) < 0.6 && Math.abs(boston.y[i] - boston.y[j]) < 0.6);
    if (k < 0) continue;
    const here = all[j].flatMap((l) => at(j, l)),
      there = all[k].flatMap((l) => at(k, l)),
      left = boston.x[k] * 25.357;
    for (const [x, y] of here)
      if (x > left + 20 && x < boston.x[j] * 25.357 + 430) {
        seen++;
        if (there.some(([p, q]) => Math.hypot(p - x, q - y) < 6)) met++;
      }
  }
  assert.ok(seen > 500 && met / seen > 0.9, `${met} of ${seen}`);
  const d = drawn(795, 160, 7);
  assert.equal(new Set(d).size, 160);
  assert.equal(d.filter((j) => boston.p[j] > 0.5).length, 23);
  assert.equal(boston.p.filter((p) => p > 0.5).length, 123);
});
