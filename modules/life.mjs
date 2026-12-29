// One work is one set of papers. A step says where each paper should lie; a hand (a slider, or the finger) changes numbers in that step; the papers glide after both.
import { flock, follow } from './flock.mjs'; import { kit, print, size, clamp, ease } from './kit.mjs';
export function life(P) {
  const M = P.cards.length, L = { c: -1, h: {}, t: 0, auto: false, held: null, lift: '', n: P.n };
  L.f = flock(P.n + M, P.n); L.s = follow({ ...Object.fromEntries([0, 1, 2, 3, 4, 5].map((i) => [`s${i}`, 0])), ...P.follow }, 6);
  const plan = () => { P.set?.(L.c, L.h, L); L.f.plan((i, put) => {
    const up = L.lift && (i < P.n ? P.group?.(i, L.c) : P.tag?.[P.cards[i - P.n]]) === L.lift ? 2.4 : 0, lay = up ? (x, y, w, h, o = {}) => put(x, y, w, h, { ...o, z: (o.z ?? 0) + up }) : put;
    if (i < P.n) P.lay(L.c, L.h, i, lay); else { const name = P.cards[i - P.n], a = P.spread(L.c, L.h)[name]; if (a) { const [w, h] = size(name), k = a[2]?.k ?? 1; lay(a[0] + w * k / 2, a[1] + h * k / 2, w * k, h * k, { turn: a[2]?.rest ?? 0, z: a[2]?.z ?? 0 }); } } }); };
  const aims = () => { for (let i = 0; i < 6; i++) L.s.aim[`s${i}`] = i === L.c ? 1 : 0; Object.assign(L.s.aim, P.aims?.(L.c, L.h)); };
  return Object.assign(L, {
    // lie ready at step c, with the hand at its end
    rest(c) { L.c = c; L.h = { ...P.end(c) }; L.t = 99; L.auto = false; plan(); L.f.jump(); aims(); L.s.jump(); return L; },
    // go to step c: the papers leave one after the other
    go(c) { const from = L.c; L.c = c; L.h = { ...L.h, ...P.start(c) }; L.t = 0; L.auto = !!P.play(c); plan(); L.f.go((i) => i < P.n ? P.hold?.(from, c, i) ?? 0 : .12); aims(); },
    // the same step again from its beginning
    again() { L.h = { ...L.h, ...P.start(L.c) }; L.t = .4; L.auto = !!P.play(L.c); plan(); L.f.keep(); aims(); },
    hand(v) { Object.assign(L.h, v); L.auto = false; L.touch = 0; P.touched?.(L.c, L.h); plan(); L.f.keep(); aims(); },
    raise(tag) { if (L.lift === tag) return; L.lift = tag; plan(); L.f.keep(); },
    step(dt) { L.t += dt; if (L.auto) { const p = P.play(L.c), e = clamp((L.t - p[0]) / p[1]); if (e > 0 && P.path?.[L.c]) { Object.assign(L.h, P.path[L.c](e)); plan(); L.f.keep(); aims(); } else if (e > 0) { const a = P.start(L.c), b = P.end(L.c); for (const k in b) L.h[k] = typeof b[k] !== 'number' ? (e >= 1 ? b[k] : a[k]) : a[k] + (b[k] - a[k]) * (p[2] ? e : ease(e)); plan(); L.f.keep(); aims(); } if (e >= 1) L.auto = false; } else if (P.later?.(L.c, L.h, L.touch = (L.touch ?? 0) + dt)) { plan(); L.f.go(P.after); } L.f.step(dt); L.s.step(dt); },
    // gives back the heaps of measured points that lie on its board
    draw(x, y, now) { const heaps = [], one = (i, a, b, w, h, turn, side, z) => { if (i < P.n) return P.face(L, i, a, b, w, h, turn, side, z + .14, now); const c = P.cards[i - P.n], own = P.boards?.[c]; if (own) heaps.push(...own(L, a, b, turn, z + .06) ?? []); else print(c, a, b, w, h, z + .06, turn, P.flat?.includes(c) ? 0 : .16); };
      kit.at(x, y); L.f.each((...p) => p[0] >= P.n && one(...p)); P.under?.(L, now); L.f.each((...p) => p[0] < P.n && one(...p)); P.over?.(L, now); return heaps; },
  });
}
