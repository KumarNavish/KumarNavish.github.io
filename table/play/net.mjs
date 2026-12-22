import { eigenvaluesSymmetric } from '../../modules/mechanisms.mjs'

// A balanced signed component admits a consistent orientation at every vertex.
// Propagate both ways, including after a cut has disconnected the net.
export function orient({ points, edges, signs }, cut) {
  const axis = points.map(() => 0)
  for (let v = 0; v < points.length; v++) {
    if (axis[v]) continue
    axis[v] = 1
    const stack = [v]
    while (stack.length) {
      const u = stack.pop()
      for (let i = 0; i < edges.length; i++) {
        if (cut & (1 << i)) continue
        const [a, b] = edges[i]
        if (a !== u && b !== u) continue
        const w = a === u ? b : a,
          next = axis[u] * signs[i]
        if (axis[w] && axis[w] !== next) return null
        if (!axis[w]) {
          axis[w] = next
          stack.push(w)
        }
      }
    }
  }
  return axis
}
export const cuts = (mask) => mask.toString(2).replaceAll('0', '').length
export function least(net) {
  let best = net.edges.length
  for (let mask = 0; mask < 2 ** net.edges.length; mask++) {
    if (orient(net, mask)) best = Math.min(best, cuts(mask))
  }
  return best
}
export function netRound(rng) {
  const n = 6 + Math.floor(rng() * 2),
    half = 3
  const angle = (rng() - 0.5) * Math.PI * 0.85
  const points = Array.from({ length: n }, (_, i) => {
    const a = (i * 2 * Math.PI) / n + angle + (rng() - 0.5) * 0.19
    return [3.69 * Math.cos(a), 2.85 * Math.sin(a) - 0.54]
  })
  const edges = points.map((_, i) => [i, (i + 1) % n])
  edges.push([0, half])
  const loops = [[0, 1, 2, n], edges.map((_, i) => i).slice(3)]
  const signs = edges.map(() => 1)
  for (const l of loops) signs[l[Math.floor(rng() * (l.length - 1))]] = -1
  // Two odd faces and a positive outer boundary. Which edge they share
  // depends on the embedding. A single largest buckle is on an outside edge.
  const heights = signs.map((v) => (v < 0 ? 0.74 + rng() * 0.53 : 0.13 + 0.23 * rng()))
  const L = points.map(() => points.map(() => 0))
  edges.forEach(([a, b], i) => {
    L[a][a]++
    L[b][b]++
    L[a][b] = L[b][a] = -signs[i]
  })
  const lower = Math.ceil((n * eigenvaluesSymmetric(L)[0]) / 4 - 1e-9)
  const net = { points, edges, signs, loops, heights, lower }
  return { ...net, minimum: least(net) }
}
