import * as T from 'three'
import { room, vec, clamp, ease, painted } from './room.mjs'
import { pressed, folded } from './finish.mjs'
import { boatRound } from './rules.mjs'

const colors = [0xe43417, 0x174bb7, 0xf8a314, 0xfffdf4]
const level = 0.68
const pt = ([x, z], y = level) => vec(x, y, z)
const dist = (p, q) => Math.hypot(p.x - q.x, p.y - q.y)
const carry = vec(0, 0.15, 5.14)
function tray(r) {
  const rim = new T.Mesh(r.models.tray, pressed(r.map))
  rim.scale.set(1.29, 1, 1.53)
  r.scene.add(rim)
  const floor = r.flat(
    11.55,
    10,
    new T.MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      map: painted(1024, 880, (p) => {
        p.shadowColor = '#436a9d85'
        p.shadowOffsetX = 16
        p.shadowOffsetY = 10
        p.shadowBlur = 27
        p.fillStyle = '#c1ebe8'
        p.beginPath()
        p.roundRect(106, 114, 810, 640, 83)
        p.fill()
        p.shadowColor = 'transparent'
        p.globalCompositeOperation = 'destination-out'
        p.fillStyle = 'rgba(0,0,0,.72)'
        p.fill()
        p.globalCompositeOperation = 'source-over'
        p.strokeStyle = '#398a9b82'
        p.lineWidth = 6
        p.stroke()
        p.clip()
        const g = p.createLinearGradient(155, 195, 710, 490)
        g.addColorStop(0, '#ffffff10')
        g.addColorStop(0.28, '#ffffffec')
        g.addColorStop(0.34, '#ffffff95')
        g.addColorStop(0.52, '#ffffffcc')
        g.addColorStop(0.55, '#ffffff09')
        p.fillStyle = g
        p.fillRect(0, 0, 1024, 880)
      }),
    }),
  )
  floor.position.y = 0.005
}
function cord(r, color) {
  const geo = new T.PlaneGeometry(1, 1, 36, 1)
  const mesh = new T.Mesh(geo, new T.MeshBasicMaterial({ color, side: T.DoubleSide }))
  mesh.frustumCulled = false
  r.scene.add(mesh)
  const vertices = geo.attributes.position
  return (start, end, slack, wide) => {
    if (!start) {
      mesh.visible = false
      return
    }
    mesh.visible = true
    const x = end.x - start.x,
      z = end.z - start.z,
      m = Math.hypot(x, z) || 1
    for (let i = 0; i <= 36; i++) {
      const u = i / 36,
        bend = Math.sin(u * Math.PI) * slack
      const cx = start.x + x * u - (z / m) * bend,
        cz = start.z + z * u + (x / m) * bend
      const y = level + 0.013 + 0.007 * Math.sin(9 * u)
      for (let j = 0; j < 2; j++) {
        const w = (j - 0.5) * wide
        vertices.setXYZ(i + j * 37, cx + (w * z) / m, y, cz - (w * x) / m)
      }
    }
    vertices.needsUpdate = true
  }
}
export function play(stage, host) {
  return room(
    stage,
    host,
    { width: 11.55, center: 0.53, angle: 43, spacing: 0.281, props: 'water.glb' },
    game,
  )
}
function game(r) {
  const { random, project, reduced } = r
  tray(r)
  const material = colors.map((color) => folded(r.map, color))
  const boats = Array.from({ length: 11 }, () => {
    const boat = new T.Mesh(r.models.hull, material[0])
    r.scene.add(boat)
    return boat
  })
  const shadows = r.contacts(11, 0.49)
  const reflections = boats.map((_, i) =>
    r.flat(
      1,
      1,
      new T.MeshBasicMaterial({
        transparent: true,
        depthWrite: false,
        map: painted(128, 128, (p) => {
          const g = p.createRadialGradient(64, 64, 0, 64, 64, 63)
          g.addColorStop(0, '#134658d9')
          g.addColorStop(0.46, '#347f9977')
          g.addColorStop(1, '#50c8cb00')
          p.fillStyle = g
          p.fillRect(0, 0, 128, 128)
        }),
      }),
    ),
  )
  const outline = new T.LineSegments(
    new T.EdgesGeometry(r.models.hull, 26),
    new T.LineBasicMaterial({ color: 0x476c89, transparent: true, opacity: 0.69 }),
  )
  r.scene.add(outline)
  const anchors = r.batch(
    new T.SphereGeometry(0.063, 12, 8),
    new T.MeshPhongMaterial({ color: 0xab641e, shininess: 42 }),
    9,
  )
  const ripples = Array.from({ length: 9 }, () => {
    const m = new T.Mesh(
      new T.TorusGeometry(1, 0.016, 6, 64),
      new T.MeshBasicMaterial({ transparent: true, depthWrite: false, color: 0x66bbb8 }),
    )
    m.rotation.x = -Math.PI / 2
    r.scene.add(m)
    return m
  })
  const threads = Array.from({ length: 9 }, (_, i) =>
    cord(r, i === 0 ? 0xdf3619 : i === 1 ? 0x2248ac : 0x9c7944),
  )
  const loop = new T.Mesh(
    new T.TorusGeometry(0.32, 0.034, 8, 54),
    new T.MeshPhongMaterial({ color: 0xe73820 }),
  )
  r.scene.add(loop)
  const control = r.control('Lift the red boat with the loop', 'red')
  let round = 0,
    fleet,
    goal,
    home,
    truth,
    phase,
    age,
    held,
    focused = false,
    bump = null
  const guess = vec()
  const start = () => {
    const { boats, white } = boatRound(round, random)
    fleet = boats
    home = pt(fleet[0].start)
    truth = pt(fleet[0].end)
    goal = pt(white)
    guess.copy(home)
    held = null
    bump = null
    phase = 'remember'
    age = 0
    control.disabled = false
    control.setAttribute('aria-label', 'Lift the red boat with the loop')
    r.say(
      round === 0 ? 'Remember the red boat.' : round === 1 ? 'A different breeze.' : 'One red witness.',
      'Lift the boat with the loop.',
    )
  }
  const place = () => {
    phase = 'place'
    age = 0
    guess.copy(carry)
    control.setAttribute('aria-label', 'Return the red boat. Pick it up and use the arrows to place it.')
    r.say(round === 2 ? 'How far do you trust it?' : 'Where is it now?', 'Put it where it would be now.')
  }
  function lift() {
    if (phase !== 'remember') return
    r.hit('water', 1.43)
    held = null
    phase = 'breeze'
    age = 0
    if (reduced) place()
  }
  function answer() {
    phase = 'show'
    age = 0
    held = null
    r.refocus()
    control.disabled = true
    r.hit('drop', 0.91)
    r.say(
      'The thread leads to the red boat.',
      round === 2
        ? 'White went a third of the way.'
        : 'White followed the other reds. Your spot is circled.',
    )
    r.announce(
      'Your position is circled. The red thread marks the true drift. The white boat shows the estimate.',
    )
    r.hold(6, () => {
      if (round === 2) {
        phase = 'end'
        r.done('Do not ask its neighbours. Ask its own kind.')
      } else {
        round++
        start()
      }
    })
  }
  function limit() {
    guess.x = clamp(guess.x, -4.02, 4.02)
    guess.z = clamp(guess.z, -3.02, 3.02)
    guess.y = level
  }
  const inWater = (p) => Math.abs(p.x) < 4.67 && Math.abs(p.z) < 3.6
  const nearest = (p) => fleet.findIndex((b, i) => dist(p, project(boats[i].position)) < 0.069)
  function down(p) {
    if (phase === 'remember') {
      if (dist(p, project(home)) < 0.11) held = { p }
      else {
        const i = nearest(p)
        if (i >= 0) {
          bump = { i, t: 0 }
          r.hit('water', 1 + i * 0.1, 0.3)
        }
      }
    } else if (phase === 'place') {
      held = { p }
      move(p)
    }
  }
  function move(p) {
    if (!held) return
    if (phase === 'remember') {
      if (dist(p, held.p) > 0.047) lift()
    } else if (phase === 'place') {
      guess.copy(r.planeAt(p, level))
      if (inWater(guess)) limit()
      else guess.copy(carry)
    }
  }
  function up(p, cancel) {
    if (!held) return
    if (cancel) {
      held = null
      guess.copy(phase === 'remember' ? home : carry)
      return
    }
    if (phase === 'remember') lift()
    else if (phase === 'place') {
      move(p)
      held = null
      if (inWater(guess)) answer()
    }
  }
  function key(k) {
    const enter = k === 'Enter' || k === ' '
    if (phase === 'remember') {
      lift()
      return
    }
    if (phase !== 'place') return
    if (held && enter) {
      answer()
      return
    }
    if (!held) guess.copy(home)
    held = { keyboard: true }
    guess.x += 0.16 * ((k === 'ArrowRight') - (k === 'ArrowLeft'))
    guess.z += 0.16 * ((k === 'ArrowDown') - (k === 'ArrowUp'))
    limit()
    r.announce('Across ' + Math.round(guess.x * 10) + ', down ' + Math.round(guess.z * 10))
  }
  function draw(i, p, c, yaw, scale, rock = 0) {
    const boat = boats[i]
    boat.visible = !!scale
    boat.position.copy(p)
    boat.position.y -= 0.134 * scale
    boat.material = material[c]
    boat.scale.setScalar(scale)
    boat.rotation.set(0.08 * rock, yaw, 0.11 * rock, 'YXZ')
    const lift = Math.max(0, p.y - level)
    shadows(i, p.x + 0.105 + lift * 0.29, p.z + 0.08, 3.25 * scale, 1.9 * scale, 0.035)
    const mirrored = reflections[i]
    mirrored.visible = scale > 0 && p.y >= level - 0.08 && lift < 0.22
    mirrored.position.set(p.x + 0.02, level - 0.065, p.z + 0.085)
    mirrored.rotation.order = 'YXZ'
    mirrored.rotation.y = yaw
    mirrored.scale.set(2.26 * scale, 1.13 * scale, 1)
    mirrored.material.opacity = clamp(1 - lift * 5)
    if (i === 10) {
      outline.visible = !!scale
      outline.position.copy(boat.position)
      outline.rotation.copy(boat.rotation)
      outline.scale.copy(boat.scale)
    }
  }
  function update(dt, elapsed) {
    age += elapsed
    let moving = false
    if (phase === 'breeze' && age >= 2.7) place()
    const show = phase === 'show' || phase === 'end'
    const drift = phase === 'remember' ? 0 : phase === 'breeze' ? ease((age - 0.56) / 1.86) : 1
    if (phase === 'breeze') moving = true
    const arrival = show ? (reduced || phase === 'end' ? 1 : ease(age / 1.15)) : 0
    const rule = show ? (reduced || phase === 'end' ? 1 : ease((age - 1.17) / 1.17)) : 0
    if (show && rule < 1) moving = true
    if (bump) {
      bump.t += dt
      if (reduced || bump.t > 0.86) bump = null
      else moving = true
    }
    fleet.forEach(({ c, start, end, d, yaw }, i) => {
      const origin = pt(start)
      anchors(i, origin)
      const t = i ? drift : arrival
      const rock =
        Math.sin(t * Math.PI) * Math.sin(22 * t + i) +
        (bump?.i === i ? Math.sin(bump.t * 15) * (1 - bump.t / 0.86) : 0)
      const p = origin.clone().lerp(pt(end), t)
      p.y += 0.055 * rock
      let direction = Math.atan2(-d[1], d[0])
      if (Math.abs(direction - yaw) > Math.PI / 2) direction -= Math.sign(direction - yaw) * Math.PI
      if (i) draw(i, p, c, yaw * (1 - t) + direction * t, 0.659, rock)
      else draw(9, p, 0, direction, show ? 0.625 : 0, rock)
      const wake = ripples[i]
      wake.visible = Math.abs(rock) > 0.01
      wake.position.set(p.x, level, p.z)
      wake.scale.set(0.76 + 0.24 * t, 0.51 + 0.15 * t, 1)
      wake.material.opacity = Math.abs(rock) * 0.31
      let endPoint = p
      if (!i && !show) endPoint = origin.clone().add(vec(-0.63, 0, 0.48))
      threads[i](
        t > 0 || (!i && phase !== 'remember') ? origin : null,
        endPoint,
        !i && !show ? 0.29 : 0.094 * (1 - t) + 0.018,
        i ? 0.048 : 0.078,
      )
    })
    draw(10, home.clone().lerp(goal, rule), 3, fleet[0].yaw, rule * 0.605)
    let p = guess.clone()
    let bob = 0
    if (phase === 'remember' && !reduced && age < 2) {
      bob = Math.sin(Math.PI * ease(age / 2)) * 0.31
      moving = true
    }
    if (phase === 'breeze') {
      const u = ease(age / 1.08)
      p.copy(home).lerp(carry, u)
      p.y += 2.44 * Math.sin(Math.PI * u)
    } else if (held) p.y += 0.5
    p.y += bob
    const yaw = fleet[0].yaw
    draw(0, p, 0, yaw, show ? 0 : 0.804)
    loop.position.copy(p)
    loop.rotation.set(show ? Math.PI / 2 : 0, 0, 0)
    loop.position.y = show ? level + 0.03 : p.y + 0.677
    loop.scale.setScalar(show ? 1.36 : 1)
    return moving
  }
  start()
  return {
    down,
    move,
    up,
    key,
    update,
    select: (k) => {
      focused = k != null
    },
    focus: () => (focused && !control.disabled ? project(guess) : null),
    hover: (p) => (phase === 'place' || (phase === 'remember' && nearest(p) >= 0) ? 'grab' : 'default'),
  }
}
