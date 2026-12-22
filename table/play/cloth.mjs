// A sheet of point masses. The warp, weft and bias resist stretching.
// As each patch gains slack, air can buckle it between the fixed pins.
export const nx = 43,
  nz = 49,
  count = nx * nz,
  unit = 1.05 / (nx - 1)
const clip = (x) => Math.min(1, Math.max(0, x))
export function fabric(random) {
  const p = new Float32Array(count * 3),
    rest = new Float32Array(p.length)
  const prev = new Float32Array(p.length),
    fixed = new Uint8Array(count)
  const age = new Float32Array(count),
    slack = new Float32Array(count)
  const a = new Float32Array(count),
    b = new Float32Array(count)
  const links = []
  const phase = () => random() * Math.PI * 2
  const l = phase(),
    m = phase(),
    n = phase(),
    q = phase()
  for (let i = 0; i < count; i++) {
    const u = i % nx,
      v = (i / nx) | 0,
      x = (u - (nx - 1) / 2) * unit,
      z = (v - (nz - 1) / 2) * unit
    p[i * 3] = x
    p[i * 3 + 1] = 0.006
    p[i * 3 + 2] = z
    a[i] = x * 17 + z * 9 + Math.sin(15 * z + l) * 1.7 + n
    b[i] = z * 21 - x * 12 + Math.sin(12 * x + m) * 1.3 + q
    if (u) links.push(i, i - 1, unit, 0.79)
    if (v) links.push(i, i - nx, unit, 0.79)
    if (u && v) links.push(i, i - nx - 1, unit * Math.SQRT2, 0.35)
    if (u < nx - 1 && v) links.push(i, i - nx + 1, unit * Math.SQRT2, 0.35)
    if (u > 1) links.push(i, i - 2, unit * 2, 0.21)
    if (v > 1) links.push(i, i - 2 * nx, unit * 2, 0.21)
  }
  prev.set(p)
  rest.set(p)
  const edges = new Float32Array(links)
  let t = 0
  function pins(ids) {
    fixed.fill(0)
    for (const i of ids) if (i >= 0) fixed[i] = 1
  }
  function press(j) {
    for (let i = 0; i < count; i++) {
      const k = 3 * i,
        d2 = (rest[k] - rest[3 * j]) ** 2 + (rest[k + 2] - rest[3 * j + 2]) ** 2
      if (d2 > 0.2) continue
      const w = Math.exp(-d2 / 0.062)
      age[i] *= 1 - Math.min(1, w * 1.32)
      for (let u = k; u < k + 3; u++) {
        p[u] += (rest[u] - p[u]) * w
        prev[u] += (p[u] - prev[u]) * w
      }
    }
  }
  function step() {
    t += 1 / 60
    for (let i = 0; i < count; i++) {
      const k = i * 3
      if (fixed[i]) {
        for (let h = k; h < k + 3; h++) p[h] = prev[h] = rest[h]
        age[i] = slack[i] = 0
        continue
      }
      age[i] = Math.min(4, age[i] + 1 / 60)
      const s = clip((age[i] - 0.25) / 3)
      const f = (slack[i] = s * s * (3 - 2 * s))
      const wind = Math.sin(a[i] + t * 1.24) + Math.sin(b[i] - 0.95 * t)
      const y = p[k + 1],
        x = p[k],
        z = p[k + 2]
      const tension = 12 + 130 * (1 - f)
      p[k] += (x - prev[k]) * 0.905 + ((rest[k] - x) * tension + 0.99 * f * Math.cos(a[i] + t)) / 3600
      p[k + 2] +=
        (z - prev[k + 2]) * 0.905 + ((rest[k + 2] - z) * tension + 0.84 * f * Math.sin(b[i] - t)) / 3600
      p[k + 1] +=
        (y - prev[k + 1]) * 0.916 +
        (f * (3 + 6.9 * wind) - 0.65 - (y - 0.006) * (21 + 87 * (1 - f))) / 3600
      prev[k] = x
      prev[k + 1] = y
      prev[k + 2] = z
    }
    for (let pass = 0; pass < 3; pass++) {
      const forward = pass !== 1
      for (let offset = 0; offset < edges.length; offset += 4) {
        const e = forward ? offset : edges.length - 4 - offset
        const i = edges[e],
          j = edges[e + 1],
          u = i * 3,
          v = j * 3
        const x = p[u] - p[v],
          y = p[u + 1] - p[v + 1],
          z = p[u + 2] - p[v + 2]
        const length = Math.sqrt(x * x + y * y + z * z) || unit
        const target = edges[e + 2] * (1 + 0.167 * (slack[i] + slack[j]))
        const shift = (edges[e + 3] * (1 - target / length)) / (fixed[i] || fixed[j] ? 1 : 2)
        if (!fixed[i]) {
          p[u] -= x * shift
          p[u + 1] -= y * shift
          p[u + 2] -= z * shift
        }
        if (!fixed[j]) {
          p[v] += x * shift
          p[v + 1] += y * shift
          p[v + 2] += z * shift
        }
      }
      for (let k = 1; k < p.length; k += 3) if (p[k] < 0.006) p[k] = 0.006
    }
  }
  // Whole-sheet displacement and local inclination. A vertical fold counts
  // even where its base happens to sit close to the original print.
  function error() {
    let sum = 0
    for (let i = 0; i < count; i++) {
      const u = i * 3,
        v = u + (i % nx === nx - 1 ? -3 : 3),
        w = u + (i >= count - nx ? -3 : 3) * nx
      const dx = p[v + 1] - p[u + 1],
        dz = p[w + 1] - p[u + 1]
      sum +=
        Math.min(1, 4 * Math.hypot(p[u] - rest[u], p[u + 1] - 0.006, p[u + 2] - rest[u + 2])) * 0.52 +
        0.48 * (1 - unit / Math.sqrt(unit ** 2 + dx ** 2 + dz ** 2))
    }
    return sum / count
  }
  return { p, rest, pins, press, step, error }
}
