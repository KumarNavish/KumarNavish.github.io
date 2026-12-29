// The first page: four questions, and beside each the thing it asks about, in motion. The same picture opens the page of that question.
// Every picture is 48 by 40 centimetres and depends only on its own clock, so it can begin anywhere and never has to be put back.
import { mesh, flat, ease } from './shape.mjs'; import CARDS, { INK as BLACK, GOLD, RED as FIRE, write } from './prints.mjs'; import { kit, print, paper, line, arrow, disc, retext, clamp, mix, part, rnd, YELLOW, RED, CREAM, WHITE, INK } from './kit.mjs';
import { dose } from './trust.mjs'; import { course, rounds, cut, frame, FRAME } from './stored.mjs';
export const PIC = [48, 40]; const [PW, PH] = PIC;
const strip = (s, size, ground, h = 7.4) => [PW, h, 20, (x) => write(x, s, 1.7, h / 2 + size * .345, size), ground], vote = (s, size, ground, color = BLACK) => [10.8, 12.4, 24, (x) => write(x, s, 1, 10.9, size, { color }), ground];
const scale = (s) => [PW, 11.4, 20, (x) => { write(x, s, 1.5, 4, 3.25); x.fillStyle = '#c3d9f2'; x.fillRect(1.5, 5.4, 45, 4.6); }];
Object.assign(CARDS, {
  sentence: strip('The dog ran after the …', 4.05), every: strip('all 152,064 chances', 4.05), five: strip('or only five numbers?', 4.05, GOLD),
  large: [28, 21.8, 20, (x) => write(x, 'large model', 1.5, 20.2, 4.05)], mini: [15.8, 17.6, 20, (x) => { write(x, 'small', 1.4, 12.3, 4.05); write(x, 'model', 1.4, 16.1, 4.05); }],
  ask221: strip('Is 221 a prime number?', 4.05), ask51: strip('Is 51 a prime number?', 4.05), say221: strip('3 of 4 models say no.', 4.05), say51: strip('3 of 4 models say yes.', 4.05), is221: strip('Right: 221 is 13 × 17.', 4.05, GOLD), is51: [PW, 7.4, 20, (x) => write(x, 'Wrong: 51 is 3 × 17.', 1.7, 5.1, 4.05, { color: '#fdfbf1' }), FIRE],
  'says yes': vote('yes', 5.6), 'says no': vote('no', 6.6), 'no right': vote('no', 6.6, GOLD), 'yes wrong': vote('yes', 5.6, FIRE, '#fdfbf1'), empty: vote('', 5),
  teaches: scale('what it still teaches'), again: scale('a changed look teaches again'),
  five_kept: strip('Five old photos are kept.', 3.9), new: strip('Something new is learned.', 3.75), must: strip('So the others are here?', 3.95, GOLD), five_others: strip('The other photos are here.', 3.75), gone: [PW, 7.4, 20, (x) => write(x, 'The kept five point here.', 1.7, 5.1, 3.85, { color: '#fdfbf1' }), FIRE],
});
// a card with several faces: at each of the times it turns to the next one. over: it turns like a page of a calendar, not like a leaf
const turned = (list, t) => { let i = 0; while (i + 1 < list.length && t >= list[i + 1][0]) i++; const p = i ? clamp((t - list[i][0]) / .5) : 1; return [list[p < .5 ? i - 1 : i][1], Math.max(.03, Math.abs(Math.cos(p * Math.PI))), Math.sin(p * Math.PI)]; };
const card = (list, t, x, y, w, h, turn = 0, over = false) => { const [n, f, up] = turned(list, t); print(n, x, y, over ? w : w * f, over ? h * f : h, .3 + up * (over ? h : w) * .4, turn, .3); };
const settle = (x) => 1 - (1 - clamp(x)) ** 3;

// 1. What a large model expects as the next word: every word is a square, its area the chance. A small model learns from it. Is it shown all of that, or five numbers: four chances, and how much the others are together?
let four, bits, S; const BIG = [14, 20.3, 28, 21.8], SMALL = [39.9, 20.3, 15.8, 17.6], HALVED = .5;
function squares(sq) { S = 22.2 / sq.four.reduce((a, [, l]) => a + l, 0); let x = 1.5; four = sq.four.map(([, l], i) => { const s = l * S, p = [i, s, x + s / 2, 15.6 + s / 2]; x += s + .95; return p; }); const near = four.map(([, s, a, b]) => [a, b, s * .6]); bits = [];
  sq.sides.slice(0, 460).forEach((l, i) => { const s = l * S, tries = i < 110 ? 50 : 4; let best = [14, 28], far = -99; for (let k = 0; k < tries; k++) { const x = 1 + s / 2 + rnd(i * 97 + k * 3.1) * (26 - s), y = 16 + s / 2 + rnd(i * 53 + k * 7.7 + .5) * (14.3 - s), d = Math.min(...near.map(([a, b, r]) => Math.hypot(a - x, b - y) - r - s / 2), 9); if (d > far) { far = d; best = [x, y]; } } near.push([...best, s / 2]); const a = rnd(i + 9.1) * 6.2832, q = Math.sqrt(rnd(i + 77.7)); bits.push({ x: best[0], y: best[1], s, u: Math.min(47, SMALL[0] + Math.cos(a) * q * 9.6), v: SMALL[1] + Math.sin(a) * q * 10.4, turn: (rnd(i + .4) - .5) * 1.6, late: rnd(i * 3.3) }); }); }
const hop = (t, a, b, x, y, u, v, s, w, draw) => { const e = ease(part(t, a, b)); draw(mix(x, u, e), mix(y, v, e), mix(s, w, e), .5 + Math.sin(e * Math.PI) * 5, e); };
function words(t) { // 10 seconds: first everything goes over, then five numbers
  card([[-1, 'five'], [.3, 'every'], [4.9, 'five']], t, 24, 4, PW, 7.4, .008, true); print('sentence', 24, 36.2, PW, 7.4, .3, -.006, .3); print('large', ...BIG, .12, 0, .2); print('mini', ...SMALL, .12, 0, .2); if (!four) return;
  const word = (i, x, y, s, z, turn) => flat(kit.x + x - s / 2, kit.y + y - s / 2, s, s, z, 9, [48 + i, i, 0], turn, [0, 0, 1, 1], .1); for (const b of bits) paper(YELLOW, b.x, b.y, b.s, b.s, .3 + b.s * .03, b.turn); for (const [i, s, x, y] of four) word(i, x, y, s, .4, [.02, -.03, .025, -.02][i]);
  if (t > .5 && t < 5) { const gone = part(t, 3.9, 4.8); for (const b of bits) hop(t, .5 + b.late * 1.2, 1.9 + b.late * 1.2, b.x, b.y, b.u, b.v, b.s, b.s * .8, (x, y, s, z, e) => { const g = ease(clamp(gone * 1.5 - b.late * .5)); if (e > 0 && g < 1) paper(YELLOW, mix(x, b.x, g), mix(y, b.y, g), s, s, z + .3 * b.late + Math.sin(g * Math.PI) * 4, b.turn + e * 2); }); for (const [i, s, x, y] of four) hop(t, .5 + i * .2, 1.8 + i * .2, x, y, 36 + i * 3, 23 - (i % 2) * 5, s, s * .6, (u, v, w, z, e) => { const g = ease(part(gone, i * .08, .7 + i * .08)); if (e > 0 && g < 1) word(i, mix(u, x, g), mix(v, y, g), w, z + 1, e * (i - 1.5) * .3); }); }
  const back = ease(part(t, 9, 9.8)); let u = SMALL[0] - 6.4; for (const [i, s, x, y] of four) { const w = s * HALVED, to = u + w / 2; u += w + .55; hop(t, 5.3 + i * .22, 6.4 + i * .22, x, y, to, 22.7 + w / 2, s, w, (p, q, r, z, e) => { if (e > 0 && back < 1) word(i, mix(p, x, back), mix(q, y, back), r, z, 0); }); }
  hop(t, 6.2, 7.3, 14, 28, SMALL[0], 21, 26, 12.9, (x, y, w, z, e) => { if (e > 0 && back < 1) paper(YELLOW, mix(x, 14, back), mix(y, 28, back), w * (1 - back * .6), 1.35, z); });
}
// 2. A panel votes twice. The first time three of four are right, the second time three of four are wrong.
const VOTES = [[0, 0, 1, 0], [1, 1, 0, 1]], HALF = 7;
function panel(t) {
  const at = (k, d) => k * HALF + d; card([[-1, 'ask51'], [.1, 'ask221'], [at(1, .1), 'ask51']], t, 24, 36.2, PW, 7.4, -.006, true);
  card([[-1, 'is51'], [.1, 'say221', 0], [at(0, 4), 'is221'], [at(1, .1), 'say51'], [at(1, 4), 'is51']].flatMap(([w, n]) => n.startsWith('say') ? [[w, 'quiet'], [w + 2.6, n]] : [[w, n]]), t, 24, 4, PW, 7.4, .008, true);
  for (let j = 0; j < 4; j++) { const f = (v) => (v ? 'says yes' : 'says no'), g = (v) => (v ? 'yes wrong' : 'no right'), late = [0, .28, .62, .84][j], list = [[-1, g(VOTES[1][j])]]; for (const k of [0, 1]) list.push([at(k, .2 + j * .06), 'empty'], [at(k, 1.1 + late), f(VOTES[k][j])], [at(k, 4.3 + j * .09), g(VOTES[k][j])]); card(list, t, 5.4 + j * 12.4, 20, 10.8, 12.4, [.03, -.035, .02, -.02][j]); }
}
CARDS.quiet = strip('…', 4.05);
// 3. One stored photo is practised again and again. The yellow bar is the doubt that is left, measured in the run of this page; without the head the doubt comes back.
let D; const BIRDS = [1, 2, 4], ONE = 9.5, bird = (n, x, y, w, h, z, turn) => { paper(WHITE, x, y, w, h, z, turn); if (!kit.made.three) return; mesh.print('three'); flat(kit.x + x - w / 2 + 1.1 * w / 36, kit.y + y - h / 2 + 1.1, w - 2.2 * w / 36, h - 2.2, z + .02, 10, [.02, .3, .25], turn, [n / 3, 0, (n + 1) / 3, 1]); };
function practice(t) {
  if (!D) return print('teaches', 24, 5.7, PW, 11.4, .3, .004, .3); const b = Math.floor(t / ONE) % BIRDS.length, s = t % ONE, now = BIRDS[b], id = D.birds[now], k = clamp((s - 1.1) / 3.6) * 23, look = ease(part(s, 5.6, 6.6)) * (1 - ease(part(s, 9, 9.4))), a = course(k, id), q = [[3, 5], [5, 1], [1, 0]][b], w = 1, after = (1 + w * cut({ bird: now, q: q[0], s: q[1] })) / (1 + w); print(look > .5 ? 'again' : 'teaches', 24, 5.7, PW, 11.4, .3, .004, .3);
  const old = D.birds[BIRDS[(b + 2) % 3]], turn = clamp(s / .6), f = Math.abs(Math.cos(turn * Math.PI)), beat = k > 0 && k < 23 ? Math.abs(Math.sin(k * Math.PI)) : 0, show = turn < .5 ? old : id;
  bird(BIRDS.indexOf(D.birds.indexOf(show)), 17.4, 26.3, 34.8 * Math.max(.03, f), 26.1, .4 + Math.sin(turn * Math.PI) * 9 + beat * 1.5, -.012); const n = `${s < .3 ? 400 : rounds(k)}×`; retext('times', n, 12, 10.2, 20, (c) => { write(c, 'seen', .9, 4, 3.5); write(c, n, .9, 8.3, 4.1); }, GOLD); print('times', 42, 18.3, 12, 10.2, .4 + beat * .7, .02, .3);
  const left = mix(s < .3 ? mix(1 - course(23, old), 1, 0) : 1 - a, 1 - after, look), full = s < .3 ? left : mix(1 - course(23, old), left, ease(part(s, .3, .9))); paper(YELLOW, 1.5 + 45 * full / 2, 3.7, Math.max(.2, 45 * full), 4.6, .55, .004);
  if (look > .01) { const [l, d, r, u] = frame({ q: q[0], s: q[1] }), cx = 34.8 * ((l + r) / 2), cy = 13.25 + 26.1 * ((d + u) / 2), W = 34.8 * FRAME, H = 26.1 * FRAME, z = 1.4 + (1 - look) * 8, y = 1.1; for (const [dx, dy, w, h] of [[0, H / 2, W + y, y], [0, -H / 2, W + y, y], [W / 2, 0, y, H], [-W / 2, 0, y, H]]) paper(YELLOW, cx + dx, cy + dy, w * look, h * look, z); }
}
// 4. Something new is learned and all old examples move. The five stored ones, framed in yellow, are practised, run ahead and turn away. Where a photo lies in its cloud is drawn at random, the two arrows are measured ones.
const SIZE = [5, 3.9], small = (c, i, x, y, k, z, turn) => { const [w, h] = SIZE.map((v) => v * k), b = .34 * k; paper(c, x, y, w, h, z, turn); if (!kit.made.small) return; mesh.print('small'); flat(kit.x + x - w / 2 + b, kit.y + y - h / 2 + b, w - 2 * b, h - 2 * b, z + .02, 10, [.02, .3, .1], turn, [i % 8 / 8, 4 / 5 - Math.floor(i / 8) / 5, (i % 8 + 1) / 8, 1 - Math.floor(i / 8) / 5]); };
const O = [10, 15], LONG = 18, STAR = [[-2.6, 1.6], [2, 2.2], [-1.4, -2], [2.8, -1.4], [.2, .3]], TILT = 34 * Math.PI / 180, PALE = [.70, .84, .98];
const cloud = (i, r) => { const a = rnd(i + 20) * 6.2832, q = Math.sqrt(-Math.log(1 - .92 * rnd(i + 520))) * r; return [Math.cos(a) * q, Math.sin(a) * q * .85]; };
function drift(t) { // 11 seconds: only five are kept, all of them move, the five say where the others must be, and then the others are seen
  const back = ease(part(t, 9.8, 10.7)), go = settle(part(t, 2.4, 3.7)) * (1 - back), d = dose(ease(part(t, 3.2, 5)) * 6), th = TILT - Math.acos(d.cos), A = [O[0] + LONG * Math.cos(TILT), O[1] + LONG * Math.sin(TILT)], B = [O[0] + go * LONG * d.r * Math.cos(th), O[1] + go * LONG * d.r * Math.sin(th)];
  const sink = part(t, .9, 1.9), rise = part(t, 6.7, 7.7), guess = part(t, 5.1, 6) - part(t, 6.5, 7), home = rise > 0 ? 1 - back : 0, C = [mix(O[0], A[0], home), mix(O[1], A[1], home)], r = ease(rise);
  card([[-1, 'five_others'], [.1, 'five_kept'], [2.1, 'new'], [6.9, 'five_others']], t, 24, 36.2, PW, 7.4, -.006, true); card([[-1, 'gone'], [.1, 'quiet'], [5.1, 'must'], [7.5, 'gone']], t, 24, 4, PW, 7.4, .008, true);
  if (rise > 0 && home > .05) arrow(INK, ...O, mix(O[0], C[0], r), mix(O[1], C[1], r), .75, .5, 4.4); if (go > .05) arrow(YELLOW, ...O, ...B, 1.2, .45, 4.8); const gap = part(t, 7.6, 8.3) * (1 - part(t, 9.4, 9.8)); if (gap > 0) line(RED, ...B, mix(B[0], A[0], gap), mix(B[1], A[1], gap), 1.1, .42);
  for (let i = 0; i < 35; i++) { const [x, y] = cloud(i, 4.2), k = rise > 0 ? ease(clamp(rise * 1.6 - rnd(i + 3) * .6)) : 1 - ease(clamp(sink * 1.6 - rnd(i + 3) * .6)); if (k > .02) small(WHITE, i, C[0] + x, C[1] + y, .92 * k, .7 + i * .03 + (1 - k) * 3, (rnd(i) - .5) * .5); const g = ease(clamp(guess * 1.5 - rnd(i + 8) * .5)); if (g > .02) paper(PALE, B[0] + x, B[1] + y, 4.6 * g, 3.6 * g, .7 + i * .03, (rnd(i) - .5) * .5); }
  for (let i = 0; i < 5; i++) small(YELLOW, 35 + i, B[0] + STAR[i][0], B[1] + STAR[i][1], 1, 2 + i * .05, (rnd(i + 3) - .5) * .4); disc(INK, ...O, go > .05 ? 1.1 : .01, .6);
}
const DRAW = [words, panel, practice, drift], LOOP = [10, 2 * HALF, 3 * ONE, 11];
// where a picture may rest: it says what it has to say there. From one rest to the next it takes a lap
export const REST = [7.8, 13, 8, 8.9], LAP = [10, HALF, ONE, 11];
export const pictures = { load(sq, birds) { squares(sq); D = birds; }, draw(r, x, y, t, calm) { kit.at(x, y); DRAW[r](calm ? REST[r] : t % LOOP[r]); } };
