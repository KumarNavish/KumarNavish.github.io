import { room, vec, ease } from './room.mjs'
import { metal } from './finish.mjs'
import { loom, pos, distance, mix } from './loom.mjs'
import { netRound, orient, cuts } from './net.mjs'

export const play = (stage, host) =>
  room(
    stage,
    host,
    { width: 10, angle: 48, center: 0.71, spacing: 0.26, props: ['posts.glb', 'shears.glb'] },
    build,
  )

function build(r) {
  const net = netRound(r.random)
  const { points, edges, signs, heights, minimum, loops } = net
  const { post, band } = loom(r, points.length, edges.length, 0.78)
  const steel = metal(r.map)
  const halves = ['left', 'right'].map((s) => r.batch(r.models[s], steel, 1))
  const shadow = r.shadow(4.5, 1.67)
  const level = 1.31 * 0.78,
    rest = vec(0.25, 0.14, 3.43)
  r.control('Scissors. Pick up, move between ribbons with arrows, then cut.', 'tool')
  let mask = 0,
    lock = false,
    drag = false,
    selected = -1,
    focus = false,
    time = 0,
    snip = 2,
    hit,
    carry
  const state = edges.map((_, i) => ({ fall: 0, half: +(signs[i] < 0), lift: heights[i] }))
  function coordinate(i, t = 0.5) {
    const [a, b] = edges[i]
    const p = mix(pos(points[a], level), pos(points[b], level), t)
    p.y += Math.sin(Math.PI * t) * (state[i].lift - 0.133)
    return p
  }
  function nearest(p) {
    let best = -1,
      limit = Math.max(0.066, 21 / r.side())
    edges.forEach((_, i) => {
      if (mask & (1 << i)) return
      for (let j = 2; j <= 10; j++) {
        const d = distance(p, r.project(coordinate(i, j / 12)))
        if (d < limit) {
          best = i
          limit = d
        }
      }
    })
    return best
  }
  function move(p) {
    if (!drag) return
    selected = nearest(p)
    carry = r.planeAt(p, 1.69)
  }
  function release() {
    drag = false
    selected = -1
    carry = null
  }
  function cut(i) {
    release()
    if (lock || i < 0 || mask & (1 << i)) return
    hit = coordinate(i)
    snip = 0
    mask |= 1 << i
    r.hit('pin', 1.6)
    if (!orient(net, mask)) return
    lock = true
    const excess = cuts(mask) - minimum
    if (excess) {
      r.hold(1.7, () => {
        r.say('One cut fewer is possible.', 'Try the same net again.')
        mask = 0
        lock = false
        time = 0
      })
    } else {
      r.hit('bead', 0.83)
      r.say('It lies flat.', 'One cut opened both loops.')
      r.hold(3.6, () => r.done('One number of the network knows this before the first cut.'))
    }
  }
  function key(k) {
    if (lock) return
    if (!k.startsWith('Arrow') && selected >= 0) {
      cut(selected)
      return
    }
    const back = k === 'ArrowLeft' || k === 'ArrowUp'
    const step = back ? -1 : 1
    if (back && selected === -1) selected = 0
    do {
      selected = (selected + step + edges.length) % edges.length
    } while (mask & (1 << selected))
    drag = true
    r.announce(
      'Ribbon ' + (selected + 1) + ' between posts ' + edges[selected].map((v) => v + 1).join(' and '),
    )
  }
  r.say('Make it lie flat.', 'Cut as few ribbons as you can.')
  return {
    down(p) {
      if (!lock) {
        drag = true
        move(p)
      }
    },
    move,
    up(p, cancel) {
      if (!drag) return
      move(p)
      if (cancel) release()
      else cut(selected)
    },
    hover: (p) => (lock ? 'default' : nearest(p) >= 0 ? 'pointer' : 'grab'),
    key,
    select(i) {
      focus = i === 'tool'
    },
    focus: () => (focus ? r.project(selected >= 0 ? coordinate(selected) : rest) : null),
    update(dt, elapsed) {
      time += elapsed
      snip += elapsed
      const active = loops.filter((l) => !l.some((i) => mask & (1 << i)))
      const taut = new Set(active.flat())
      let moving = false
      const converge = (x, y) => {
        if (r.reduced || Math.abs(x - y) < 0.002) return y
        moving = true
        return x + (y - x) * (1 - Math.exp(-dt * 8))
      }
      points.forEach((p, i) => post(i, p, i * 0.4))
      edges.forEach(([a, b], i) => {
        const s = state[i]
        const drop = mask & (1 << i)
        const tremble = !r.reduced && time < 1.9 && taut.has(i)
        if (tremble) moving = true
        s.fall = converge(s.fall, drop ? 1 : 0)
        s.half = converge(s.half, taut.has(i) && signs[i] < 0 ? 1 : 0)
        s.lift = converge(s.lift, taut.has(i) ? heights[i] : 0.133)
        const flutter = tremble ? 0.16 * Math.sin(13 * time + i) * (1 - time / 1.9) : 0
        band(i, points[a], points[b], s.half, s.lift + flutter, s.fall, flutter)
      })
      let opening = 0.17,
        p = rest.clone(),
        yaw = 0.27
      if (drag) {
        const target = selected >= 0 ? coordinate(selected) : carry
        if (target) {
          p.copy(target)
          yaw = p.x > 1.8 ? 2.88 : 0.28
          p.x += 0.88 * Math.cos(yaw)
          p.z -= 0.88 * Math.sin(yaw)
          p.y += 0.25
          opening = 0.27
        }
      } else if (!r.reduced && snip < 0.74) {
        moving = true
        const t = ease((snip - 0.22) / 0.52)
        yaw = hit.x > 1.8 ? 2.88 : 0.28
        p.copy(hit)
          .add(vec(0.88 * Math.cos(yaw), 0.06, -0.88 * Math.sin(yaw)))
          .lerp(rest, t)
        yaw += (0.27 - yaw) * t
        p.y += Math.sin(t * Math.PI) * 0.95
        opening = 0.25 * (1 - ease(snip / 0.16)) + 0.17 * t
      }
      shadow.position.set(p.x + 0.06, 0.008, p.z + 0.08)
      halves.forEach((draw, j) =>
        draw(0, p.clone().add(vec(0, j * 0.064, 0)), 1, 0, yaw + (2 * j - 1) * opening),
      )
      return moving
    },
  }
}
