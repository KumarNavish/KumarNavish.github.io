// Every paper on the table wants to be somewhere. When its place changes it glides there, lifts a little on the way, and settles.
const F = 8, rnd = (n) => { const x = Math.sin(n * 91.7 + 3.1) * 43758.5; return x - Math.floor(x); };   // x, y (the middle), w, h, turn, side (0 front, 1 back), height, 1 if it is on the table
export function flock(n, loose = n, rate = 7.5) {   // the first ones are loose papers, the others are large cards and turn less
  const p = new Float32Array(n * F), v = new Float32Array(n * F), aim = new Float32Array(n * F), next = new Float32Array(n * F), hold = new Float32Array(n), speed = Float32Array.from({ length: n }, (_, i) => rate * (.8 + .4 * rnd(i * 1.7))); let calm = true;
  const at = (i) => (x, y, w, h, o = {}) => { const k = i * F; next[k] = x; next[k + 1] = y; next[k + 2] = w; next[k + 3] = h; next[k + 4] = o.turn ?? 0; next[k + 5] = o.side ?? 0; next[k + 6] = o.z ?? 0; next[k + 7] = 1; };
  return { n, p, aim,
    // fn(i, put): puts paper i at its new place, or leaves it out, and then it slides off the table
    plan(fn) { for (let i = 0; i < n; i++) { const k = i * F; next[k + 7] = 0; fn(i, at(i)); if (!next[k + 7]) { next[k] = 4 + rnd(i + .3) * 52; next[k + 1] = -58 - rnd(i + .7) * 26; next[k + 4] = (rnd(i + .9) - .5) * (i < loose ? 4 : .24); next[k + 6] = 0; if (!next[k + 2]) { next[k + 2] = 1; next[k + 3] = 1; } } } },
    jump() { aim.set(next); p.set(next); v.fill(0); hold.fill(0); calm = true; },
    go(delay) { calm = false; if (delay) for (let i = 0; i < n; i++) hold[i] = Math.max(1e-3, delay(i)); else { hold.fill(0); aim.set(next); } },
    // only the places have changed, nobody has to wait
    keep() { calm = false; for (let i = 0; i < n; i++) if (!(hold[i] > 0)) for (let j = 0, k = i * F; j < F; j++) aim[k + j] = next[k + j]; },
    step(dt) { if (calm) return; let most = 0;
      for (let i = 0; i < n; i++) { const k = i * F; if (hold[i] > 0) { hold[i] -= dt; most = 1; if (hold[i] > 0) continue; for (let j = 0; j < F; j++) aim[k + j] = next[k + j]; }
        const s = speed[i], e = Math.exp(-s * dt), far = Math.hypot(aim[k] - p[k], aim[k + 1] - p[k + 1]);
        for (let j = 0; j < 7; j++) { const to = j === 6 ? aim[k + 6] + Math.min(6.5, far * .2) : aim[k + j], d = p[k + j] - to, u = (v[k + j] + s * d) * dt; p[k + j] = to + (d + u) * e; v[k + j] = (v[k + j] - s * u) * e; }
        p[k + 7] = aim[k + 7]; if (far > most) most = far; if (Math.abs(aim[k + 5] - p[k + 5]) > most) most = Math.abs(aim[k + 5] - p[k + 5]); }
      if (most < .004) { p.set(aim); v.fill(0); calm = true; } },
    each(draw) { for (let i = 0; i < n; i++) { const k = i * F; if (!p[k + 7] && p[k + 1] < -40) continue; draw(i, p[k], p[k + 1], p[k + 2], p[k + 3], p[k + 4], p[k + 5], p[k + 6]); } } };
}
// a few numbers that follow their aims in the same way
export function follow(start, rate = 7) { const x = { ...start }, v = Object.fromEntries(Object.keys(start).map((k) => [k, 0])), aim = { ...start }; return { x, aim, jump() { Object.assign(x, aim); for (const k in v) v[k] = 0; }, step(dt) { const e = Math.exp(-rate * dt); for (const k in aim) { const d = x[k] - aim[k], u = (v[k] + rate * d) * dt; x[k] = aim[k] + (d + u) * e; v[k] = (v[k] - rate * u) * e; } } }; }
