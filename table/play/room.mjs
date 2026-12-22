import { metal } from './finish.mjs'
import * as T from 'three'
export const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x))
export const ease = (x) => clamp(x) ** 2 * (3 - 2 * clamp(x))
export const vec = (x, y, z) => new T.Vector3(x, y, z)

// Read the static, packed primitives emitted by bake.py. One coordinate
// system for all the moving pieces, Y up, with their filmed pivots intact.
function unpack(buffer) {
  const dv = new DataView(buffer)
  const n = dv.getUint32(12, true)
  const json = JSON.parse(new TextDecoder().decode(new Uint8Array(buffer, 20, n)))
  function attribute(i) {
    const a = json.accessors[i],
      v = json.bufferViews[a.bufferView]
    const A = { 5126: Float32Array, 5123: Uint16Array, 5121: Uint8Array }[a.componentType]
    return new T.BufferAttribute(
      new A(buffer, 28 + n + v.byteOffset, v.byteLength / A.BYTES_PER_ELEMENT),
      v.byteLength / A.BYTES_PER_ELEMENT / a.count,
      !!a.normalized,
    )
  }
  return Object.fromEntries(
    json.nodes.map(({ name, mesh }) => {
      const p = json.meshes[mesh].primitives[0],
        g = new T.BufferGeometry()
      for (const [key, kind] of Object.entries({
        position: 'POSITION',
        normal: 'NORMAL',
        color: 'COLOR_0',
      }))
        g.setAttribute(key, attribute(p.attributes[kind]))
      if (p.attributes.TEXCOORD_0 !== undefined) g.setAttribute('uv', attribute(p.attributes.TEXCOORD_0))
      g.setIndex(attribute(p.indices))
      return [name, g]
    }),
  )
}
export function painted(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.anisotropy = 4
  return map
}
function instrument(sound) {
  let audio
  function unlock(on) {
    if (!on) {
      audio?.suspend()
      return
    }
    if (window.AudioContext) {
      audio ??= new AudioContext()
      audio.resume().catch(() => {})
    }
  }
  if (sound) sound.onchange = unlock
  function hit(kind, pitch = 1, gain = 1) {
    if (!sound?.on) return
    unlock(true)
    if (!audio) return
    const t = audio.currentTime
    const tones =
      kind === 'drop'
        ? [
            [460, 0.14],
            [930, 0.08],
            [1820, 0.04],
          ]
        : kind === 'water'
          ? [
              [180, 0.31],
              [343, 0.23],
              [531, 0.18],
            ]
          : kind === 'pin'
            ? [
                [418, 0.055],
                [2100, 0.026],
                [870, 0.034],
              ]
            : kind === 'bead'
              ? [
                  [1270, 0.12],
                  [2800, 0.055],
                ]
              : [
                  [962, 0.32],
                  [2266, 0.17],
                  [3950, 0.081],
                ]
    tones.forEach(([f, length], i) => {
      const osc = audio.createOscillator(),
        env = audio.createGain()
      osc.frequency.value = f * pitch
      if (kind === 'drop' || kind === 'water')
        osc.frequency.exponentialRampToValueAtTime(
          f * pitch * (kind === 'drop' ? 2.8 : 0.45),
          t + length,
        )
      env.gain.setValueAtTime(0, t)
      env.gain.linearRampToValueAtTime((0.048 * gain) / (1 + i), t + 0.002)
      env.gain.exponentialRampToValueAtTime(0.00001, t + length)
      osc.connect(env).connect(audio.destination)
      osc.start(t)
      osc.stop(t + length + 0.01)
    })
  }
  return {
    hit,
    close() {
      if (sound?.onchange === unlock) sound.onchange = null
      audio?.close().catch(() => {})
    },
  }
}
function plane(scene, width, height, m) {
  const ob = new T.Mesh(new T.PlaneGeometry(width, height), m)
  ob.rotation.x = -Math.PI / 2
  scene.add(ob)
  return ob
}
function paper(scene, width, spacing) {
  const map = painted(64, 64, (p, w, h) => {
    p.fillStyle = 'white'
    p.fillRect(0, 0, w, h)
    p.fillStyle = '#c6d0ed'
    p.beginPath()
    p.arc(32, 32, 2.9, 0, Math.PI * 2)
    p.fill()
  })
  map.wrapT = map.wrapS = T.RepeatWrapping
  map.repeat.setScalar((width * 5) / spacing)
  return plane(scene, width * 5, width * 5, new T.MeshBasicMaterial({ map }))
}
function audioFocus(stage) {
  const live = document.createElement('div')
  live.setAttribute('aria-live', 'polite')
  live.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)'
  stage.append(live)
  return live
}
export function room(
  stage,
  host,
  { width, angle, center = 0, spacing, face = false, props, images = [], yaw = 0 },
  build,
) {
  const off = new AbortController(),
    { signal } = off
  const sound = instrument(host.sound)
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(
    (2 * Math.atan((36 * 9) / 16 / 140) * 180) / Math.PI,
    1,
    width * 0.04,
    width * 8,
  )
  const d = (((width * 70) / 36) * 16) / 9,
    tilt = (angle * Math.PI) / 180
  camera.position.set(0, center + d * Math.sin(tilt), d * Math.cos(tilt))
  camera.lookAt(0, center, 0)
  camera.updateMatrixWorld()
  const canvas = document.createElement('canvas')
  canvas.style.cssText =
    'position:absolute;display:block;touch-action:none;user-select:none;mask-image:linear-gradient(transparent,#000 3%,#000 97%,transparent),linear-gradient(90deg,transparent,#000 2%,#000 98%,transparent);mask-composite:intersect'
  const live = audioFocus(stage)
  stage.append(canvas)
  const items = [],
    originalOutline = stage.style.outline
  // The host moves focus here programmatically. On keyboard entry, show
  // the focus indicator on the object being picked up.
  if (stage === document.activeElement) stage.style.outline = 'none'
  stage.addEventListener(
    'blur',
    () => {
      stage.style.outline = originalOutline
    },
    { signal },
  )
  const cursor = document.createElement('div')
  cursor.style.cssText =
    'position:absolute;box-sizing:border-box;border:2px solid #25233d;box-shadow:0 0 0 2px white;border-radius:50%;pointer-events:none;translate:-50% -50%;width:34px;height:34px;display:none'
  stage.append(cursor)
  const ray = new T.Raycaster()
  const project = (p) => {
    const q = p.clone().project(camera)
    return { x: (1 + q.x) / 2, y: (1 - q.y) / 2 }
  }
  function planeAt(p, y = 0) {
    ray.setFromCamera({ x: p.x * 2 - 1, y: 1 - p.y * 2 }, camera)
    return ray.ray.at((y - ray.ray.origin.y) / ray.ray.direction.y, vec())
  }
  function batch(shape, m, count) {
    const ob = new T.InstancedMesh(shape, m, count),
      q = new T.Object3D()
    ob.frustumCulled = false
    ob.instanceMatrix.setUsage(T.DynamicDrawUsage)
    scene.add(ob)
    return (i, p, s = 1, z = 0, y = 0, x = 0) => {
      q.position.copy(p)
      if (typeof s === 'number') q.scale.setScalar(s)
      else q.scale.copy(s)
      q.rotation.set(x, y, z, 'YXZ')
      q.updateMatrix()
      ob.setMatrixAt(i, q.matrix)
      ob.instanceMatrix.needsUpdate = true
    }
  }
  let renderer,
    raf = 0,
    observer,
    game,
    last = 0,
    side = 0,
    ox = 0,
    oy = 0,
    quality = 1,
    slow = 0,
    fast = 0,
    pointer = null
  const on = (target, event, fn) => target.addEventListener(event, fn, { signal })
  function wake() {
    if (!raf && !signal.aborted && !document.hidden && game) raf = requestAnimationFrame(step)
  }
  // Start a hold on the frame after the words change. A queued frame may
  // predate that change by seconds on a busy GPU. Sleep during a still hold
  // and exclude time spent in a background tab.
  let timer, waitFrame, remaining, started, resume
  function pauseHold() {
    clearTimeout(timer)
    cancelAnimationFrame(waitFrame)
    if (started != null) remaining = Math.max(0, remaining - (performance.now() - started))
    started = null
  }
  function runHold() {
    if (!resume || signal.aborted || document.hidden) return
    waitFrame = requestAnimationFrame(() => {
      started = performance.now()
      timer = setTimeout(() => {
        const then = resume
        resume = started = null
        then()
        wake()
      }, remaining)
    })
  }
  function hold(seconds, then) {
    pauseHold()
    resume = then
    remaining = seconds * 1000
    runHold()
  }
  function resolution(q = quality) {
    // Preserve a CSS pixel per sample on small screens so numerals survive.
    const size = Math.max(
      2,
      Math.round(
        Math.max(Math.min(480, side), Math.min(1250, side * Math.min(2, devicePixelRatio || 1)) * q),
      ),
    )
    if (canvas.width !== size) renderer.setSize(size, size, false)
  }
  function resize() {
    const w = stage.clientWidth,
      h = stage.clientHeight
    const square = w <= h + 1
    side = Math.min(h, square ? w : (w * 9) / 16)
    ox = (w - side) / 2 + (square ? 0 : (side * 7) / 18)
    oy = (h - side) / 2
    Object.assign(canvas.style, {
      left: ox + 'px',
      top: oy + 'px',
      width: side + 'px',
      height: side + 'px',
    })
    resolution()
    wake()
  }
  function focus() {
    const p = game.focus?.()
    cursor.style.display = p ? 'block' : 'none'
    if (p) {
      cursor.style.left = ox + p.x * side + 'px'
      cursor.style.top = oy + p.y * side + 'px'
    }
  }
  function step(now) {
    raf = 0
    const elapsed = last ? (now - last) / 1000 : 0
    last = now
    const active = game.update(Math.min(0.1, elapsed), elapsed)
    if (elapsed > 0) {
      slow = elapsed > (side < 560 ? 0.039 : 0.024) ? slow + 1 : Math.max(0, slow - 1)
      fast = elapsed < 0.019 ? fast + 1 : 0
      if (slow >= 6 && quality > 0.57) {
        quality = Math.max(0.56, quality * 0.82)
        resolution()
        slow = 0
      }
      if (fast > 120 && quality < 1) {
        quality = Math.min(1, quality + 0.08)
        resolution()
        fast = 0
      }
    }
    resolution(active ? quality : 1)
    focus()
    game.beforeDraw?.(renderer, camera)
    renderer.render(scene, camera)
    if (active) wake()
    else last = 0
  }
  function control(label, key) {
    const b = document.createElement('button')
    b.type = 'button'
    b.setAttribute('aria-label', label)
    b.style.cssText =
      'position:absolute;left:50%;top:50%;width:1px;height:1px;opacity:0;pointer-events:none'
    stage.append(b)
    items.push(b)
    on(b, 'focus', () => {
      game?.select?.(key)
      wake()
    })
    on(b, 'blur', () => {
      game?.select?.(null)
      wake()
    })
    on(b, 'click', (e) => {
      if (!e.detail) {
        game?.key?.('Enter')
        wake()
      }
    })
    return b
  }
  const resources = new Set()
  const asset = async (name) => {
    const res = await fetch(new URL('./play/' + name, import.meta.url), { signal })
    if (!res.ok) throw Error(name + ' unavailable')
    return res.arrayBuffer()
  }
  async function start() {
    const gl = canvas.getContext('webgl2', {
      alpha: false,
      antialias: true,
      powerPreference: 'low-power',
    })
    if (!gl) throw Error('WebGL 2 unavailable')
    renderer = new T.WebGLRenderer({ canvas, context: gl, antialias: true })
    renderer.setClearColor(0xffffff)
    renderer.transmissionResolutionScale = 0.48
    const art = (name) =>
      asset(name + '.webp').then((b) =>
        createImageBitmap(new Blob([b], { type: 'image/webp' }), { imageOrientation: 'flipY' }),
      )
    const [data, env, portrait, ground, extra, artFiles] = await Promise.all([
      asset('objects.glb'),
      asset('window.webp').then((b) =>
        createImageBitmap(new Blob([b], { type: 'image/webp' }), { imageOrientation: 'flipY' }),
      ),
      face ? asset('../portrait.gray') : null,
      face || props
        ? null
        : asset('paper.webp').then((b) =>
            createImageBitmap(new Blob([b], { type: 'image/webp' }), { imageOrientation: 'flipY' }),
          ),
      props ? Promise.all([].concat(props).map(asset)) : [],
      Promise.all(images.map(art)),
    ])
    if (signal.aborted) {
      env.close()
      ground?.close()
      artFiles.forEach((art) => art.close())
      return
    }
    const models = Object.assign(unpack(data), ...extra.map(unpack))
    for (const g of Object.values(models)) resources.add(g)
    const map = new T.Texture(env)
    map.needsUpdate = true
    map.wrapS = T.RepeatWrapping
    map.colorSpace = T.SRGBColorSpace
    resources.add(map)
    const key = new T.DirectionalLight(0xfff2e4, 1.92)
    key.position.set(-5, 8, -3)
    scene.add(key, new T.HemisphereLight(0xe5eeff, 0xffede6, 0.69))
    const sheet = paper(scene, width, spacing)
    if (ground) {
      const texture = new T.Texture(ground)
      texture.needsUpdate = true
      texture.colorSpace = T.SRGBColorSpace
      resources.add(texture)
      scene.background = texture
    }
    const textures = Object.fromEntries(
      artFiles.map((im, i) => {
        const texture = new T.Texture(im)
        texture.needsUpdate = true
        texture.colorSpace = T.SRGBColorSpace
        resources.add(texture)
        return [images[i], texture]
      }),
    )
    if (images.length) {
      sheet.visible = false
      scene.background = textures[images[0]]
    }
    const smudge = painted(128, 128, (p) => {
      const g = p.createRadialGradient(64, 64, 0, 64, 64, 64)
      for (const [k, v] of [
        [0, 0.48],
        [0.28, 0.31],
        [0.6, 0.095],
        [1, 0],
      ])
        g.addColorStop(k, 'rgba(38,55,93,' + v + ')')
      p.fillStyle = g
      p.fillRect(0, 0, 128, 128)
    })
    const shadowMaterial = new T.MeshBasicMaterial({ map: smudge, transparent: true, depthWrite: false })
    resources.add(smudge)
    resources.add(shadowMaterial)
    // In the player start on the film negative, then back out to the table.
    // The stand plate can replace its geometry once the camera comes to rest.
    const baked = scene.background
    let stands
    if (ground) {
      stands = new T.InstancedMesh(models.stand, metal(map), 10)
      stands.frustumCulled = false
      scene.add(stands)
    }
    function lens(t) {
      const target = (face ? 0 : 1.57 * 0.99) * (1 - t) + center * t
      const z = face ? 0 : 10 * (1 - t)
      const dist = T.MathUtils.lerp(face ? 5 : (15.38 * 0.99 * 70) / 36, d, t)
      const a = T.MathUtils.lerp(face ? tilt : Math.PI / 6, tilt, t)
      camera.position.set(
        Math.sin(yaw) * dist * Math.cos(a),
        target + dist * Math.sin(a),
        z + Math.cos(yaw) * dist * Math.cos(a),
      )
      camera.lookAt(0, target, z)
      camera.updateMatrixWorld()
      if (stands) {
        stands.visible = sheet.visible = t < 1
        scene.background = t < 1 ? null : baked
      }
    }
    const api = {
      stage,
      scene,
      map,
      models,
      portrait,
      textures,
      host,
      lens,
      stands,
      approach: !props && !host.reduced && !!stage.parentElement?.querySelector('.film picture'),
      random: host.random || Math.random,
      reduced: !!host.reduced,
      say: host.say,
      done: host.done,
      hit: sound.hit,
      wake,
      hold,
      control,
      project,
      planeAt,
      batch,
      announce: (s) => {
        live.textContent = s
      },
      side: () => side,
      flat: (w, h, m) => plane(scene, w, h, m),
      shadow: (w, h) => plane(scene, w, h, shadowMaterial),
      contacts: (n, opacity = 1, tone = null) => {
        const mat = shadowMaterial.clone()
        if (tone != null) {
          mat.map = painted(64, 64, (p) => {
            const grad = p.createRadialGradient(32, 32, 0, 32, 32, 32)
            grad.addColorStop(0, tone)
            grad.addColorStop(1, 'transparent')
            p.fillStyle = grad
            p.fillRect(0, 0, 64, 64)
          })
        }
        mat.opacity = opacity
        const set = batch(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mat, n)
        return (i, x, z, w, h, y = 0.003) => set(i, vec(x, y, z), vec(w, 1, h))
      },
      refocus() {
        if (stage.contains(document.activeElement)) stage.focus({ preventScroll: true })
      },
      point(p) {
        ray.setFromCamera({ x: 2 * p.x - 1, y: 1 - 2 * p.y }, camera)
        return ray
      },
    }
    lens(1)
    game = build(api)
    const pos = (e) => {
      const b = canvas.getBoundingClientRect()
      return { x: (e.clientX - b.left) / b.width, y: (e.clientY - b.top) / b.height }
    }
    on(canvas, 'pointerdown', (e) => {
      if (pointer !== null || e.button !== 0) return
      stage.style.outline = 'none'
      stage.focus({ preventScroll: true })
      game.select?.(null)
      pointer = e.pointerId
      canvas.setPointerCapture(pointer)
      game.down(pos(e))
      wake()
    })
    on(canvas, 'pointermove', (e) => {
      const p = pos(e)
      if (e.pointerId === pointer) {
        game.move(p)
        wake()
      }
      canvas.style.cursor = pointer !== null ? 'grabbing' : game.hover?.(p) || 'default'
    })
    const finish = (e, cancel) => {
      if (e.pointerId !== pointer) return
      pointer = null
      game.up(pos(e), cancel)
      wake()
    }
    on(canvas, 'pointerup', (e) => finish(e, false))
    on(canvas, 'pointercancel', (e) => finish(e, true))
    on(canvas, 'lostpointercapture', (e) => finish(e, true))
    on(stage, 'keydown', (e) => {
      stage.style.outline = originalOutline
      if (e.key === 'Escape' || e.key === 'Tab' || e.altKey || e.ctrlKey || e.metaKey) return
      if ([' ', 'Enter', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) {
        e.preventDefault()
        if (!e.repeat || e.key.startsWith('Arrow')) {
          game.key(e.key)
          wake()
        }
      }
    })
    on(document, 'visibilitychange', () => {
      cancelAnimationFrame(raf)
      raf = last = 0
      if (document.hidden) pauseHold()
      else {
        runHold()
        wake()
      }
    })
    observer = new ResizeObserver(resize)
    observer.observe(stage)
    resize()
    cancelAnimationFrame(raf)
    step(performance.now())
  }
  function dispose() {
    if (signal.aborted) return
    stage.style.outline = originalOutline
    pauseHold()
    off.abort()
    observer?.disconnect()
    cancelAnimationFrame(raf)
    game?.dispose?.()
    sound.close()
    scene.traverse((o) => {
      if (o.isInstancedMesh) resources.add(o)
      if (o.geometry) resources.add(o.geometry)
      if (o.material) {
        resources.add(o.material)
        if (o.material.map) resources.add(o.material.map)
      }
    })
    for (const obj of resources) {
      if (obj.isTexture) obj.image?.close?.()
      obj.dispose()
    }
    renderer?.dispose()
    renderer?.forceContextLoss()
    for (const el of [canvas, live, cursor, ...items]) el.remove()
  }
  return {
    ready: start().catch((e) => {
      if (!signal.aborted) {
        dispose()
        throw e
      }
    }),
    dispose,
  }
}
