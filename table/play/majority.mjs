import { glass, metal, lacquer, bowl } from './finish.mjs'
import * as T from 'three'
import { room, vec, painted, clamp, ease } from './room.mjs'
import { tilt, panHeight, deal, votes, left, size, partners, swap, jump } from './rules.mjs'

const names = ['Red', 'Blue', 'Amber']
const hues = [0xee3117, 0x0a57ef, 0xffae0a]
const stripZ = 19.6,
  pitch = 2.31
const hole = (k) => (k - 4.5) * pitch + (k < 5 ? -0.26 : 0.26)
const slots = [
  [],
  [[0, 0]],
  [
    [-0.57, 0.06],
    [0.57, 0.06],
  ],
  [
    [-0.57, 0.32],
    [0.57, 0.32],
    [0, -0.65],
  ],
]
const row = (i) =>
  i < 3
    ? [10.25 * (i - 1), -21, 1.25]
    : i < 7
      ? [8.13 * (i - 4.5), -4, 1.04]
      : [(i - 8) * 9.25, 10, 0.99]
const distance = (p, q) => Math.hypot(p.x - q.x, p.y - q.y)
const sign = (mask, c) => (left(mask, c) ? -1 : 1)
function paperStrip(r) {
  const width = 26.8,
    h = 5.8
  const map = painted(1340, 290, (p, w, H) => {
    p.fillStyle = '#fff9e9'
    p.fillRect(0, 0, w, H)
    p.fillStyle = '#856344'
    p.globalAlpha = 0.065
    for (let j = 0; j < 19000; j++) p.fillRect((j * 793.83) % w, (j * 105.5364) % H, 1, 1)
    p.globalAlpha = 1
    p.strokeStyle = '#b49a73'
    p.lineWidth = 2
    p.beginPath()
    p.moveTo(46, 51)
    p.lineTo(w - 46, 51)
    p.stroke()
    for (let j = 0; j < 10; j++) {
      const x = w / 2 + hole(j) * 50
      p.fillStyle = '#85684d'
      p.fillRect(x - 1, 34, 2, 36)
      const shade = p.createRadialGradient(x, 129, 0, x, 129, 27)
      shade.addColorStop(0, '#392319')
      shade.addColorStop(0.57, '#664635')
      shade.addColorStop(0.72, '#b7986b')
      shade.addColorStop(0.8, '#fff')
      shade.addColorStop(0.94, '#c4a981')
      shade.addColorStop(1, '#fff8e7')
      p.fillStyle = shade
      p.beginPath()
      p.arc(x, 129, 27, 0, 2 * Math.PI)
      p.fill()
      p.save()
      p.translate(x, 219)
      p.scale(1, 1.52)
      p.fillStyle = '#362a27'
      p.textAlign = 'center'
      p.textBaseline = 'middle'
      p.font = 'bold 54px Georgia,serif'
      p.fillText(String(j + 1), 0, 0)
      p.restore()
    }
  })
  r.flat(width, h, new T.MeshBasicMaterial({ map })).position.set(0, 0.075, stripZ)
  const backing = new T.Mesh(
    new T.BoxGeometry(width, 0.07, h),
    new T.MeshBasicMaterial({ color: 0xeadcc1 }),
  )
  backing.position.set(0, 0.035, stripZ)
  r.scene.add(backing)
  const shade = r.shadow(3.5, 3.5)
  const edge = r.contacts(12, 0.22)
  for (let i = 0; i < 12; i++) edge(i, -12 + i * 2.25, stripZ + 0.22, 5, 7.4)
  const pin = r.batch(r.models.pin, lacquer(r.map), 1)
  const bead = new T.Mesh(new T.SphereGeometry(0.65, 32, 16), metal(r.map))
  const gold = new Float32Array(bead.geometry.attributes.position.count * 3)
  for (let i = 0; i < gold.length; i += 3) gold.set([0.91, 0.43, 0.071], i)
  bead.geometry.setAttribute('color', new T.BufferAttribute(gold, 3))
  r.scene.add(bead)
  const dark = r.shadow(2.8, 2.4)
  return (p, x, tilt) => {
    bead.position.set(x, 0.74, stripZ - 1.88)
    dark.position.set(x + 0.15, 0.09, stripZ - 1.78)
    shade.position.set(p.x + 0.22, 0.092, p.z + 0.1)
    pin(0, p, 57, tilt)
  }
}

// Two folded tickets hang from the front rims. They move with the pans.
function tickets(r) {
  return ['RIGHT', 'WRONG'].map((word, j) => {
    const map = painted(512, 176, (p, w, h) => {
      const paper = p.createLinearGradient(0, 0, 0, h)
      paper.addColorStop(0, '#d8bf92')
      paper.addColorStop(0.13, '#fff5db')
      paper.addColorStop(1, '#f8e9cc')
      p.fillStyle = paper
      p.fillRect(0, 0, w, h)
      p.strokeStyle = '#bf965c'
      p.lineWidth = 5
      p.strokeRect(3, 3, w - 6, h - 6)
      p.font = 'bold 112px Georgia,serif'
      p.fillStyle = '#392115'
      p.textAlign = 'center'
      p.fillText(word, w / 2, 134, w - 40)
    })
    const tag = r.flat(4.53, 1.53, new T.MeshBasicMaterial({ map }))
    const staple = new T.Mesh(
      new T.TorusGeometry(0.135, 0.034, 8, 22),
      new T.MeshBasicMaterial({ color: 0xa36a29 }),
    )
    r.scene.add(staple)
    staple.rotation.y = 1.02
    tag.rotation.x = -0.64
    return (p, visible) => {
      tag.visible = staple.visible = visible
      staple.position.set(p.x, p.y - 0.017, p.z + 1.37)
      tag.rotation.x = -Math.max(0.64, 1.35 - 0.53 * p.y)
      tag.position.set(
        p.x + (j ? 0.2 : -0.2),
        p.y - 0.6 * Math.cos(tag.rotation.x),
        p.z + 1.42 - 0.76 * Math.sin(tag.rotation.x),
      )
    }
  })
}

export function play(stage, host) {
  return room(stage, host, { width: 35, angle: 31, center: 0.4, spacing: 0.88 }, game)
}
function game(r) {
  const { models, reduced, random, project, hit, say } = r
  const brass = metal(r.map)

  const beam = r.batch(models.beam, brass, 10)
  const casts = hues.map((_, c) => {
    const attr = new T.InstancedBufferAttribute(new Float32Array(20 * 3), 3)
    models.pan.setAttribute('ball' + c, attr)
    return attr
  })
  const pan = r.batch(models.pan, bowl(r.map), 20)
  const balls = hues.map((color) => r.batch(models.marble, glass(r.map, color), 10))
  const strip = paperStrip(r)
  const labels = tickets(r)
  const gleams = scalesOfLight()
  function scalesOfLight() {
    return Array.from({ length: 10 }, () => {
      const rim = new T.Mesh(
        new T.TorusGeometry(1.245, 0.075, 8, 48),
        new T.MeshBasicMaterial({ color: 0xfff8d8, transparent: true, depthWrite: false }),
      )
      rim.rotation.x = -Math.PI / 2
      r.scene.add(rim)
      return rim
    })
  }
  const panShadow = r.contacts(20, 0.59)
  const lights = ['#ff401e', '#2668f7', '#ffb100'].map((hue) => r.contacts(10, 0.36, hue))
  const scales = Array.from({ length: 10 }, (_, i) => {
    const [x, z, s] = row(i)
    r.stands.setMatrixAt(i, new T.Matrix4().makeScale(s, s, s).setPosition(x, 0, z))

    return { x, z, s, a: 0, v: 0, lit: 0, counted: false, ring: false, pans: [vec(), vec()] }
  })
  const holes = Array.from({ length: 10 }, (_, k) => project(vec(hole(k), 0.1, stripZ - 0.32)))
  const pinBase = vec(-13.54, 0.09, stripZ - 0.32)
  const pinTip = (i) => vec(hole(i), 0.09, stripZ - 0.32)
  const pinHead = () => project(pinPos.clone().add(vec(0.3, 2.85, 0.12)))
  const pinControl = r.control('Red pin. Pick up and choose a hole from one to ten.', 'pin')
  const marbles = Array.from({ length: 30 }, (_, k) => {
    const c = k % 3,
      i = Math.floor(k / 3)
    const b = r.control(names[c], k)
    b.disabled = true
    return { c, i, k, b, pos: vec(), from: vec(), flight: 1 }
  })
  let board = deal(random),
    phase = 'bet',
    time = 0,
    bead = -11.86,
    drag = null,
    selected = null,
    pending = null,
    clock = 0,
    displayed = 0
  let pinPos = pinBase.clone(),
    hintTime = 0
  let approaching = r.approach,
    lastChime = -1
  const reel = [
    [-1.41, 2.47],
    [-0.12, 3.04],
    [1.27, 2.55],
  ]
  function settle() {
    if (approaching) {
      approaching = false
      r.lens(1)
    }
  }
  const mode = () => phase === 'spoil' || phase === 'save'
  const label = () => {
    for (const { i, c, b } of marbles) {
      b.disabled = !mode()
      b.setAttribute(
        'aria-label',
        names[c] +
          ', balance ' +
          (i + 1) +
          (left(board[i], c) ? ', right answer, left pan' : ', wrong answer, right pan') +
          (pending?.choices.includes(i) && pending.c === c ? ', available to swap' : ''),
      )
    }
  }
  function phaseTo(name) {
    r.refocus()
    phase = name
    time = 0
    drag = pending = null
    selected = null
    pinControl.disabled = phase !== 'bet'
    label()
    if (name === 'bet')
      say('Three models. Each is right six times in ten.', 'How often will their vote be right?')
    if (name === 'result') say(votes(board) + ' of 10.', 'Each model was right six times.')
    if (name === 'spoil')
      say('Now you decide where they are wrong.', 'Make the vote fail as often as you can.')
    if (name === 'low') say('4 of 10.', '')
    if (name === 'save') say('Same marbles. Save the vote.', 'Up to 9.')
    if (name === 'high') say('9 of 10.', '')
    if (name === 'result')
      r.hold(3.6, () => {
        reorder(deal(random, 6 + Math.floor(random() * 4)))
        phaseTo('spoil')
      })
    if (name === 'low') r.hold(3.6, () => phaseTo('save'))
    if (name === 'high') r.hold(3.6, () => phaseTo('end'))
    if (name === 'end') r.done('You never made a single model better.')
  }
  function count(value) {
    if (displayed !== value) {
      displayed = value
      hit('bead', 0.79 + value * 0.055)
      r.announce(value + ' of 10')
    }
  }
  function hop(m) {
    m.from.copy(m.pos)
    m.flight = reduced ? 1 : 0
  }
  function reorder(b) {
    for (const m of marbles) if (left(board[m.i], m.c) !== left(b[m.i], m.c)) hop(m)
    board = b
    count(votes(board))
  }
  function complete(j) {
    const { i, c } = pending
    hop(marbles[j * 3 + c])
    for (const k of [i, j]) {
      scales[k].ring = size(board[k]) === 1 && !left(board[k], c)
    }
    board = swap(board, i, j, c)
    pending = null
    hit('brass', 1 + c * 0.16)
    if (votes(board) === (phase === 'spoil' ? 4 : 9)) phaseTo('settling')
    else label()
  }
  function auto() {
    if (pending) complete(jump(board, pending.i, pending.c, phase === 'spoil' ? 4 : 9, random))
  }
  function available(m) {
    return pending && pending.c === m.c && pending.choices.includes(m.i)
  }
  function transfer(m, keyboard = false) {
    if (!mode()) return
    if (available(m)) {
      complete(m.i)
      return
    }
    if (pending) {
      if (pending.i === m.i && pending.c === m.c) {
        hop(m)
        pending = null
        label()
        return
      }
      auto()
      if (!mode()) return
    }
    hop(m)
    pending = { i: m.i, c: m.c, choices: partners(board, m.i, m.c), delay: keyboard ? 4 : 1.6 }
    label()
    hit('brass', 1.1 + m.c * 0.15, 0.5)
    r.announce(
      'One more ' + names[m.c].toLowerCase() + ' marble. Choose a moving partner or let it jump.',
    )
  }
  function preview(i) {
    return board[i] ^ (pending?.i === i ? 1 << pending.c : 0)
  }
  function betAt(k) {
    r.announce('Your pin is at ' + (k + 1))
    pinPos = pinTip(k)
    hit('pin')
    phaseTo('rain')
  }
  function nearest(p) {
    let best = null,
      d = Math.max(18 / r.side(), 0.042)
    for (const m of marbles) {
      const delta = distance(project(m.pos), p) * (available(m) ? 0.83 : 1)
      if (delta < d) {
        d = delta
        best = m
      }
    }
    return best
  }
  function index(p) {
    let k = 0
    for (let i = 1; i < 10; i++) if (distance(holes[i], p) < distance(holes[k], p)) k = i
    return k
  }
  function down(p) {
    settle()
    if (phase === 'bet') {
      const k = index(p)
      if (distance(pinHead(), p) < 0.095 || Math.abs(holes[k].y - p.y) < 0.095) {
        drag = { p, start: p, k }
        hit('pin', 1.5, 0.3)
      }
    } else if (mode()) {
      const m = nearest(p)
      if (m) drag = { m, p, start: p }
      else {
        const q = scales.find((s) => s.pans.some((v) => distance(project(v), p) < 0.046))
        if (q && !reduced) q.v += p.x < project(vec(q.x, 1, q.z)).x ? 3 : -3
      }
    }
  }
  function move(p) {
    if (!drag) return
    drag.p = p
    if (!drag.m) drag.k = index(p)
  }
  function up(p, cancel) {
    if (!drag) return
    const { m, start } = drag
    drag = null
    if (!m) {
      const k = index(p)
      if (!cancel && Math.abs(p.y - holes[k].y) < 0.099 && p.x > 0.055 && p.x < 0.945) betAt(k)
      else pinPos.copy(pinBase)
    } else {
      const s = scales[m.i],
        side = sign(preview(m.i), m.c)
      const cross = s.pans[side < 0 ? 1 : 0]
      if (
        !cancel &&
        (distance(p, start) < 0.019 ||
          distance(p, project(cross)) < 0.079 ||
          (p.x - start.x) * side < -0.038)
      )
        transfer(m)
      else hop(m)
    }
  }
  function key(k) {
    settle()
    const enter = k === 'Enter' || k === ' '
    const delta = k === 'ArrowLeft' || k === 'ArrowDown' ? -1 : 1
    if (phase === 'bet') {
      selected = 'pin'
      if (enter && drag) betAt(drag.k)
      else {
        const h = clamp((drag?.k ?? 0) + (enter ? 0 : delta), 0, 9)
        drag = { k: h, p: holes[h], keyboard: true }
        r.announce('Hole ' + (h + 1))
      }
    } else if (mode()) {
      if (selected === null) selected = 0
      const m = marbles[selected]
      if (enter) {
        if (drag) {
          const across = drag.across
          drag = null
          if (across) transfer(m, true)
          else hop(m)
        } else drag = { m, p: project(m.pos), keyboard: true, across: true }
      } else if (drag) {
        drag.across = delta > 0 === sign(preview(m.i), m.c) < 0
        r.announce(drag.across ? 'Opposite pan' : 'Original pan')
      } else {
        const n = (selected + 30 + (k === 'ArrowUp' || k === 'ArrowDown' ? -delta * 3 : delta)) % 30
        marbles[n].b.focus({ preventScroll: true })
      }
    }
  }
  function update(dt, elapsed) {
    time += elapsed
    clock += elapsed
    let awake = false
    if (approaching) {
      const back = ease((time - 0.28) / 1.1)
      if (back >= 1) settle()
      else {
        r.lens(back)
        awake = true
      }
    }
    if (pending && !drag && (pending.delay -= elapsed) <= 0) auto()
    // Don't leave a result while a moving piece is still in the air.
    const resting = marbles.every((m) => m.flight === 1) && scales.every((s) => Math.abs(s.v) < 0.05)
    if (phase === 'rain') {
      if (reduced) {
        count(votes(board))
        phaseTo('result')
      } else if (scales.every((s) => s.counted) && clock - lastChime > 0.32) phaseTo('result')
    }
    if (phase !== 'rain' && phase !== 'bet' && !pending && resting) {
      if (displayed !== votes(board)) count(votes(board))
      if (
        phase === 'settling' &&
        scales.every((s, i) => reduced || Math.abs(s.a - tilt(board[i])) < 0.015)
      )
        phaseTo(displayed === 4 ? 'low' : 'high')
    }
    if (phase === 'bet') {
      if (drag) {
        pinPos = drag.keyboard ? pinTip(drag.k) : r.planeAt(drag.p, 0.09)
        pinPos.y += 1.1
      } else {
        pinPos.copy(pinBase)
        if (!approaching && !reduced && hintTime < 1.45) {
          hintTime += dt
          pinPos.y += 1.12 * Math.sin(Math.PI * ease(hintTime / 1.45))
          awake = true
        }
      }
    }
    const bx = displayed ? hole(displayed - 1) : -11.86
    bead = reduced ? bx : bead + (bx - bead) * (1 - Math.exp(-dt * 24))
    if (Math.abs(bead - bx) > 0.007) awake = true
    strip(pinPos, bead, phase === 'bet' && !drag ? -0.19 : 0)
    for (let i = 0; i < 10; i++) {
      const s = scales[i],
        { x, z, s: k } = s,
        mask = preview(i)
      const landed = phase !== 'bet' && (phase !== 'rain' || time > 0.57 + i * 0.156)
      const target = landed ? tilt(mask) : 0
      if (reduced) {
        s.a = target
        s.v = 0
      } else
        for (let n = 0; n < Math.ceil(dt * 100); n++) {
          const step = dt / Math.ceil(dt * 100)
          s.v += ((target - s.a) * 330 - 13 * s.v) * step
          s.a = clamp(s.a + s.v * step, -0.372, 0.372)
        }
      if (Math.abs(target - s.a) + Math.abs(s.v) > 0.001) awake = true
      const still = landed && Math.abs(s.a - target) < 0.03 && Math.abs(s.v) < 0.42
      if (still && phase === 'rain' && !s.counted && clock - lastChime > 0.12) {
        s.counted = true
        if (target > 0) {
          lastChime = clock
          count(displayed + 1)
          s.lit = 0.38
        }
      }
      if (still && s.ring && !pending) {
        s.ring = false
        if (target > 0) {
          s.lit = 0.38
          hit('bead', 1.21, 0.64)
        }
      }
      beam(i, vec(x, 3.905 * k, z), k, s.a)
      for (let j = 0; j < 2; j++) {
        const dir = 2 * j - 1,
          p = s.pans[j]
        p.set(x + dir * 2.44 * k * Math.cos(s.a), panHeight(s.a, dir, k), z)
        pan(2 * i + j, p, k)
        if (i === 8) labels[j](p, !approaching)
        if (!j) {
          const rim = gleams[i]
          rim.visible = s.lit > 0 && !reduced
          if (rim.visible) {
            rim.position.copy(p)
            rim.scale.setScalar(k)
            rim.material.opacity = ease(s.lit / 0.38)
            s.lit = Math.max(0, s.lit - dt)
            awake = true
          }
        }
        const blur = k * (0.84 + p.y * 0.12)
        panShadow(2 * i + j, p.x + 0.41, z + 0.21, 4.85 * blur, 4.25 * blur)
      }
      for (let c = 0; c < 3; c++) {
        const m = marbles[3 * i + c]
        const dir = sign(mask, c),
          p = s.pans[dir < 0 ? 0 : 1]
        const pack = dir < 0 ? mask : 7 ^ mask,
          n = size(pack)
        const [dx, dz] = slots[n][size(pack & ((1 << c) - 1))]
        const dest = p.clone().add(vec(dx * k, (n === 1 ? 0.18 : 0.245) * k, dz * k))
        if (n === 3 && c === 2) dest.y += 0.19 * k
        let scale = 1.14 * k
        if (phase === 'bet') {
          scale = 0
          if (approaching && i === 8) {
            const rise = ease((time - 0.33 - c * 0.06) / 0.72)
            scale = k
            dest.set(reel[c][0] * k, 0.505 * k + 23 * rise, z + reel[c][1] * k)
          }
        } else {
          if (phase === 'rain') {
            const t = time - i * 0.156 - c * 0.056
            if (t < 0) scale = 0
            dest.y +=
              t < 0.49
                ? 32 * (1 - clamp(t / 0.49) ** 2)
                : 1.27 * Math.abs(Math.sin(21 * (t - 0.49))) * Math.exp(-9 * (t - 0.49))
            if (t >= 0.49 && !m.landed) {
              m.landed = true
              hit('brass', 0.85 + 0.2 * c, 0.53)
            }
          }
          if (available(m)) dest.y += reduced ? 0.86 : 0.32 + 0.47 * Math.abs(Math.sin(13 * clock))
          if (m.flight < 1) {
            m.flight = clamp(m.flight + elapsed / 0.38)
            dest.lerp(m.from, 1 - ease(m.flight))
            dest.y += 3.87 * Math.sin(Math.PI * m.flight)
            awake = true
          }
          if (drag?.m === m) {
            if (drag.keyboard) dest.copy(s.pans[dir > 0 !== drag.across ? 1 : 0]).add(vec(0, 2.2, 0))
            else dest.copy(r.planeAt(drag.p, 2.6))
            scale *= 1.46
          } else if (available(m)) scale *= 1.14
        }
        lights[c](i, dest.x + 0.39, dest.z + 0.38, dest.y < 4 ? 2.93 * scale : 0, 2.5 * scale, 0.018)
        for (let j = 0; j < 2; j++) {
          const base = s.pans[j]
          casts[c].setXYZ(
            2 * i + j,
            (dest.x - base.x) / k,
            scale ? (dest.y - base.y) / k : 100,
            (dest.z - base.z) / k,
          )
        }
        m.pos.copy(dest)
        balls[c](i, dest, scale)
      }
    }
    for (const attr of casts) attr.needsUpdate = true
    return awake || (!!pending && (!reduced || !drag)) || ['rain', 'settling'].includes(phase)
  }
  phaseTo('bet')
  return {
    down,
    move,
    up,
    key,
    update,
    select(k) {
      if (drag?.keyboard) {
        if (drag.m) hop(drag.m)
        drag = null
      }
      selected = k
    },
    focus: () =>
      selected === 'pin'
        ? pinHead()
        : selected != null && mode()
          ? project(marbles[selected].pos)
          : null,
    hover: (p) => ((phase === 'bet' && p.y > 0.72) || (mode() && nearest(p)) ? 'grab' : 'default'),
  }
}
