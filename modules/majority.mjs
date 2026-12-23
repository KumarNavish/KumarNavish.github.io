// The second project: 160 everyday questions, three AIs, 32 real answers each. A tile holds what the majority says, as a word that fills it:
// white on dark blue if it is right, on red if not, paler if only two of the three agree. Every number on screen is counted from the answers.
import { $, clamp, mix, still, set, esc, loadJSON } from './frame.mjs';
import { Page, corner, ease, fit } from './sheet.mjs';
import { INK, BLUE, CORNER, inkAt, redAt } from './ink.mjs';
const N = 160,
  R = 32,
  EM = 100;
const num = (s) => Uint8Array.from(s, (c) => c.charCodeAt(0) - 65),
  verdict = (a, b, c) => (a === b || a === c ? a : b === c ? b : -1);
let D, draws, best, gold, plans, page, canvas, c;
let dpr = 1,
  W = 0,
  H = 0,
  round = 0,
  ONE = 0, // the question that is shown first, alone
  qi = 0,
  ordered = false,
  cellC = 2,
  cellA = 2;
const at = (s, q, j, k) => s[(q * 3 + j) * R + k],
  word = (q, a) => D.q[q][1][a];
/* ---------- a tile ---------- */
const boxes = new Map();
/** A word whose ink fills a box, stretched a little if that makes it larger. */
function fill(w, x, y, bw, bh, col) {
  let m = boxes.get(w);
  if (!m) {
    c.font = `${EM}px Wall`;
    const b = c.measureText(w);
    boxes.set(w, (m = { l: b.actualBoundingBoxLeft, up: b.actualBoundingBoxAscent, w: b.actualBoundingBoxLeft + b.actualBoundingBoxRight, h: b.actualBoundingBoxAscent + b.actualBoundingBoxDescent }));
  }
  let sx = bw / m.w,
    sy = bh / m.h;
  if (sx > sy * 1.1) sx = sy * 1.1;
  else if (sy > sx * 1.7) sy = sx * 1.7;
  c.save();
  c.translate(x + (bw - m.w * sx) / 2 + m.l * sx, y + (bh - m.h * sy) / 2 + m.up * sy);
  c.scale(sx, sy);
  c.font = `${EM}px Wall`;
  c.fillStyle = col;
  c.fillText(w, 0, 0);
  c.restore();
}
function empty(x, y, s, a) {
  c.globalAlpha = a;
  c.strokeStyle = CORNER;
  c.lineWidth = 1;
  c.beginPath();
  corner(c, x, y, s);
  c.stroke();
}
function set_(w, x, y, s, h, back, col, a) {
  c.globalAlpha = a;
  c.fillStyle = back;
  c.fillRect(x, y, s, h);
  const p = s * 0.06;
  fill(w, x + p, y + p * 3, s - 2 * p, h - 6 * p, col);
}
/** What three answers of question q make. calm: only the answers that had to change stay strong. */
function tile(q, v, x, y, s, a = 1, h = s, calm = 0, moved = false) {
  if (a <= 0 || s <= 0) return;
  const w = verdict(...v);
  if (w < 0) return empty(x, y, s, a);
  if (moved && calm > 0) return set_(word(q, w), x, y, s, h, BLUE, '#fff', a);
  const tint = w === gold[q] ? inkAt : redAt,
    full = v[0] === v[1] && v[1] === v[2] ? 1 : 0.62;
  set_(word(q, w), x, y, s, h, tint(mix(full, 0.14, calm)), calm > 0.5 ? tint(0.75) : '#fff', a);
}
/** What the majority usually says in 32 rounds, as strong as it is often. */
function usual(q, o, x, y, s, a) {
  const [w, n] = o ? usually[1][q] : usually[0][q];
  if (w < 0) return empty(x, y, s, a);
  set_(word(q, w), x, y, s, s, (w === gold[q] ? inkAt : redAt)(mix(0.5, 1, n / R)), '#fff', a);
}
/* ---------- what stands on the sheet ---------- */
const cur = new Uint8Array(3 * N),
  nxt = new Uint8Array(3 * N);
const inRound = (r) => Uint8Array.from(cur, (_, i) => draws[i * R + r]);
const plan = () => plans.find((p) => p.c === D.C[cellC] && p.a === D.A[cellA]);
/** Does an answer to question q have to change? */
const changes = (p, q) => [0, 1, 2].some((j) => p.new[3 * q + j] !== p.old[3 * q + j]);
/** New answers come as cards that turn over. */
function show(o, ms) {
  if (page.v('turn') > 0.5) cur.set(nxt);
  nxt.set(o);
  page.to('turn', 0);
  if (ms) page.to('turn', 1, ms);
  else cur.set(o);
}
const wrong = () => {
  const s = page.v('turn') > 0.5 ? nxt : cur;
  let n = 0;
  for (let q = 0; q < N; q++) {
    const v = verdict(s[3 * q], s[3 * q + 1], s[3 * q + 2]);
    if (v >= 0 && v !== gold[q]) n++;
  }
  return n;
};
/** Of the 32 rounds of a question: how often each answer was the majority. */
const tally = (s, q) => {
  const o = new Uint8Array(5);
  for (let k = 0; k < R; k++) {
    const v = verdict(at(s, q, 0, k), at(s, q, 1, k), at(s, q, 2, k));
    if (v >= 0) o[v]++;
  }
  return o;
};
let usually, right;
/* ---------- one question, 32 times ---------- */
let rows = [];
/** Every answer with its round now and the round it is counted in when the counting is best. */
function setRows() {
  rows = [0, 1, 2].map((j) => {
    const r = [...Array(R)].map((_, k) => ({ a: at(draws, qi, j, k), k, t: 0 })),
      free = new Set(r);
    for (let k = 0; k < R; k++) {
      let b = null;
      for (const l of free) if (l.a === at(best, qi, j, k) && (!b || Math.abs(l.k - k) < Math.abs(b.k - k))) b = l;
      free.delete(b);
      b.t = k;
    }
    return r;
  });
}
/** 32 tiles, one for each time the question was asked. */
function times(a, grow) {
  const r = page.rect('a32');
  if (!r || a <= 0) return;
  const L = fit(R, r, true),
    from = page.now.subarray(3 * qi, 3 * qi + 3);
  for (let k = 0; k < R; k++) {
    const u = ease(clamp(grow * 1.5 - (0.5 * k) / R, 0, 1));
    tile(qi, [0, 1, 2].map((j) => at(draws, qi, j, k)), mix(from[0], L.x + (k % L.C) * L.p, u), mix(from[1], L.y + Math.floor(k / L.C) * L.p, u), mix(from[2], L.s, u), a);
  }
}
/** The same 32 times, each as three bars, one for every AI. Counting in another order moves bars from one square to another. */
function threes(a, order) {
  const r = page.rect('a32');
  if (!r || a <= 0) return;
  const L = fit(R, r, true),
    s = L.s - L.p * 0.12,
    h = (s - 2) / 3,
    e = ease(order),
    place = (k) => [L.x + (k % L.C) * L.p, L.y + Math.floor(k / L.C) * L.p];
  c.globalAlpha = a;
  rows.forEach((row, j) => {
    for (const { a: l, k, t } of row) {
      const [x, y] = place(k),
        [p, q] = place(t);
      c.fillStyle = l === gold[qi] ? INK : redAt(0.55);
      c.fillRect(mix(x, p, e), mix(y, q, e) + j * (h + 1), s, h);
    }
  });
}
/* ---------- drawing ---------- */
let alone = null;
function draw() {
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, canvas.width, canvas.height);
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const { now, L } = page;
  if (!L) return;
  alone = page.rect('alone') ?? alone;
  const turn = page.v('turn'),
    avg = page.v('avg'),
    calm = page.v('calm'),
    side = page.v('side'),
    solo = page.open && alone ? page.v('solo') : 0,
    p = page.nr === 3 ? plan() : null;
  for (let i = 0; i <= N; i++) {
    const q = i === N ? ONE : i;
    if (i < N && q === ONE) continue; // it comes last, over the others
    const here = q === ONE ? ease(solo) : 0,
      [x, y, s] = [0, 1, 2].map((k) => (here ? mix(now[3 * q + k], alone[k], here) : now[3 * q + k])),
      seen = solo > 0 && q !== ONE ? 1 - page.part('solo', q) : 1,
      h = s * mix(page.tall, 1, here);
    if (seen <= 0) continue;
    if (avg < 1) {
      const u = turn < 1 ? page.part('turn', q) : 1,
        v = (u > 0.5 ? nxt : cur).subarray(3 * q, 3 * q + 3),
        same = [0, 1, 2].every((j) => cur[3 * q + j] === nxt[3 * q + j]),
        wide = same ? 1 : Math.abs(Math.cos(Math.PI * u)),
        moved = p && [0, 1, 2].every((j) => v[j] === p.new[3 * q + j]) && changes(p, q);
      c.save();
      c.translate(x + s / 2, 0);
      c.scale(Math.max(wide, 0.01), 1);
      tile(q, v, -s / 2, y, s, seen * (1 - avg), h, calm, moved);
      c.restore();
    }
    if (avg > 0) {
      const u = page.part('order', q),
        same = usually[0][q][0] === usually[1][q][0],
        wide = same ? 1 : Math.abs(Math.cos(Math.PI * u));
      c.save();
      c.translate(x + s / 2, 0);
      c.scale(Math.max(wide, 0.01), 1);
      usual(q, u > 0.5, -s / 2, y, s, avg);
      c.restore();
    }
  }
  if (!page.open) return;
  if (page.nr === 1) times(1, page.v('grow'));
  if (page.nr === 2) threes(side, page.v('order'));
  const f = page.nr === 1 || page.nr === 2 ? qi : focus();
  if (page.nr === 0 || page.nr === 3) {
    const r = page.rect('big0');
    if (r) {
      const v = (page.nr === 3 ? plan().new : turn > 0.5 ? nxt : cur).subarray(3 * f, 3 * f + 3);
      tile(f, v, r[0], r[1], r[2], side, r[2], page.nr === 3 && changes(p, f) ? 1 : 0, true);
    }
  }
  if (solo < 1)
    for (const q of new Set([f, page.hover]))
      if (q >= 0) {
        c.globalAlpha = 1 - solo;
        c.strokeStyle = '#fff';
        c.lineWidth = 1.5;
        c.strokeRect(now[3 * q] - 0.5, now[3 * q + 1] - 0.5, now[3 * q + 2] + 1, now[3 * q + 2] + 1);
        c.strokeStyle = INK;
        c.strokeRect(now[3 * q] - 2, now[3 * q + 1] - 2, now[3 * q + 2] + 4, now[3 * q + 2] + 4);
      }
}
/* ---------- words ---------- */
let picked = false,
  changed = 0; // the first question of a plan in which an answer changes
const focus = () => (page.hover >= 0 ? page.hover : page.cursor >= 0 ? page.cursor : page.nr === 3 ? changed : ONE);
const b_ = (x, k = '') => `<b${k && ` class="${k}"`}>${x}</b>`,
  WHO = ['First AI', 'Second AI', 'Third AI'],
  said = (q, v, old) =>
    v
      .map((a, j) => {
        const w = esc(word(q, a));
        return `<p><i>${WHO[j]}</i> ${old && old[j] !== a ? `<s>${esc(word(q, old[j]))}</s> <b class="blue">${w}</b>` : `<b${a === gold[q] ? '' : ' class="red"'}>${w}</b>`}</p>`;
      })
      .join(''),
  outcome = (q, v) => {
    const w = verdict(...v),
      how = v[0] === v[1] && v[1] === v[2] ? 'All three' : 'Two of three';
    return w < 0
      ? `No two agree. The right answer: ${esc(word(q, gold[q]))}.`
      : `${how} say ${esc(word(q, w))}. ${w === gold[q] ? 'That is right.' : `<span class="red">Wrong: it is ${esc(word(q, gold[q]))}.</span>`}`;
  };
const STEPS = [
  () => 'Ask three AIs and believe the majority. But when two make the same mistake, the majority is wrong.',
  () => 'An AI does not always answer the same. Asked again, the majority can change its mind.',
  () => 'Nothing that was said is changed, only which answers are counted together.',
  () =>
    plan().D
      ? `For the majority to be right in ${100 - plan().a} of 100 answers, some answers must change. No way of counting does it with fewer.`
      : 'Counting them together in the right way is enough. No answer has to change.',
];
let sideKey = '';
function words() {
  const s = page.nr,
    k = wrong(),
    line = `${b_(N)} questions. The majority is wrong in ${b_(k, 'red')}.`;
  if (!page.open) {
    if (page.home) set($('#homecap2'), line.replace(/<b>|<\/b>/g, '').replace('<b class="red">' + k, `<span class="red">${k}</span>`));
    return;
  }
  const A = tally(draws, qi)[gold[qi]],
    B = tally(best, qi)[gold[qi]],
    must = Math.floor(plan().D * N + 1e-6);
  set(
    page.$('num'),
    s === 0
      ? page.solo
        ? 'One question for three AIs.'
        : line
      : s === 1
        ? `Asked ${b_(R)} times, the majority is right ${b_(A)} times.`
        : s === 2
          ? page.v('order') > 0
            ? `The same answers, counted differently: ${b_(Math.round((right[1] - right[0]) * page.v('order')))} become right.`
            : `Of ${b_(N)} questions, the majority usually gets ${b_(right[0])} right.`
          : must
            ? `At least ${b_(must, 'blue')} of the 480 answers must change.`
            : `${b_(0, 'blue')} answers must change.`,
  );
  set(
    page.$('note'),
    s === 0
      ? page.solo
        ? ''
        : 'Dark is right, red is wrong. Paler: only two of the three agree.'
      : s === 1
        ? 'Choose any question on the sheet.'
        : s === 2
          ? 'Dark: the majority is usually right. Red: usually wrong.'
          : 'Blue: an answer that must change.',
  );
  set(page.$('text'), STEPS[s]());
  page.$('act').textContent = s === 0 ? (page.solo ? 'Ask 160 questions' : 'Show one') : s === 1 ? 'Another question' : ordered ? 'Count as before' : 'Count differently';
  const q = focus(),
    key = [q, qi, s, round, ordered, cellC, cellA, page.v('turn') > 0.5, page.phone, page.hover].join();
  if (key === sideKey) return;
  sideKey = key;
  const h = page.hover >= 0 ? page.hover : page.cursor,
    from = page.v('turn') > 0.5 ? nxt : cur,
    now = [...from.subarray(3 * q, 3 * q + 3)];
  set(
    page.$('say'),
    h >= 0 && (page.phone || s === 1 || s === 2)
      ? `${esc(D.q[h][0])} ${esc(word(h, gold[h]))}.`
      : s === 0 && page.solo
        ? 'Three open AIs.'
        : s === 3
          ? 'Three open AIs, on average.'
          : 'Three open AIs, asked 32 times.',
  );
  if (s === 0 || s === 3) {
    const o = s === 3 ? [...plan().old.subarray(3 * q, 3 * q + 3)] : null,
      v = o ? [...plan().new.subarray(3 * q, 3 * q + 3)] : now;
    set(page.$('cap0'), `<p class="s">${esc(D.q[q][0])}</p><div class="says">${said(q, v, o)}</div>`);
    set(page.$('cap1'), `<p>${outcome(q, v)}</p>`);
  }
  if (s === 0) {
    const v = [...from.subarray(3 * ONE, 3 * ONE + 3)];
    set(page.$('line'), esc(D.q[ONE][0]));
    set(page.$('three'), said(ONE, v));
    set(page.$('so'), `${outcome(ONE, v)} ${esc(D.q[ONE][3])}.`);
  }
  if (s === 1 || s === 2) {
    set(page.$('cap2'), `<p class="s">${esc(D.q[qi][0])}</p>`);
    set(
      page.$('cap3'),
      s === 1
        ? `<p>The right answer: <b>${esc(word(qi, gold[qi]))}</b>. ${esc(D.q[qi][3])}.</p>`
        : `<p>Each square: three answers counted together. Dark is right; two dark ones win.</p><p class="now">Right ${b_(ordered ? B : A)} times of 32</p>`,
    );
  }
  page.box.setAttribute(
    'aria-label',
    `160 everyday questions. The majority of three AIs is wrong in ${k}. Use the arrow keys to read the questions, Enter to choose one.`,
  );
}
const told = (q) => {
  const v = verdict(...cur.subarray(3 * q, 3 * q + 3));
  return `${D.q[q][0]} The majority: ${v < 0 ? 'no two agree' : `${word(q, v)}, ${v === gold[q] ? 'right' : 'wrong'}`}.`;
};
/* ---------- steps ---------- */
function question(q) {
  qi = q;
  setRows();
  sideKey = '';
}
function step(n, first, was) {
  const ms = first ? 0 : 1;
  ordered = false;
  if (!picked && (n === 1 || n === 2)) question(n === 1 ? D.unsure[0] : D.mended[0]);
  page.$('limits').hidden = n !== 3;
  page.$('act').hidden = n === 3;
  page.to('order', 0);
  page.alone(n === 0, 900 * ms);
  page.to('calm', n === 3 ? 1 : 0, 900 * ms, 300);
  page.to('avg', n === 2 ? 1 : 0, 700 * ms, 200);
  page.to('grow', n === 1 ? 0 : 1);
  if (n === 1) page.to('grow', 1, 1500 * ms, 500);
  if (n === 3) show(plan().new, 1500 * ms);
  else if (was === 3 || first) show(inRound(round), 900 * ms);
}
function limits() {
  cellC = +page.$('c').value;
  cellA = +page.$('a').value;
  const p = plan();
  for (const [k, v] of [
    ['c', p.c],
    ['a', 100 - p.a],
  ]) {
    page.$(k + 'v').textContent = v;
    page.$(k).setAttribute('aria-valuetext', `${v} of 100`);
  }
  changed = [...gold.keys()].find((q) => changes(p, q)) ?? ONE;
  if (page.nr === 3) show(p.new, 800);
}
/* ---------- the home page: one round after the other ---------- */
let beat = 0;
function home_(on) {
  clearTimeout(beat);
  if (!on) return;
  for (const k of ['calm', 'avg', 'order', 'side', 'solo']) page.to(k, 0);
  show(inRound(round), 0);
  if (still.matches) return;
  const next = () =>
    (beat = setTimeout(() => {
      if (page.seen()) show(inRound((round = (round + 1) % R)), 3400);
      next();
    }, 5600));
  next();
}
export const isOpen = () => page.open;
export const home = (on) => page.show(on);
export const enter = (n, animate) => {
  if (!page.open) round = 0; // the page tells of the first time the questions were asked
  page.enter(n, animate);
};
export const leave = () => page.leave();
export async function start(route) {
  [D] = await Promise.all([loadJSON('majority.json'), document.fonts.load('40px Wall'), document.fonts.load('400 40px Fraunces')]);
  draws = num(D.draws);
  best = num(D.best);
  gold = Uint8Array.from(D.q, (q) => q[2].charCodeAt(0) - 65);
  plans = D.plans.map((p) => ({ ...p, new: num(p.new), old: num(p.old) }));
  D.C = [...new Set(plans.map((p) => p.c))].sort((a, b) => a - b);
  D.A = [...new Set(plans.map((p) => p.a))].sort((a, b) => b - a);
  usually = [draws, best].map((s) =>
    [...gold].map((g, q) => {
      const o = tally(s, q);
      let w = -1;
      for (let k = 0; k < 5; k++) if (o[k] && (w < 0 || o[k] > o[w] || (o[k] === o[w] && w === g))) w = k; // as often wrong as right is not right
      return [w, w < 0 ? 0 : o[w]];
    }),
  );
  right = usually.map((u) => u.filter(([w], q) => w === gold[q]).length);
  ONE = D.first;
  $('#stage2').append((canvas = document.createElement('canvas')));
  c = canvas.getContext('2d');
  page = new Page({
    id: 'majority',
    key: 'm',
    stageId: '#stage2',
    slotId: '#slot2',
    n: N,
    steps: 4,
    long: 1.6,
    size(w, h, d) {
      if (W === w && H === h && dpr === d) return;
      [W, H, dpr] = [w, h, d];
      canvas.width = Math.round(w * d);
      canvas.height = Math.round(h * d);
      canvas.style.width = w + 'px';
      canvas.style.height = h + 'px';
    },
    layout: (n, r) => fit(n, r, true),
    draw,
    words,
    step,
    at: home_,
    told,
    route,
    pick(q) {
      if (page.nr === 1 || page.nr === 2) {
        picked = true;
        question(q);
        if (page.nr === 1) {
          page.to('grow', 0);
          page.to('grow', 1, 1200);
        }
        page.measure();
      } else page.cursor = page.cursor === q ? -1 : q;
      sideKey = '';
      page.wake();
    },
  });
  for (const [k, v] of Object.entries({ turn: 0, calm: 0, avg: 0, order: 0, grow: 1, side: 0, solo: 0 })) page.add(k, v);
  page.$('c').max = D.C.length - 1;
  page.$('a').max = D.A.length - 1;
  page.$('c').value = D.C.indexOf(90);
  page.$('a').value = D.A.indexOf(5);
  limits();
  question(ONE);
  cur.set(inRound(0));
  nxt.set(cur);
  page.$('c').oninput = page.$('a').oninput = limits;
  page.$('act').onclick = () => {
    page.clear();
    if (page.nr === 0) page.alone(!page.solo, 1300);
    else if (page.nr === 1) page.pick(D.unsure[(D.unsure.indexOf(qi) + 1) % D.unsure.length]);
    else {
      ordered = !ordered;
      page.to('order', ordered ? 1 : 0, 2200);
    }
    page.wake();
  };
}
