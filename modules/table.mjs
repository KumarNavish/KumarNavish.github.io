// The camera over the table of works. A stop is what the camera looks at: the whole table, one row (r), or one sheet (r, c). The first row is told by the film, so the stops begin with the second.
// Within a row the camera stays where it is, and the papers move from one step to the next.
import { mesh, ease } from './shape.mjs'; import { table as scenes, BOX, STEPS } from './works.mjs';
const ROWS = 4, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t;
export const STOPS = [{}]; for (let r = 1; r < ROWS; r++) { STOPS.push({ r }); for (let c = 0; c < STEPS; c++) STOPS.push({ r, c }); }
export const FIRST = { r: 0, c: 5 }, index = (r, c) => c === undefined ? 1 + (r - 1) * 7 : 2 + (r - 1) * 7 + c;
export const between = (a, b, t) => { t = ease(t); const w = Math.exp(mix(Math.log(a.w), Math.log(b.w), t)), r = Math.abs(Math.log(b.w / a.w)), u = r > .02 ? mix(t, (w - a.w) / (b.w - a.w), clamp(r / .8)) : t; return { x: mix(a.x, b.x, u), y: mix(a.y, b.y, u), w, z: mix(a.z, b.z, t) }; };
export async function table(sun, W, H) {
  const all = await scenes(sun), tall = () => W() / H() < 1;
  const fit = ([x, y, w, h], [l, t, r, b]) => { const wide = Math.max(w / (r - l), h / (b - t) * W() / H()), high = wide * H() / W(); return { x: x + w / 2 + wide * (.5 - (l + r) / 2), y: y + h / 2 - high * (.5 - (t + b) / 2), w: wide, z: 0 }; };
  const region = (s) => s.c !== undefined ? tall() ? [.035, .575, .965, .955] : [.40, .115, .975, .955] : s.r !== undefined ? tall() ? [.057, .5, 1, .8] : [.03, .5, .97, .93] : tall() ? [.04, .45, .96, .975] : [.40, .19, .975, .96];
  // how far apart the sheets lie: close together on the table, out of sight when one of them is looked at (a multiple of 9, where the grain of the ground repeats)
  const wide = (q) => { const c = fit([0, 0, ...BOX], region({ r: 0, c: 0 })), R = region({ r: 0, c: 0 }); return mix(BOX[0] + (tall() ? 8 : 15), Math.ceil((Math.max(...[(R[0] + R[2]) / 2, 1 - (R[0] + R[2]) / 2].map((k) => k * c.w)) + BOX[0] / 2 + 8) / 9) * 9, q); };
  const high = (q) => { const c = fit([0, 0, (STEPS - 1) * wide(0) + BOX[0], BOX[1]], region({ r: 0 })), R = region({ r: 0 }), k = (R[1] + R[3]) / 2; return mix(BOX[1] + (tall() ? 60 : 25), Math.max(k, 1 - k) * c.w * H() / W() + BOX[1] / 2 + 12, q); };
  const spread = (s) => [s.c === undefined ? 0 : 1, s.r === undefined ? 0 : 1], same = (a, b) => a.r && a.r === b.r && a.c !== undefined && b.c !== undefined;
  const box = (s, gx, gy) => s.c !== undefined ? [s.c * gx, -s.r * gy, ...BOX] : [0, -(s.r ?? ROWS - 1) * gy, tall() && s.r !== undefined ? 2.9 * gx : (STEPS - 1) * gx + BOX[0], s.r === undefined ? (ROWS - 1) * gy + BOX[1] : BOX[1]];
  function pose(a, b, t) { if (same(a, b)) a = b = t < .5 ? a : b; const e = ease(t), [p, q] = [0, 1].map((i) => mix(spread(a)[i], spread(b)[i], e)), gx = wide(p), gy = high(q); return { ...between(fit(box(a, gx, gy), region(a)), fit(box(b, gx, gy), region(b)), t), gx, gy, near: p, far: q }; }
  let now, at = null, fresh = false;
  return {
    load: all.load, warm: all.warm, print: all.print, sheet: all.sheet, pose, live: all.live, region, piece: all.draw,
    // s: the sheet that is looked at. Coming from the table it lies ready, and once the camera is there it begins again; coming from its neighbour the papers move over
    step(dt, s, near) {
      if (at !== s) { if (s.c !== undefined && s.r) { const L = all.live[s.r]; if (at && same(at, s)) { if (near > .97) { L.go(s.c); fresh = false; } else L.rest(s.c); } else { L.rest(s.c); fresh = true; } } at = s; }
      if (s.c === undefined || !s.r) return; const L = all.live[s.r]; if (fresh && near > .985) { fresh = false; if (L.still !== true) L.again(); } L.step(dt);
    },
    draw(p, time, up) {
      now = p; const far = Math.max(75, p.w * 2.2), w = p.w, h = w * H() / W(), k = sun.gl.canvas.width / w, heaps = []; mesh.start(); mesh.ground(p.x - w, p.y - h, w * 2, h * 2);
      for (let r = 0; r < ROWS; r++) for (let c = 0; c < STEPS; c++) { const x = c * p.gx, y = -r * p.gy; if (x > p.x + w / 2 + 12 || x + BOX[0] < p.x - w / 2 - 12 || y > p.y + h / 2 + 12 || y + BOX[1] < p.y - h / 2 - 12) continue; const from = mesh.count(), hs = all.draw(r, c, x, y, time, r > 0 && at?.r === r && at.c === c); const z = up?.r === r && up?.c === c ? up.z : 0; if (z > 0) mesh.lift(from, z); for (const q of hs ?? []) heaps.push({ ...q, under: q.under + z }); }
      const m = mesh.end(); sun.draw({ cam: [p.x, p.y, 2 / w, 2 / h], far, ppc: k, mesh: m.data, runs: m.runs, heaps, top: Math.max(m.top, heaps.length ? 4 : 0) + .05, time, leaves: 1 });
    },
    // where a part of a sheet stands in the window: left, top, width, height
    on: (r, c, [x, y, w, h] = [0, 0, ...BOX]) => { const k = W() / now.w; return [(c * now.gx + x - now.x) * k + W() / 2, H() / 2 - (-r * now.gy + y + h - now.y) * k, w * k, h * k]; },
  };
}
