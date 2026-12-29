import { light } from './light.mjs'; import { lock } from './lock.mjs'; import * as T from './print.mjs'; import { mesh, flat, book, felt, BOOK, ease } from './shape.mjs'; import { table, between, STOPS, FIRST, index } from './table.mjs'; import { PIECES, BOX } from './works.mjs'; import { read, grips } from './read.mjs';
const $ = (s) => document.querySelector(s), all = (s) => [...document.querySelectorAll(s)], test = location.search.includes('test'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const STORY = 'The dog ran after the cat and the cat ran up the tree and the tree was tall and the dog sat down and waited until the moon came up and the cat was still there so the dog went home and dreamt that he had caught it'.split(' ');
const canvas = $('#sun'), sun = light(canvas), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), part = (x, a, b) => clamp((x - a) / (b - a)), mix = (a, b, t) => a + (b - a) * t;
const LH = 1.75, MG = 1.6; let W = 0, H = 0, tall = false, words, sq, S = 0, U = 0, goal = 0, time = 0, cam, works, up = { z: 0 }, fly = null, lines = [], grip, tested = false;
// the scroll in units of .78 screens (U) runs the film (S), which waits twice, and then moves over the table: stop n lies at at(n)
const UNIT = .78, W0 = 20.35, WAIT = [[10.3, 1.35], [13.45, 1.5]], place = (n) => W0 + .85 + .95 * n, film = (u) => { for (const [f, l] of WAIT) { if (u > f) u = Math.max(f, u - l); } return u; }, wait = (i) => clamp((U - WAIT[i][0] - (i ? WAIT[0][1] : 0)) / WAIT[i][1]);
// the book: what it shows, how far it is open, and the pages in the air
const B = { word: 'cat', typed: false, at: 0, open: 0, f: 0, from: 0, to: 0, run: 1, pen: 0, shown: -1 };
const col = () => tall ? 2 : 5, row = () => tall ? 1 : 0, home = () => [col() * BOOK.dx, -row() * BOOK.dy];
const sheet = () => { const [x, y] = home(), w = sq.line * LH + 2 * MG, h = 16 * LH + 2 * MG; return tall ? { x: x - 1, y: y - 20 - h, w, h } : { x: x + 47, y: y - 1.4, w, h }; };

function layout() {
  W = innerWidth; H = $('#stage').clientHeight; tall = W / H < 1; const k = Math.min(devicePixelRatio || 1, +(window.DPR ?? 2)) * scale; canvas.width = Math.round(W * k); canvas.height = Math.round(H * k); bits(); B.shown = -1;
}
let scale = 1;
// where the camera looks: a rectangle on the table and the part of the window it should fill
const fit = ([x, y, w, h], [l, t, r, b], z = 0) => { const wide = Math.max(w / (r - l), h / (b - t) * W / H), high = wide * H / W; return { x: x + w / 2 + wide * (.5 - (l + r) / 2), y: y + h / 2 - high * (.5 - (t + b) / 2), w: wide, z }; };
function shots() {
  const [x, y] = home(), D = BOOK, s = sheet(), L = T.lineAt(B.at), hero = tall ? fit([0, y, 68.6, 59.4], [.055, .08, .945, .60]) : fit([0, y, 139.4, 28.6], [.028, .08, .972, .61]);
  const px = L.right ? x + L.x * D.page / 21 : x - (21 - L.x) * D.page / 21, spread = tall ? fit([L.right ? x - 1 : x - 21.6, y, 22.6, 28.6], [.0, .30, 1, .985], 1) : fit([x - 21.8, y, 43.4, 28.6], [.365, .10, 1.0, .96], 1), line = fit([px - .5, y + .3 + 28 - L.y - .5, 5.4, .8], tall ? [.05, .3, .95, .62] : [.27, .3, .73, .62], 2);
  const all = tall ? [-125 * D.dx, -230 * D.dy, 250 * D.dx, 400 * D.dy] : [-198 * D.dx, -130 * D.dy, 400 * D.dx, 250 * D.dy], field = tall ? fit(all, [.055, .34, .945, .98]) : fit(all, [.40, .11, .975, .95]);
  const last = tall ? fit([-29 * D.dx, -31 * D.dy, 60 * D.dx, 60 * D.dy], [0, .40, 1, 1]) : fit([-60 * D.dx, -44 * D.dy, 155 * D.dx, 88 * D.dy], [.40, 0, 1, 1]);
  const rows = tall ? fit([-1.1, y - 2 * D.dy + 1, 92, 6 * D.dy], [0, 0, 1, 1]) : fit([-1, y - 3 * D.dy + 1, 141, 4 * D.dy - 1], [0, .0, 1, 1]);
  const one = (() => { const p = works.pose(FIRST, FIRST, 0), k = 36.1 / D.w; return { x: x + (p.x - 5 * p.gx - 12) / k, y: y + (p.y - 1) / k, w: p.w / k, z: 0 }; })(), four = tall ? [s.x, s.y, s.w, s.h + 8.2] : [s.x - 9, s.y, s.w + 9, s.h], both = tall ? fit([x - 1, s.y + s.h - 12, 23.4, y + 28.6 - s.y - s.h + 12], [.06, .40, .94, 1]) : fit([x, y, s.x + s.w - x, 28.6], [.385, .11, .972, .95]);
  const paper = tall ? fit(four, [.07, .47, .93, .975]) : fit(four, [.42, .115, .97, .955]), push = paper;
  return [[0, hero], [.35, hero], [1, spread], [1.75, spread], [2.35, line], [3, line], [3.55, spread], [4.1, hero], [4.3, hero], [4.9, rows], [5.35, rows], [6.4, field], [7.1, field], [7.95, one], [8.15, one], [8.75, both], [8.95, both], [9.5, paper], [12, push], [12.6, one], [13.5, one], [14.95, last], [15.45, last], [16.5, one], [99, one]];
}
// the first wait: two rows of the same length, on two more sheets beside the first
const twins = () => { const s = sheet(); return tall ? [s.x, s.y - s.h * .9 - 92, s.w * .9, s.h * .9] : [s.x + s.w + 70, s.y, s.w, s.h]; }, twin = () => { const [a, b, w, h] = twins(); return tall ? fit([a, b, w * 2 + 6, h], [.05, .5, .95, .96]) : fit([a, b, w * 2 + 5, h], [.40, .115, .975, .955]); };
const board = () => { const [x, y] = home(); return tall ? [x + 32, y - 10] : [x + 96, y - 11]; }, bench = () => fit([...board(), ...BOX], works.region({ r: 0, c: 4 }));
function look() { const k = shots(); let i = 0; while (i + 2 < k.length && k[i + 1][0] <= S) i++; let c = between(k[i][1], k[i + 1][1], part(S, k[i][0], k[i + 1][0])); const v = wait(0); if (v > 0 && v < 1) c = between(c, twin(), part(v, 0, .24) * (1 - part(v, .76, 1))); const q = wait(1); if (q > 0 && q < 1) c = between(c, bench(), part(q, 0, .2) * (1 - part(q, .82, 1))); const far = Math.max(75, c.w * 2.2), w = c.w * far / (far - c.z); return { x: c.x, y: c.y, w, h: w * H / W, far }; }
const onScreen = (x, y, z = 0) => { const k = cam.far / (cam.far - z); return [((x - cam.x) * k / cam.w + .5) * W, (.5 - (y - cam.y) * k / cam.h) * H]; };

// small squares: where each one lands, and its place in the strip when all are pushed together
function bits() {
  if (!sq) return; const s = sheet(), d = new Float32Array(sq.sides.length * 8), len = sq.line; let x = 0, r = 0, u = 0;
  sq.sides.forEach((l, i) => { if (x + l / 2 > len) { x -= len; r++; } d.set([s.x + MG + x * LH, s.y + s.h - MG - (r + 1) * LH, l * LH, i, u * LH, l * l * LH, Math.sqrt(i / sq.sides.length), (i * 7.13) % 61], i * 8); x += l; u += l * l; }); sq.used = u; sun.bits(d);
}
const say = all('.say').map((e) => ({ e, at: e.dataset.at?.split(' ').map(Number), stop: e.dataset.stop && +e.dataset.stop })), titles = all('#names .row'), names = all('#names .step'), open = all('#names .open'), tabs = all('#steps button');
const ANCHOR = [6.75, 10.95, 12.8, 14.3, 15.6, 19.8], FROM = [6.2, 10.42, 11.9, 13.55, 14.88, 16.4];   // where the film tells each of the six steps
let view = { a: -1, b: -1, t: 0 };
const stop = (n) => n < 0 ? FIRST : STOPS[n];
// what the camera sees of the table: between which two stops, and how far
function where() {
  if (fly) { const { a, b, via, t } = fly; return !via ? { a, b, t } : t < .5 ? { a, b: 0, t: t * 2 } : { a: 0, b, t: t * 2 - 1 }; }
  if (U < place(0)) return { a: -1, b: 0, t: part(U, W0 + .1, place(0) - .2) }; const n = Math.min(STOPS.length - 1, (U - place(0)) / .95), a = Math.min(STOPS.length - 2, Math.floor(n)); return { a, b: a + 1, t: part(n - a, .26, .74) };
}
const shown = (n) => (view.a === n ? 1 - part(view.t, 0, .22) : 0) + (view.b === n ? part(view.t, .78, 1) : 0);
function overlay() {
  const onTable = U >= W0, s = onTable ? stop(view.t < .5 ? view.a : view.b) : null;
  for (const { e, at, stop: n } of say) { const v = n === undefined ? Math.min(part(U, at[0] - .16, at[0]), 1 - part(U, at[1], at[1] + .16)) : onTable ? shown(n) : 0, late = n === undefined ? U < (at[0] + at[1]) / 2 : view.b === n; e.style.opacity = v; e.style.visibility = v > 0 ? 'visible' : 'hidden'; e.style.translate = `0 ${(late ? 1 - v : v - 1) * 22}px`; if (v > 0) for (const f of e.lines ?? []) f(); }
  { const near = onTable && s.c !== undefined && s !== FIRST && !fly && Math.max(1 - view.t, view.t) > .8; grip(works.live[near ? s.r : 1], PIECES[near ? s.r : 1], (b) => works.on(s.r, s.c, b), near); }
  $('header').classList.toggle('away', U > .5);
  // the six steps as tabs: in the film and on every sheet
  const c = onTable ? s === FIRST ? 5 : s.c : U > FROM[0] ? FROM.findLastIndex((f) => U >= f) : undefined; $('#steps').classList.toggle('on', c !== undefined); tabs.forEach((e, i) => { e.classList.toggle('on', i === c); e.ariaCurrent = i === c ? 'step' : null; });
  // the names on the table, and the sheets to touch
  const far = onTable ? shown(0) : 0, row = onTable && s.c === undefined && s.r ? shown(index(s.r)) : 0, v = Math.max(far, row); $('#names').style.opacity = v; $('#names').style.visibility = v > 0 ? 'visible' : 'hidden'; if (v <= 0) return;
  const r0 = far ? 0 : s.r, k = tall ? 6 : 10; names.forEach((e, i) => { const [x, y] = works.on(r0, i); e.style.transform = `translate(${x}px,${y - (tall ? 16 : 22)}px)`; });
  titles.forEach((e, i) => { const [x, y] = works.on(i, 0); e.style.visibility = far ? '' : 'hidden'; e.style.transform = `translate(${x}px,${y - (i ? 0 : tall ? 18 : 24)}px) translateY(-100%) translateY(-7px)`; });
  open.forEach((e) => { const r = +e.dataset.r, [x, y, w, h] = works.on(r, +e.dataset.c); e.style.visibility = v > .9 && (far || r === s.r) ? '' : 'hidden'; e.style.transform = `translate(${x - k}px,${y - k}px)`; e.style.width = `${w + 2 * k}px`; e.style.height = `${h + 2 * k}px`; });
}
const nice = (p) => { if (p < 1e-9) return 'less than 1\u00a0in a\u00a0billion'; if (p >= .0095) return `${Math.round(p * 100)}\u00a0in\u00a0100`; const n = 1 / p, d = 10 ** (Math.floor(Math.log10(n)) - 1); return `1\u00a0in\u00a0${(Math.round(n / d) * d).toLocaleString('en')}`; };
function choose(w, typed) {
  w = w.trim().toLowerCase().replace(/[^a-z]/g, '') || 'cat'; let start = w, hit = words.find(w); while (!hit.exact && start.length > 2) hit = words.find(start = start.slice(0, -1)); if (!hit.exact) hit = words.find(start = w);
  const { at, exact } = hit; B.word = w; B.typed = typed; B.at = at; sun.cover(5, T.cover(w)); $('#gap').classList.add('full'); $('#word').value = '';
  const p = exact ? nice(words.chance(at)) : '', guess = `Its own first guess is cat, ${nice(words.chance(words.find('cat').at))}.`; $('#yours').textContent = !exact ? `No “${w}”.` : `${start}${start === w ? '' : ' …'}: ${p}.`;
  $('#odds').textContent = !exact ? `The language model does not know this word. ${guess}` : start !== w ? `The model writes “${w}” in pieces, so its book has only the beginning, with this chance. ${guess}` : words.rank[at] === 1 ? 'That is how likely a language model finds this word here. No other word is given more.' : `That is how likely a language model finds your word here. ${guess}`;
  B.from = B.f; B.to = (T.lineAt(at).page + 1) / (words.list.length / T.PAGE.n + 1); B.run = B.open > .5 ? 0 : 1; if (B.open <= .5) B.f = B.to; B.pen = 0; B.shown = -1;
}
function prints() { // the two open pages, and the close view of the line
  if (B.shown === B.at) return; B.shown = B.at; const L = T.lineAt(B.at), l = L.page - (L.page % 2), k = tall ? 62 : 74; sun.ink('left', T.page(words, l, k, undefined, B.at)); sun.ink('right', T.page(words, l + 1, k, undefined, B.at));
  const w = tall ? 9 : 14, h = tall ? 17 : 10, x = clamp(L.x + 2.2 - w / 2, 0, 21 - w), y = clamp(L.y - h * (tall ? .46 : .46), 0, 28 - h), c = Math.min(canvas.width / (tall ? 6 : 11.6), 4096 / w, 4096 / h, 260); sun.ink('close', T.page(words, L.page, c, [x, y, w, h], B.at)); B.close = [x / 21, y / 28, w / 21, h / 28]; B.pens = [L.x / 21, (L.y - .07) / 28, L.w, 0]; B.side = L.right ? 1 : 0;
}
function step(dt) {
  time += dt; S = film(U); up.z += ((up.on && !fly ? 5 : 0) - up.z) * (1 - Math.exp(-dt * 14)); if (fly && (fly.t += dt / (fly.via ? 1.9 : fly.near ? .55 : 1.15)) >= 1) fly = null;
  view = where(); if (U >= W0) works.step(dt, stop(view.t < .5 ? view.a : view.b), mix(...[view.a, view.b].map((n) => stop(n).c === undefined ? 0 : 1), ease(view.t)));
  { const v = wait(1), L = works.live[0]; if (v > .16 && v < 1) { if (!tested) { tested = true; L.go(4); } L.step(dt); } else if (v <= 0) tested = false; }
  const want = S > .62 && S < 3.75 ? 1 : 0; B.open = clamp(B.open + Math.sign(want - B.open) * dt / (want ? .95 : .8)); if (want && B.open < .02) { B.from = 0; B.run = 0; }
  if (want && B.open > .35 || B.run > 0) B.run = clamp(B.run + dt / 1.7); B.f = mix(B.from, B.to, ease(B.run)); B.pen = clamp(B.pen + (B.run > .92 && want ? dt / .55 : -dt * 3 * (want ? 0 : 1)));
  if (S > 1) B.down = true; if (B.down && S < .12 && B.open < .02) { Object.assign(B, { down: false, typed: false, auto: 0 }); $('#gap').classList.remove('full'); }   // back at the start: the last book is empty again
  if (!B.typed && S > .16 && !B.auto && !$('#word').value) { B.auto = 1; } if (B.auto && B.auto < 40) { B.auto += dt * 9; const n = Math.floor(B.auto); if (n <= 4) { $('#word').value = 'cat'.slice(0, n - 1); $('#gap').classList.add('full'); } else if (document.activeElement !== $('#word')) { B.auto = 99; choose('cat', false); } }
}
function draw() {
  if (U >= W0) { $('#gap').style.visibility = 'hidden'; const p = works.pose(stop(view.a), stop(view.b), view.t); works.draw(p, calm ? 0 : time, up); overlay(); return; }
  prints(); cam = look(); const D = BOOK, [x, y] = home(), s = sheet(), ppc = canvas.width / cam.w, lift = 2 * Math.sin(ease(B.open) * Math.PI), z = lift + .02; mesh.start();
  const fly = []; if (B.run > 0 && B.run < 1 && B.open > .3) { const n = Math.round(6 + 26 * Math.abs(B.to - B.from)), on = B.to >= B.from; for (let j = 0; j < n; j++) { const a = clamp((B.run * 1.5 - j / n * .95) / .55); fly.push([on ? a : 1 - a, j === n - 1]); } }
  flat(cam.x - cam.w, cam.y - cam.h, cam.w * 2, cam.h * 2, 0, 0);
  const away = S > 11.9, inTable = S > 7.2 && S < 12.75, clear = S < 7.1 ? 92 * ease(part(S, .45, .98)) * (1 - ease(part(S, 3.6, 4.1))) : S < 12.7 ? ease(part(S, 7.15, 7.95)) * 330 : (1 - ease(part(S, 12.95, 13.9))) * 330;
  const gone = S > 9 && S < 12.6 ? (tall ? -75 : -90) * ease(part(S, 9.05, 9.5)) * (1 - ease(part(S, 12.05, 12.55))) : 0;
  if (ppc > .9 && !(S > 14.4 && S < 15.35)) { book({ x: x + gone, y, z, o: B.open, f: B.f, flights: fly, loose: B.run < .8 && B.open > .02, word: S > 14.4 ? 52 : B.word && ($('#gap').classList.contains('full') && !$('#word').value) ? 5 : -1 });
    if (B.pen > 0 && B.open > .9) { const L = T.lineAt(B.at), px = (L.right ? x + L.x / 21 * D.page : x - (21 - L.x) / 21 * D.page), t = ease(B.pen), rest = ease(part(S, 1.9, 2.35)) ; felt(px + (L.w + .25) * t * .96 + .1 + rest * 1.4, y + .3 + 28 - L.y + .05 + rest * .55, z + (L.right ? 1 - B.f : L.x + L.w > 11 ? Math.max(B.f, 1 - B.f) : B.f) * D.t + .3 + (1 - part(B.pen, 0, .1)) * 3, -.5); } }
  const slipIn = ease(part(S, 12.35, 12.85)); if (slipIn > 0 && S < 14.4) { const k = .66, w = 25.6 * k, h = 4.6 * k; flat(x + 1.2 + (1 - slipIn) * 60, y + 15.5 - (1 - slipIn) * 5, w, h, D.t + .16 + 3 * Math.sin(slipIn * Math.PI), 6, [-1, 0, 0], -.044 + (1 - slipIn) * .5, [0, 0, 1, 1], .35); }
  if (inTable) {
    flat(s.x, s.y, s.w, s.h, .02, 5, [0, 0, 0], 0, [0, s.h, s.w, 0]); const names = [48, 49, 50, 51]; let py = s.y + s.h - MG, pxx = s.x + .4;
    sq.four.forEach(([, l], j) => { const a = l * LH, t = part(S, 8.2 + j * .13, 8.62 + j * .13), e = 1 - (1 - t) ** 3; let tx, ty; if (tall) { tx = pxx; ty = s.y + s.h + 1.3; pxx += a + .75; } else { py -= a; tx = s.x - 2.2 - a; ty = py; py -= .6; } if (t <= 0) return; const fx = tall ? x + 8 : x + 15, fy = tall ? y + 2 : y + 12; flat(mix(fx, tx, e), mix(fy, ty, e), a, a, .06 + 4 * Math.sin(Math.PI * t ** .8), 9, [names[j], j, 0], (1 - e) * (j % 2 ? -2.2 : 2.6) + [.02, -.025, .012, -.02][j], [0, 0, 1, 1], .1); });
    const rest = (sq.area - sq.used) * LH, v = ease(part(S, 10.75, 10.95)); if (v > 0 && rest > 0) flat(s.x + MG + sq.used * LH, s.y + s.h - MG - LH, rest * v, LH, .08, 9, [-1, 3, 0]);
  }
  if (wait(0) > 0 && wait(0) < 1) { const [a, b, w, h] = twins(), l = LH * w / s.w, g = MG * w / s.w, t = ease(part(wait(0), .22, .5)); for (const i of [0, 1]) { const o = a + i * (w + (tall ? 6 : 5)); works.sheet(o, b, w, h, l, g, () => (i ? .03 : 1), t); works.print('long', o + w / 2, b + 2.4, w / 34, .5, i ? .02 : -.025); } }
  let heaps; { const v = wait(1); if (v > 0 && v < 1) { const [a, b] = board(); heaps = works.piece(0, 4, a, b, time, true); } }
  const m = mesh.end(), far = cam.far, halfW = cam.w / 2, halfH = cam.h / 2, F = tall ? { c0: -125, c1: 125, r0: S > 13.5 ? -28 : -170, r1: 230 } : { c0: S > 13.5 ? -60 : -198, c1: 202, r0: -120, r1: 130 };
  const gather = part(S, 15.35, 16.4), X = cam.x, Y = cam.y, pad = S < 7.95 && S > 7.1 || clear > 0 ? 9 : 1, c0 = Math.max(F.c0, gather > 0 ? col() - 104 : Math.floor((X - halfW) / D.dx) - pad), c1 = Math.min(F.c1, gather > 0 ? col() + 105 : Math.ceil((X + halfW) / D.dx) + pad), r0 = Math.max(F.r0, gather > 0 ? row() - 104 : Math.floor(-(Y + halfH) / D.dy) - pad), r1 = Math.min(F.r1, gather > 0 ? row() + 105 : Math.ceil(-(Y - halfH) / D.dy) + pad);
  const slips = S < 13.4 ? 0 : ease(part(S, 13.7, 14.9)), field = clear >= 329 || gather >= 1 ? null : { span: [c0, r0, c1 - c0, r1 - r0], fold: tall ? [3, 13] : [449, 449], come: part(S, 4.25, 6.1), lead: tall ? [3, 2] : [6, 1], stories: STORY.length, slips, clear, gather, hide: ppc > .9 && S < 14.4 || S > 15.35 ? col() : -9999, heart: [col(), row()] };
  sun.draw({ cam: [cam.x, cam.y, 2 / cam.w, 2 / cam.h], far, ppc, mesh: m.data, runs: m.runs, heaps, top: Math.max(m.top, heaps ? 4 : 0, field ? 3.7 + (slips > 0 && slips < 1 || gather > 0 ? 3 : 0) + (S > 4.25 && S < 6.1 ? 30 : 0) : 0) + .05, time: calm ? 0 : time, leaves: 1, field,
    bits: inTable && S > 8.25 ? { from: tall ? [x + 3, y - 1, 15, 3] : [x + 17, y + 3, 5, 21], fall: part(S, 8.35, 9.65), push: part(S, 10.4, 10.95), line: LH, base: [s.x + MG, s.y + s.h - MG - LH] } : null,
    set: { closeAt: B.close, closeSide: B.side, pen: B.pens, penOn: ease(B.pen), rows: [MG, MG, LH, sq.line * LH], dustOn: part(S, 9.15, 9.7), swept: part(S, 10.4, 10.7) } });
  overlay();
  // the empty cover is a real field for typing
  const g = $('#gap'), free = S < .45 && B.open < .02; g.style.visibility = free ? 'visible' : 'hidden'; if (free) { const [l, t] = onScreen(x, y + D.h, D.t), [r, b] = onScreen(x + D.w, y, D.t), k = (r - l) / D.w, v = $('#word').value; ruler.font = `700 100px ${T.FACE}`; const len = ruler.measureText(v).width / 100 * .955, fs = Math.min(7.9, 18.6 / Math.max(.1, len)) * k; g.style.width = `${r - l}px`; g.style.height = `${b - t}px`; g.style.transform = `translate(${l}px,${t}px)`; g.style.fontSize = `${fs}px`; $('#word').style.padding = `${(b - t) - 2.1 * k - fs * .86}px 0 0 ${1.25 * k}px`; const c = g.querySelector('i').style; c.left = `${1.3 * k}px`; c.width = `${.75 * k}px`; c.height = `${6 * k}px`; c.top = `${(b - t) - 2.1 * k - 6 * k}px`; }
}
const ruler = document.createElement('canvas').getContext('2d');
const scrolled = () => { goal = scrollY / H / UNIT; $('header').classList.toggle('cream', scrollY > $('#track').offsetHeight - 50); }, still = () => scrollY > $('#track').offsetHeight;
// ways to jump: a short way is scrolled, on the table the camera flies, everything else goes through a short pause of plain blue
const land = (u) => { goal = U = u; scrollTo({ top: Math.round(u * UNIT * H), behavior: 'instant' }); };
async function jump(u) { if (Math.abs(u - U) < 2.3 && !still()) return scrollTo({ top: u * UNIT * H, behavior: calm ? 'instant' : 'smooth' }); const o = { duration: 240, fill: 'forwards', easing: 'ease' }; await $('#veil').animate([{ opacity: 1 }], o).finished; fly = null; land(u); await new Promise((r) => setTimeout(r, 60)); $('#veil').animate([{ opacity: 0 }], { ...o, duration: 420 }); }
function visit(n) { works.load(); if (U < W0 || still()) return jump(place(n)); const a = view.t < .5 ? view.a : view.b, [p, q] = [stop(a), stop(n)]; if (a === n) return; if (!calm) fly = { a, b: n, t: 0, via: a > 0 && n > 0 && p.r !== q.r, near: p.r && p.r === q.r && p.c !== undefined && q.c !== undefined }; land(place(n)); }
const show = (r, c) => r ? visit(index(r, c)) : jump(ANCHOR[c]), row_ = () => U >= W0 ? stop(view.t < .5 ? view.a : view.b).r ?? 0 : 0;
let last = 0, slow = 0; function frame(t) { const dt = Math.min(.05, (t - last) / 1000 || .016); last = t; U += (goal - U) * (1 - Math.exp(-dt * (calm ? 60 : 9))); if (Math.abs(goal - U) < .0004) U = goal; if (!still()) { if (U > 4) works.load(); step(dt); draw(); slow = dt > .03 ? slow + 1 : Math.max(0, slow - .5); if (slow > 25 && scale > .55) { scale *= .8; slow = 0; layout(); } } requestAnimationFrame(frame); }
lock($('#lock'));
// addresses of the page before this one lead to the same work here
const OLD = [[/^majority/, 1], [/^memory/, 8], [/^drift/, 15], [/^(distillation|current)/, 0], [/^(natural-gradient|urban-microregions|gain-graphs|spectral-bounds|interaction-dynamics|published)/, 'papers']], old = OLD.find(([was]) => was.test(location.hash.slice(1)))?.[1];
(async () => {
  if (!sun) { document.body.classList.add('still'); return; }
  const w = $('#works'); w.removeAttribute('id'); $('#stage').scrollTop = 0; // the link to it is a flight of the camera now
  let dots; [words, sq, works] = await Promise.all([T.words(), fetch('data/squares.json').then((r) => r.json()), table(sun, () => W, () => H)]);
  dots = new Float32Array(192 * 16); sq.rows.forEach((r, i) => dots.set(r, i * 192)); sun.dust(192, 16, dots);
  sun.covers(512, 684, 53); STORY.forEach((w, i) => sun.cover(i, T.cover(w), false)); sq.four.forEach(([w], i) => sun.cover(48 + i, T.square(w), false)); sun.cover(52, T.cover('a novel'));
  for (const e of all('.live')) { const r = +e.dataset.r, p = e.closest('.say'); (p.lines ??= []).push(read(e, works.live[r], PIECES[r])); } grip = grips($('#grips'));
  layout(); choose('cat', false); $('#gap').classList.remove('full'); B.f = B.to; sun.ink('loose', T.page(words, 31, 40)); sun.ink('slip', T.slip([...sq.four.map(([w, l]) => [w, (l * l * .0342818).toFixed(3).slice(1)]), ['all others', '182 long']]));
  addEventListener('resize', layout); addEventListener('scroll', scrolled, { passive: true }); $('#gap').addEventListener('submit', (e) => { e.preventDefault(); $('#word').blur(); });
  $('#word').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } }); $('#word').addEventListener('input', () => { B.auto = 99; $('#gap').classList.toggle('full', !!$('#word').value); }); $('#word').addEventListener('blur', () => { if (!$('#word').value) return; choose($('#word').value, true); if (U < .9) scrollTo({ top: 1.2 * UNIT * H, behavior: calm ? 'instant' : 'smooth' }); });
  open.forEach((e) => { const at = { r: +e.dataset.r, c: +e.dataset.c }; for (const [k, on] of [['pointerenter', 1], ['focus', 1], ['pointerleave', 0], ['blur', 0]]) e.addEventListener(k, () => Object.assign(up, on ? at : {}, { on })); e.addEventListener('click', () => { up.on = 0; show(at.r, at.c); }); });
  tabs.forEach((e, c) => e.addEventListener('click', () => show(row_(), c))); titles.forEach((e, r) => e.firstChild.addEventListener('click', () => r ? visit(index(r)) : jump(ANCHOR[0])));
  $('a[href="#works"]').addEventListener('click', (e) => { e.preventDefault(); visit(0); }); $('a[href="#top"]').addEventListener('click', (e) => { e.preventDefault(); jump(0); });
  addEventListener('keydown', (e) => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d || e.target.matches('input') || e.altKey || e.metaKey || e.ctrlKey || still()) return; e.preventDefault(); if (U >= place(0) - .3) { const n = (view.t < .5 ? view.a : view.b) + d; return n < 0 ? jump(ANCHOR[5]) : n < STOPS.length ? visit(n) : 0; } const list = [0, 1.4, 2.7, 5.2, 8.65, 9.9, 18, ...ANCHOR, place(0)].sort((a, b) => a - b), next = d > 0 ? list.find((u) => u > U + .45) : list.findLast((u) => u < U - .45); if (next !== undefined) jump(next); });
  const idle = window.requestIdleCallback ?? ((f) => setTimeout(f, 60)), warm = () => works.warm() ? idle(warm) : works.load(); if (!test) idle(warm);
  scrolled(); U = goal; S = film(U); if (location.hash === '#works') land(place(0)); else if (old >= 0) land(place(old)); else if (old) $(`#${old}`).scrollIntoView(); if (test) { await works.load(); Object.assign(window, { at(u, sec = 0) { fly = null; goal = U = u; S = film(u); if (S > 3.8 || S < .6) { B.open = 0; B.pen = 0; B.run = 1; B.f = B.to; } if (S > .3 && !B.typed && B.auto !== 99) { B.auto = 99; choose('cat', false); } if (!sec) step(0); for (let i = 0; i < sec * 60; i++) step(1 / 60); draw(); }, stopAt(n, sec = 6) { at(place(n) - .95, .1); at(place(n), sec); }, place, pageB: B, choose, step, draw, look, visit, works, PIECES, show }); } else requestAnimationFrame(frame);
  window.ready = true; document.body.classList.remove('still');
})();
