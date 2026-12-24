// What every film is asked: short plain sentences, a picture that depends on nothing but the time, and a camera without a corner.
import assert from 'node:assert/strict';
import { camera } from '../modules/stage.mjs';
import { TITLE } from '../modules/film.mjs';

const plain = (s) => s.replace(/<\/?b>/g, '');
/** At most nine words in a line, at most two lines, one sentence or pair of them at a time; and what is read aloud is what stands there when the chapter is read. */
export function sentences(f) {
  f.frame(1440, 900);
  let last = 0;
  for (const [a, z, text, loud] of f.lines) {
    assert.ok(a >= last - 0.31 && z - a > 1.2, `${a}`);
    last = z;
    const s = plain(typeof text === 'function' ? text(z) : text);
    const lines = s.split('<br>');
    assert.ok(lines.length <= 2 && lines.every((l) => l.split(/\s+/).length <= 9), s);
    if (loud) assert.equal(plain(loud), s);
  }
  assert.ok(last <= f.length && f.length >= 25 && f.length <= 48);
  f.chapters.slice(0, -1).forEach((c, k) => {
    assert.ok(c.still > c.at && c.still < f.chapters[k + 1].at + 1e-9, c.name);
    assert.ok(f.at(c.still).say?.alpha > 0.9, `${c.name}: words`);
  });
  assert.equal(f.chapters.at(-1).at, f.length);
}
/** The same picture at the same time, whatever was drawn before. */
export function pure(make, parts) {
  const f = make(),
    g = make(),
    see = (o, t) => JSON.stringify(parts(o.at(t)));
  for (const o of [f, g]) o.frame(1440, 900);
  const ts = Array.from({ length: 48 }, (_, i) => (i * f.length) / 48),
    there = ts.map((t) => see(f, t));
  for (let i = ts.length - 1; i >= 0; i--) assert.ok(see(f, ts[i]) === there[i], `backwards ${ts[i]}`);
  for (const i of [30, 3, 41, 17]) assert.ok(see(g, ts[i]) === there[i], `another film ${ts[i]}`);
}
/** Sampled 60 times a second: the speed of place, size and angle changes only a little from one picture to the next, and nothing
 * on the ground in the middle crosses more than a third of the window in a tenth of a second. */
export function smooth(f, [w, h]) {
  f.frame(w, h);
  const dt = 1 / 60,
    C = [];
  for (let t = 0; t <= f.length; t += dt) C.push(camera(f.at(t).cam));
  // once round the table is no jump
  for (let i = 1; i < C.length; i++) C[i].yaw += 360 * Math.round((C[i - 1].yaw - C[i].yaw) / 360);
  const worst = {};
  for (const [k, of, most] of [
    ['place', (c, z) => [c.x * z, c.y * z, c.z * z], Math.max(w, h) * 0.0016],
    ['size', (c) => [Math.log(c.zoom)], 0.004],
    ['angle', (c) => [c.pitch, c.yaw], 0.05],
  ])
    for (let i = 2; i < C.length; i++) {
      const z = C[i - 1].zoom,
        [a, b, c] = [C[i - 2], C[i - 1], C[i]].map((q) => of(q, z)),
        d = Math.hypot(...a.map((v, j) => c[j] - 2 * b[j] + v));
      if (d > (worst[k]?.[0] ?? 0)) worst[k] = [d, (i * dt).toFixed(2)];
      assert.ok(d < most, `${k} at ${(i * dt).toFixed(2)} s in ${w} x ${h}: ${d}`);
    }
  for (let i = 6; i < C.length; i++) {
    const [a, b] = [C[i - 6], C[i]],
      go = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z) * Math.min(a.zoom, b.zoom);
    assert.ok(go < Math.max(w, h) / 3, `across at ${(i * dt).toFixed(2)} s in ${w} x ${h}: ${go}`);
  }
  return worst;
}
/** The cards or clocks that can be seen; where the others wait does not matter. */
export const seen = (all) => {
  const w = all.data.length / all.n;
  return Array.from({ length: all.n }, (_, i) => ((all.get ? all.get(i, 'alpha') : all.read(i).alpha) > 0 ? [...all.data.slice(i * w, (i + 1) * w)] : 0));
};
/** The question stands alone at the start, and the first thing lies still at the door while the camera comes in. */
export function titled(film, most = 39.6) {
  film.frame(1440, 900);
  assert.ok(film.lines[0][0] >= TITLE, `first words at ${film.lines[0][0]}`);
  assert.ok(film.length <= most, String(film.length));
  const door = JSON.stringify(film.door);
  film.at(1.3);
  assert.equal(JSON.stringify(film.door), door);
}
