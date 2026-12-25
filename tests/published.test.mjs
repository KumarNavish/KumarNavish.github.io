// The mathematics behind the pictures of the published papers.
import test from 'node:test';
import assert from 'node:assert/strict';
import {
  Ground,
  quantile,
  BETA,
  THERE,
  spectrum,
  balanced,
  frustration,
  cyclesOf,
  turnOf,
  off,
  thinned,
  streets,
} from '../modules/published-maths.mjs';
import { basel, calls, CITIES, eight as eightCities, face, fitted, least, others, parties, seven as sevenCities, tripsOf, without } from '../modules/clocks.mjs';
import { dice } from '../modules/nature.mjs';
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

const weather = JSON.parse(read('data/weather.json')),
  wet = [...weather.wet].map(Number);

test('the weather: every day of four years', () => {
  assert.equal(wet.length, (Date.parse('2015-12-31') - Date.parse(weather.from)) / 864e5 + 1);
  assert.equal(weather.warm.length, wet.length);
  assert.ok(wet.every((v) => v === 0 || v === 1) && weather.warm.every((v) => v > -10 && v < 40) && weather.snow.every((t) => t < wet.length));
});

/** The height of the ground, worked out again without anything of the module: a sum over 40,000 narrow stripes. */
const height = (days, wet, m, c) => {
  let s = 0;
  const h = 20 / 40000;
  for (let k = 0; k < 40000; k++) {
    const z = -10 + (k + 0.5) * h,
      x = m + c * z;
    s += ((h * Math.exp((-z * z) / 2)) / Math.sqrt(2 * Math.PI)) * (days * Math.log1p(Math.exp(x)) - wet * x + (BETA / 2) * x * x);
  }
  return s - Math.log(c);
};
test('the ground is the expected loss of the days, and its slopes are right', () => {
  const g = new Ground(14, 9);
  for (let k = 0; k < 12; k++) {
    const m = 7 * (rnd() - 0.5),
      c = 0.3 + 4 * rnd(),
      { L, along, back } = g.at(m, c),
      e = 1e-4;
    near(L, height(14, 9, m, c), 1e-6);
    near(along, (height(14, 9, m + e, c) - height(14, 9, m - e, c)) / 2 / e, 1e-5);
    near(back, (height(14, 9, m, c + e) - height(14, 9, m, c - e)) / 2 / e, 1e-5);
    assert.ok(L >= g.least);
  }
  near(g.at(g.m, g.c).along, 0, 1e-9);
  near(g.at(g.m, g.c).back, 0, 1e-9);
});

test('a bowl in the spread, but not in its square: strings over the ground', () => {
  const g = new Ground(14, 9);
  let under = 0;
  for (let k = 0; k < 4000; k++) {
    const [p, q] = [0, 0].map(() => [8 * (rnd() - 0.5), 0.2 + 7.8 * rnd()]),
      u = rnd(),
      on = (at) => (1 - u) * at(p) + u * at(q),
      string = on((o) => g.at(...o).L),
      m = on((o) => o[0]);
    assert.ok(string >= g.at(m, on((o) => o[1])).L - 1e-9);
    if (string < g.at(m, Math.sqrt(on((o) => o[1] ** 2))).L - 1e-9) under++;
  }
  assert.ok(under > 100, String(under));
});

test('no run is ever above its promise: other days, other starts, every round', () => {
  for (const [days, wet] of [[14, 9], [14, 0], [14, 14], [3, 1], [60, 30]]) {
    const g = new Ground(days, wet);
    for (let k = 0; k < 12; k++) {
      const m = 7 * (rnd() - 0.5),
        c = 0.3 + 1.4 * rnd(),
        p = g.promise(m, c);
      let [a, b] = [m, c],
        n = 0,
        gap = p.gap;
      while (gap > THERE && n <= p.rounds) {
        [a, b] = g.step(a, b, p.rho);
        n++;
        gap = g.at(a, b).L - g.least;
        assert.ok(gap <= p.gap * p.share ** n + 1e-9, `${days} ${wet} ${m} ${c} ${n}`);
        // the spread stays where the constants of the theorem say
        assert.ok(b * b > Math.min(c * c, 1 / g.M) - 1e-9 && b * b < Math.max(c * c, 1 / BETA) + 1e-9);
      }
      assert.ok(n <= p.rounds);
    }
  }
});

test('the shares of a normal', () => {
  near(quantile(0.5), 0, 1e-8);
  near(quantile(0.975), 1.959964, 1e-4);
  near(quantile(0.1), -quantile(0.9), 1e-8);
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

/** The cities and notes, and the guests and what they say, as the films have them. */
const hours = Object.fromEntries(Object.entries(CITIES).map(([n, c]) => [n, c[2]])),
  came = { Anna: 0, Omar: 1, Ben: 2, Mei: 5, Carla: 3, Luis: 6, Zoe: 4 },
  names = (n) => n.city.map((c) => c.n),
  /** from, to, the hours of the note, the true hours: worked out here again */
  notes = (n, hours) =>
    n.links.map(({ s, t, was, real }, k) => {
      const true_ = hours[names(n)[t]] - hours[names(n)[s]];
      assert.equal(real, true_);
      assert.equal(n.right[k], true_);
      assert.equal(n.old[k], was);
      return [s, t, was, true_];
    }),
  N8 = eightCities(),
  N7 = sevenCities(),
  eight = names(N8),
  notes8 = notes(N8, hours),
  seven = names(N7),
  notes7 = notes(N7, came),
  wrong7 = Object.fromEntries(notes7.filter((n) => n[2] !== n[3]).map((n) => [`${n[0]}-${n[1]}`, n[2] - n[3]])),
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

test('99 ways to send guests out: 29 need no trying, 8 agree, counted again over all threes of guests', () => {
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
    // any two guests have said something, so all agree exactly if every three do
    const left = seven.map((_, v) => v).filter((v) => !((w.gone >> v) & 1));
    let good = true;
    for (const a of left) for (const b of left) for (const c of left) if (a < b && b < c && (note(a, b) + note(b, c) - note(a, c)) % 12) good = false;
    assert.equal(w.fits, good);
    if (good) agree++;
  }
  assert.equal(agree, 8);
  assert.deepEqual(
    ways.filter((w) => w.fits && w.out === 3).map((w) => seven.filter((_, v) => (w.gone >> v) & 1)),
    [['Mei', 'Carla', 'Luis']],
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

test('Boston: every piece has streets, and lines go on in the next piece', () => {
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
  assert.equal(boston.p.filter((p) => p > 0.5).length, 123);
});

/* ---------- clocks: any notes, any clocks, any network ---------- */
const sum = (l) => l.reduce((a, v) => a + v, 0),
  ones = (g) => [...g.toString(2)].filter((c) => c === '1').length;

test('the time is that of Basel, wherever the reader is', () => {
  assert.equal(basel(new Date('2026-12-23T15:20:00Z')), 16 + 20 / 60);
  assert.equal(basel(new Date('2026-07-01T22:05:00Z')), 5 / 60);
});

test('along a round trip all that does not fit, with its sign, is what the watch is wrong, however the clocks are set', () => {
  const N = eightCities(),
    trips = tripsOf(N);
  assert.equal(trips.length, 160);
  for (let n = 0; n < 200; n++) {
    const turn = N.city.map((_, i) => 5 * Math.sin(12.9 * n + 78.2 * i)),
      h = N.old.map((v, k) => v + 3 * Math.sin(3.7 * n + 5.1 * k)),
      trip = trips[(7 * n) % 160],
      all = trip.map((v, i) => {
        const w = trip[(i + 1) % trip.length];
        return N.step(v, w, h) - (N.city[w].h + turn[w] - N.city[v].h - turn[v]);
      });
    near(face(sum(all) - N.wrong(trip, h)), 0, 1e-9);
  }
});

test('any network, any angle: the number is 0 exactly when every round trip fits, and it lies between 0 and 2', () => {
  const roll = dice(5);
  let fit = 0;
  for (let n = 0; n < 160; n++) {
    const N = 3 + Math.floor(5 * roll()),
      own = Array.from({ length: N }, () => 360 * roll()),
      links = [];
    for (let v = 1; v < N; v++) links.push([Math.floor(v * roll()), v]);
    for (let s = 0; s < N; s++) for (let t = s + 1; t < N; t++) if (roll() < 0.5 && !links.some(([a, b]) => a === s && b === t)) links.push([s, t]);
    const l = links.map(([s, t]) => [s, t, own[t] - own[s]]);
    if (roll() < 0.5) l[Math.floor(l.length * roll())][2] += 5 + 350 * roll();
    const all = spectrum(N, l, true),
      wrong = cyclesOf(N, l).some((c) => {
        const a = sum(c.map((v, i) => ((w) => ((e) => (e[0] === v ? e[2] : -e[2]))(l.find(([s, t]) => (s === v && t === w) || (s === w && t === v))))(c[(i + 1) % c.length])));
        return Math.abs(Math.sin((a * Math.PI) / 360)) > 1e-6;
      });
    assert.equal(all[0] > 1e-9, wrong);
    assert.ok(all[0] > -1e-9 && all.at(-1) < 2 + 1e-9);
    fit += +!wrong;
  }
  assert.ok(fit > 50 && fit < 130, String(fit));
});

test('the number is what still does not fit when all clocks are set as well as they can be', () => {
  const N = eightCities(),
    of = (h) => fitted(N, h),
    lead = N.links.map((_, k) => k).sort((a, b) => Math.abs(of(N.old).rest[b]) - Math.abs(of(N.old).rest[a]))[0];
  near(of(N.old).left, least(N, N.old));
  // most of it on the older of the two notes
  assert.deepEqual([N.links[lead].s, N.links[lead].t], [0, 7]);
  // no other setting does better: the clocks as they really are, or a little off the best
  const right = of(N.right);
  assert.ok(right.left < 1e-20 && right.turn.every((v) => v === 0) && right.rest.every((v) => v === 0));
  for (let k = 0; k < N.links.length; k++) for (const d of [-3, 2, 6]) {
    const h = [...N.old];
    h[k] += d;
    near(of(h).left, least(N, h), 1e-6);
  }
  // three clocks, one hour: 1 - cos 10 degrees
  near(spectrum(3, [[0, 1, 0], [1, 2, 0], [2, 0, 30]], true)[0], 1 - Math.cos(Math.PI / 18));
});

test('one note an hour wrong: wrong are exactly the round trips that use it; both notes of a city alike, and all fit again', () => {
  const N = eightCities(),
    trips = tripsOf(N),
    bad = (h) => trips.filter((c) => N.wrong(c, h)).length;
  N.links.forEach(({ s, t }, k) => {
    const h = [...N.right];
    h[k] += 1;
    const uses = trips.filter((c) => c.some((v, i) => ((w) => (v === s && w === t) || (v === t && w === s))(c[(i + 1) % c.length])));
    assert.ok(uses.every((c) => N.wrong(c, h)) && bad(h) === uses.length);
    assert.ok(least(N, h) > 1e-6);
    h[k] -= 1;
    assert.ok(least(N, h) < 5e-10 && bad(h) === 0);
  });
  // the two notes of Tokyo, which only has these
  const of = (s, t) => N.links.findIndex((l) => l.s === s && l.t === t),
    h = [...N.right];
  assert.equal(N.links.filter((l) => l.s === 6 || l.t === 6).length, 2);
  h[of(0, 6)] += 1;
  assert.equal(bad(h), 41);
  h[of(6, 7)] -= 1;
  assert.equal(bad(h), 0);
  assert.ok(least(N, h) < 5e-10);
});

/* ---------- guests: any party ---------- */
/** The smallest number of the matrix without the guests in gone. */
const left_ = (n, links, gone = 0) => {
    const kept = [...Array(n).keys()].filter((v) => !((gone >> v) & 1));
    return spectrum(kept.length, links.filter(([s, t]) => kept.includes(s) && kept.includes(t)).map(([s, t, a]) => [kept.indexOf(s), kept.indexOf(t), a]))[0];
  },
  leastOf = (N, gone) => ((n) => spectrum(n.kept.length, n.angles())[0])(without(N, gone));

test('one guest less lowers the number by 1 at most: random parties of any size, any angles, any lines, every guest, every order', () => {
  const roll = dice(41);
  let most = 0,
    checked = 0;
  for (let k = 0; k < 400; k++) {
    const n = 3 + Math.floor(6 * roll()),
      dense = 0.4 + 0.6 * roll(),
      links = [];
    for (let s = 0; s < n; s++) for (let t = s + 1; t < n; t++) if (roll() < dense) links.push([s, t, 360 * roll()]);
    let gone = 0,
      now = left_(n, links);
    for (const v of [...Array(n).keys()].sort(() => roll() - 0.5).slice(0, n - 1)) {
      const next = left_(n, links, (gone |= 1 << v));
      assert.ok(now <= next + 1 + 1e-9, `${now} ${next}`);
      most = Math.max(most, now - next);
      now = next;
      checked++;
    }
  }
  assert.ok(checked > 1500 && most > 0.8 && most <= 1 + 1e-9, `${checked} ${most}`);
  // it can be exactly 1: three guests, one line turned half round, one of them leaves
  near(left_(3, [[0, 1, 0], [1, 2, 0], [0, 2, 180]]), 1);
});

test('the same for the parties of the page, whoever has left already', () => {
  for (const N of [sevenCities(), ...Array.from({ length: others }, (_, k) => calls(k))])
    for (let gone = 0; gone < 128; gone++)
      for (let v = 0; v < 7; v++) {
        const more = gone | (1 << v);
        if (more === gone || ones(more) > 6) continue;
        assert.ok(leastOf(N, gone) <= leastOf(N, more) + 1 + 1e-9);
      }
});

test('160 parties: the number is never higher than the fewest who must leave, and rounded up it is exactly that in 102', () => {
  const all = parties();
  assert.equal(all.length, 160);
  for (const p of all) {
    assert.ok(p.least <= p.fewest + 1e-9);
    near(p.least, left_(7, p.links));
    assert.equal(p.fewest, Math.min(...Array.from({ length: 128 }, (_, g) => (balanced(7, p.links, g) ? ones(g) : 9))));
  }
  assert.equal(all.filter((p) => Math.ceil(p.least - 1e-9) === p.fewest).length, 102);
});

test('the party of the film: who is wrong is one of the three; no other two bring the number lower; four sent out one by one', () => {
  const N = sevenCities(),
    of = (n) => N.city.findIndex((c) => c.n === n),
    three = ['Mei', 'Carla', 'Luis'].map(of),
    wrong = N.links.filter((l, k) => N.old[k] !== N.right[k]);
  assert.equal(new Set(N.city.map((c) => c.h)).size, 7);
  assert.equal(N.wrong(['Anna', 'Ben', 'Carla'].map(of)), -3);
  assert.ok(wrong.length === 8 && wrong.every((l) => three.includes(l.s) || three.includes(l.t)));
  for (let p = 0; p < 7; p++) for (let q = 0; q < p; q++) assert.ok(leastOf(N, (1 << p) | (1 << q)) > 0.62);
  assert.equal(leastOf(N, (1 << of('Mei')) | (1 << of('Luis'))).toFixed(2), '0.63');
});

test('the other parties of the page: in each exactly one smallest group of guests spoils everything, and the number says how large it is', () => {
  const sizes = new Set();
  for (let k = 0; k < others; k++) {
    const { ways, must } = thinned(7, calls(k).angles()),
      fits = ways.filter((w) => w.fits),
      best = fits.filter((w) => w.out === fits[0].out);
    assert.ok(best.length === 1 && best[0].out === must && fits.every((w) => w.out >= must));
    sizes.add(must);
  }
  assert.deepEqual([...sizes].sort(), [2, 3]);
});
