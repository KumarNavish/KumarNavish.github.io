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
export const drift = (values, q) => values.reduce((a, b) => a + b, 0) / (values.length + q)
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

// Wind is drawn once per colour, with independent gusts per boat.
// Select complete realisations, never edit a drift after it was drawn.
const distance2 = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1])
const length = ([x, z]) => Math.hypot(x, z)
const at = (p, d, t = 1) => p.map((v, i) => v + d[i] * t)
const cosine = ([a, b], [x, z]) => (a * x + b * z) / (Math.hypot(a, b) * Math.hypot(x, z) || 1)
export const estimate = (witnesses, q) =>
  [0, 1].map((i) =>
    drift(
      witnesses.map((v) => v[i]),
      q,
    ),
  )
export const gust = [0.08, 0.6, 1]
export const hullLength = 1.44
export function wind(random, round, s = 1.22, fit = false) {
  function pair() {
    const radius = s * Math.sqrt(-2 * Math.log(1 - random())),
      a = 2 * Math.PI * random()
    return [Math.cos(a) * radius, Math.sin(a) * radius]
  }
  // The length restriction factors by colour. Rejection on a whole
  // colour at a time avoids redrawing the other independent colours.
  const fleet = [0, 1, 0, round === 2 ? 1 : 0, 1, 1, 2, 2, 2].map((c) => ({ c }))
  for (let c = 0; c < 3; c++) {
    const group = fleet.filter((b) => b.c === c)
    for (let attempt = 0; ; attempt++) {
      if (attempt > 5000) throw RangeError('No admissible wind')
      const common = pair()
      for (const boat of group) boat.d = at(common, pair(), Math.sqrt(gust[round]))
      if (
        !fit ||
        group.every(({ d }) =>
          round === 0
            ? length(d) >= 1.2 * hullLength && length(d) <= 2.4 * hullLength
            : length(d) > 0.78 && length(d) < 3.12,
        )
      )
        break
    }
  }
  return fleet
}
const inside = ([x, z]) => Math.abs(x) < 3.68 && Math.abs(z) < 2.71
function matches(boats, round, guide) {
  const [target, blue, a, b] = boats.map((row) => row.d)
  if (round === 0) {
    return (
      cosine(a, b) > 0.96 &&
      cosine(guide, target) > 0.94 &&
      distance2(guide, target) < 0.57 &&
      cosine(blue, target) < 0.02
    )
  }
  if (round === 1)
    return (
      distance2(a, b) > 1.36 &&
      cosine(a, b) < 0.8 &&
      distance2(guide, target) < 0.63 &&
      distance2(guide, target) < Math.min(distance2(a, target), distance2(b, target)) &&
      Math.max(cosine(a, target), cosine(b, target)) > 0.88
    )
  return length(a) > 1.6 && distance2(guide, target) > 0.58
}
function separated(start, d, other, radius) {
  const [x, z] = at(start, other.start, -1),
    [u, v] = at(d, other.d, -1)
  const t = Math.min(1, Math.max(0, -(x * u + z * v) / (u * u + v * v || 1)))
  return Math.hypot(x + t * u, z + t * v) > radius
}
// A hull must not cover another boat’s thread when the wind stops.
function clearThread(p, start, d) {
  const v = at(p, start, -1)
  const t = Math.min(1, Math.max(0, (v[0] * d[0] + v[1] * d[1]) / (d[0] ** 2 + d[1] ** 2)))
  return distance2(p, at(start, d, t)) > 0.72
}
export function boatRound(round, random) {
  for (let deal = 0; deal < 250000; deal++) {
    const boats = wind(random, round, 1.22, true)
    const guide = estimate(
      boats
        .slice(1)
        .filter((b) => !b.c)
        .map((b) => b.d),
      gust[round],
    )
    if (!matches(boats, round, guide)) continue
    for (let layout = 0; layout < 7; layout++) {
      const home = [random() * 1.64 - 0.82, random() * 1.4 - 0.7]
      const white = at(home, guide)
      if (!inside(white) || !inside(at(home, boats[0].d))) continue
      let i = 0
      for (; i < boats.length; i++) {
        const boat = boats[i]
        boat.start = null
        for (let k = 0; k < 170; k++) {
          const a = random() * Math.PI * 2
          const start =
            i === 0
              ? home
              : i === 1
                ? at(home, [Math.cos(a), Math.sin(a)], 1.15)
                : [(random() - 0.5) * 7.35, (random() - 0.5) * 5.4]
          const end = at(start, boat.d)
          if (!inside(start) || !inside(end)) continue
          if (i > 1 && distance2(home, start) < (boat.c === 0 ? 2.27 : 1.46)) continue
          if (i && ((round === 2 && distance2(white, end) < 0.92) || distance2(home, end) < 0.91))
            continue
          if (
            boats
              .slice(0, i)
              .some(
                (b, j) =>
                  !separated(start, boat.d, b, j === 0 ? 1.09 : 1.2) ||
                  !clearThread(end, b.start, b.d) ||
                  !clearThread(b.end, start, boat.d) ||
                  !clearThread(start, b.start, b.d) ||
                  !clearThread(b.start, start, boat.d),
              )
          )
            continue
          Object.assign(boat, { start, end, yaw: (random() - 0.5) * 1.87 })
          break
        }
        if (!boat.start) break
      }
      if (i === boats.length) return { boats, white, guide, round }
    }
  }
  throw Error('No navigable tray')
}
export function readMove({ boats, guide, round }, move) {
  const reds = boats.slice(1).filter((b) => b.c === 0)
  const split = round === 1 && reds.length === 2 && distance2(reds[0].d, reds[1].d) >= hullLength / 2
  const shortlist = [
    ['You asked its neighbour.', boats[1].d],
    ['You left it where it was.', [0, 0]],
    ...reds.map((b) => [split ? 'You trusted one friend.' : 'You asked its own kind.', b.d]),
    ['You asked its own kind.', guide],
  ]
  return shortlist.sort((a, b) => distance2(a[1], move) - distance2(b[1], move))[0][0]
}
