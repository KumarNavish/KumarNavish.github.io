import * as T from 'three'
import { room, vec, clamp, ease } from './room.mjs'
import { folded } from './finish.mjs'
import { boatRound, hullLength, readMove } from './rules.mjs'

const level = 0.697,
  radius = hullLength / 2
const colors = [0xdf331b, 0x1647cc, 0xff9707, 0xfffcf1]
const pt = ([x, z], y = level) => vec(x, y, z)
const front = vec(0.72, 0.089, 4.98)

// The glass never moves. Perturb the window on the free surface only.
// Accumulate short waves and contact darkening at the actual hulls.
function water(r) {
  const size = new T.Vector2()
  const time = { value: 0 }
  const hulls = Array.from({ length: 9 }, () => new T.Vector4())
  const mirror = new T.Scene()
  const target = new T.WebGLRenderTarget(320, 320)
  const mat = new T.ShaderMaterial({
    uniforms: {
      mirrored: { value: target.texture },
      plate: { value: r.textures.morning },
      time,
      size: { value: size },
      hulls: { value: hulls },
    },
    vertexShader: `varying vec2 p;
    void main(){
      vec4 w=modelMatrix*vec4(position,1.);p=w.xz;
      gl_Position=projectionMatrix*viewMatrix*w;
    }`,
    fragmentShader: `
    varying vec2 p;uniform sampler2D plate,mirrored;uniform float time;
    uniform vec4 hulls[9];uniform vec2 size;
    void main(){
      vec2 uv=gl_FragCoord.xy/size;
      vec2 corner=abs(p)-vec2(3.59,2.54);
      float edge=length(max(corner,0.))-.62;
      vec3 plateLight=texture2D(plate,uv).rgb;
      // The broad face is nearly colourless. Retain the darker, longer
      // optical paths in the rolled rim instead of lifting all the glass.
      float contrast=smoothstep(.12,.46,edge);
      vec3 rim=pow(plateLight,vec3(1.75,2.13,2.22));
      rim=mix(rim,vec3(dot(rim,vec3(.22,.66,.12))),.31);
      float glass=contrast*(1.-smoothstep(.87,.99,plateLight.r));
      vec3 still=mix(plateLight,rim,glass);

      if(edge>=0.){
        gl_FragColor=vec4(still,1.);
        #include <colorspace_fragment>
        return;
      }
      float fade=1.-smoothstep(-.28,0.,edge);
      vec2 slope=vec2(sin(8.*p.y+time+sin(5.*p.x)),cos(6.*p.x-time*.71+2.*sin(4.*p.y)))*.068;
      float occlusion=0.,lip=0.;
      for(int i=0;i<9;i++){
        vec4 h=hulls[i];vec2 q=p-h.xy;
        if(dot(q,q)>3.24)continue;
        vec2 a=vec2(cos(h.z),-sin(h.z));
        vec2 b=vec2(dot(q,a),dot(q,vec2(-a.y,a.x)));
        float d=length(b*vec2(.68,1.16));
        float wave=exp(-max(.0,d-.21)*4.);
        slope+=h.w*wave*sin(31.*d-1.75*time)*q/(.25+d);
        occlusion+=h.w*.51*exp(-d*d*10.);
        lip+=h.w*exp(-abs(d-.235)*63.);
      }
      vec2 q=uv+slope*.016;
      vec2 b=vec2(.0019,.0033);
      vec4 reflection=(texture2D(mirrored,q+b)+texture2D(mirrored,q-b)
        +texture2D(mirrored,q+vec2(-b.x,b.y))+texture2D(mirrored,q+vec2(b.x,-b.y)))*.25;
      vec3 dry=still;
      vec3 wet=texture2D(plate,uv+slope*.108).rgb;
      float shine=smoothstep(.16,.35,slope.y-.44*slope.x);
      wet=wet*(1.-min(.78,occlusion))+shine*.42+lip*.29;
      wet=mix(wet,vec3(dot(wet,vec3(.26,.58,.16))),.29);
      wet=wet*(1.-reflection.a)+reflection.rgb;
      gl_FragColor=vec4(mix(dry,wet,fade),1.);
      #include <colorspace_fragment>
    }`,
  })
  const surface = r.flat(17, 27, mat)
  surface.position.y = level - 0.018
  surface.renderOrder = -10
  mat.depthWrite = false
  return { size, time, hulls, mirror, target }
}

// A short curve of slack is taken up from the pin. The final segment is straight
// from the old coordinate to the new one, without a decorative extension.
function thread(r) {
  const geo = new T.PlaneGeometry(1, 1, 32, 4)
  const pos = geo.attributes.position
  const mat = new T.MeshStandardMaterial({ side: T.DoubleSide, roughness: 0.48 })
  const cord = new T.Mesh(geo, mat)
  cord.frustumCulled = false
  r.scene.add(cord)
  return (origin, dest, c, slack) => {
    mat.color.setHex(colors[c])
    const dx = dest.x - origin.x,
      dz = dest.z - origin.z
    for (let i = 0; i <= 32; i++) {
      const t = i / 32,
        a = t * Math.PI * 2
      const x = origin.x + t * dx + slack * 0.17 * Math.sin(a),
        z = origin.z + t * dz + slack * 0.132 * (1 - Math.cos(a))
      const tangent = Math.atan2(dz + slack * 0.829 * Math.sin(a), dx + slack * 1.068 * Math.cos(a))
      for (let j = 0; j <= 4; j++) {
        const q = (j * Math.PI) / 4,
          w = 0.037 * Math.cos(q)
        pos.setXYZ(
          i + j * 33,
          x + w * Math.sin(tangent),
          level + 0.008 + 0.036 * Math.sin(q) + Math.max(0, dest.y - level) * t ** 3,
          z - w * Math.cos(tangent),
        )
      }
    }
    pos.needsUpdate = true
    geo.computeVertexNormals()
  }
}
export function play(stage, host) {
  return room(
    stage,
    host,
    {
      width: 11.55,
      angle: 39,
      yaw: 0.155,
      center: 0.53,
      spacing: 0.281,
      props: 'water.glb',
      images: ['morning', 'fold'],
    },
    game,
  )
}
function game(r) {
  const { project, reduced, random } = r
  const sea = water(r)
  const stock = colors.map((c) => folded(r.textures.fold, c))
  const reflected = colors.map((c) => folded(r.textures.fold, c, true))
  const shadows = r.contacts(10, 0.74)
  const heads = colors.map((c) => new T.MeshPhongMaterial({ color: c, shininess: 72 }))
  const stems = r.batch(
    new T.CylinderGeometry(0.021, 0.021, 0.155, 12),
    new T.MeshPhongMaterial({ color: 0xc18e46 }),
    9,
  )
  const pins = Array.from({ length: 9 }, () => {
    const pin = new T.Mesh(new T.SphereGeometry(0.087, 18, 12), heads[0])
    r.scene.add(pin)
    return pin
  })
  const cords = pins.map(() => thread(r))
  const boats = Array.from({ length: 10 }, () => {
    const hull = new T.Mesh(r.models.hull, stock[0]),
      reflection = new T.Mesh(r.models.hull, reflected[0])
    r.scene.add(hull)
    sea.mirror.add(reflection)
    return { hull, reflection }
  })
  // These materials are shared, including the white boat that only appears
  // in the last round. Retain and release even those not currently drawn.
  const button = r.control('Put the missing boat back. Use the arrows to move and Enter to drop.', 'red')
  let round = 0,
    draw,
    home,
    phase,
    age,
    clock = 0,
    held,
    focus = false
  const guess = vec()
  let overWater = false
  function begin() {
    draw = boatRound(round, random)
    home = pt(draw.boats[0].start)
    phase = 'waiting'
    age = 0
    held = false
    guess.copy(front)
    button.disabled = true
    r.say('One boat sits out the wind.', '')
    r.hold(2.1, () => {
      if (reduced) place()
      else {
        phase = 'wind'
        age = 0
        r.hit('water', 0.94, 0.52)
      }
    })
  }
  function place() {
    phase = 'place'
    age = 0
    button.disabled = false
    r.say('Where would it be now?', 'Put it back.')
  }
  function answer() {
    phase = 'answer'
    age = 0
    held = false
    r.refocus()
    button.disabled = true
    r.hit('drop', 1.04)
    const title = readMove(draw, [guess.x - home.x, guess.z - home.z])
    r.say(title, round === 2 ? 'White goes halfway with the other red boat.' : '')
    r.hold(5.6, () => {
      if (round === 2) {
        phase = 'end'
        r.done('Do not ask its neighbours. Ask its own kind.')
      } else {
        round++
        begin()
      }
    })
  }
  function constrain() {
    guess.x = clamp(guess.x, -3.8, 3.8)
    guess.z = clamp(guess.z, -2.91, 2.91)
    guess.y = level
  }
  function down(p) {
    if (phase !== 'place') return
    held = true
    move(p)
  }
  function move(p) {
    if (!held) return
    const q = r.planeAt(p, level)
    overWater = Math.abs(q.x) < 4.35 && Math.abs(q.z) < 3.3
    if (overWater) {
      guess.copy(q)
      constrain()
    } else guess.copy(r.planeAt(p, level + 0.32))
  }
  function up(p, cancel) {
    if (!held) return
    move(p)
    held = false
    if (!cancel && overWater) answer()
    else guess.copy(front)
  }
  function key(k) {
    if (phase !== 'place') return
    if (held && (k === 'Enter' || k === ' ')) {
      answer()
      return
    }
    if (!held) guess.copy(home)
    held = true
    guess.x += 0.16 * ((k === 'ArrowRight') - (k === 'ArrowLeft'))
    guess.z += 0.16 * ((k === 'ArrowDown') - (k === 'ArrowUp'))
    constrain()
    r.announce('Across ' + Math.round(guess.x * 10) + ', down ' + Math.round(guess.z * 10))
  }
  function paint(i, p, c, yaw, scale, rock = 0) {
    const { hull, reflection } = boats[i]
    const wet = clamp(1 - Math.abs(p.y - level) * 4)
    hull.visible = scale > 0
    hull.material = stock[c]
    reflection.material = reflected[c]
    hull.position.copy(p).y -= 0.126 * scale
    hull.scale.set(scale, scale * 1.11, scale)
    hull.rotation.set(0.097 * rock, yaw, 0.12 * rock, 'YXZ')
    reflection.visible = wet > 0.8 && hull.visible
    reflection.position.copy(hull.position)
    reflection.scale.copy(hull.scale)
    reflection.rotation.copy(hull.rotation)
    if (i < 9) sea.hulls[i].set(p.x, p.z, yaw, wet)
    shadows(i, p.x + 0.102, p.z + 0.075, scale * 3.3, scale * 1.74, 0.036)
  }
  function update(dt, elapsed) {
    age += elapsed
    if (phase === 'wind' && age > 3.51) place()
    const over = phase === 'answer' || phase === 'end'
    const answerTime = reduced || phase === 'end' ? 1 : ease((age - 0.43) / 1.06)
    const gust = phase === 'waiting' ? 0 : phase === 'wind' ? ease((age - 1.32) / 2.04) : 1
    const movement =
      phase === 'wind' ||
      (phase === 'answer' && age < 2.38) ||
      (!reduced && phase === 'place' && age < 1.3)
    if (!reduced && movement) clock += dt
    sea.time.value = clock
    for (const [i, { start, end, d, c, yaw }] of draw.boats.entries()) {
      const origin = pt(start)
      pins[i].material = heads[c]
      pins[i].position.copy(origin).y += 0.131
      stems(i, origin.clone().add(vec(0, 0.058, 0)))
      let p = origin.clone().lerp(pt(end), gust)
      const t = i ? gust : over ? answerTime : 0
      let direction = Math.atan2(-d[1], d[0])
      if (Math.abs(direction - yaw) > Math.PI / 2) direction -= Math.sign(direction - yaw) * Math.PI
      const slack = 1 - t
      if (!i) {
        if (phase === 'waiting') p.copy(home)
        else if (phase === 'wind') {
          const rise = ease(age / 1.21)
          p.copy(home).lerp(front, rise)
          p.y += Math.sin(rise * Math.PI) * 2.14
        } else {
          p.copy(guess)
          if (over) {
            p.lerp(pt(end), answerTime)
            p.y += 0.38 * Math.sin(answerTime * Math.PI)
          } else if (held && p.y === level) p.y += 0.324
          else if (!held && !reduced && age < 1.3) p.y += 0.18 * Math.sin(Math.PI * ease(age / 1.3))
        }
        if (!over && !held) {
          const free = phase === 'waiting' ? 0 : phase === 'wind' ? ease(age / 0.94) : 1
          const tip = home.clone().add(vec(-0.67 * free, 0, 0.33 * free))
          cords[i](origin, tip, c, 1)
        } else cords[i](origin, p, c, 0)
      } else cords[i](origin, p, c, slack)
      const rock = Math.sin(t * Math.PI) * Math.sin(21 * t + i)
      paint(i, p, c, yaw * (1 - t) + direction * t, radius, rock)
    }
    const white = round === 2 && over ? (reduced || phase === 'end' ? 1 : ease((age - 1.3) / 0.98)) : 0
    paint(9, home.clone().lerp(pt(draw.white), white), 3, draw.boats[0].yaw, white * 0.46)
    return movement && !reduced
  }
  begin()
  return {
    update,
    down,
    move,
    up,
    key,
    beforeDraw(renderer, camera) {
      renderer.getDrawingBufferSize(sea.size)
      renderer.setRenderTarget(sea.target)
      renderer.setClearColor(0, 0)
      renderer.render(sea.mirror, camera)
      renderer.setRenderTarget(null)
      renderer.setClearColor(0xffffff)
    },
    dispose() {
      sea.target.dispose()
      for (const m of [...heads, ...stock, ...reflected]) m.dispose()
    },
    select(i) {
      focus = i != null
    },
    focus: () => (focus && phase === 'place' ? project(guess) : null),
    hover: () => (phase === 'place' ? 'grab' : 'default'),
  }
}
