import { light } from './light.mjs'; import { lock } from './lock.mjs'; import * as T from './print.mjs'; import { mesh, flat, book, felt, BOOK, ease } from './shape.mjs'; import { table, between, pool, STOPS, index } from './table.mjs'; import { PIECES, BOX } from './works.mjs'; import { PIC, REST, LAP, pictures } from './four.mjs'; import { read, grips } from './read.mjs';
const $ = (s) => document.querySelector(s), all = (s) => [...document.querySelectorAll(s)], test = location.search.includes('test'), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const STORY = 'The dog ran after the cat and the cat ran up the tree and the tree was tall and the dog sat down and waited until the moon came up and the cat was still there so the dog went home and dreamt that he had caught it'.split(' ');
const canvas = $('#sun'), sun = light(canvas), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), part = (x, a, b) => clamp((x - a) / (b - a)), mix = (a, b, t) => a + (b - a) * t;
const LH = 1.75, MG = 1.6; let W = 0, H = 0, tall = false, words, sq, S = 0, U = 0, goal = 0, time = 0, cam, works, fly = null, grip, tested = false;
// The first page (room -1) shows the four questions. Each question has a room of its own, and in a room the scroll, in units of .78 screens (U), runs from the opening picture to the last step:
// in the first room it runs the film (S), which waits twice, in the others it goes from stop to stop, and stop n lies at place(n)
const UNIT = .78, W0 = 30, WAIT = [[10.3, 1.35], [13.45, 1.5]], place = (n) => W0 + 1 + .95 * n, ROOMS = ['words', 'vote', 'photos', 'trust'], RANGE = [[-1.25, 19.85], ...[1, 2, 3].map((r) => [place(index(r)), place(index(r, 5))])];
let room = -1, trip = null, V = 1;   // V: how much of the window is not covered by the bars of a phone browser
const clock = [...REST], lift = [0, 0, 0, 0], start = () => RANGE[room]?.[0] ?? 0, far = () => (room < 0 ? 0 : RANGE[room][1] - RANGE[room][0]); let over = -1;
const film = (u) => { for (const [f, l] of WAIT) { if (u > f) u = Math.max(f, u - l); } return u; }, wait = (i) => clamp((U - WAIT[i][0] - (i ? WAIT[0][1] : 0)) / WAIT[i][1]);
// the book: what it shows, how far it is open, and the pages in the air
const B = { word: 'cat', typed: false, at: 0, open: 0, f: 0, from: 0, to: 0, run: 1, pen: 0, shown: -1 };
const col = () => tall ? 2 : 5, row = () => tall ? 1 : 0, home = () => [col() * BOOK.dx, -row() * BOOK.dy];
const sheet = () => { const [x, y] = home(), w = sq.line * LH + 2 * MG, h = 16 * LH + 2 * MG; return tall ? { x: x - 1, y: y - 20 - h, w, h } : { x: x + 47, y: y - 1.4, w, h }; };

function layout() {
  W = innerWidth; H = $('#stage').clientHeight; tall = W / H < 1; const k = Math.min(devicePixelRatio || 1, +(window.DPR ?? 2)) * scale; canvas.width = Math.round(W * k); canvas.height = Math.round(H * k); bits(); B.shown = -1; for (const { e } of say) { for (const f of e.lines ?? []) f(); if (e.matches('.full')) continue; const l = [...e.children].findLast((q) => q.offsetHeight); foot.set(e, e.offsetTop + l.offsetTop + l.offsetHeight); } $('#track').style.height = room < 0 ? '' : `${Math.round(far() * UNIT * H + H)}px`;
}
// the place that a picture has in the text: left, top, right and bottom as parts of the window. The fade of the text does not move it
const spot = (e) => { let x = 0, y = 0; for (let q = e; q && q.id !== 'stage'; q = q.offsetParent) { x += q.offsetLeft; y += q.offsetTop; } return [x / W, y / H, (x + e.offsetWidth) / W, (y + e.offsetHeight) / H]; }, pics = all('#home .pic'), openings = all('.ask .pic'), opening = (r) => spot(openings[r]), foot = new Map();   // foot: where the text of a step ends, below which its papers have room on a phone
let scale = 1;
// where the camera looks: a rectangle on the table and the part of the window it should fill
const fit = ([x, y, w, h], [l, t, r, b], z = 0, light = [l, t, r, b]) => { const wide = Math.max(w / (r - l), h / (b - t) * W / H), high = wide * H / W; return { x: x + w / 2 + wide * (.5 - (l + r) / 2), y: y + h / 2 - high * (.5 - (t + b) / 2), w: wide, z, pool: pool(light) }; };
function shots() {
  const [x, y] = home(), D = BOOK, s = sheet(), L = T.lineAt(B.at), hero = tall ? fit([0, y, 68.6, 59.4], [.055, 54 / H, .945, films[1].offsetTop / H - .02]) : fit([0, y, 139.4, 28.6], [.028, .08, .972, .61]);
  const px = L.right ? x + L.x * D.page / 21 : x - (21 - L.x) * D.page / 21, low = (i) => under(films[i]), spread = tall ? fit([L.right ? x - 1 : x - 21.6, y, 22.6, 28.6], [0, low(2)[1], 1, V - .01], 1) : fit([x - 21.8, y, 43.4, 28.6], [.365, .10, 1.0, .96], 1), line = fit([px - .5, y + .3 + 28 - L.y - .5, 5.4, .8], tall ? [.05, .3, .95, .62] : [.27, .3, .73, .62], 2, [0, 0, 1, 1]);
  const all = tall ? [-125 * D.dx, -230 * D.dy, 250 * D.dx, 400 * D.dy] : [-198 * D.dx, -130 * D.dy, 400 * D.dx, 250 * D.dy], field = tall ? fit(all, low(5)) : fit(all, [.40, .11, .975, .95]);
  const last = tall ? fit([-29 * D.dx, -31 * D.dy, 60 * D.dx, 60 * D.dy], [0, low(12)[1], 1, 1]) : fit([-60 * D.dx, -44 * D.dy, 155 * D.dx, 88 * D.dy], [.40, 0, 1, 1]);
  const rows = tall ? fit([-1.1, y - 2 * D.dy + 1, 92, 6 * D.dy], [0, 0, 1, 1]) : fit([-1, y - 3 * D.dy + 1, 141, 4 * D.dy - 1], [0, .0, 1, 1]);
  const single = (i) => fit([x - 12 * D.w / 36.1, y - D.w / 36.1, BOX[0] * D.w / 36.1, BOX[1] * D.w / 36.1], tall ? low(i) : works.region({ r: 0, c: 5 })), one = single(6), five = single(10), novel = single(13), first = fit([...above(), ...PIC], opening(0)), four = tall ? [s.x, s.y, s.w, s.h + 8.2] : [s.x - 9, s.y, s.w + 9, s.h], both = tall ? fit([x - 1, s.y + s.h - 12, 23.4, y + 28.6 - s.y - s.h + 12], [.06, low(6)[1], .94, V]) : fit([x, y, s.x + s.w - x, 28.6], [.385, .11, .972, .95]);
  const paper = tall ? fit(four, low(7)) : fit(four, [.42, .115, .97, .955]), push = tall ? fit(four, low(9)) : paper;
  return [[-1.25, first], [-.85, first], [-.05, hero], [.35, hero], [1, spread], [1.75, spread], [2.35, line], [3, line], [3.55, spread], [4.1, hero], [4.3, hero], [4.9, rows], [5.35, rows], [6.4, field], [7.1, field], [7.95, one], [8.15, one], [8.75, both], [8.95, both], [9.5, paper], [12, push], [12.6, five], [13.5, five], [14.95, last], [15.45, last], [16.5, novel], [99, novel]];
}
const above = () => { const [, y] = home(); return tall ? [10, y + 175] : [45, y + 130]; };   // the picture that opens the first room lies above the books
// the first wait: two rows of the same length, on two more sheets beside the first
const twins = () => { const s = sheet(); return tall ? [s.x, s.y - s.h * .9 - 92, s.w * .9, s.h * .9] : [s.x + s.w + 70, s.y, s.w, s.h]; }, twin = () => { const [a, b, w, h] = twins(); return tall ? fit([a, b, w * 2 + 6, h], under(films[8])) : fit([a, b, w * 2 + 5, h], [.40, .115, .975, .955]); };
const board = () => { const [x, y] = home(); return tall ? [x + 32, y - 10] : [x + 96, y - 11]; }, bench = () => fit([...board(), ...BOX], works.region({ r: 0, c: 4 }));
function look() { const k = shots(); let i = 0; while (i + 2 < k.length && k[i + 1][0] <= S) i++; let c = between(k[i][1], k[i + 1][1], part(S, k[i][0], k[i + 1][0])); const v = wait(0); if (v > 0 && v < 1) c = between(c, twin(), part(v, 0, .24) * (1 - part(v, .76, 1))); const q = wait(1); if (q > 0 && q < 1) c = between(c, bench(), part(q, 0, .2) * (1 - part(q, .82, 1))); const far = Math.max(75, c.w * 2.2), w = c.w * far / (far - c.z); return { x: c.x, y: c.y, w, h: w * H / W, far, pool: c.pool }; }
const onScreen = (x, y, z = 0) => { const k = cam.far / (cam.far - z); return [((x - cam.x) * k / cam.w + .5) * W, (.5 - (y - cam.y) * k / cam.h) * H]; };

// small squares: where each one lands, and its place in the strip when all are pushed together
function bits() {
  if (!sq) return; const s = sheet(), d = new Float32Array(sq.sides.length * 8), len = sq.line; let x = 0, r = 0, u = 0;
  sq.sides.forEach((l, i) => { if (x + l / 2 > len) { x -= len; r++; } d.set([s.x + MG + x * LH, s.y + s.h - MG - (r + 1) * LH, l * LH, i, u * LH, l * l * LH, Math.sqrt(i / sq.sides.length), (i * 7.13) % 61], i * 8); x += l; u += l * l; }); sq.used = u; sun.bits(d);
}
const say = all('.say').map((e) => ({ e, at: e.dataset.at?.split(' ').map(Number), stop: e.dataset.stop && +e.dataset.stop })), tabs = all('#steps button');
const ANCHOR = [6.75, 10.95, 12.8, 14.3, 15.6, 19.8], FROM = [6.2, 10.42, 11.9, 13.55, 14.88, 16.4];   // where the film tells each of the six steps
const steps_ = say.filter((s) => s.stop !== undefined).map((s) => s.e), films = say.filter((s) => s.at).map((s) => s.e), under = (e) => [.035, (foot.get(e) + 14) / H, .965, V - 14 / H];   // on a phone the papers lie below the words, as large as there is room
let view = { a: 0, b: 0, t: 0 };
// between which two stops the camera is, and how far
function where() {
  if (fly) return fly; const [f, l] = [index(room), index(room, 5)], n = clamp((U - place(0)) / .95, f, l), a = Math.min(l - 1, Math.floor(n)); return { a, b: a + 1, t: part(n - a, .26, .74) };
}
const shown = (n) => (view.a === n ? 1 - part(view.t, 0, .22) : 0) + (view.b === n ? part(view.t, .78, 1) : 0);
const put = (e, v, y = 0) => { e.style.opacity = v; e.style.visibility = v > 0 ? 'visible' : 'hidden'; e.style.translate = y ? `0 ${y}px` : ''; };
function overlay() {
  const s = room > 0 ? STOPS[view.t < .5 ? view.a : view.b] : null, still = trip ? part(trip.t, .72, 1) : 1;
  for (const { e, at, stop: n } of say) { let v = 0, late = false; if (room === 0 && at) { v = Math.min(part(U, at[0] - .16, at[0]), 1 - part(U, at[1], at[1] + .16)); late = U < (at[0] + at[1]) / 2; } else if (room > 0 && n !== undefined) { v = shown(n); late = view.b === n; } if (trip) v = v && still; put(e, v, (late ? 1 - v : v - 1) * 22); if (v > 0) for (const f of e.lines ?? []) f(); }
  { const near = !!s && s.c >= 0 && !fly && !trip && Math.max(1 - view.t, view.t) > .8; grip(works.live[near ? s.r : 1], PIECES[near ? s.r : 1], (b) => works.on(b), near); }
  // the six steps as tabs
  const c = room > 0 ? s.c : room === 0 && U > FROM[0] ? FROM.findLastIndex((f) => U >= f) : -1; $('#steps').classList.toggle('on', c >= 0); tabs.forEach((e, i) => { e.classList.toggle('on', i === c); e.ariaCurrent = i === c ? 'step' : null; });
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
// On the first page the sun goes to one question at a time. Only the picture it lies on moves; the others rest where they say most, and wait
// the four panels of the folded sheet, in parts of the window: the creases lie in the middle of what is left free between two questions
const folds = () => { const [a, b, c, d] = doors.map(spot); return tall ? { x: [], y: [(a[3] + b[1]) / 2, (b[3] + c[1]) / 2, (c[3] + d[1]) / 2], top: a[1] } : { x: [(a[2] + b[0]) / 2], y: [(a[3] + c[1]) / 2], top: a[1] }; };
const panels = () => { const { x, y, top } = folds(), m = .004; return tall ? [top, ...y, 1.25].slice(0, 4).map((t, i) => [-.25, t + (i ? m : 0), 1.25, i < 3 ? y[i] - m : 1.25]) : [0, 1, 2, 3].map((i) => [i % 2 ? x[0] + m : -.25, i < 2 ? top : y[0] + m, i % 2 ? 1.25 : x[0] - m, i < 2 ? y[0] - m : 1.25]); };
let lead = 0, hold = 0; const beam = { from: [-.9, -.3, -.4, .2], to: null, t: 0 }, doors = all('#home a'), panel = (i) => panels()[i], lit = () => beam.from.map((v, i) => mix(v, beam.to[i], ease(beam.t)));
function visitSun(dt) {
  const go = (i) => { beam.from = beam.to ? lit() : beam.from; beam.t = 0; lead = i; hold = 0; }; if (!beam.to) { beam.to = panel(0); doors[0].classList.add('on'); } if (over >= 0 && over !== lead) go(over);
  beam.to = panel(lead); beam.t = calm ? 1 : Math.min(1, beam.t + dt / 1.5); doors.forEach((e, i) => e.classList.toggle('on', i === lead)); if (calm) return;
  for (let i = 0; i < 4; i++) { const next = REST[i] + LAP[i] * (Math.floor((clock[i] - REST[i]) / LAP[i] + 1e-6) + 1), rest = next - clock[i] > LAP[i] - 1e-4; if (i !== lead) { if (!rest) clock[i] = Math.min(next, clock[i] + dt * 1.2); continue; } if (beam.t < .7) continue; if (rest && hold > 0) { if ((hold += dt) > 2.4) over < 0 ? go((lead + 1) % 4) : hold = 0; continue; } clock[i] = Math.min(next, clock[i] + dt * 1.2); if (clock[i] >= next) hold = dt; }
}
function step(dt) {
  time += dt; V += (Math.min(1, innerHeight / H) - V) * (test ? 1 : 1 - Math.exp(-dt * 6)); if (room >= 0) clock[trip?.r ?? room] += dt; for (let i = 0; i < 4; i++) { lift[i] += ((over === i && !trip ? 4 : 0) - lift[i]) * (1 - Math.exp(-dt * 12)); }
  if (trip && (trip.t += dt / 1.05) >= 1) { const { back } = trip; trip = null; if (back) { const from = opening(room); lead = room; enter(-1); Object.assign(beam, { from: panel(lead), to: panel(lead), t: 1 }); } } if (trip) return; if (room < 0) return visitSun(dt);
  S = film(U); if (fly && (fly.t += dt / .7) >= 1) fly = null; if (room) { view = where(); works.step(dt, STOPS[view.t < .5 ? view.a : view.b], mix(...[view.a, view.b].map((n) => (STOPS[n].c < 0 ? 0 : 1)), ease(view.t))); return; }
  { const v = wait(1), L = works.live[0]; if (v > .16 && v < 1) { if (!tested) { tested = true; L.go(4); } L.step(dt); } else if (v <= 0) tested = false; }
  const want = S > .62 && S < 3.75 ? 1 : 0; B.open = clamp(B.open + Math.sign(want - B.open) * dt / (want ? .95 : .8)); if (want && B.open < .02) { B.from = 0; B.run = 0; }
  if (want && B.open > .35 || B.run > 0) B.run = clamp(B.run + dt / 1.7); B.f = mix(B.from, B.to, ease(B.run)); B.pen = clamp(B.pen + (B.run > .92 && want ? dt / .55 : -dt * 3 * (want ? 0 : 1)));
  if (S > 1) B.down = true; if (B.down && S < .12 && B.open < .02) { Object.assign(B, { down: false, typed: false, auto: 0 }); $('#gap').classList.remove('full'); }   // back at the start: the last book is empty again
  if (!B.typed && S > .16 && !B.auto && !$('#word').value) { B.auto = 1; } if (B.auto && B.auto < 40) { B.auto += dt * 9; const n = Math.floor(B.auto); if (n <= 4) { $('#word').value = 'cat'.slice(0, n - 1); $('#gap').classList.add('full'); } else if (document.activeElement !== $('#word')) { B.auto = 99; choose('cat', false); } }
}
function draw() {
  if (room || trip) $('#gap').style.visibility = 'hidden'; if (room < 0 || trip) return entrance(); put($('#home'), 0); if (room) { works.draw(works.pose(STOPS[view.a], STOPS[view.b], view.t), room, clock[room], calm ? 0 : time, calm); overlay(); return; }
  prints(); cam = look(); const D = BOOK, [x, y] = home(), s = sheet(), ppc = canvas.width / cam.w, lift = 2 * Math.sin(ease(B.open) * Math.PI), z = lift + .02; mesh.start();
  const fly = []; if (B.run > 0 && B.run < 1 && B.open > .3) { const n = Math.round(6 + 26 * Math.abs(B.to - B.from)), on = B.to >= B.from; for (let j = 0; j < n; j++) { const a = clamp((B.run * 1.5 - j / n * .95) / .55); fly.push([on ? a : 1 - a, j === n - 1]); } }
  flat(cam.x - cam.w, cam.y - cam.h, cam.w * 2, cam.h * 2, 0, 0);
  if (S < 0) { pictures.draw(0, ...above(), clock[0], calm); mesh.print(''); }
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
  let heaps; { const v = wait(1); if (v > 0 && v < 1) { const [a, b] = board(); heaps = works.piece(0, a, b, time); } }
  const m = mesh.end(), far = cam.far, halfW = cam.w / 2, halfH = cam.h / 2, F = tall ? { c0: -125, c1: 125, r0: S > 13.5 ? -28 : -170, r1: 230 } : { c0: S > 13.5 ? -60 : -198, c1: 202, r0: -120, r1: 130 };
  const gather = part(S, 15.35, 16.4), X = cam.x, Y = cam.y, pad = S < 7.95 && S > 7.1 || clear > 0 ? 9 : 1, c0 = Math.max(F.c0, gather > 0 ? col() - 104 : Math.floor((X - halfW) / D.dx) - pad), c1 = Math.min(F.c1, gather > 0 ? col() + 105 : Math.ceil((X + halfW) / D.dx) + pad), r0 = Math.max(F.r0, gather > 0 ? row() - 104 : Math.floor(-(Y + halfH) / D.dy) - pad), r1 = Math.min(F.r1, gather > 0 ? row() + 105 : Math.ceil(-(Y - halfH) / D.dy) + pad);
  const slips = S < 13.4 ? 0 : ease(part(S, 13.7, 14.9)), field = clear >= 329 || gather >= 1 ? null : { span: [c0, r0, c1 - c0, r1 - r0], fold: tall ? [3, 13] : [449, 449], come: part(S, 4.25, 6.1), lead: tall ? [3, 2] : [6, 1], stories: STORY.length, slips, clear, gather, hide: ppc > .9 && S < 14.4 || S > 15.35 ? col() : -9999, heart: [col(), row()] };
  sun.draw({ cam: [cam.x, cam.y, 2 / cam.w, 2 / cam.h], far, ppc, mesh: m.data, runs: m.runs, heaps, top: Math.max(m.top, heaps ? 4 : 0, field ? 3.7 + (slips > 0 && slips < 1 || gather > 0 ? 3 : 0) + (S > 4.25 && S < 6.1 ? 30 : 0) : 0) + .05, time: calm ? 0 : time, pool: cam.pool, field,
    bits: inTable && S > 8.25 ? { from: tall ? [x + 3, y - 1, 15, 3] : [x + 17, y + 3, 5, 21], fall: part(S, 8.35, 9.65), push: part(S, 10.4, 10.95), line: LH, base: [s.x + MG, s.y + s.h - MG - LH] } : null,
    set: { closeAt: B.close, closeSide: B.side, pen: B.pens, penOn: ease(B.pen), rows: [MG, MG, LH, sq.line * LH], dustOn: part(S, 9.15, 9.7), swept: part(S, 10.4, 10.7) } });
  overlay();
  // the empty cover is a real field for typing
  const g = $('#gap'), free = S < .45 && S > -.12 && B.open < .02; g.style.visibility = free ? 'visible' : 'hidden'; if (free) { const [l, t] = onScreen(x, y + D.h, D.t), [r, b] = onScreen(x + D.w, y, D.t), k = (r - l) / D.w, v = $('#word').value; ruler.font = `700 100px ${T.FACE}`; const len = ruler.measureText(v).width / 100 * .955, fs = Math.min(7.9, 18.6 / Math.max(.1, len)) * k; g.style.width = `${r - l}px`; g.style.height = `${b - t}px`; g.style.transform = `translate(${l}px,${t}px)`; g.style.fontSize = `${fs}px`; $('#word').style.padding = `${(b - t) - 2.1 * k - fs * .86}px 0 0 ${1.25 * k}px`; const c = g.querySelector('i').style; c.left = `${1.3 * k}px`; c.width = `${.75 * k}px`; c.height = `${6 * k}px`; c.top = `${(b - t) - 2.1 * k - 6 * k}px`; }
}
// the first page: the four pictures where the text leaves room for them. On the way into a room the camera goes to one of them, the others make way, and it stops where that room begins
function entrance() {
  const t = trip ? (trip.back ? 1 - trip.t : trip.t) : 0, r = trip?.r ?? -1, e = ease(t), at = pics.map(spot), f = folds(), k = Math.max(PIC[0] / ((at[0][2] - at[0][0]) * W), PIC[1] / ((at[0][3] - at[0][1]) * H)), dy = trip?.y ?? 0;
  const mid = at.map(([l, t, r, b]) => [((l + r) / 2 - .5) * W * k, (.5 - (t + b) / 2) * H * k]), o = mid.map(([x, y], i) => (r < 0 || i === r ? [x, y] : [x + (x - mid[r][0]) * e * 2.2, y + (y - mid[r][1]) * e * 2.2]));
  const light = beam.to ? lit() : beam.from, a = { x: 0, y: -dy * k, w: W * k, z: 0, pool: light.map((v, i) => (i % 2 ? v - dy / H : v)) }, c = r < 0 ? a : between(a, works.fit([mid[r][0] - PIC[0] / 2, mid[r][1] - PIC[1] / 2, ...PIC], opening(r)), t), h = c.w * H / W; mesh.start(); mesh.ground(c.x - c.w, c.y - h, c.w * 2, h * 2);
  o.forEach(([x, y], i) => { const from = mesh.count(); pictures.draw(i, x - PIC[0] / 2, y - PIC[1] / 2, clock[i], calm); if (lift[i] > .01) mesh.lift(from, lift[i]); }); const m = mesh.end();
  sun.draw({ cam: [c.x, c.y, 2 / c.w, 2 / h], far: Math.max(75, c.w * 2.2), ppc: canvas.width / c.w, mesh: m.data, runs: m.runs, top: m.top + .05, time: calm ? 0 : time, pool: c.pool, set: { foldOn: 1 - part(t, .1, .6), fold: [...(f.x.length ? f.x : [99]).map((v) => (v - .5) * W * k), ...[0, 1, 2].map((i) => (.5 - (f.y[i] ?? 99)) * H * k)] } });
  put($('#home'), 1 - part(t, 0, .2)); overlay();
}
const ruled = () => { document.body.classList.toggle('home', room < 0); document.body.classList.toggle('room', room >= 0); };
// go into a room, or back to the first page. From the first page and from an opening picture the camera flies, from elsewhere there is a short pause of plain blue
function enter(r) {
  room = r; fly = null; ruled(); layout(); goal = U = start(); S = film(U); scrollTo({ top: 0, behavior: 'instant' }); document.title = r < 0 ? TITLE : `${$(`.next a[data-r="${r}"] b`).textContent} Navish Kumar`; for (const e of all('.next a[data-r]')) e.classList.toggle('on', +e.dataset.r === (r + 1) % 4 && r >= 0); if (r > 0) { const n = index(r); view = { a: n, b: n + 1, t: 0 }; works.step(0, STOPS[n], 0); } if (r >= 0) works.load(); over = -1;
}
async function pause(f) { const o = { duration: 220, fill: 'forwards', easing: 'ease' }; await $('#veil').animate([{ opacity: 1 }], o).finished; f(); await new Promise((r) => setTimeout(r, 60)); $('#veil').animate([{ opacity: 0 }], { ...o, duration: 420 }); }
const TITLE = document.title, inside = (id) => (id && !['home', 'top', 'works', 'gap', 'word'].includes(id) ? document.getElementById(id) : null);
async function go(hash, push = true) {
  const name = hash.replace(/^#/, ''), r = ROOMS.indexOf(name), part = inside(name); if (trip) return; if (push) history.pushState(null, '', r >= 0 || part ? `#${name}` : location.pathname + location.search);
  if (part && r < 0) { if (room >= 0) await pause(() => enter(-1)); part.scrollIntoView({ behavior: 'instant' }); return; } if (r === room) return scrollTo({ top: 0, behavior: calm ? 'instant' : 'smooth' });
  const y = scrollY, seen = y < H * .9; if (calm || !seen || room >= 0 && (r >= 0 || U > start() + .3)) return pause(() => enter(r)); if (r >= 0) { enter(r); trip = { r, t: 0, y }; } else trip = { r: room, t: 0, y: 0, back: true };
}
const ruler = document.createElement('canvas').getContext('2d');
let opened = null; const scrolled = () => { if (opened && Math.abs(scrollY - opened.y) > 30) opened.e.click(); goal = start() + Math.min(far(), scrollY / H / UNIT); $('header').classList.toggle('cream', scrollY > $('#track').offsetHeight - 50); }, still = () => scrollY > $('#track').offsetHeight;
// ways to jump inside a room: a short way is scrolled, from step to step the papers move at once, everything else goes through a pause of plain blue
const land = (u) => { goal = U = u; scrollTo({ top: Math.round((u - start()) * UNIT * H), behavior: 'instant' }); };
const jump = (u) => (Math.abs(u - U) < 2.3 && !still() ? scrollTo({ top: (u - start()) * UNIT * H, behavior: calm ? 'instant' : 'smooth' }) : pause(() => { fly = null; land(u); }));
function visit(n) { const a = view.t < .5 ? view.a : view.b; if (a === n) return; if (still()) return jump(place(n)); if (!calm) fly = { a, b: n, t: 0 }; land(place(n)); }
const show = (c) => (room ? visit(index(room, c)) : jump(ANCHOR[c]));
let last = 0, slow = 0; function frame(t) { const dt = Math.min(.05, (t - last) / 1000 || .016); last = t; U += (goal - U) * (1 - Math.exp(-dt * (calm ? 60 : 9))); if (Math.abs(goal - U) < .0004) U = goal; if (!still()) { slow = dt > .03 ? slow + 1 : Math.max(0, slow - .5); if (slow > 25 && scale > .55) { scale *= .8; slow = 0; layout(); } step(dt); draw(); } requestAnimationFrame(frame); }
lock($('#lock'));
// addresses of the pages before this one lead to the same work here
const OLD = [[/^majority/, 'vote'], [/^memory/, 'photos'], [/^drift/, 'trust'], [/^distillation/, 'words'], [/^(natural-gradient|urban-microregions|gain-graphs|spectral-bounds|interaction-dynamics|published)/, 'papers']], asked = () => { const h = location.hash.slice(1); return OLD.find(([was]) => was.test(h))?.[1] ?? h; };
(async () => {
  if (!sun) { document.body.classList.add('still'); return; }
  for (const n of ROOMS) document.getElementById(n).removeAttribute('id'); $('#stage').scrollTop = 0; history.scrollRestoration = 'manual'; // the links to them are ways of the camera now
  let dots; [words, sq, works] = await Promise.all([T.words(), fetch('data/squares.json').then((r) => r.json()), table(sun, () => W, () => H, opening, (r, c) => under(r ? steps_[index(r, c)] : films[11]))]);
  dots = new Float32Array(192 * 16); sq.rows.forEach((r, i) => dots.set(r, i * 192)); sun.dust(192, 16, dots);
  sun.covers(512, 684, 53); STORY.forEach((w, i) => sun.cover(i, T.cover(w), false)); sq.four.forEach(([w], i) => sun.cover(48 + i, T.square(w), false)); sun.cover(52, T.cover('a novel'));
  for (const e of all('.live')) { const r = +e.dataset.r, p = e.closest('.say'); (p.lines ??= []).push(read(e, works.live[r], PIECES[r])); works.live[r].rest(+e.dataset.c); p.lines.at(-1)(); } grip = grips($('#grips'));
  layout(); choose('cat', false); $('#gap').classList.remove('full'); B.f = B.to; sun.ink('loose', T.page(words, 31, 40)); sun.ink('slip', T.slip([...sq.four.map(([w, l]) => [w, (l * l * .0342818).toFixed(3).slice(1)]), ['all others', '182 long']]));
  addEventListener('resize', layout); addEventListener('scroll', scrolled, { passive: true }); $('#gap').addEventListener('submit', (e) => { e.preventDefault(); $('#word').blur(); });
  $('#word').addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } }); $('#word').addEventListener('input', () => { B.auto = 99; $('#gap').classList.toggle('full', !!$('#word').value); }); $('#word').addEventListener('blur', () => { if (!$('#word').value) return; choose($('#word').value, true); if (U < .9) jump(1.2); });
  for (const e of all('.more')) e.addEventListener('click', () => { const s = e.closest('.say'), on = s.classList.toggle('full'); e.textContent = on ? 'close' : 'more'; opened = on ? { s, e, y: scrollY } : null; });
  tabs.forEach((e, c) => e.addEventListener('click', () => show(c))); for (const e of all('.start')) e.addEventListener('click', () => jump(room ? place(index(room, 0)) : 0));
  document.addEventListener('click', (e) => { const a = e.target.closest?.('a[href^="#"]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); go(a.getAttribute('href')); }); addEventListener('popstate', () => go(asked(), false));
  all('#home a').forEach((e, i) => { for (const [k, v] of [['pointerenter', i], ['focus', i], ['pointerleave', -1], ['blur', -1]]) e.addEventListener(k, () => { over = v; }); });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && room >= 0) return go(''); const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (!d || room < 0 || e.target.matches('input') || e.altKey || e.metaKey || e.ctrlKey || still()) return; e.preventDefault(); if (room) { const n = (view.t < .5 ? view.a : view.b) + d; return STOPS[n]?.r === room ? visit(n) : 0; } const list = [-1.25, 0, 1.4, 2.7, 5.2, 8.65, 9.9, 18, ...ANCHOR].sort((a, b) => a - b), next = d > 0 ? list.find((u) => u > U + .45) : list.findLast((u) => u < U - .45); if (next !== undefined) jump(next); });
  const idle = window.requestIdleCallback ?? ((f) => setTimeout(f, 60)), warm = () => works.warm() ? idle(warm) : works.load(); if (!test) idle(warm);
  { const name = asked(), r = ROOMS.indexOf(name); enter(r); if (r < 0) inside(name)?.scrollIntoView(); } if (test) { await works.load(); await works.three; Object.assign(window, { at(u, sec = 0, r = u >= W0 ? 1 + Math.floor((u - place(0) + .3) / .95 / 7) : 0) { trip = null; if (r !== room) enter(r); fly = null; goal = U = u; S = film(u); if (S > 3.8 || S < .6) { B.open = 0; B.pen = 0; B.run = 1; B.f = B.to; } if (S > .3 && !B.typed && B.auto !== 99) { B.auto = 99; choose('cat', false); } if (!sec) step(0); for (let i = 0; i < sec * 60; i++) step(1 / 60); draw(); }, stopAt(n, sec = 6) { const r = STOPS[n].r; at(place(n) - .95, .1, r); at(place(n), sec, r); }, home(sec = 0) { enter(-1); for (let i = 0; i < sec * 60; i++) step(1 / 60); draw(); }, go, enter, clock, place, pageB: B, choose, step, draw, look, visit, works, PIECES, show }); } else requestAnimationFrame(frame);
  window.ready = true; document.body.classList.remove('still');
})();
