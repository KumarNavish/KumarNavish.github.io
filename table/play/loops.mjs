export const loopSign = (signs, loop) => loop.reduce((s, i) => s * signs[i], 1)
export function turn({ edges, signs }, post) {
  return signs.map((s, i) => (edges[i].includes(post) ? -s : s))
}
export function weave(round, rng) {
  const bet = round === 2
  const edges = bet
    ? [
        [0, 1],
        [1, 2],
        [2, 0],
        [1, 3],
        [3, 4],
        [4, 2],
      ]
    : [
        [0, 1],
        [1, 2],
        [2, 3],
        [3, 0],
      ]
  const loops = bet
    ? [
        [0, 1, 2],
        [1, 3, 4, 5],
      ]
    : [[0, 1, 2, 3]]
  const xy = bet
    ? [
        [-3.42, -0.23],
        [-0.46, -2.73],
        [0.15, 2.27],
        [2.83, -2.25],
        [3.28, 1.92],
      ]
    : [
        [-2.68, -2],
        [1.94, -2.68],
        [2.68, 2],
        [-1.94, 2.68],
      ]
  const points = xy.map((p) => p.map((x) => x + (rng() - 0.5) * 0.32))
  const odd = bet && rng() < 0.5 ? 1 : 0
  // Choose in a parity class without picking a particular winning post.
  const valid = []
  for (let bits = 0; bits < 2 ** edges.length; bits++) {
    const signs = edges.map((_, i) => (bits & (1 << i) ? -1 : 1))
    if (loops.some((l, i) => loopSign(signs, l) !== (round && i === odd ? -1 : 1))) continue
    if (
      bet
        ? loops.some((l) => l.every((i) => signs[i] > 0))
        : signs.filter((x) => x < 0).length !== (round ? 1 : 2)
    )
      continue
    valid.push(signs)
  }
  return { edges, points, loops, signs: valid[Math.floor(rng() * valid.length)] }
}
