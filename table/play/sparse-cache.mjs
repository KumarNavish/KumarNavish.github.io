import * as T from 'three'
import { room, vec, clamp, ease, painted } from './room.mjs'
import { metal, frost, lacquer } from './finish.mjs'
import { weight, temperature, iceRound, iceAngle, panHeight } from './rules.mjs'

const turn = 2 * Math.PI
const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y)
const pivot = vec(0, 3.905, 0)

// A square of white linen, cut on the bias. The free corners hang beyond
// the rim. The leading corner pulls the rest of the sheet off the basket.
function cover(r, side) {
  const N = 54
  const geo = new T.PlaneGeometry(1, 1, N, N),
    pos = geo.attributes.position
  const rest = new Float32Array(pos.array.length)
  const weave = painted(256, 256, (p, w, h) => {
    p.fillStyle = '#fffffd'
    p.fillRect(0, 0, w, h)
    p.fillStyle = '#ece6d8'
    for (let j = 0; j < h; j += 4) {
      p.fillRect(0, j, w, 1)
      p.fillRect(j, 0, 1, h)
    }
  })
  weave.wrapS = weave.wrapT = T.RepeatWrapping
  weave.repeat.set(5, 5)
  const cloth = new T.Mesh(
    geo,
    new T.MeshStandardMaterial({ map: weave, side: T.DoubleSide, roughness: 0.95, emissive: 0xbcbab4 }),
  )
  cloth.frustumCulled = false
  r.scene.add(cloth)
  const a = side * 0.52 + r.random() * 0.33
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i) * 3.44 + 0.04,
      v = pos.getY(i) * 3.44 - 0.045
    const x = u * Math.cos(a) - v * Math.sin(a),
      z = v * Math.cos(a) + u * Math.sin(a)
    const h = Math.hypot(x, z),
      phi = Math.atan2(z, x)
    const ripple =
      0.094 * Math.sin(8 * phi + 0.7 * h) +
      0.072 * Math.cos(13 * phi - 1.7 * h) +
      0.057 * Math.sin(4 * phi + 0.5)
    const bend = ease((h - 0.84) / 0.81)
    const rad = h * (1 - bend) + bend * (1.41 + 0.078 * (h - 1.34) + ripple)
    const y =
      1.024 -
      0.172 * Math.min(h * h, 1.7) -
      1.16 * Math.max(0, h - 1.01) +
      0.039 * Math.sin(5 * x + 1.43 * z) * Math.cos(4 * z) +
      0.115 * bend * Math.sin(3 * phi) +
      0.41 * ripple * ease(h)
    rest.set([rad * Math.cos(phi), y, rad * Math.sin(phi)], 3 * i)
  }
  let last = -1
  return {
    cloth,
    draw(p, lift) {
      cloth.visible = lift < 1
      if (!cloth.visible) return
      cloth.position.copy(p)
      if (lift === last) return
      last = lift
      for (let i = 0; i < pos.count; i++) {
        const [x, y, z] = [rest[3 * i], rest[3 * i + 1], rest[3 * i + 2]]
        const u = ease(lift * 1.55 - 0.44 * (0.5 - 0.31 * x * side))
        pos.setXYZ(
          i,
          x + side * 4.62 * u,
          y + u * 2.44 + Math.sin(Math.PI * u) * (0.85 + 0.25 * Math.sin(6 * z)),
          z + 0.38 * u,
        )
      }
      pos.needsUpdate = true
      geo.computeVertexNormals()
    },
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
    5,
    5,
    new T.ShaderMaterial({
      uniforms: { baked: { value: r.textures.glow } },
      transparent: true,
      depthWrite: false,
      vertexShader: `varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `uniform sampler2D baked;varying vec2 v;void main(){
      float light=texture2D(baked,v).r*(1.-smoothstep(.25,.49,length(v-.5)));
      gl_FragColor=vec4(1.,.71,.33,.24*light);
    }`,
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

// Packing is deterministic given a load and a turn of the dish. A ring
// rests on the one below it. The centre is left free for the big cube.
function stack(pieces, random) {
  const n = pieces.length,
    mixed = pieces[0] !== pieces[1],
    yaw = n === 2 ? (random() - 0.5) * 0.72 : random() * turn
  const out = []
  if (mixed) out.push([0, -0.018, 0.26, yaw, 0])
  const rings =
    n === 2
      ? [[2, 0.509, 0]]
      : n === 30
        ? [
            [11, 0.855, 0],
            [5, 0.36, 0],
            [9, 0.73, 1],
            [4, 0.28, 1],
            [1, 0, 2],
          ]
        : mixed
          ? n >= 50
            ? [
                [23, 0.944, 0],
                [16, 0.643, 0],
                [19, 0.826, 1],
                [7, 0.7, 2],
              ]
            : n === 13
              ? [[12, 0.92, 0]]
              : [
                  [14, 0.94, 0],
                  [8, 0.79, 1],
                ]
          : [
              [Math.min(n, 9), 0.826, 0],
              [Math.min(n - 9, 3), 0.309, 0],
              [n - 12, 0.5, 1],
            ]
  let layer = 0
  for (const [k, r, h] of rings) {
    if (k <= 0) continue
    for (let i = 0; i < k && out.length < n; i++) {
      const a = yaw + (turn * (i + layer * 0.32)) / k
      out.push([
        Math.cos(a) * r,
        Math.sin(a) * r,
        h,
        a + (n > 2 ? 0.09 * (random() - 0.5) : 0),
        random() - 0.5,
      ])
    }
    layer++
  }
  return out
}
export function play(stage, host) {
  return room(
    stage,
    host,
    {
      width: 9.02,
      center: 1.28,
      angle: 30,
      spacing: 0.224,
      props: 'thaw.glb',
      images: ['pivot', 'glow'],
    },
    game,
  )
}
function game(r) {
  const { models, random, reduced, project } = r
  const brass = metal(r.map)
  brass.fragmentShader = brass.fragmentShader.replace('light*(.93', 'light*vec3(.72,.54,.38)*(.93')
  const beam = r.batch(models.beam, brass, 1),
    pan = r.batch(models.meshPan, brass, 2)
  const bowls = [vec(), vec()],
    towels = [cover(r, -1), cover(r, 1)]
  const plate = new T.WebGLRenderTarget(512, 512),
    viewport = new T.Vector2()
  const crystal = frost(r.map, plate.texture, viewport)
  const cubes = r.batch(models.ice, crystal, 132)
  const heatLamp = lamp(r)
  const pools = [puddle(r), puddle(r)],
    falls = r.contacts(2, 0.53)
  const drops = r.batch(
    new T.SphereGeometry(1, 16, 10),
    new T.MeshPhongMaterial({ color: 0x88cce1, shininess: 90, transparent: true, opacity: 0.79 }),
    32,
  )
  const lampPosition = vec(),
    pinPos = vec(),
    shelf = vec(-1.67, 0.03, 4.39)
  const pin = r.batch(models.pin, lacquer(r.map), 1)
  const shadow = r.shadow(1.13, 0.71)
  const pinButton = r.control('Red pin. Bet on the left or right pan.', 'pin')
  const lampButton = r.control('Move the lamp nearer with Up, away with Down.', 'lamp')
  let round = 0,
    loads,
    slots,
    heat,
    demand,
    bet,
    active,
    held,
    focus,
    age,
    angle,
    speed,
    turned,
    finished,
    previous,
    queued = false
  const free = () => !finished && (round === 2 || bet >= 0)
  const lampHead = () => project(lampPosition.clone().add(vec(0, 0.73, 0)))
  const pinHead = () => project(pinPos.clone().add(vec(0, 1.06, 0)))
  const pinAt = (i) => bowls[i].clone().add(vec((i ? 1 : -1) * 0.91, -0.04, 0.51))
  function begin() {
    loads = iceRound(round, random)
    slots = loads.map((v) => stack(v, random))
    angle = speed = age = heat = demand = previous = 0
    bet = -1
    held = focus = null
    turned = finished = queued = false
    pinButton.disabled = false
    lampButton.disabled = !free()
    pinButton.setAttribute(
      'aria-label',
      round === 2 ? 'Pin the pan hiding the big piece.' : 'Red pin. Bet on the left or right pan.',
    )
    r.say(
      ['Both weigh the same.', 'This time?', 'Which one hides the big piece?'][round],
      round === 2 ? 'Ask the lamp.' : 'Which side will last longer in the warmth?',
    )
  }
  function choose(i) {
    if (finished || bet !== -1) return
    held = null
    bet = i
    age = 0
    r.hit('pin')
    r.refocus()
    pinButton.disabled = true
    if (round === 2) {
      finished = true
      lampButton.disabled = true
      r.hold(4.2, () =>
        r.done('At one temperature nobody can tell them apart. That is the one everyone saves.'),
      )
    } else {
      lampButton.disabled = false
      r.say('Bring the lamp closer.', 'Take it away to run the melt backwards.')
    }
  }
  function handle(p) {
    if (finished) return null
    if (free() && dist(p, lampHead()) < 0.124) return 'lamp'
    if (bet < 0) {
      if (dist(p, pinHead()) < 0.11 || dist(p, project(shelf)) < 0.1) return 'pin'
      for (let i = 0; i < 2; i++)
        if (dist(p, project(bowls[i].clone().add(vec(0, 0.34, 0)))) < 0.176) return 'pin'
    }
    return null
  }
  function down(p) {
    const kind = handle(p)
    if (kind) held = { kind, p, start: p, initial: demand }
  }
  function warmth(value) {
    demand = clamp(reduced ? Math.round(value * 40) / 40 : value)
    r.announce('Lamp warmth ' + Math.round(100 * demand) + ' percent')
  }
  function move(p) {
    if (!held || held.keyboard) return
    held.p = p
    if (held.kind === 'lamp') warmth(held.initial + (held.start.y - p.y) / 0.247)
  }
  function up(p, cancel) {
    if (!held) return
    if (!cancel) move(p)
    const { kind, start } = held
    held = null
    if (cancel) return
    if (kind === 'pin') {
      for (let i = 0; i < 2; i++)
        if (dist(project(bowls[i].clone().add(vec(0, 0.42, 0))), p) < 0.191) choose(i)
    } else if (dist(p, start) < 0.011) warmth(demand > 0.98 ? 0 : demand + 0.2)
  }
  function key(k) {
    if (finished) return
    const enter = k === 'Enter' || k === ' ',
      inc = k === 'ArrowUp' || k === 'ArrowRight'
    const kind =
      held?.kind ||
      focus ||
      (free() && (bet >= 0 || k === 'ArrowUp' || k === 'ArrowDown') ? 'lamp' : 'pin')
    if (kind === 'lamp' && free()) {
      if (enter) held = held ? null : { kind, keyboard: true }
      else warmth(demand + (inc ? 0.075 : -0.075))
    } else if (bet < 0) {
      if (enter && held) {
        choose(held.i)
        return
      }
      const i = enter ? 0 : +inc
      held = { kind: 'pin', i, keyboard: true }
      r.announce(i ? 'Right pan' : 'Left pan')
    }
  }
  function countDown() {
    if (round === 2 || queued || held || heat < 0.98) return
    queued = true
    r.hold(4.5, () => {
      queued = false
      if (!held && heat >= 0.98 && demand >= 0.98) {
        round++
        begin()
      }
    })
  }
  function update(dt, elapsed) {
    age += elapsed
    active = false
    if (finished) demand = 0
    heat = reduced ? demand : heat + clamp(demand - heat, -dt * 1.42, dt * 1.42)
    active = heat !== demand
    const T = temperature(heat)
    const target = iceAngle(loads, heat)
    if (reduced) angle = target
    else
      for (let i = 0; i < 8; i++) {
        speed += (((target - angle) * 174 - 18 * speed) * dt) / 8
        angle += (speed * dt) / 8
      }
    if (Math.abs(angle - target) + Math.abs(speed) > 0.0002) active = true
    if (round === 1 && !turned && target * iceAngle(loads, 0.2) < 0 && angle * target > 0) {
      turned = true
      r.say('Wait.', 'Move the lamp back and forth.')
      r.hit('bead', 0.88)
    }
    countDown()
    beam(0, pivot, 1, angle)
    const hint = bet < 0 && !held && !reduced && age < 1.68
    if (hint) active = true
    lampPosition.set(0, 0, 4.49 - 3.18 * heat)
    heatLamp(lampPosition, heat)
    const sweep = finished ? (reduced ? 1 : ease(age / 0.87)) : 0
    let splash = false
    for (let i = 0; i < 2; i++) {
      const side = 2 * i - 1,
        p = bowls[i].set(side * 2.44 * Math.cos(angle), panHeight(angle, side), 0)
      pan(i, p)
      towels[i].draw(p, round === 2 ? sweep : 1)
      const mass = weight(loads[i], T)
      const pool = 2.94 * Math.sqrt(Math.max(0, 1 - mass))
      pools[i](p.x, pool)
      falls(i, p.x + 0.22, 0.1, 3.68, 3.55)
      for (let j = 0; j < 66; j++) {
        const load = loads[i][j]
        if (!load) {
          cubes(i * 66 + j, p, 0)
          continue
        }
        const [x, z, h, rot, lean] = slots[i][j]
        const size = 1.085 * Math.cbrt(load ** (1 / T))
        const floor = -0.182 + 0.125 * (x * x + z * z) + h * size * 0.9
        cubes(
          i * 66 + j,
          p.clone().add(vec(x, floor + size * 0.53, z)),
          size,
          0.115 * lean,
          rot + 0.03 * Math.sin(rot),
          -0.055 + lean * 0.075,
        )
      }
      for (let j = 0; j < 16; j++) {
        const stage = (1 - mass) * 16 - j
        const x = 0.81 * Math.cos(j * 2.4),
          z = 0.69 * Math.sin(j * 2.4),
          fall = clamp((stage - 0.27) / 1.42)
        const size = stage <= 0 || stage >= 1.69 ? 0 : 0.073 * Math.min(1, stage * 3, (1.69 - stage) * 7)
        drops(
          i * 16 + j,
          vec(p.x + x, (p.y - 0.2) * (1 - fall * fall) + 0.05, z),
          vec(size, size * (1.36 + 0.37 * fall), size),
        )
      }
      if (Math.floor((1 - weight(loads[i], temperature(previous))) * 9) !== Math.floor((1 - mass) * 9))
        splash = true
    }
    if (splash) r.hit('drop', 0.8 + heat * 0.4, 0.42)
    previous = heat
    pinPos.copy(bet >= 0 ? pinAt(bet) : shelf)
    if (held?.kind === 'pin')
      pinPos.copy(held.keyboard ? pinAt(held.i).add(vec(0, 0.66, 0)) : r.planeAt(held.p, 1.64))
    if (hint) pinPos.y += 0.48 * Math.sin(Math.PI * ease(age / 1.68))
    pin(0, pinPos, bet >= 0 ? 19 : 24, bet === 1 ? -0.27 : 0.24)
    shadow.visible = bet < 0
    shadow.position.set(pinPos.x + 0.11, 0.03, pinPos.z + 0.08)
    return active || (finished && sweep < 1)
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
    },
    beforeDraw(renderer, camera) {
      renderer.getDrawingBufferSize(viewport)
      const n = Math.min(900, viewport.x)
      plate.setSize(n, n)
      crystal.visible = false
      renderer.setRenderTarget(plate)
      renderer.render(r.scene, camera)
      renderer.setRenderTarget(null)
      crystal.visible = true
    },
    dispose() {
      plate.dispose()
    },
    focus: () => (!focus || finished ? null : focus === 'lamp' ? lampHead() : pinHead()),
    hover: (p) => (handle(p) ? 'grab' : 'default'),
  }
}

function puddle(r) {
  const seed = r.random() * turn
  const mesh = r.flat(
    1,
    1,
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { seed: { value: seed } },
      vertexShader: `varying vec2 p; void main(){p=2.*uv-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
      fragmentShader: `varying vec2 p; uniform float seed;
  void main(){
   float a=atan(p.y,p.x)+seed;
   float d=length(p)-.795-.054*sin(a*3.)-.066*cos(a*5.)-.023*sin(a*7.);
   float edge=1.-smoothstep(-.012,.014,d);
   float glint=smoothstep(.35,.95,cos(a*4.-seed*4.));
   vec3 col=mix(vec3(.77,.914,.96),vec3(.98,1.,1.),smoothstep(-.2,.5,p.x+p.y));
   col=mix(col,mix(vec3(.47,.72,.81),vec3(1.),glint),smoothstep(-.071,-.011,d));
   gl_FragColor=vec4(col,edge*(.41+.37*smoothstep(-.074,0.,d)));
  }`,
    }),
  )
  return (x, size) => {
    mesh.visible = size > 0.01
    mesh.position.set(x + 0.04, 0.014, 0.19)
    mesh.scale.set(size * 1.24, size, 1)
  }
}
