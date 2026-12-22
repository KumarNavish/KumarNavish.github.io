import { bowl, lacquer } from './finish.mjs'
import * as T from 'three'
import { room, vec, painted, clamp, ease } from './room.mjs'
import { fabric, nx, nz, count, unit } from './cloth.mjs'

function print(data) {
  const tone = new Uint8Array(data)
  return painted(1120, 1280, (ctx, w, h) => {
    const original = document.createElement('canvas')
    original.width = 140
    original.height = 160
    const ink = original.getContext('2d'),
      pixels = ink.createImageData(140, 160)
    tone.forEach((t, i) => pixels.data.set([t, t, t, 255], 4 * i))
    ink.putImageData(pixels, 0, 0)
    ctx.imageSmoothingQuality = 'high'
    ctx.drawImage(original, 0, 0, w, h)
    const image = ctx.getImageData(0, 0, w, h),
      rgba = image.data
    for (let y = 0, k = 0; y < h; y++)
      for (let x = 0; x < w; x++, k += 4) {
        const v = rgba[k] / 255
        const dot = 0.5 + 0.25 * (Math.cos((x + y) * 1.02) + Math.cos((x - y) * 1.02))
        const cover = 0.79 * v + 0.21 * clamp((v - dot) * 4 + 0.5)
        const fibre = 1.7 * Math.cos(3.14 * y) + 1.5 * Math.sin(x * 2.8)
        rgba[k] = 19 + 236 * cover + fibre
        rgba[k + 1] = 27 + 218 * cover + fibre
        rgba[k + 2] = 63 + 155 * cover + fibre
      }
    ctx.putImageData(image, 0, 0)
  })
}
export function play(stage, host) {
  return room(stage, host, { width: 1.51, angle: 52, spacing: 0.075, face: true }, game)
}
function game(r) {
  const { scene, reduced, random, hit } = r
  const cloth = fabric(random)
  const geometry = new T.PlaneGeometry(1.05, 1.2, nx - 1, nz - 1)
  geometry.setAttribute('position', new T.BufferAttribute(cloth.p, 3).setUsage(T.DynamicDrawUsage))
  const tint = new T.BufferAttribute(new Float32Array(count * 3).fill(1), 3)
  geometry.setAttribute('color', tint)
  const silk = new T.Mesh(
    geometry,
    new T.MeshPhysicalMaterial({
      map: print(r.portrait),
      side: T.DoubleSide,
      vertexColors: true,
      roughness: 0.55,
      sheen: 0.42,
      sheenColor: 0xffedcc,
      sheenRoughness: 0.58,
      specularIntensity: 0.24,
    }),
  )
  silk.frustumCulled = false
  scene.add(silk)
  const shadow = r.flat(
    1.23,
    1.39,
    new T.MeshBasicMaterial({
      map: painted(512, 512, (p) => {
        p.filter = 'blur(13px)'
        p.fillStyle = 'rgba(38,44,77,.45)'
        p.fillRect(37, 35, 438, 442)
      }),
      transparent: true,
      depthWrite: false,
    }),
  )
  shadow.position.set(0.014, 0.001, 0.009)
  const dish = vec(0.36, 0, 0.727)
  const tray = r.batch(r.models.dish, bowl(r.map, true), 1)
  const under = r.shadow(0.59, 0.3)
  const needle = r.batch(r.models.pin, lacquer(r.map), 12)
  const pins = Array.from({ length: 12 }, (_, i) => {
    const shelf = dish.clone().add(vec(((i % 6) - 2.5) * 0.051, 0.015, i < 6 ? -0.026 : 0.026))
    const b = r.control('Pin ' + (i + 1) + ' in the dish', i)
    return {
      shelf,
      pos: shelf.clone(),
      old: shelf.clone(),
      age: 1,
      site: -1,
      b,
      shadow: r.shadow(0.075, 0.053),
    }
  })
  // Project each moving head along the window light onto the actual folds.
  // The dish keeps its own little contact shadows on the brass.
  silk.material.onBeforeCompile = (shader) => {
    shader.uniforms.heads = { value: pins.map((pin) => pin.pos) }
    shader.vertexShader =
      'uniform vec3 heads[12];\n' +
      shader.vertexShader.replace(
        '#include <color_vertex>',
        `
      #include <color_vertex>
      for(int j=0;j<12;j++){
        float gap=heads[j].y+.063-position.y;
        vec2 d=position.xz-heads[j].xz-gap*vec2(.47,.29);
        float radius=.018+max(gap,0.)*.091;
        float penumbra=exp(-dot(d,d)/(radius*radius))*smoothstep(.0,.034,gap);
        vColor.rgb*=1.-vec3(.51,.49,.43)*penumbra/(1.+2.*abs(gap));
      }
    `,
      )
  }
  const point = (i) => vec().fromArray(cloth.rest, 3 * i)
  const head = (i) => r.project(pins[i].pos.clone().add(vec(0.008, 0.068, 0.003)))
  const ids = () => pins.map((p) => p.site)
  let approaching = r.approach
  let phase = 'place',
    age = 0,
    order = [],
    sim = 0,
    drag = null,
    selected = null,
    focusPoint = null,
    idle = 0,
    nextHop = 0,
    steps = 0,
    dirty = true,
    quiet = 0
  const active = () => phase === 'hand' || phase === 'place'
  const next = () => (phase === 'place' ? pins.findIndex((p) => p.site === -1) : order[0])
  function change(to) {
    r.refocus()
    phase = to
    age = 0
    sim = 0
    steps = 0
    drag = focusPoint = null
    if (to === 'place') r.say('The network will learn something new.', 'Twelve pins. Save what you can.')
    if (to === 'hand')
      r.say(
        'Now you may move them.',
        reduced ? 'Press the silk to step through twenty seconds.' : 'Keep the face for twenty seconds.',
      )
    if (to === 'chance') r.say('Let chance do it.', 'One flick.')
    if (to === 'done') r.done('What you stop touching is what you lose.')
    if (to === 'chance' || to === 'hand') {
      for (const p of pins) p.b.disabled = true
      pins[order[0]].b.disabled = false
      pins[order[0]].b.setAttribute(
        'aria-label',
        to === 'chance' ? 'Flick the pins' : 'Press the silk with the oldest pin',
      )
    }
    if (to === 'done') for (const p of pins) p.b.disabled = true
  }
  function landing(p) {
    // Hit the actual deformed surface first. A fold can stand between the
    // viewer and the patch that would have been picked on the paper.
    const h = r.point(p).intersectObject(silk, false)[0]
    const v = r.planeAt(p, 0.006)
    if (!h && (Math.abs(v.x) > 0.589 || Math.abs(v.z) > 0.65)) return -1
    const col = h ? h.uv.x * (nx - 1) : v.x / unit + (nx - 1) / 2
    const row = h ? (1 - h.uv.y) * (nz - 1) : v.z / unit + (nz - 1) / 2
    return Math.round(clamp(row, 0, nz - 1)) * nx + Math.round(clamp(col, 0, nx - 1))
  }
  function place(i, j) {
    if (j < 0 || i == null || i < 0) return
    const pin = pins[i]
    if (pins.some((p, k) => k !== i && p.site === j)) {
      const near = [-1, 1, nx, -nx, -2, 2, 2 * nx, -2 * nx, -nx - 1, nx + 1, -nx + 1, nx - 1]
      const free = near
        .map((off) => j + off)
        .find(
          (k) =>
            k >= 0 && k < count && Math.abs((k % nx) - (j % nx)) < 3 && !pins.some((p) => p.site === k),
        )
      if (free == null) return
      j = free
    }
    pin.old.copy(pin.pos)
    pin.age = reduced ? 1 : 0
    pin.site = j
    order = order.filter((k) => k !== i)
    order.push(i)
    cloth.pins(ids())
    cloth.press(j)
    dirty = true
    if (reduced) pin.pos.copy(point(j))
    if (phase === 'place') {
      pin.b.setAttribute('aria-label', 'Pin ' + (i + 1) + ' in the silk')
      r.announce(order.length + ' of twelve pins')
    }
    if (phase !== 'hopping' || steps % 5 === 0)
      hit('pin', 0.83 + ((j * 113) % 17) * 0.023, phase === 'hopping' ? 0.34 : 1)
  }
  function byHand(i, j) {
    if (j < 0 || !active()) return
    if (phase === 'hand') i = next()
    place(i, j)
    if (phase === 'place' && order.length === 12) {
      change('swell')
      if (reduced) {
        advance(236)
        change('hand')
      }
    } else if (phase === 'hand' && reduced) {
      advance(60)
      if (steps >= 1200) change('chance')
    }
  }
  function auto() {
    const j = Math.floor(random() * count)
    place(order[0], j)
  }
  function flick() {
    if (phase !== 'chance') return
    change('hopping')
    nextHop = 0
    if (reduced) {
      for (let i = 0; i < 120; i++) {
        auto()
        advance(2)
      }
      change('done')
    }
  }
  function advance(n) {
    for (let i = 0; i < n; i++) {
      if (phase === 'hopping' && !reduced && steps >= nextHop) {
        auto()
        nextHop += 2
      }
      cloth.step()
      steps++
    }
    if (n) dirty = true
  }
  function closest(p) {
    let i = -1,
      d = Math.max(0.033, 12 / r.side())
    pins.forEach((pin, k) => {
      const a = head(k),
        dist = Math.hypot(p.x - a.x, p.y - a.y)
      if (dist < d) {
        i = k
        d = dist
      }
    })
    return i
  }
  function down(p) {
    approaching = false
    r.lens(1)
    if (phase === 'chance') {
      drag = { p, start: p }
      return
    }
    if (!active()) return
    const near = phase === 'place' ? closest(p) : -1
    const i = near < 0 ? next() : near
    if (i < 0) return
    drag = { i, p, start: p }
  }
  function move(p) {
    if (!drag) return
    drag.p = p
    if (phase === 'chance' && Math.hypot(p.x - drag.start.x, p.y - drag.start.y) > 0.064) flick()
  }
  function up(p, cancel) {
    if (!drag) return
    const { i } = drag
    drag = null
    if (cancel) return
    if (phase === 'chance') {
      if (reduced) flick()
      return
    }
    if (i != null) byHand(i, landing(p))
  }
  function key(k) {
    approaching = false
    r.lens(1)
    const enter = k === ' ' || k === 'Enter'
    if (phase === 'chance') {
      if (enter || k.startsWith('Arrow')) flick()
      return
    }
    if (!active()) return
    if (enter && drag?.keyboard) {
      const i = drag.i
      drag = null
      byHand(i, focusPoint)
      if (phase === 'place') selected = next()
      return
    }
    const choice = selected != null && phase === 'place' ? selected : next()
    if (focusPoint == null)
      focusPoint = pins[choice].site >= 0 ? pins[choice].site : Math.floor(count / 2)
    const dx = (k === 'ArrowRight') - (k === 'ArrowLeft'),
      dy = (k === 'ArrowDown') - (k === 'ArrowUp')
    const x = clamp((focusPoint % nx) + 3 * dx, 0, nx - 1),
      y = clamp(Math.floor(focusPoint / nx) + 3 * dy, 0, nz - 1)
    focusPoint = y * nx + x
    drag = { keyboard: true, i: choice, p: r.project(point(focusPoint)) }
    r.announce('Column ' + (x + 1) + ', row ' + (y + 1))
  }
  function update(dt, elapsed) {
    age += elapsed
    let moving = false
    const back = approaching ? ease((age - 0.28) / 0.85) : 1
    if (approaching) {
      r.lens(back)
      moving = back < 1
      approaching = moving
    }
    const shift = 0.69 * (1 - back)
    tray(0, vec(dish.x + shift, 0, dish.z), vec(0.211, 0.158, 0.097))
    under.position.set(0.37 + shift, 0.001, 0.735)
    if (['hand', 'swell', 'hopping'].includes(phase) && !reduced) {
      sim += Math.min(0.2, elapsed) * 60
      const n = Math.floor(sim)
      sim -= n
      advance(n)
      if (phase === 'swell' && age >= 4.7) change('hand')
      if (phase === 'hand' && age >= 20) change('chance')
      if (phase === 'hopping') {
        quiet = cloth.error() < 0.048 ? quiet + dt : 0
        if (age > 5.8 && quiet > 0.85) change('settling')
      }
      moving = true
    }
    if (dirty) {
      geometry.attributes.position.needsUpdate = true
      geometry.computeVertexNormals()
      geometry.computeBoundingSphere()
      for (let i = 0; i < count; i++) {
        const steep = 1 - Math.abs(geometry.attributes.normal.getY(i))
        const value = 1.39 - 0.52 * steep
        tint.setXYZ(i, value, value * 1.01, value * 1.055)
      }
      tint.needsUpdate = true
      dirty = false
    }
    if (!approaching && !reduced && phase === 'place' && order.length === 0 && idle < 1.75) {
      idle += dt
      moving = true
    }
    pins.forEach((pin, i) => {
      const p = pin.pos
      const held = drag?.i === i
      if (held) {
        p.copy(r.planeAt(drag.p, 0.006))
        p.y = 0.076
      } else {
        p.copy(pin.site < 0 ? pin.shelf : point(pin.site))
        if (pin.site < 0) p.x += shift
        if (pin.age < 1) {
          pin.age = clamp(pin.age + dt / (phase === 'hopping' ? 0.183 : 0.204))
          p.lerp(pin.old, 1 - ease(pin.age))
          p.y += 0.171 * Math.sin(pin.age * Math.PI)
          moving = true
        } else if (i === 0 && idle < 1.75 && !order.length && !reduced)
          p.y += 0.078 * Math.sin(Math.PI * ease(idle / 1.75))
      }
      needle(
        i,
        p,
        held ? 1.79 : 1.29,
        pin.site < 0 && !held ? ((i % 6) - 2.5) * 0.16 : Math.sin(i * 11) * 0.09,
      )
      const lift = Math.max(0, p.y - 0.006)
      pin.shadow.position.set(
        p.x + 0.013 + lift * 0.36,
        pin.site < 0 ? 0.019 : 0.008,
        p.z + 0.009 + lift * 0.21,
      )
      pin.shadow.scale.setScalar(1 + lift * 3)
      pin.shadow.visible = !held && pin.site < 0
    })
    if (phase === 'settling' && !moving) change('done')
    return moving
  }
  change('place')
  return {
    update,
    down,
    move,
    up,
    key,
    select(i) {
      selected = i
      focusPoint = null
      if (drag?.keyboard) drag = null
    },
    focus() {
      return drag?.keyboard ? drag.p : selected != null ? head(selected) : null
    },
    hover(p) {
      return phase === 'chance' || closest(p) >= 0 ? 'grab' : active() ? 'crosshair' : 'default'
    },
  }
}
