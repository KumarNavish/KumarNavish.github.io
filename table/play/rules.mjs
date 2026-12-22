// A set bit puts that colour on the left pan. Count completions before
// drawing a row so neither the colour order nor the question order matters.
export const left = (mask, c) => (mask >> c) & 1
export const size = (mask) => left(mask, 0) + left(mask, 1) + left(mask, 2)
export const votes = (board) => board.reduce((n, m) => n + (size(m) >= 2), 0)
const cache = new Map()
function paths(n, r, b, a, w) {
  if (Math.min(r, b, a, w) < 0 || Math.max(r, b, a, w) > n || r + b + a < 2 * w || r + b + a > n + 2 * w)
    return 0
  if (!n) return 1
  const key = (((n * 11 + r) * 11 + b) * 11 + a) * 11 + w
  if (cache.has(key)) return cache.get(key)
  let sum = 0
  for (let m = 0; m < 8; m++)
    sum += paths(n - 1, r - left(m, 0), b - left(m, 1), a - left(m, 2), w - (size(m) > 1))
  cache.set(key, sum)
  return sum
}
export function deal(random = Math.random, w = 4 + Math.floor(random() * 6)) {
  let r = 6,
    b = 6,
    a = 6
  const rows = []
  for (let n = 10; n > 0; n--) {
    const count = paths(n, r, b, a, w)
    if (!count) throw RangeError('Unreachable count')
    let ticket = Math.floor(random() * count)
    for (let m = 0; m < 8; m++) {
      const next = [r - left(m, 0), b - left(m, 1), a - left(m, 2), w - (size(m) > 1)]
      ticket -= paths(n - 1, ...next)
      if (ticket < 0) {
        rows.push(m)
        ;[r, b, a, w] = next
        break
      }
    }
  }
  return rows
}
export function partners(board, i, c) {
  return board.flatMap((m, j) => (left(m, c) !== left(board[i], c) ? [j] : []))
}
export function swap(board, i, j, c) {
  if (!partners(board, i, c).includes(j)) throw RangeError('Choose the same colour on opposite sides')
  return board.map((m, k) => (k === i || k === j ? m ^ (1 << c) : m))
}
// Break ties by gathering correct votes into triples for the low end,
// or into pairs for the high end. A neutral move can unlock the next one.
export function jump(board, i, c, target, random) {
  const value = (b) =>
    -10 * Math.abs(votes(b) - target) + b.filter((m) => size(m) === (target === 4 ? 3 : 2)).length
  return partners(board, i, c)
    .map((j) => [j, value(swap(board, i, j, c)) + random()])
    .sort((a, b) => b[1] - a[1])[0][0]
}
export const weight = (pieces, T) => pieces.reduce((s, p) => s + p ** (1 / T), 0)
export const drift = (values) => values.reduce((a, b) => a + b, 0) / (values.length + 2)
export function seed(n) {
  return () => {
    n = (Math.imul(1664525, n) + 1013904223) >>> 0
    return n / 4294967296
  }
}

// Positive rotation about +Z lifts the right end of a beam in the XY plane.
export const tilt = (mask) => (size(mask) > 1 ? 1 : -1) * 0.297
export const panHeight = (angle, side, scale = 1) => (1.365 + side * 2.44 * Math.sin(angle)) * scale

// The lamp has a continuous range. Both loads start at the same mass.
export const temperature = (heat) => 1 - 0.6 * heat
const even = (n) => Array(n).fill(1 / n)
const heap = (big, n) => [big, ...Array(n).fill((1 - big) / n)]
export const iceMoment = ([l, r], e) => {
  if (e === 1) return 0
  const a = weight(l, 1 / e),
    b = weight(r, 1 / e)
  return (a - b) / (a + b)
}
export const iceAngle = (loads, heat) => 0.303 * Math.tanh(12 * iceMoment(loads, 1 / temperature(heat)))
export function reversal(random) {
  // The log ratio against an even load is strictly convex (log sum
  // exp minus a straight line). A sign change brackets its unique
  // crossing above one. Reject the entire pair if it falls outside.
  for (let i = 0; i < 4096; i++) {
    const loads = [heap(0.3 + 0.1 * random(), 65), even(10 + Math.floor(random() * 5))]
    if (iceMoment(loads, 1.35) < 0 && iceMoment(loads, 1.9) > 0) return loads
  }
  throw Error('Cannot draw a crossing')
}
export function iceRound(round, random) {
  let loads
  if (round === 0) loads = [even(2), even(30)]
  else if (round === 1 || random() < 0.5) loads = reversal(random)
  else if (random() < 0.5) loads = [heap(0.42 + 0.09 * random(), 12), even(16)]
  else loads = [heap(0.38 + 0.07 * random(), 22), even(14)]
  return random() < 0.5 ? loads : loads.reverse()
}

// Each coordinate has shared variance s² and independent variance 2s².
// Keep the raw draws. Choose a tabletop realisation of each story by
// rejection, never by clipping a gust or moving an answer after a guess.
const distance2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
const at = (p, d, t = 1) => p.map((v, i) => v + d[i] * t)
export const estimate = (witnesses) => [0, 1].map((i) => drift(witnesses.map((v) => v[i])))
export function wind(random, round, s = 0.51) {
  function pair() {
    const length = s * Math.sqrt(-2 * Math.log(1 - random())),
      a = 2 * Math.PI * random()
    return [Math.cos(a) * length, Math.sin(a) * length]
  }
  const centres = [pair(), pair(), pair()]
  const colours = [0, 1, 0, round === 2 ? 1 : 0, 1, 1, 2, 2, 2]
  return colours.map((c) => ({ c, d: at(centres[c], pair(), Math.SQRT2) }))
}
const inside = ([x, z]) => Math.abs(x) < 3.85 && Math.abs(z) < 2.89
const length = ([x, z]) => Math.hypot(x, z)
function matches(fleet, round, guide) {
  const [target, near, a, b] = fleet.map((row) => row.d)
  if (round === 2) return true
  const miss = distance2(target, near)
  if (length(target) < 0.67 || length(guide) < 0.4) return false
  if (round === 0)
    return (
      miss > 1.3 &&
      near[0] * target[0] + near[1] * target[1] < 0 &&
      distance2(guide, target) < miss * 0.67 &&
      a[0] * target[0] + a[1] * target[1] > 0 &&
      b[0] * target[0] + b[1] * target[1] > 0
    )
  return (
    miss < 1.06 &&
    length(near) > 0.42 &&
    near[0] * target[0] + near[1] * target[1] > 0 &&
    distance2(a, b) > 1.35 &&
    distance2(target, guide) < miss &&
    distance2(target, guide) < Math.min(distance2(a, target), distance2(b, target))
  )
}
function separated(start, d, other, radius) {
  // Minimum distance over the whole passage, not just the two endpoints.
  const [x, y] = at(start, other.start, -1),
    [u, v] = at(d, other.d, -1)
  const t = Math.min(1, Math.max(0, -(x * u + y * v) / (u * u + v * v || 1)))
  return Math.hypot(x + t * u, y + t * v) > radius
}
export function boatRound(round, random) {
  for (let deal = 0; deal < 50000; deal++) {
    const boats = wind(random, round)
    const guide = estimate(
      boats
        .slice(1)
        .filter((b) => !b.c)
        .map((b) => b.d),
    )
    if (!matches(boats, round, guide)) continue
    const home = [random() * 1.12 - 0.56, random() * 1.06 - 0.53]
    const white = at(home, guide)
    if (!inside(white) || !inside(at(home, boats[0].d))) continue
    let i = 0
    for (; i < boats.length; i++) {
      const boat = boats[i]
      for (let k = 0; k < 90; k++) {
        const a = random() * Math.PI * 2
        const start =
          i === 0
            ? home
            : i === 1
              ? at(home, [Math.cos(a), Math.sin(a)], 1.41)
              : [(random() - 0.5) * 7.64, (random() - 0.5) * 5.72]
        const end = at(start, boat.d)
        if (!inside(start) || !inside(end)) continue
        if (i > 1 && distance2(home, start) < (boat.c === 0 ? 2.34 : 1.68)) continue
        if (i && (distance2(white, end) < 1.07 || distance2(home, end) < 0.95)) continue
        if (boats.slice(0, i).some((b, j) => !separated(start, boat.d, b, j === 0 ? 1.16 : 1.32)))
          continue
        Object.assign(boat, { start, end, yaw: (random() - 0.5) * 1.94 })
        break
      }
      if (!boat.start) break
    }
    if (i === boats.length) return { boats, white }
  }
  throw Error('No navigable tray')
}
