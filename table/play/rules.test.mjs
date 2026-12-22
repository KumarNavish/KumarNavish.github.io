import test from 'node:test'
import assert from 'node:assert/strict'
import {
  tilt,
  panHeight,
  deal,
  left,
  size,
  votes,
  swap,
  jump,
  partners,
  seed,
  weight,
  drift,
} from './rules.mjs'
import { fabric, count, nx } from './cloth.mjs'
function verify(board) {
  assert.equal(board.length, 10)
  for (let c = 0; c < 3; c++) assert.equal(board.filter((row) => left(row, c)).length, 6)
  assert.ok(votes(board) >= 4 && votes(board) <= 9)
}
test('deal each attainable result, including both extremes', () => {
  const rng = seed(7)
  for (let wins = 4; wins <= 9; wins++) {
    const a = deal(rng, wins),
      b = deal(rng, wins)
    verify(a)
    verify(b)
    assert.notDeepEqual(a, b)
    assert.equal(votes(a), wins)
    if (wins === 4) assert.deepEqual(a.map(size).sort(), [1, 1, 1, 1, 1, 1, 3, 3, 3, 3])
    if (wins === 9) assert.deepEqual(a.map(size).sort(), [0, 2, 2, 2, 2, 2, 2, 2, 2, 2])
  }
  const histogram = Array(6).fill(0)
  for (let j = 0; j < 6000; j++) histogram[votes(deal(rng)) - 4]++
  for (const n of histogram) assert.ok(Math.abs(n - 1000) < 110)
})
test('every legal partner preserves each model, across repeated swaps', () => {
  const random = seed(1)
  let b = deal(random)
  for (let k = 0; k < 500; k++) {
    const i = Math.floor(random() * 10),
      c = k % 3
    for (const j of partners(b, i, c)) verify(swap(b, i, j, c))
    assert.throws(() => swap(b, i, i, c))
    b = swap(b, i, jump(b, i, c, k % 2 ? 4 : 9, random), c)
    verify(b)
  }
})
test('two equal totals at the stored temperature can separate', () => {
  const a = [0.5, 0.5],
    b = Array(30).fill(1 / 30)
  assert.ok(Math.abs(weight(a, 1) - weight(b, 1)) < 1e-12)
  assert.ok(weight(a, 0.4) > weight(b, 0.4))
})
test('shrinkage beats the plain mean across independently drawn gusts', () => {
  const rng = seed(77),
    normal = () => Math.sqrt(-2 * Math.log(1 - rng())) * Math.cos(2 * Math.PI * rng())
  for (const [n, q] of [
    [1, 1],
    [2, 0.6],
    [2, 0.08],
  ]) {
    let raw = 0,
      adjusted = 0
    for (let j = 0; j < 30000; j++) {
      const x = normal(),
        boat = () => x + Math.sqrt(q) * normal(),
        truth = boat()
      const samples = Array.from({ length: n }, boat)
      raw += (samples.reduce((a, b) => a + b) / n - truth) ** 2
      adjusted += (drift(samples, q) - truth) ** 2
    }
    assert.ok(adjusted < raw)
  }
})
test('pins constrain the actual sheet, changing positions restores the print', () => {
  const rng = seed(2)
  const fabricA = fabric(rng),
    fabricB = fabric(rng)
  const ids = Array.from({ length: 12 }, (_, i) => 5 + 12 * (i % 4) + (6 + 16 * Math.floor(i / 4)) * nx)
  for (const sheet of [fabricA, fabricB]) {
    sheet.pins(ids)
    for (let i = 0; i < 232; i++) sheet.step()
    for (const j of ids)
      assert.deepEqual(sheet.p.slice(3 * j, 3 * j + 3), sheet.rest.slice(3 * j, 3 * j + 3))
    assert.ok(sheet.error() > 0.18)
  }
  assert.notDeepEqual(fabricA.p, fabricB.p)
  for (let i = 0; i < 120; i++) {
    const j = Math.floor(rng() * count)
    ids.shift()
    ids.push(j)
    fabricA.pins(ids)
    fabricA.press(j)
    fabricA.step()
    fabricA.step()
  }
  assert.ok(fabricA.error() < 0.05)
})

test('the pan with more marbles hangs lower in every possible vote', () => {
  for (let mask = 0; mask < 8; mask++) {
    for (const scale of [0.99, 1.04, 1.25]) {
      const heavy = size(mask) > 1 ? -1 : 1
      const a = tilt(mask)
      assert.ok(panHeight(a, heavy, scale) < panHeight(a, -heavy, scale))
      assert.ok(panHeight(a, heavy, scale) > 0.451 * scale)
      assert.equal(panHeight(0, heavy, scale), panHeight(0, -heavy, scale))
    }
  }
})

import { iceRound, temperature, iceMoment, iceAngle } from './rules.mjs'
test('the mixed heap starts lighter, crosses in the specified interval and lasts longer', () => {
  const random = seed(245)
  const sample = [[0.35, ...Array(65).fill(0.01)], Array(12).fill(1 / 12)]
  assert.deepEqual(
    sample.map((p) => +weight(p, 1 / 1.3).toFixed(3)),
    [0.419, 0.475],
  )
  assert.deepEqual(
    sample.map((p) => +weight(p, 1 / 2.5).toFixed(3)),
    [0.073, 0.024],
  )
  const kinds = new Set(),
    patterns = new Set()
  for (let round = 0; round < 3; round++)
    for (let i = 0; i < 180; i++) {
      const loads = iceRound(round, random)
      const big = Number(Math.max(...loads[1]) > Math.max(...loads[0]))
      const ordered = [loads[big], loads[1 - big]]
      for (const p of loads) assert.ok(Math.abs(weight(p, 1) - 1) < 1e-12)
      assert.equal(iceAngle(loads, 0), 0)
      if (round === 0)
        assert.deepEqual(
          ordered.map((p) => p.length),
          [2, 30],
        )
      if (round === 1) {
        assert.equal(ordered[0].length, 66)
        assert.ok(ordered[0][0] >= 0.3 && ordered[0][0] <= 0.4)
        assert.ok(ordered[1].length >= 10 && ordered[1].length <= 14)
        assert.ok(iceMoment(ordered, 1.35) < 0 && iceMoment(ordered, 1.9) > 0)
        patterns.add(ordered[1].length)
      }
      if (round === 2) kinds.add(big + ':' + Math.sign(iceMoment(ordered, 1.15)))
      assert.ok(iceMoment(ordered, 2.5) > 0)
      for (const h of [0.05, 0.5, 0.82, 1]) {
        const [l, r] = loads.map((p) => weight(p, temperature(h)))
        assert.ok(Math.abs(iceAngle(loads, h) - 0.303 * Math.tanh((12 * (l - r)) / (l + r))) < 1e-12)
      }
    }
  assert.equal(kinds.size, 4)
  assert.equal(patterns.size, 5)
})
import { boatRound, estimate, wind, gust, hullLength, readMove } from './rules.mjs'
test('each fleet stays afloat and the white boat uses only the other reds', () => {
  const random = seed(7)
  for (let i = 0; i < 120; i++) {
    const tray = boatRound(i % 3, random)
    const { boats, white, guide } = tray
    assert.equal(readMove(tray, [0, 0]), 'You left it where it was.')
    assert.equal(readMove(tray, boats[1].d), 'You asked its neighbour.')
    assert.equal(
      readMove(tray, boats[2].d),
      i % 3 === 1 ? 'You trusted one friend.' : 'You asked its own kind.',
    )
    assert.equal(readMove(tray, guide), 'You asked its own kind.')
    if (i % 3 === 0)
      for (const { d } of boats)
        assert.ok(Math.hypot(...d) / hullLength >= 1.2 && Math.hypot(...d) / hullLength <= 2.4)
    const witnesses = boats.slice(1).filter((b) => b.c === 0)
    assert.equal(witnesses.length, i % 3 === 2 ? 1 : 2)
    assert.equal(boats.length, 9)
    for (const { start, end, d } of boats) {
      assert.ok(Math.abs(end[0]) < 3.85 && Math.abs(end[1]) < 2.89)
      assert.deepEqual(
        end,
        start.map((v, k) => v + d[k]),
      )
    }
    assert.deepEqual(
      white,
      boats[0].start.map(
        (v, k) => v + witnesses.reduce((x, b) => x + b.d[k], 0) / (witnesses.length + gust[i % 3]),
      ),
    )
    assert.notDeepEqual(boats, boatRound(i % 3, random).boats)
  }
  assert.deepEqual(estimate([[3, -6]], 1), [1.5, -3])
})
test('unselected winds have the stated shared and independent variances', () => {
  const random = seed(421)
  for (let j = 0; j < 3; j++) {
    let same = 0,
      all = 0,
      other = 0
    for (let i = 0; i < 10000; i++) {
      const [a, b, c] = wind(random, j, 1).map((v) => v.d[0])
      same += a * c
      other += a * b
      all += a * a
    }
    assert.ok(
      Math.abs(same / 10000 - 1) < 0.12 &&
        Math.abs(other / 10000) < 0.12 &&
        Math.abs(all / 10000 - 1 - gust[j]) < 0.16,
    )
  }
})

import { weave, loopSign, turn } from './loops.mjs'
test('a turn cannot change any cycle product, even along the shared ribbon', () => {
  const random = seed(123)
  for (let i = 0; i < 120; i++) {
    for (const round of [0, 1, 2]) {
      const g = weave(round, random)
      const products = (signs) => g.loops.map((loop) => loopSign(signs, loop))
      const initial = products(g.signs)
      assert.equal(initial.filter((s) => s < 0).length, +!!round)
      let solves = 0
      for (let mask = 0; mask < 2 ** g.points.length; mask++) {
        let signs = g.signs
        g.points.forEach((_, p) => {
          if (mask & (1 << p)) signs = turn({ ...g, signs }, p)
        })
        assert.deepEqual(products(signs), initial)
        if (signs.every((s) => s > 0)) solves++
      }
      assert.equal(solves, round === 0 ? 2 : 0)
    }
  }
})
test('agreeing witnesses count as following the colour', () => {
  const draw = {
    round: 1,
    guide: [1.3, 0.1],
    boats: [{}, { c: 1, d: [-2, 0] }, { c: 0, d: [2, 0] }, { c: 0, d: [2, 0.49 * hullLength] }],
  }
  for (const { d } of draw.boats.slice(2)) assert.equal(readMove(draw, d), 'You asked its own kind.')
  draw.boats[3].d = [2, -1.6]
  for (const { d } of draw.boats.slice(2)) assert.equal(readMove(draw, d), 'You trusted one friend.')
})

import { netRound, orient, least } from './net.mjs'
test('the shared cut releases both lobes, the highest buckle releases only one', () => {
  const rng = seed(891)
  const seen = new Set()
  for (let i = 0; i < 60; i++) {
    const g = netRound(rng)
    const n = g.points.length
    seen.add(n)
    assert.ok(g.loops.every((loop) => loopSign(g.signs, loop) === -1))
    assert.equal(g.minimum, 1)
    assert.equal(g.lower, 1)
    assert.equal(orient(g, 0), null)
    const peak = g.heights.indexOf(Math.max(...g.heights))
    assert.equal(orient(g, 1 << peak), null)
    assert.deepEqual(
      g.edges.flatMap((_, j) => (orient(g, 1 << j) ? [j] : [])),
      [n],
    )
    // Independent minimization over every orientation, including nets
    // outside the playable family, with zero, one and several cuts.
    g.signs = g.edges.map(() => (rng() < 0.5 ? -1 : 1))
    g.edges.push([0, 2])
    g.signs.push(-1)
    const cost = Array.from(
      { length: 2 ** n },
      (_, bits) =>
        g.edges.filter(([a, b], j) => (((bits >> a) ^ (bits >> b)) & 1 ? -1 : 1) !== g.signs[j]).length,
    )
    assert.equal(least(g), Math.min(...cost))
  }
  assert.deepEqual([...seen].sort(), [6, 7])
})
