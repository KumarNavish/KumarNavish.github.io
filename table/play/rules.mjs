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
export function iceRound(round, random) {
  const equal = (n) => Array(n).fill(1 / n)
  let a = equal(2),
    b = equal(30)
  if (round === 1) {
    if (random() < 0.5) {
      a = equal(3)
      b = equal(5)
    } else {
      const big = 0.19 + random() * 0.065
      a = equal(6)
      b = [big, ...Array(10).fill((1 - big) / 10)]
    }
  }
  if (round === 2) {
    const n = 3 + Math.floor(random() * 4)
    a = equal(n)
    b = random() < 0.5 ? a.slice() : equal(n + 1)
  }
  return random() < 0.5 ? [a, b] : [b, a]
}
export function lighter(loads) {
  const diff = weight(loads[0], 0.4) - weight(loads[1], 0.4)
  return Math.abs(diff) < 1e-12 ? 2 : diff < 0 ? 0 : 1
}
