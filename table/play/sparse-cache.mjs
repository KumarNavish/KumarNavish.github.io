import * as T from 'three'
import { room, vec, clamp, ease, painted } from './room.mjs'
import { metal, frost } from './finish.mjs'
import { weight, temperature, iceRound, lighter, panHeight } from './rules.mjs'

const turn = 2 * Math.PI
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
const pivot = vec(0, 3.905, 0)

// A scalloped linen cover over each sieve. Both covers have the same cut,
// regardless of the contents. Pull the gathered centre before the hem.
function cover(r) {
  const mesh = new T.PlaneGeometry(1, 1, 72, 20)
  const points = mesh.attributes.position
  const phase = turn * r.random()
  const m = new T.MeshStandardMaterial({
    emissive: 0x766748,
    vertexColors: true,
    roughness: 0.85,
    side: T.DoubleSide,
  })
  const shade = new T.BufferAttribute(new Float32Array(points.count * 3), 3)
  mesh.setAttribute('color', shade)
  const linen = new T.Mesh(mesh, m)
  r.scene.add(linen)
  const base = new T.Color(0xfffbeb),
    seam = new T.Color(0x8ea4bc)
  const hem = Array.from({ length: 73 }, (_, i) => {
    const a = (i * turn) / 72
    return [
      Math.sin(a),
      Math.cos(a),
      0.65 * Math.cos(13 * a + phase) + 0.35 * Math.sin(21 * a + phase),
      0.05 * Math.sin(5 * a + phase),
    ]
  })
  for (let j = 0; j <= 20; j++)
    for (let i = 0; i <= 72; i++) {
      const c = (j === 18 ? seam : base)
        .clone()
        .multiplyScalar((1.52 + 0.17 * hem[i][2]) * (1 - (0.12 * j) / 20))
      shade.setXYZ(73 * j + i, c.r, c.g, c.b)
    }
  let last = -1
  return (pan, lift) => {
    linen.visible = lift < 1
    linen.position.copy(pan)
    if (last === lift) return
    last = lift
    for (let j = 0; j <= 20; j++)
      for (let i = 0; i <= 72; i++) {
        const [x, z, w, skew] = hem[i],
          t = j / 20
        const angle = t * 1.64
        const radius =
          (0.002 + 1.38 * Math.sin(angle) ** 0.7 + 0.085 * w * t * t) * (1 - 0.7 * lift * (1 - t * 0.85))
        const y = 1.22 * Math.cos(angle) + skew * t + 0.12 * w * t ** 3 + lift * (1.06 - 0.42 * t)
        points.setXYZ(j * 73 + i, x * radius, y, z * radius)
      }
    points.needsUpdate = true
    mesh.computeVertexNormals()
    mesh.computeBoundingSphere()
    linen.scale.setScalar(1 - ease((lift - 0.72) / 0.28))
  }
}
function lamp(r) {
  const stand = r.batch(r.models.lamp, metal(r.map), 1)
  const glass = new T.Mesh(
    new T.LatheGeometry(
      [
        [0.2, 0.49],
        [0.28, 0.64],
        [0.31, 0.81],
        [0.255, 1.2],
        [0.244, 1.34],
      ].map(([a, b]) => new T.Vector2(a, b)),
      40,
    ),
    new T.MeshPhongMaterial({
      color: 0xffe09a,
      transparent: true,
      opacity: 0.28,
      shininess: 62,
      side: T.DoubleSide,
      depthWrite: false,
    }),
  )
  const wick = new T.Mesh(
    new T.LatheGeometry(
      [
        [0.001, 0.69],
        [0.07, 0.71],
        [0.119, 0.79],
        [0.106, 0.89],
        [0.036, 1.07],
        [0.001, 1.19],
      ].map(([a, b]) => new T.Vector2(a, b)),
      32,
    ),
    new T.MeshBasicMaterial({ color: 0xff7719 }),
  )
  const flame = new T.PointLight(0xffbc46, 1.5, 5)
  const pool = r.flat(
    4.5,
    3.2,
    new T.MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      map: painted(128, 128, (p) => {
        const g = p.createRadialGradient(64, 64, 0, 64, 64, 64)
        g.addColorStop(0, '#ffb52cc4')
        g.addColorStop(1, '#ffc14b00')
        p.fillStyle = g
        p.fillRect(0, 0, 128, 128)
      }),
    }),
  )
  const shadow = r.shadow(2.4, 1.74)
  r.scene.add(glass, wick, flame)
  return (position, h) => {
    stand(0, position)
    glass.position.copy(position)
    wick.position.copy(position)
    wick.scale.y = 1 + h * 0.1
    flame.position.copy(position).y = 0.8
    flame.intensity = 1.2 + h * 2
    pool.position.copy(position).y = 0.003
    shadow.position.copy(position).add(vec(0.16, 0.008, 0.08))
  }
}

// Fill the basket in layers. The same cube is scaled isotropically, so
// every piece's volume, including a partly melted one, is proportional to p^a.
function stack(pieces, random) {
  const n = pieces.length,
    yaw = random() * 0.8 - 0.4
  const rings = n === 30 ? [11, 5, 9, 4, 1] : n === 11 ? [1, 10] : n <= 5 ? [n] : [n - 1, 1]
  const slots = []
  let bottom = -0.16
  for (const [layer, k] of rings.entries()) {
    const radius =
      n === 30
        ? [0.82, 0.35, 0.65, 0.31, 0][layer]
        : n === 11
          ? [0, 0.79][layer]
          : k === 1
            ? 0
            : k === 2
              ? 0.509
              : k === 3
                ? 0.58
                : 0.69
    if (layer && ((n !== 11 && n !== 30) || (n === 30 && [2, 4].includes(layer))))
      bottom += n === 30 ? 0.336 : 0.46
    for (let j = 0; j < k; j++) {
      const a = yaw + (turn * (j + 0.16 * layer)) / k
      slots.push([
        Math.cos(a) * radius,
        Math.sin(a) * radius,
        bottom + 0.115 * radius * radius,
        a + random() * 0.26,
      ])
    }
  }
  return slots
}
export function play(stage, host) {
  return room(
    stage,
    host,
    { width: 9.02, center: 1.28, angle: 30, spacing: 0.224, props: 'thaw.glb' },
    game,
  )
}
function game(r) {
  const { models, random, reduced, project } = r
  const brass = metal(r.map)
  const base = r.batch(models.stand, brass, 1),
    beam = r.batch(models.beam, brass, 1),
    pan = r.batch(models.meshPan, brass, 2)
  const bowls = [vec(), vec()],
    towels = [cover(r), cover(r)]
  const cubes = r.batch(models.ice, frost(r.map), 60)
  const heatLamp = lamp(r)
  const pools = r.contacts(2, 0.38, '#78c5ed'),
    falls = r.contacts(2, 0.63)
  const droplets = r.batch(
    new T.SphereGeometry(1, 12, 8),
    new T.MeshPhongMaterial({ color: 0x80c6ed, shininess: 80, transparent: true, opacity: 0.75 }),
    18,
  )
  const lampPosition = vec()
  base(0, vec())
  r.shadow(3.9, 3.7).position.set(0.23, 0.01, 0.14)
  const buttons = [
    'Brass lamp. Move up for warmth, down to cool.',
    'Lift the left cloth',
    'Lift the right cloth',
    'Touch the pivot for a tie',
  ].map((label, i) => r.control(label, i))
  let loads,
    slots,
    round = 0,
    heat = 0,
    angle = 0,
    speed = 0,
    held = null,
    focus = null,
    shown = false,
    age = 0,
    choice = -1,
    ready = false,
    previous = 0,
    startHeat = 0
  const lift = [0, 0]
  const near = (p) => {
    if (!p || shown) return null
    if (dist(p, project(lampPosition.clone().add(vec(0, 0.67, 0)))) < 0.114) return 0
    if (round === 2 && dist(p, project(pivot)) < 0.092) return 3
    for (let i = 0; i < 2; i++)
      if (dist(p, project(bowls[i].clone().add(vec(0, 0.4, 0)))) < 0.174) return i + 1
    return null
  }
  function begin() {
    loads = iceRound(round, random)
    slots = loads.map((p) => stack(p, random))
    ready = shown = false
    choice = -1
    age = heat = previous = startHeat = 0
    angle = speed = 0
    lift.fill(0)
    buttons.forEach((b, i) => (b.disabled = i === 3 && round < 2))
    if (round === 0)
      r.say('Both weigh the same.', 'Move the lamp closer. Lift the cloth hiding the crumbs.')
    if (round === 1) r.say('A closer call.', 'Which side loses more? Try a little more warmth.')
    if (round === 2) r.say('What if they match?', 'Lift the lighter side, or touch the pivot for a tie.')
  }
  function answer(index) {
    if (shown) return
    held = null
    choice = index
    startHeat = heat
    shown = true
    age = 0
    r.refocus()
    buttons.forEach((b) => (b.disabled = true))
    const a = lighter(loads)
    const outcome =
      a === 2
        ? 'They match at every warmth.'
        : a === 0
          ? 'The left side loses more.'
          : 'The right side loses more.'
    const line = loads.map((p) => p.length + ' pieces').join(' against ') + '.'
    r.say(outcome, (a === index ? 'You saw it. ' : '') + line)
    r.hit('brass', 0.9, 0.52)
    r.hold(5.25, () => {
      if (round === 2)
        r.done('At one temperature nobody can tell them apart. That is the one everyone saves.')
      else {
        round++
        begin()
      }
    })
  }
  function change(h) {
    if (reduced) h = Math.round(h * 20) / 20
    heat = clamp(h)
    r.announce('Lamp warmth ' + Math.round(100 * heat) + ' percent')
  }
  function down(p) {
    const id = near(p)
    if (id != null) held = { id, p, initial: heat }
  }
  function move(p) {
    if (!held) return
    const { id, initial, p: start } = held
    if (!id) change(initial + (start.y - p.y) / 0.272)
    else if (id < 3) lift[id - 1] = clamp((start.y - p.y) * 5.7)
  }
  function up(p, cancel) {
    if (!held) return
    const { id, p: start } = held
    if (!cancel) move(p)
    held = null
    if (cancel) {
      lift.fill(0)
      return
    }
    if (id === 0 && dist(start, p) < 0.018) change(heat > 0.94 ? 0 : heat + 0.25)
    if (id > 0) answer(id - 1)
  }
  function key(k) {
    if (shown) return
    const enter = k === ' ' || k === 'Enter',
      id = held?.id ?? focus ?? 0
    if (enter) {
      if (held) {
        held = null
        if (id) answer(id - 1)
      } else held = { id, initial: heat }
    } else if (!id) change(heat + (['ArrowUp', 'ArrowRight'].includes(k) ? 0.1 : -0.1))
    else if (id < 3) {
      held = { id }
      lift[id - 1] = k === 'ArrowUp' ? 0.55 : 0
    }
  }
  function update(dt, elapsed) {
    age += elapsed
    let active = false
    if (shown) {
      // Carry the comparison to its limit, then restore the ice so every
      // hidden piece can be inspected, even in the finer load.
      heat = reduced
        ? 0
        : ease(age / 0.72) * (1 - ease((age - 1.54) / 0.97)) + (1 - ease(age / 0.72)) * startHeat
      for (let i = 0; i < 2; i++)
        lift[i] = reduced ? 1 : Math.max(lift[i], ease((age - (choice === i ? 0 : 0.19)) / 0.53))
      active = !reduced && age < 2.65
    }
    const T = temperature(heat)
    const [a, b] = loads.map((v) => weight(v, T))
    const target = 0.302 * Math.tanh((3.25 * (a - b)) / (a + b))
    if (reduced) angle = target
    else
      for (let i = 0; i < 8; i++) {
        speed += (((target - angle) * 143 - 14 * speed) * dt) / 8
        angle += (speed * dt) / 8
      }
    if (Math.abs(angle - target) + Math.abs(speed) > 0.0002) active = true
    beam(0, pivot, 1, angle)
    const hint = !held && !shown && !heat && !reduced && age < 1.92
    if (hint) active = true
    lampPosition.set(0, 0, 4.49 - 3.18 * heat - (hint ? 0.42 * Math.sin(Math.PI * ease(age / 1.92)) : 0))
    heatLamp(lampPosition, heat)
    let splash = false
    for (let i = 0; i < 2; i++) {
      const side = 2 * i - 1,
        p = bowls[i].set(side * 2.44 * Math.cos(angle), panHeight(angle, side), 0)
      pan(i, p)
      towels[i](p, lift[i])
      const mass = i ? b : a
      const pool = 2.85 * Math.sqrt(Math.max(0, 1 - mass))
      pools(i, p.x, 0, pool, pool * 0.82, 0.013)
      falls(i, p.x + 0.22, 0.1, 3.68, 3.55)
      for (let j = 0; j < 30; j++) {
        const load = loads[i][j]
        if (!load) {
          cubes(i * 30 + j, p, 0)
          continue
        }
        const [x, z, y, rot] = slots[i][j]
        const size = 1.055 * Math.cbrt(load ** (1 / T))
        const floor = y < 0 ? y : y * Math.cbrt(mass)
        cubes(
          i * 30 + j,
          p.clone().add(vec(x, floor + size * 0.5, z)),
          size,
          0.07 * Math.sin(rot),
          rot,
          0.048,
        )
      }
      for (let j = 0; j < 9; j++) {
        const stage = (1 - mass) * 9 - j
        const x = 0.81 * Math.cos(j * 2.4),
          z = 0.69 * Math.sin(j * 2.4),
          fall = clamp((stage - 0.32) / 0.68)
        const size = stage <= 0 || stage >= 1 ? 0 : 0.088 * Math.min(1, stage * 3, (1 - stage) * 7)
        droplets(
          i * 9 + j,
          vec(p.x + x, (p.y - 0.2) * (1 - fall * fall) + 0.05, z),
          vec(size, size * (1.36 + 0.37 * fall), size),
        )
      }
      if (Math.floor((1 - weight(loads[i], temperature(previous))) * 9) !== Math.floor((1 - mass) * 9))
        splash = true
    }
    if (splash && ready) r.hit('drop', 0.8 + heat * 0.4, 0.47)
    previous = heat
    ready = true
    return active
  }
  begin()
  return {
    update,
    down,
    move,
    up,
    key,
    select(i) {
      focus = i
      held = null
      if (!shown) lift.fill(0)
    },
    focus: () =>
      focus == null || shown
        ? null
        : project(
            focus === 0
              ? lampPosition.clone().add(vec(0, 0.8, 0))
              : focus === 3
                ? pivot
                : bowls[focus - 1].clone().add(vec(0, 0.5, 0)),
          ),
    hover: (p) => (near(p) != null ? 'grab' : 'default'),
  }
}
