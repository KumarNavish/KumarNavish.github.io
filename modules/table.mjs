// The camera over one work. A stop is what it looks at: the picture that opens the work (c = -1), or one of its six steps.
// The opening lies above. From step to step the camera stays where it is, and the papers move.
import { mesh, ease } from './shape.mjs'; import { works as pieces, BOX, STEPS } from './works.mjs'; import { PIC, pictures } from './four.mjs';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), mix = (a, b, t) => a + (b - a) * t, UP = 170;
export const STOPS = []; for (let r = 1; r < 4; r++) for (let c = -1; c < STEPS; c++) STOPS.push({ r, c }); export const index = (r, c = -1) => (r - 1) * (STEPS + 1) + c + 1;
export const between = (a, b, t) => { t = ease(t); const w = Math.exp(mix(Math.log(a.w), Math.log(b.w), t)), r = Math.abs(Math.log(b.w / a.w)), u = r > .02 ? mix(t, (w - a.w) / (b.w - a.w), clamp(r / .8)) : t; return { x: mix(a.x, b.x, u), y: mix(a.y, b.y, u), w, z: mix(a.z, b.z, t), pool: a.pool.map((v, i) => mix(v, b.pool[i], t)) }; };
// the sun lies where the picture is: the part of the window it fills and a little more, and where it comes near the edge of the window the light goes on
export const pool = ([l, t, r, b], m = .022) => [l < .06 ? -.25 : l - m, t < .06 ? -.25 : t - m, r > .94 ? 1.25 : r + m, b > .9 ? 1.25 : b + m];
export async function table(sun, W, H, opening, under) {
  const all = await pieces(sun), tall = () => W() / H() < 1, region = (s) => s.c < 0 ? opening(s.r) : tall() ? under(s.r, s.c) : [.40, .115, .975, .955];
  const fit = ([x, y, w, h], [l, t, r, b]) => { const wide = Math.max(w / (r - l), h / (b - t) * W() / H()), high = wide * H() / W(); return { x: x + w / 2 + wide * (.5 - (l + r) / 2), y: y + h / 2 - high * (.5 - (t + b) / 2), w: wide, z: 0, pool: pool([l, t, r, b]) }; };
  let first = false; const shot = (s) => fit(s.c < 0 ? [0, UP, ...PIC] : [0, 0, ...BOX], region(s)); let now, at = null, fresh = false;
  return {
    ...all, piece: all.draw, region, fit, pose: (a, b, t) => { first = a.c < 0 || b.c < 0; return between(shot(a), shot(b), t); },
    // s: the step that is looked at. Coming from the opening it lies ready, and once the camera is there it begins again; coming from its neighbour the papers move over
    step(dt, s, near) {
      if (at !== s) { if (s.c >= 0) { const L = all.live[s.r]; if (at?.r === s.r && at.c >= 0) { if (near > .97) { L.go(s.c); fresh = false; } else L.rest(s.c); } else { L.rest(s.c); fresh = true; } } at = s; }
      if (s.c < 0) return; const L = all.live[s.r]; if (fresh && near > .985) { fresh = false; L.again(); } L.step(dt);
    },
    draw(p, r, clock, time, calm) {
      now = p; const w = p.w, h = w * H() / W(), heaps = [], sees = (y, tall) => y < p.y + h / 2 + 12 && y + tall > p.y - h / 2 - 12; mesh.start(); mesh.ground(p.x - w, p.y - h, w * 2, h * 2);
      if (first && sees(UP, PIC[1])) pictures.draw(r, 0, UP, clock, calm); if (sees(0, BOX[1])) heaps.push(...all.draw(r, 0, 0, time) ?? []);
      const m = mesh.end(); sun.draw({ cam: [p.x, p.y, 2 / w, 2 / h], far: Math.max(75, w * 2.2), ppc: sun.gl.canvas.width / w, mesh: m.data, runs: m.runs, heaps, top: Math.max(m.top, heaps.length ? 4 : 0) + .05, time, pool: p.pool });
    },
    // where a part of a step stands in the window: left, top, width, height
    on: ([x, y, w, h] = [0, 0, ...BOX]) => { const k = W() / now.w; return [(x - now.x) * k + W() / 2, H() / 2 - (y + h - now.y) * k, w * k, h * k]; },
  };
}
