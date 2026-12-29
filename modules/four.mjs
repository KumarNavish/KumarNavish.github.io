// The first page: four questions, and beside each the thing it asks about, in motion. The same picture opens the page of that question.
// Every picture is 48 by 40 centimetres and depends only on its own clock, so it can begin anywhere and never has to be put back.
import { mesh, flat, ease } from './shape.mjs'; import CARDS, { INK as BLACK, GOLD, RED as FIRE, write } from './prints.mjs'; import { kit, print, paper, line, arrow, disc, retext, clamp, mix, part, rnd, YELLOW, RED, CREAM, WHITE, INK } from './kit.mjs';
import { dose } from './trust.mjs'; import { course, rounds, cut, frame, FRAME } from './stored.mjs';
export const PIC = [48, 40]; const [PW, PH] = PIC;
const strip = (s, size, ground, h = 7.4) => [PW, h, 20, (x) => write(x, s, 1.7, h / 2 + size * .345, size), ground], vote = (s, size, ground, color = BLACK) => [10.8, 12.4, 24, (x) => write(x, s, 1, 10.9, size, { color }), ground];
const scale = (s) => [PW, 11.4, 20, (x) => { write(x, s, 1.5, 4, 3.25); x.fillStyle = '#c3d9f2'; x.fillRect(1.5, 5.4, 45, 4.6); }];
Object.assign(CARDS, {
  sentence: strip('The dog ran after the …', 4.05), crumbs: [46, 4.27, 22, (x) => write(x, '152,060 other words', 1, 3.2, 3.1), GOLD],
  ask221: strip('Is 221 a prime number?', 4.05), ask51: strip('Is 51 a prime number?', 4.05), say221: strip('Three of four say no.', 4.05), say51: strip('Three of four say yes.', 4.05), is221: strip('Right: 221 is 13 × 17.', 4.05, GOLD), is51: [PW, 7.4, 20, (x) => write(x, 'Wrong: 51 is 3 × 17.', 1.7, 5.1, 4.05, { color: '#fdfbf1' }), FIRE],
  'says yes': vote('yes', 5.6), 'says no': vote('no', 6.6), 'no right': vote('no', 6.6, GOLD), 'yes wrong': vote('yes', 5.6, FIRE, '#fdfbf1'), empty: vote('', 5),
  teaches: scale('what it still teaches'), again: scale('a changed look teaches again'),
  all: [23, 5.4, 22, (x) => write(x, 'all old examples', 1, 3.75, 2.75)],
});
// a card with several faces: at each of the times it turns to the next one. over: it turns like a page of a calendar, not like a leaf
const turned = (list, t) => { let i = 0; while (i + 1 < list.length && t >= list[i + 1][0]) i++; const p = i ? clamp((t - list[i][0]) / .5) : 1; return [list[p < .5 ? i - 1 : i][1], Math.max(.03, Math.abs(Math.cos(p * Math.PI))), Math.sin(p * Math.PI)]; };
const card = (list, t, x, y, w, h, turn = 0, over = false) => { const [n, f, up] = turned(list, t); print(n, x, y, over ? w : w * f, over ? h * f : h, .3 + up * (over ? h : w) * .4, turn, .3); };
const settle = (x) => 1 - (1 - clamp(x)) ** 3;

// 1. A large model's guesses for the next word: every square is a word, its area the chance. The others are pushed together into one strip.
let four, bits, rest, S;
function squares(sq) { S = 46 / sq.area; four = sq.four.map(([w, l], i) => [i, l * S]); const near = []; bits = []; let u = 0;
  sq.sides.slice(0, 460).forEach((l, i) => { const s = l * S, tries = i < 90 ? 60 : 1; let best, far = -99; for (let k = 0; k < tries; k++) { const x = s / 2 + rnd(i * 97 + k * 3.1) * (PW - s), y = s / 2 + rnd(i * 53 + k * 7.7 + .5) * (15.4 - s), d = Math.min(...near.map(([a, b, r]) => Math.hypot(a - x, b - y) - r - s / 2), 9); if (d > far) { far = d; best = [x, y]; } } near.push([...best, s / 2]); bits.push({ x: best[0], y: best[1], s, at: u, w: l * l * S, turn: (rnd(i + .4) - .5) * 1.6, late: rnd(i * 3.3) }); u += l * l * S; }); rest = [u, sq.area * S - u]; }
function words(t) { // 10 seconds: lying about, pushed together, lying about again
  const push = part(t, 1.6, 3.6) - part(t, 8.2, 9.8); print('sentence', 24, 36.2, PW, 7.4, .3, -.006, .3); if (!four) return; const gap = (46 - four.reduce((a, [, s]) => a + s, 0)) / 3; let x = 1;
  for (const [i, s] of four) { flat(kit.x + x, kit.y + 17.4, s, s, .3 + i * .02, 9, [48 + i, i, 0], [.02, -.03, .025, -.02][i], [0, 0, 1, 1], .2); x += s + gap; }
  for (const b of bits) { const e = ease(clamp(push * 1.6 - b.late * .6)), up = Math.sin(e * Math.PI); paper(YELLOW, mix(b.x, 1 + b.at + b.w / 2, e), mix(b.y, 7.6, e), mix(b.s, b.w * 1.02, e), mix(b.s, S, e), .1 + b.s * .04 + up * 1.2, b.turn * (1 - e)); }
  const v = ease(part(push, .75, 1)); if (v > 0) paper(YELLOW, 1 + rest[0] + rest[1] / 2 * v, 7.6, Math.max(.05, rest[1] * v), S, .1); const l = ease(clamp(part(t, 3.7, 4.2) - part(t, 7.7, 8.2))); if (l > .02) print('crumbs', 24, 7.6, 46, S * l, .3 + (1 - l) * 1.5, 0, 0);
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
  bird(BIRDS.indexOf(D.birds.indexOf(show)), 17.4, 26.3, 34.8 * Math.max(.03, f), 26.1, .4 + Math.sin(turn * Math.PI) * 9 + beat * 1.5, -.012); const n = `×${s < .3 ? 400 : rounds(k)}`; retext('times', n, 12, 7.4, 20, (c) => write(c, n, .9, 5.1, 4.1), GOLD); print('times', 42, 16.9, 12, 7.4, .4 + beat * .7, .02, .3);
  const left = mix(s < .3 ? mix(1 - course(23, old), 1, 0) : 1 - a, 1 - after, look), full = s < .3 ? left : mix(1 - course(23, old), left, ease(part(s, .3, .9))); paper(YELLOW, 1.5 + 45 * full / 2, 3.7, Math.max(.2, 45 * full), 4.6, .55, .004);
  if (look > .01) { const [l, d, r, u] = frame({ q: q[0], s: q[1] }), cx = 34.8 * ((l + r) / 2), cy = 13.25 + 26.1 * ((d + u) / 2), W = 34.8 * FRAME, H = 26.1 * FRAME, z = 1.4 + (1 - look) * 8, y = 1.1; for (const [dx, dy, w, h] of [[0, H / 2, W + y, y], [0, -H / 2, W + y, y], [W / 2, 0, y, H], [-W / 2, 0, y, H]]) paper(YELLOW, cx + dx, cy + dy, w * look, h * look, z); }
}
// 4. Something new is learned and all old examples move. The five stored ones, framed in yellow, are practised, run ahead and turn away. Where a photo lies in its cloud is drawn at random, the two arrows are measured ones.
const SIZE = [5, 3.9], small = (c, i, x, y, k, z, turn) => { const [w, h] = SIZE.map((v) => v * k), b = .34 * k; paper(c, x, y, w, h, z, turn); if (!kit.made.small) return; mesh.print('small'); flat(kit.x + x - w / 2 + b, kit.y + y - h / 2 + b, w - 2 * b, h - 2 * b, z + .02, 10, [.02, .3, .1], turn, [i % 8 / 8, 4 / 5 - Math.floor(i / 8) / 5, (i % 8 + 1) / 8, 1 - Math.floor(i / 8) / 5]); };
const O = [5.4, 12], LONG = 23, STAR = [[-2.6, 1.6], [2, 2.2], [-1.4, -2], [2.8, -1.4], [.2, .3]], TILT = 37 * Math.PI / 180;
function drift(t) { // 11 seconds
  const go = settle(part(t, .8, 2.8)) * (1 - ease(part(t, 9.7, 10.7))), d = dose(ease(part(t, 3.4, 7.6)) * 6), th = TILT - Math.acos(d.cos), A = [O[0] + go * LONG * Math.cos(TILT), O[1] + go * LONG * Math.sin(TILT)], B = [O[0] + go * LONG * d.r * Math.cos(th), O[1] + go * LONG * d.r * Math.sin(th)], blob = (i, [x, y], r) => { const a = rnd(i + 20) * 6.2832, q = Math.sqrt(-Math.log(1 - .92 * rnd(i + 520))) * r; return [x + Math.cos(a) * q, y + Math.sin(a) * q * .85]; };
  if (go > .05) { arrow(INK, ...O, ...A, .75, .5, 4.4); arrow(YELLOW, ...O, ...B, 1.2, .45, 4.8); } const gap = part(t, 3.4, 4.4) * (1 - part(t, 9.2, 9.7)); if (gap > 0) line(RED, ...A, mix(A[0], B[0], gap), mix(A[1], B[1], gap), 1.1, .42); for (let i = 0; i < 35; i++) small(WHITE, i, ...blob(i, A, 5.6), .92, .7 + i * .03, (rnd(i) - .5) * .5); for (let i = 0; i < 5; i++) small(YELLOW, 35 + i, B[0] + STAR[i][0], B[1] + STAR[i][1], 1, 2 + i * .05, (rnd(i + 3) - .5) * .4); disc(INK, ...O, 1.1, .6);
  print('all', 11.5, 37, 23, 5.4, .3, -.015, .3); const n = `five stored ×${go > .05 && t < 9.7 ? d.n : 0}`; retext('few', n, 23, 5.4, 22, (c) => write(c, n, 1, 3.75, 2.75), GOLD); print('few', 36.5, 2.7, 23, 5.4, .3, .015, .3);
}
const DRAW = [words, panel, practice, drift], LOOP = [10, 2 * HALF, 3 * ONE, 11], CALM = [6, 6, 8, 8.6];
export const pictures = { load(sq, birds) { squares(sq); D = birds; }, draw(r, x, y, t, calm) { kit.at(x, y); DRAW[r](calm ? CALM[r] : t % LOOP[r]); } };
