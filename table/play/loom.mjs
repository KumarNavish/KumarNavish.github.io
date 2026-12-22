import * as T from 'three'
import { vec, ease } from './room.mjs'
import { metal } from './finish.mjs'

export const distance = (p, q) => Math.hypot(p.x - q.x, p.y - q.y)
export function closest(p, targets, limit = Infinity) {
  let best = -1
  targets.forEach((q, i) => {
    const d = distance(p, q)
    if (d < limit) {
      limit = d
      best = i
    }
  })
  return best
}
export const pos = ([x, z], y = 1.31) => vec(x, y, z)
export const mix = (a, b, t) => a.clone().lerp(b, t)
export function loom(r, count, links, k = 1) {
  // Soft return from the sheet on the vertical silk.
  r.scene.add(new T.AmbientLight(0xfff6e8, 1.42))
  // Burnished brass retains a bright reflected window along the flutes.
  for (const g of [r.models.post, r.models.key]) {
    const tint = g.attributes.color
    for (let i = 0; i < tint.count; i++)
      tint.setXYZ(i, tint.getX(i) * 0.75, tint.getY(i) * 0.68, tint.getZ(i) * 0.63)
  }
  const brass = metal(r.map)
  const base = r.batch(r.models.post, brass, count),
    key = r.batch(r.models.key, brass, count)
  const contact = r.contacts(count * 2, 0.91),
    shade = r.contacts(links, 0.32)
  const silk = new T.MeshPhysicalMaterial({
    side: T.DoubleSide,
    roughness: 0.48,
    vertexColors: true,
    sheen: 0.42,
    sheenColor: 0xfff6e3,
    sheenRoughness: 0.68,
  })
  // Two narrow woven bands in the selvage. Crosswise normals roll over each lip.
  const rows = [-0.5, -0.465, -0.415, -0.38, -0.23, 0, 0.22, 0.32, 0.38, 0.47, 0.5]
  const n = 48,
    m = rows.length
  function strip() {
    const geometry = new T.BufferGeometry()
    const attr = new T.Float32BufferAttribute(new Float32Array((n + 1) * m * 3), 3)
    const index = [],
      rgb = []
    for (let i = 0; i <= n; i++)
      for (let j = 0; j < m; j++) {
        const a = i * m + j
        if (i < n && j < m - 1) index.push(a, a + 1, a + m, a + 1, a + 1 + m, a + m)
        const c = new T.Color(j >= 8 ? 0xe33211 : j === 0 ? 0xb37a36 : j === 1 ? 0xf2d5a5 : 0xffefd0)
        rgb.push(...c.multiplyScalar(0.96 + 0.025 * Math.cos(i * 2.83)).toArray())
      }
    geometry.setAttribute('position', attr)
    geometry.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
    geometry.setIndex(index)
    const mesh = new T.Mesh(geometry, silk)
    mesh.frustumCulled = false
    r.scene.add(mesh)
    return { mesh, attr, index, split: false }
  }
  const bands = Array.from({ length: links }, strip)
  function post(i, p, angle, raise = 0) {
    if (!p) {
      base(i, vec(), 0)
      key(i, vec(), 0)
      contact(i, 0, 0, 0, 0)
      contact(i + count, 0, 0, 0, 0)
      return
    }
    base(i, pos(p, 0), k)
    key(i, pos(p, 2.206 * k + raise), k, 0, angle)
    contact(i, p[0], p[1], 1.55 * k, 1.55 * k)
    contact(i + count, p[0] + 0.32 * k, p[1] + 0.28 * k, 2.26 * k, 1.87 * k)
  }
  function band(i, a, b, half, lift = 0, fall = 0, wave = 0) {
    const { mesh, attr } = bands[i]
    mesh.visible = !!a
    if (!a) {
      shade(i, 0, 0, 0, 0)
      return
    }
    // Separate the strip into two free ends at the shears.
    const split = fall > 0.01
    if (split !== bands[i].split) {
      bands[i].split = split
      const index = bands[i].index
      const stride = (m - 1) * 6
      mesh.geometry.setIndex(split ? index.filter((_, j) => Math.floor(j / stride) !== n / 2) : index)
    }
    const dx = b[0] - a[0],
      dz = b[1] - a[1],
      d = Math.hypot(dx, dz)
    const nx = -dz / d,
      nz = dx / d
    const mid = fall * 0.61 * k
    const width = 0.98 * k
    for (let u = 0; u <= n; u++) {
      const t = u / n + fall * (u <= n / 2 ? -0.045 : 0.045) * Math.sin((Math.PI * u) / n),
        h = Math.sin(Math.PI * t)
      const theta = half * Math.PI * ease(t) + 0.28 * (1 - fall) + (fall * Math.PI) / 2 + wave * h
      const height = (1 - fall) * (1.31 * k + h * (lift - 0.17 * k)) + fall * (0.047 + 0.06 * h)
      const curve = mid + 0.055 * h * Math.sin(2 * Math.PI * t)
      for (let j = 0; j < m; j++) {
        const v = rows[j] * width
        const side = curve + Math.sin(theta) * v + 0.025 * Math.cos(rows[j] * 7) * Math.cos(theta)
        attr.setXYZ(
          u * m + j,
          a[0] + dx * t + nx * side,
          height + Math.cos(theta) * v,
          a[1] + dz * t + nz * side,
        )
      }
    }
    attr.needsUpdate = true
    mesh.geometry.computeVertexNormals()
    shade(
      i,
      (a[0] + b[0]) / 2 + 0.15 + nx * mid,
      (a[1] + b[1]) / 2 + 0.19 + nz * mid,
      Math.abs(dx) * 1.54 + 1.1,
      Math.abs(dz) * 1.54 + 1.1,
    )
  }
  return { post, band }
}
