import { room, vec } from './room.mjs'
import { loopSign, weave, turn } from './loops.mjs'
import { closest, loom, pos } from './loom.mjs'
import { lacquer } from './finish.mjs'

export const play = (stage, host) =>
  room(stage, host, { width: 9.45, angle: 45, center: 0.97, spacing: 0.24, props: 'posts.glb' }, build)
function build(r) {
  const { post, band } = loom(r, 5, 6)
  const pin = r.batch(r.models.pin, lacquer(r.map), 1)
  const shadow = r.shadow(1.45, 1.1)
  const handles = Array.from({ length: 4 }, (_, i) => r.control('Turn post ' + (i + 1), i))
  const stake = r.control('Bet on the loop that cannot close. Use left or right, then Enter.', 4)
  const rest = vec(-0.72, 0.02, 3.72),
    tip = rest.clone()
  const centers = [vec(-1.54, 0.03, 0.05), vec(1.52, 0.03, 0)]
  let board, round, spin, angles, flip, attempts, lock, selected, pick, bet, drag, age, pressed
  const keys = () => board.points.map((p) => r.project(pos(p, 2.05)))
  function begin(k) {
    round = k
    board = weave(k, r.random)
    attempts = age = 0
    lock = drag = false
    bet = pick = -1
    spin = board.points.map(() => 0)
    angles = spin.slice()
    flip = board.signs.map((x) => (1 - x) / 2)
    if (k === 2) r.refocus()
    handles.forEach((b) => (b.disabled = k === 2))
    stake.disabled = k !== 2
    r.say(
      ...[
        ['Make the red edge meet.', 'Turn the posts.'],
        ['Make it meet again.', 'Turn the posts.'],
        ['Which loop can never close?', 'Pin it.'],
      ][k],
    )
  }
  function rotate(i) {
    if (lock || round === 2 || i < 0) return
    board.signs = turn(board, i)
    spin[i] += Math.PI
    age = 0
    r.hit('pin', 1 + i * 0.1)
    if (!round && board.signs.every((x) => x > 0)) {
      lock = true
      r.say('The edge meets.', 'Every ribbon lies straight.')
      r.hit('bead')
      r.hold(3, () => begin(1))
    } else if (round === 1 && ++attempts >= 6) {
      lock = true
      r.say('It cannot be done.', 'Turning a post never changes what the whole loop says.')
      r.hold(4.7, () => begin(2))
    }
  }
  function commit(index) {
    if (lock || index < 0) return
    bet = index
    drag = false
    lock = true
    age = 0
    tip.copy(centers[bet])
    const odd = board.loops.findIndex((loop) => loopSign(board.signs, loop) < 0)
    // Actually switch posts until the even loop is clear. Leave one twist
    // on the outer wall of the odd loop, never on their common link.
    for (let mask = 0; mask < 32; mask++) {
      let signs = board.signs
      for (let i = 0; i < 5; i++) if (mask & (1 << i)) signs = turn({ ...board, signs }, i)
      if (signs.every((s, j) => s === (j === (odd ? 4 : 0) ? -1 : 1))) {
        board.signs = signs
        spin = spin.map((x, i) => (mask & (1 << i) ? x + Math.PI : x))
        break
      }
    }
    r.hit('pin')
    r.say(odd === bet ? 'You found it.' : 'The other loop holds the twist.', 'One half turn remains.')
    r.hold(4, () => r.done('An odd number of half turns can never disappear.'))
  }
  function move(p) {
    if (!drag) return
    tip.copy(r.planeAt(p, 0.24))
    pick = closest(p, centers.map(r.project), 0.225)
  }
  function at(p) {
    for (const h of [2.26, 1.5, 0.8, 0.22]) {
      const i = closest(
        p,
        board.points.map((q) => r.project(pos(q, h))),
        0.085,
      )
      if (i >= 0) return i
    }
    return -1
  }
  begin(0)
  return {
    down(p) {
      if (lock) return
      if (round === 2) {
        drag = true
        move(p)
      } else pressed = at(p)
    },
    move,
    up(p, cancel) {
      if (!drag) {
        if (!cancel && pressed >= 0) rotate(pressed)
        pressed = -1
        return
      }
      move(p)
      drag = false
      if (cancel || pick < 0) {
        pick = -1
        tip.copy(rest)
      } else commit(pick)
    },
    key(k) {
      if (lock) return
      if (round === 2) {
        if (k.startsWith('Arrow')) pick = +(k === 'ArrowRight' || k === 'ArrowDown')
        else if (pick >= 0) {
          commit(pick)
          return
        } else pick = 0
        tip.copy(centers[pick])
        r.announce(pick ? 'Right loop' : 'Left loop')
      } else if (k.startsWith('Arrow')) {
        selected = ((selected ?? 0) + (k === 'ArrowLeft' || k === 'ArrowUp' ? 3 : 1)) % 4
        handles[selected].focus({ preventScroll: true })
      } else rotate(selected ?? 0)
    },
    select(i) {
      selected = i
    },
    focus: () => (selected == null ? null : round === 2 ? r.project(tip) : keys()[selected]),
    hover: (p) => (lock ? 'default' : round === 2 ? 'grab' : at(p) >= 0 ? 'pointer' : 'default'),
    update(dt, elapsed) {
      age += elapsed
      let active = false
      const settle = (x, target) => {
        if (r.reduced || Math.abs(target - x) < 0.002) return target
        active = true
        return x + (target - x) * (1 - Math.exp(-dt * 11))
      }
      for (let i = 0; i < 5; i++) {
        const p = board.points[i]
        if (!p) {
          post(i, null)
          continue
        }
        const angle = spin[i]
        const now = (angles[i] = settle(angles[i], angle))
        const lift =
          !r.reduced && !lock && round !== 2 && !attempts && age < 1.35 && i === 1
            ? Math.sin((age * Math.PI) / 1.35) ** 2
            : 0
        if (lift || (!r.reduced && age < 1.35)) active = true
        post(i, p, now + lift * 0.67, lift * 0.08)
      }
      for (let i = 0; i < 6; i++) {
        if (!board.edges[i]) {
          band(i)
          continue
        }
        const [a, b] = board.edges[i]
        flip[i] = settle(flip[i], (1 - board.signs[i]) / 2)
        band(i, board.points[a], board.points[b], flip[i], 0, 0, 0.14 * Math.sin(Math.PI * flip[i]))
      }
      shadow.visible = round === 2
      shadow.position.set(tip.x + 0.14, 0.01, tip.z + 0.04)
      pin(0, tip, round === 2 ? 18 : 0, drag ? -0.31 : 0)
      return active
    },
  }
}
