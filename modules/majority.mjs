// The second project: 500 questions, three models, 32 rounds of real answers. Each vote is a third of the ink:
// two or three equal ones print a tile with their letter, dark if it is right, red if not; three different ones leave paper. Every number on screen is counted from the letters.
import { $, clamp, mix, still, set, esc, loadJSON } from './frame.mjs';
import { Page, corner, ease, smooth, fit } from './sheet.mjs';
import { INK, RED, BLUE, CORNER, inkAt, redAt, blueAt } from './ink.mjs';
const N = 500,
  R = 32,
  AJ = 'ABCDEFGHIJ',
  FACE = 'LettersBold';
const num = (s) => Uint8Array.from(s, (c) => c.charCodeAt(0) - 65),
  verdict = (a, b, c) => (a === b || a === c ? a : b === c ? b : -1);
let D, draws, best, gold, plans, page, canvas, c;
let dpr = 1,
  W = 0,
  H = 0,
  round = 0,
  qi = 0,
  ordered = false,
  cellC = 2,
  cellA = 2;
const answered = new Map(),
  covered = () => page.nr === 1 && !answered.has(qi);
const at = (s, q, j, k) => s[(q * 3 + j) * R + k];
/* ---------- a tile ---------- */
const ink_ = new Map();
/** A letter of height h around (x, y). */
function letter(a, x, y, h, col) {
  let m = ink_.get(a);
  if (!m) {
    c.font = `100px ${FACE}`;
    const b = c.measureText(AJ[a]);
    ink_.set(a, (m = [(b.actualBoundingBoxRight - b.actualBoundingBoxLeft) / 200, (b.actualBoundingBoxAscent - b.actualBoundingBoxDescent) / 200]));
  }
  const z = h / 0.7;
  c.font = `${z}px ${FACE}`;
  c.fillStyle = col;
  c.fillText(AJ[a], x - m[0] * z, y + m[1] * z);
}
const strong = (v) => [INK, RED, BLUE][v >> 4],
  pale = (v) => (v >> 4 === 2 ? BLUE : v >> 4 ? redAt(0.5) : inkAt(1 / 3));
/** One vote alone: a third of the ink. */
function single(v, x, y, s, a) {
  c.globalAlpha = a;
  c.fillStyle = [inkAt, redAt, blueAt][v >> 4](1 / 3);
  c.fillRect(x, y, s, s);
  letter(v & 15, x + s / 2, y + s / 2, s * 0.56, strong(v));
}
/** Three votes, letter + 16 if wrong or + 32 if it had to change. Without a majority the letters stand small on paper. */
function tile(v, x, y, s, a = 1, h = s, calm = 0) {
  if (a <= 0) return;
  const Y = y + h / 2,
    moved = calm > 0 ? v.filter((u) => u >> 4 === 2) : [];
  if (moved.length) {
    // one white letter for every vote that had to change
    const z = s * (moved.length > 1 ? 0.42 : 0.56);
    c.globalAlpha = a;
    c.fillStyle = BLUE;
    c.fillRect(x, y, s, h);
    moved.forEach((u, j) => letter(u & 15, x + s * (0.5 + (j - (moved.length - 1) / 2) * 0.44), Y, z, '#fff'));
    return;
  }
  const w = verdict(v[0] & 15, v[1] & 15, v[2] & 15);
  c.globalAlpha = a;
  if (w < 0) {
    c.strokeStyle = CORNER;
    c.lineWidth = 1;
    c.beginPath();
    corner(c, x, y, s);
    c.stroke();
    if (s > 13) for (let j = 0; j < 3; j++) letter(v[j] & 15, x + s * (0.23 + 0.27 * j), Y + s * 0.03, s * 0.24, calm ? redAt(0.36) : pale(v[j]));
    return;
  }
  let n = 0,
    k = 0;
  for (const u of v)
    if ((u & 15) === w) {
      n++;
      k = Math.max(k, u >> 4);
    }
  // where only the changed votes count, all others step back to a tint
  const tint = k ? redAt : inkAt,
    ink = mix(n / 3, k ? 0.16 : 0.11, calm);
  c.fillStyle = k === 2 ? BLUE : tint(ink);
  c.fillRect(x, y, s, h);
  letter(w, x + s / 2, Y, s * 0.56, calm > 0.5 ? tint(k ? 0.8 : 0.66) : '#fff');
}
/** What 32 rounds make of a question: dark if more were right than wrong, else red, as strong as the share of rounds that say so. */
function usual(q, o, x, y, s, a) {
  const p = (l) => mix(asked[q][l], bestOf[q][l], o) / R;
  let bad = 0,
    l = -1;
  for (let k = 0; k < 10; k++)
    if (k !== gold[q]) {
      bad += p(k);
      if (l < 0 || p(k) > p(l)) l = k;
    }
  const ok = p(gold[q]),
    dark = ok >= bad,
    i = dark ? ok : bad;
  c.globalAlpha = a;
  if (i < 0.2) {
    c.strokeStyle = CORNER;
    c.lineWidth = 1;
    c.beginPath();
    corner(c, x, y, s);
    c.stroke();
  }
  c.globalAlpha = a * clamp(i / 0.1, 0, 1);
  c.fillStyle = (dark ? inkAt : redAt)(i);
  c.fillRect(x, y, s, s);
  letter(dark ? gold[q] : l, x + s / 2, y + s / 2, s * 0.56, i > 0.45 ? '#fff' : (dark ? inkAt : redAt)(i + 0.42));
}
/* ---------- what stands on the sheet: letter, + 16 red, + 32 blue ---------- */
const cur = new Uint8Array(3 * N),
  nxt = new Uint8Array(3 * N);
const inRound = (r) => Uint8Array.from(cur, (_, i) => draws[i * R + r] | (draws[i * R + r] === gold[(i / 3) | 0] ? 0 : 16));
const plan = () => plans.find((p) => p.c === D.C[cellC] && p.a === D.A[cellA]);
/** A vote that had to change is blue. */
const inPlan = (p) =>
  Uint8Array.from(cur, (_, i) => {
    const q = (i / 3) | 0,
      a = p.new[i];
    return a | (a !== p.old[i] ? 32 : a === gold[q] ? 0 : 16);
  });
/** New letters come as new prints do: the three slide apart, change, and slide over each other again. */
function show(o, ms) {
  const v = page.v('turn');
  if (v > 0.5) cur.set(nxt);
  nxt.set(o);
  page.to('turn', 0);
  if (ms) page.to('turn', 1, ms);
  else cur.set(o);
}
function count() {
  const s = page.v('turn') > 0.5 ? nxt : cur;
  let n = 0,
    w = 0;
  for (let q = 0; q < N; q++) {
    const v = verdict(s[3 * q] & 15, s[3 * q + 1] & 15, s[3 * q + 2] & 15);
    if (v >= 0) n++;
    if (v >= 0 && v !== gold[q]) w++;
  }
  return { n, w };
}
/** Of the 32 rounds of a question: how often each letter was the majority. */
const tally = (s, q) => {
  const o = new Uint8Array(10);
  for (let k = 0; k < R; k++) {
    const v = verdict(at(s, q, 0, k), at(s, q, 1, k), at(s, q, 2, k));
    if (v >= 0) o[v]++;
  }
  return o;
};
let asked, bestOf, mean;
/* ---------- one question: 32 small prints ---------- */
let rows = [];
/** Every vote with its place now (s, moving at x) and in the best order (t). */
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
const votesAt = (o, k) => [0, 1, 2].map((j) => at(o, qi, j, k)).map((l) => l | (l === gold[qi] ? 0 : 16));
/** The 32 rounds of a question. To regroup, the tiles come apart into their letters, and the letters go to their new places. */
function prints(name, order, grow, a) {
  const r = page.rect(name);
  if (!r || a <= 0) return;
  const L = fit(R, r, true),
    from = page.now.subarray(3 * qi, 3 * qi + 3),
    hide = covered(),
    place = (k) => [L.x + (k % L.C) * L.p, L.y + Math.floor(k / L.C) * L.p],
    before = clamp(1 - order * 4, 0, 1),
    after = clamp(order * 4 - 3, 0, 1);
  for (let k = 0; k < R; k++) {
    const u = ease(clamp(grow * 1.5 - (0.5 * k) / R, 0, 1)),
      [X, Y] = place(k);
    if (hide) {
      c.globalAlpha = a;
      c.strokeStyle = CORNER;
      c.lineWidth = 1;
      c.beginPath();
      corner(c, X, Y, L.s);
      c.stroke();
      continue;
    }
    tile(votesAt(draws, k), mix(from[0], X, u), mix(from[1], Y, u), mix(from[2], L.s, u), a * before);
    tile(votesAt(best, k), X, Y, L.s, a * after);
    const fly = Math.min(1, 4 * (1 - before), 4 * (1 - after));
    if (order <= 0 || order >= 1) continue;
    const e = smooth((order - 0.2) / 0.6);
    c.globalAlpha = a * fly;
    rows.forEach((row, j) => {
      const { a: l, t } = row[k],
        [p, q] = place(t);
      letter(l, mix(X, p, e) + L.s * (0.23 + 0.27 * j), mix(Y, q, e) + L.s * 0.53, L.s * 0.24, l === gold[qi] ? INK : RED);
    });
  }
}
/* ---------- drawing ---------- */
function draw() {
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, canvas.width, canvas.height);
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const { now, L } = page,
    turn = page.v('turn'),
    apart = page.v('apart'),
    avg = page.v('avg'),
    order = page.v('order'),
    calm = page.v('calm');
  if (!L) return;
  // the exam three times, once for each model, side by side
  const g = L.w * 0.03,
    w3 = (L.w - 2 * g) / 3,
    three = apart > 0 && [0, 1, 2].map((j) => fit(N, [L.x + j * (w3 + g), L.y, w3, L.h]));
  for (let q = 0; q < N; q++) {
    const x = now[3 * q],
      y = now[3 * q + 1],
      s = now[3 * q + 2],
      u = turn < 1 ? page.part('turn', q) : 1,
      set_ = u > 0.5 ? nxt : cur,
      v = set_.subarray(3 * q, 3 * q + 3);
    if (covered() && q === qi) {
      c.globalAlpha = 1;
      c.fillStyle = '#fff';
      c.fillRect(x, y, s, s * page.tall);
      continue;
    }
    if (avg < 1) {
      const e = apart > 0 ? page.part('apart', q, 0.3) : 0;
      if (e > 0)
        for (let j = 0; j < 3; j++) {
          const T = three[j];
          single(v[j], mix(x, T.x + (q % T.C) * T.p, e), mix(y, T.y + Math.floor(q / T.C) * T.p, e), mix(s, T.s, e), Math.min(1, e * 5) * (1 - avg));
        }
      const same = cur[3 * q] === nxt[3 * q] && cur[3 * q + 1] === nxt[3 * q + 1] && cur[3 * q + 2] === nxt[3 * q + 2],
        wide = same ? 1 : Math.abs(Math.cos(Math.PI * u)),
        a = (1 - avg) * clamp(1 - 4 * e, 0, 1);
      if (wide === 1) tile(v, x, y, s, a, s * page.tall, calm);
      else {
        c.save();
        c.translate(x + s / 2, 0);
        c.scale(Math.max(wide, 0.01), 1);
        tile(v, -s / 2, y, s, a, s * page.tall, calm);
        c.restore();
      }
    }
    if (avg > 0) usual(q, page.part('order', q), x, y, s, avg);
  }
  if (!page.open) return;
  if (page.nr === 1 || page.nr === 2) {
    prints('a32', 0, page.nr === 1 ? page.v('grow') : 1, page.nr === 1 ? 1 : page.v('side'));
    if (page.nr === 2) prints('b32', order, 1, page.v('side'));
  } else large();
  const h = page.nr === 1 || page.nr === 2 ? qi : page.hover >= 0 ? page.hover : page.cursor;
  for (const q of new Set([h, page.hover]))
    if (q >= 0) {
      c.globalAlpha = 1;
      c.strokeStyle = '#fff';
      c.lineWidth = 1.5;
      c.strokeRect(now[3 * q] - 0.5, now[3 * q + 1] - 0.5, now[3 * q + 2] + 1, now[3 * q + 2] + 1);
      c.strokeStyle = INK;
      c.strokeRect(now[3 * q] - 2, now[3 * q + 1] - 2, now[3 * q + 2] + 4, now[3 * q + 2] + 4);
    }
}
/** The question on the right: its tile and its three votes; or the tile before and after votes changed. */
function large() {
  const q = focus(),
    a = page.v('side'),
    one = (name, v) => {
      const r = page.rect(name);
      if (r) tile(v, r[0], r[1], r[2], a);
    },
    each = (name, v) => {
      const r = page.rect(name);
      if (r) single(v, r[0], r[1], r[2], a);
    },
    s = page.nr === 3 ? inPlanNow : page.v('turn') > 0.5 ? nxt : cur,
    v = s.subarray(3 * q, 3 * q + 3);
  if (page.nr === 3) {
    const o = plan().old.subarray(3 * q, 3 * q + 3).map((l) => l | (l === gold[q] ? 0 : 16));
    one('big0', o);
    one('big1', v);
    for (let j = 0; j < 3; j++) {
      each('v' + j, o[j]);
      each('n' + j, v[j]);
    }
  } else {
    one('big0', v);
    for (let j = 0; j < 3; j++) each('v' + j, v[j]);
  }
}
let inPlanNow;
/* ---------- words ---------- */
const FIRST = 152, // a question everyone can follow, read by the models with some doubt
  CHANGED = 322,
  REPAIRED = 158; // a short one that the best order repairs well
let picked = false;
const focus = () => (page.hover >= 0 ? page.hover : page.cursor >= 0 ? page.cursor : page.nr === 3 ? CHANGED : FIRST);
const pc = (x) => Math.round(100 * x) + '%',
  b_ = (x, k = '') => `<b${k && ` class="${k}"`}>${x}</b>`,
  opt = (q, k) => `${AJ[k]}, ${esc(D.q[q][1][k].replace(/\.$/, ''))}`;
const mine = () => {
  const m = answered.get(qi);
  return m === undefined || m < 0 ? '' : m === gold[qi] ? 'You are right. ' : `You said ${opt(qi, m)}. `;
};
const STEPS = [
  () =>
    'Three language models answer 500 exam questions. Two or three equal votes print the tile; where all three differ, there is no answer.',
  () =>
    covered()
      ? 'Pick an answer, then see what the three models said when asked 32 times.'
      : `${mine()}The right answer is ${opt(qi, gold[qi])}. Each tile is one round of the same question.`,
  () =>
    ordered
      ? `The same answers, in the best order. But if 70% of the questions are to be answered, ${pc(D.perfect.wrong)} of those answers stay wrong.`
      : 'Every model keeps its 32 answers. Only who answers together changes.',
  () =>
    plan().D
      ? 'Each white letter is a vote that must change. No way of working together does it with fewer.'
      : 'Teamwork alone is enough. Every model keeps its answers; only who answers together changes.',
];
let sideKey = '';
function words() {
  const k = count(),
    s = page.nr;
  if (!page.open) {
    if (page.home) set($('#homecap2'), `500 questions, ${k.n} answered, <span class="red">${k.w} ${page.phone ? '' : 'of them '}wrong</span>`);
    return;
  }
  const q = focus(),
    A = tally(draws, qi),
    ok = A[gold[qi]],
    bad = A.reduce((a, b) => a + b, 0) - ok;
  let l, r;
  if (s === 0) {
    l = `${b_(500)} questions, ${b_(k.n)} answered, ${b_(k.w, 'red')} ${page.phone ? '' : 'of them '}wrong`;
    r = 'Dark is right, red is wrong. Paler, only two of the three agree.';
  }
  if (s === 1) {
    l = covered() ? 'What would you say?' : `${b_(R)} rounds, ${b_(ok)} right, ${b_(bad, 'red')} wrong`;
    r = covered() ? 'Or choose another question on the sheet.' : R - ok - bad ? `In ${R - ok - bad} no two agree.` : '';
  }
  if (s === 2) {
    const o = page.v('order');
    l = `${b_(500)} questions, ${b_(Math.round(mix(mean[0], mean[2], o)))} right, ${b_(Math.round(mix(mean[1], mean[3], o)), 'red')} wrong`;
    r = 'On average. Ink: the share of 32 rounds that are right or, in red, wrong.';
  }
  if (s === 3) {
    const v = Math.floor((plan().D * 1500) / 3 + 1e-6);
    l = v ? `At least ${b_(v, 'blue')} of 1,500 votes must change` : `${b_(0, 'blue')} votes must change`;
    r = `Now ${k.n} are answered, ${k.w} of them wrong.`;
  }
  set(page.$('num'), l);
  set(page.$('note'), r);
  set(page.$('text'), STEPS[s]());
  page.$('act').textContent =
    s === 0 ? 'Ask again' : s === 1 ? (covered() ? 'Show their answers' : 'Another question') : ordered ? 'Put them back' : 'Best order';
  const key = [q, qi, s, round, ordered, cellC, cellA, page.v('turn') > 0.5, page.phone].join();
  if (key === sideKey) return;
  sideKey = key;
  const h = page.hover >= 0 ? page.hover : page.cursor;
  set(page.$('say'), h >= 0 && (page.phone || s === 1 || s === 2) ? esc(D.q[h][0]) : '');
  const word = (v) => {
      const a = verdict(...v);
      return a < 0 ? 'no answer' : a === gold[q] ? 'right' : '<span class="red">wrong</span>';
    },
    title = `<p class="s">${esc(D.q[q][0])}</p>`;
  if (s === 0) {
    const v = [0, 1, 2].map((j) => at(draws, q, j, round));
    set(page.$('cap0'), `${title}<p>Two of three: ${word(v)}</p>`);
  }
  if (s === 3) {
    const p = plan(),
      o = [0, 1, 2].map((j) => p.old[3 * q + j]),
      n = [0, 1, 2].map((j) => p.new[3 * q + j]),
      d = o.filter((a, j) => a !== n[j]).length;
    set(page.$('cap0'), `${title}<p>best teamwork: ${word(o)}</p>`);
    set(page.$('cap1'), `<p>${d ? `<span class="blue">${d === 1 ? 'one vote' : 'two votes'} changed</span>: ${word(n)}` : 'no vote has to change'}</p>`);
  }
  if (s === 2) {
    const B = tally(best, qi),
      t = (o) => `${o[gold[qi]]} right, <span class="red">${o.reduce((a, b) => a + b, 0) - o[gold[qi]]} wrong</span>`;
    set(page.$('cap2'), `<p class="s">${esc(D.q[qi][0])}</p><p>as they answered: ${t(A)}</p>`);
    set(page.$('cap3'), `<p>${ordered ? 'best order' : 'the same 32 rounds'}: ${t(ordered ? B : A)}</p>`);
  }
  page.box.setAttribute(
    'aria-label',
    `500 exam questions. ${s === 2 ? 'Averages over 32 rounds' : `${k.n} answered, ${k.w} of them wrong`}. Use the arrow keys to read the questions, Enter to choose one.`,
  );
}
const told = (q) => {
  const v = verdict(...[0, 1, 2].map((j) => cur[3 * q + j] & 15));
  return `${D.q[q][0]} The majority: ${v < 0 ? 'no answer' : v === gold[q] ? 'right' : 'wrong'}.`;
};
/* ---------- steps ---------- */
function question(q) {
  qi = q;
  setRows();
  const [t, o] = D.q[q],
    len = t.length + (o.join('').length > 420 ? 200 : 0);
  page.$('q').className = len >= 230 ? 'long' : len >= 100 ? 'mid' : '';
  page.$('ask').textContent = t;
  page.$('ask').scrollTop = 0;
  page.$('opts').innerHTML = o
    .map((x, k) => `<li><button type="button" data-k="${k}"><i>${AJ[k]}</i><span>${esc(x)}</span></button></li>`)
    .join('');
  mark();
}
function mark() {
  const m = answered.get(qi),
    hide = covered();
  page
    .$('opts')
    .querySelectorAll('button')
    .forEach((b, k) => {
      b.disabled = !hide;
      b.className = hide ? '' : k === gold[qi] ? 'right' : k === m ? 'miss' : '';
      b.setAttribute(
        'aria-label',
        AJ[k] + ', ' + D.q[qi][1][k] + (hide ? '' : k === gold[qi] ? ', the right answer' : k === m ? ', your answer' : ''),
      );
    });
}
function reveal(m) {
  answered.set(qi, m);
  mark();
  page.to('grow', 0);
  page.to('grow', 1, 1500);
}
function step(n, first, was) {
  const ms = first ? 0 : 1;
  ordered = false;
  if (!picked && n === 2) question(REPAIRED);
  if (!picked && n === 1 && qi === REPAIRED) question(D.first[0]);
  page.$('limits').hidden = n !== 3;
  page.$('act').hidden = n === 3;
  page.to('order', 0);
  page.to('side', 0);
  page.to('side', 1, 600 * ms, 500);
  page.to('calm', n === 3 ? 1 : 0, 900 * ms, 300);
  page.to('avg', n === 2 ? 1 : 0, 700 * ms, 200);
  page.to('grow', 1);
  mark();
  if (n === 3) {
    inPlanNow = inPlan(plan());
    show(inPlanNow, 1500 * ms);
  } else if (was === 3 || first) show(inRound(round), 1300 * ms);
  // the first thing seen: three prints of the exam, which slide over each other
  page.to('apart', 0);
  if (n === 0 && !still.matches) {
    page.to('apart', 1, first ? 0 : 1000, first ? 0 : 100);
    page.later(first ? 1300 : 2300, () => page.to('apart', 0, 1700));
  }
}
function limits() {
  cellC = +page.$('c').value;
  cellA = +page.$('a').value;
  const p = plan();
  for (const [k, v] of [
    ['c', p.c],
    ['a', p.a],
  ]) {
    page.$(k + 'v').textContent = v + '%';
    page.$(k).setAttribute('aria-valuetext', v + '%');
  }
  if (page.nr !== 3) return;
  inPlanNow = inPlan(p);
  show(inPlanNow, 800);
}
/** Long answers get smaller type until all ten can be read without scrolling. */
function fitted() {
  const box = page.$('q');
  for (const e of [page.$('ask'), page.$('opts')]) {
    e.style.fontSize = '';
    if (page.phone || page.nr !== 1) continue;
    let z = parseFloat(getComputedStyle(e).fontSize);
    while (box.scrollHeight > box.clientHeight + 1 && z > 12) e.style.fontSize = (z -= 0.5) + 'px';
  }
}
/* ---------- the home page: one round after the other ---------- */
let beat = 0;
function home_(on) {
  clearTimeout(beat);
  if (!on) return;
  for (const k of ['calm', 'apart', 'avg', 'order', 'side']) page.to(k, 0);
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
export const enter = (n, animate) => page.enter(n, animate);
export const leave = () => page.leave();
export async function start(route) {
  [D] = await Promise.all([loadJSON('majority.json'), document.fonts.load(`20px ${FACE}`, 'A')]);
  draws = num(D.draws);
  best = num(D.best);
  gold = Uint8Array.from(D.q, (q) => q[2].charCodeAt(0) - 65);
  plans = D.plans.map((p) => ({ ...p, new: num(p.new), old: num(p.old) }));
  D.C = [...new Set(plans.map((p) => p.c))].sort((a, b) => a - b);
  D.A = [...new Set(plans.map((p) => p.a))].sort((a, b) => a - b);
  asked = [...gold].map((_, q) => tally(draws, q));
  bestOf = [...gold].map((_, q) => tally(best, q));
  mean = [asked, bestOf].flatMap((s) => {
    let ok = 0,
      all = 0;
    s.forEach((o, q) => {
      ok += o[gold[q]];
      all += o.reduce((a, b) => a + b, 0);
    });
    return [ok / R, (all - ok) / R];
  });
  $('#stage2').append((canvas = document.createElement('canvas')));
  c = canvas.getContext('2d');
  page = new Page({
    id: 'majority',
    key: 'm',
    stageId: '#stage2',
    slotId: '#slot2',
    n: N,
    steps: 4,
    size(w, h, d) {
      if (W === w && H === h && dpr === d) return;
      [W, H, dpr] = [w, h, d];
      canvas.width = Math.round(w * d);
      canvas.height = Math.round(h * d);
      canvas.style.width = w + 'px';
      canvas.style.height = h + 'px';
    },
    draw,
    words,
    step,
    at: home_,
    told,
    route,
    fitted,
    pick(q) {
      if (page.nr < 3) picked = true;
      if (page.nr === 2) question(q);
      else if (page.nr === 3 || page.phone) page.cursor = q;
      if (page.nr === 0 || page.nr === 1) {
        if (page.phone && page.nr === 0) return;
        question(q);
        if (page.nr === 0) page.go(1);
        else page.measure();
      }
      sideKey = '';
      page.wake();
    },
  });
  for (const [k, v] of Object.entries({ turn: 0, calm: 0, apart: 0, avg: 0, order: 0, grow: 1, side: 0 })) page.add(k, v);
  page.$('c').max = D.C.length - 1;
  page.$('a').max = D.A.length - 1;
  page.$('c').value = cellC = D.C.indexOf(70);
  page.$('a').value = cellA = D.A.indexOf(5);
  limits();
  question(D.first[0]);
  cur.set(inRound(0));
  nxt.set(cur);
  page.$('c').oninput = page.$('a').oninput = limits;
  page.$('opts').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    e.stopPropagation();
    if (b && covered()) reveal(+b.dataset.k);
  });
  page.$('act').onclick = () => {
    page.clear();
    if (page.nr === 0) {
      page.to('apart', 0, page.v('apart') ? 600 : 0);
      show(inRound((round = (round + 1) % R)), 1700);
    } else if (page.nr === 1) {
      if (covered()) return reveal(-1);
      question(D.first[(D.first.indexOf(qi) + 1) % D.first.length]);
      page.measure();
    } else {
      ordered = !ordered;
      page.to('order', ordered ? 1 : 0, 2200);
    }
    page.wake();
  };
}
