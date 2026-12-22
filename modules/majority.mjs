/* The second project: 500 questions, three letters each, 32 rounds of real answers. Every number on screen is counted from the letters. */
import { $, clamp, mix, still, set, esc, hash, setHash, loadJSON, toProject, arrived, toHome, goBack, markStep } from './frame.mjs';
const INK = '#14182b',
  INK2 = '#3b4b86',
  RED = '#cf3517',
  BLUE = '#3f5bc0',
  COL = [INK, RED, BLUE],
  AJ = 'ABCDEFGHIJ',
  N = 500,
  R = 32,
  FACE = ['LettersThin', 'LettersBold'];
const ease = (u) => (u < 0.5 ? 4 * u ** 3 : 1 - (2 - 2 * u) ** 3 / 2),
  num = (s) => Uint8Array.from(s, (c) => c.charCodeAt(0) - 65),
  verdict = (a, b, c) => (a === b || a === c ? a : b === c ? b : -1);
let D,
  draws,
  best,
  gold,
  plans,
  open = false,
  atHome = false,
  step = 0,
  round = 0,
  qi = 0,
  phone = false,
  route = () => {},
  canvas,
  c,
  dpr = 1,
  W = 0,
  H = 0,
  raf = 0,
  dirty = true;
let homeRect = null,
  boxRect = null,
  off = [0, 0],
  answered = new Map(),
  cover = true,
  hover = -1,
  cursor = -1,
  cellC = 2,
  cellA = 2,
  drag = null,
  timers = [],
  waveEnd = 0;
/* ---------- small motions ---------- */
const tw = { dock: 0, rows: 0, seen: 0 };
for (const k in tw) tw[k] = { v: tw[k], a: tw[k], b: tw[k], t: 0, ms: 1 };
const go2 = (k, b, ms) => {
  const w = tw[k];
  if (w.b === b && ms) return;
  if (still.matches || !ms) Object.assign(w, { v: b, a: b, b, t: 0 });
  else Object.assign(w, { a: w.v, b, t: performance.now(), ms });
  wake();
};
const wake = () => {
    dirty = true;
    raf ||= requestAnimationFrame(tick);
  },
  later = (ms, f) => timers.push(setTimeout(f, still.matches ? 0 : ms)),
  clear = () => {
    timers.forEach(clearTimeout);
    timers = [];
  };
/* ---------- the wall: one byte per letter, letter + 16 if it decides + 32 red or 64 blue ---------- */
const cur = new Uint8Array(3 * N),
  nxt = new Uint8Array(3 * N),
  t0 = new Float64Array(3 * N),
  FLIP = 320;
const JIT = Float64Array.from({ length: N }, (_, i) => (((Math.sin(i * 127.1 + 3) * 43758.5453) % 1) + 1) % 1);
function codes(get, changed) {
  const o = new Uint8Array(3 * N);
  for (let q = 0; q < N; q++) {
    const v = verdict(get(q, 0), get(q, 1), get(q, 2));
    for (let j = 0; j < 3; j++) {
      const a = get(q, j),
        b = changed && changed(q, j);
      o[3 * q + j] = a | (v === a || b ? 16 : 0) | (b ? 64 : a === gold[q] ? 0 : 32);
    }
  }
  return o;
}
const inRound = (r) => codes((q, j) => draws[(q * 3 + j) * R + r]);
const plan = () => plans.find((p) => p.c === D.C[cellC] && p.a === D.A[cellA]),
  inPlan = (p) =>
    codes(
      (q, j) => p.new[3 * q + j],
      (q, j) => p.new[3 * q + j] !== p.old[3 * q + j],
    );
function show(o, wave) {
  const now = performance.now(),
    L = layout(open ? boxRect : homeRect);
  if (still.matches || !L) wave = -1;
  waveEnd = wave < 0 ? 0 : now + wave + FLIP + 120;
  for (let q = 0; q < N; q++) {
    const d = wave < 0 ? 0 : wave * (0.8 * ((0.3 * (q % L.cols)) / L.cols + (0.7 * Math.floor(q / L.cols)) / L.rows) + 0.2 * JIT[q]);
    for (let j = 0; j < 3; j++) {
      const i = 3 * q + j;
      if (t0[i] && now > t0[i] + FLIP / 2) cur[i] = nxt[i];
      nxt[i] = o[i];
      if (wave < 0) {
        cur[i] = o[i];
        t0[i] = 0;
      } else t0[i] = cur[i] !== o[i] ? now + d + 45 * j : 0;
    }
  }
  wake();
}
/** Counted from the letters that can be seen right now. */
function count(end) {
  const now = performance.now();
  let n = 0,
    w = 0,
    b = 0;
  for (let q = 0; q < N; q++) {
    const s = (j) => {
        const i = 3 * q + j;
        return end || (t0[i] && now > t0[i] + FLIP / 2) ? nxt[i] : cur[i];
      },
      x = s(0),
      y = s(1),
      z = s(2),
      v = verdict(x & 15, y & 15, z & 15);
    if (v >= 0) {
      n++;
      if (v !== gold[q]) w++;
    }
    b += (x >> 6) + (y >> 6) + (z >> 6);
  }
  return { n, w, b };
}
const memo = new Map();
function layout(r) {
  if (!r || r[2] < 40) return null;
  const k = r.join();
  let L = memo.get(k);
  if (L) return L;
  for (const cols of [10, 20, 25, 50]) {
    const rows = N / cols,
      fs = Math.min(r[2] / (cols * 2.9 - 0.55), r[3] / ((rows - 1) * 1.12 + 0.7));
    if (!L || fs > L.fs) L = { cols, rows, fs };
  }
  const p = L.fs * 0.79;
  L.p = p;
  L.x0 = r[0];
  L.dx = (r[2] - 3 * p) / (L.cols - 1);
  L.dy = (r[3] - L.fs * 0.72) / (L.rows - 1);
  L.y0 = r[1] + L.fs * 0.71;
  memo.set(k, L);
  return L;
}
const at = (L, q, j) => [L.x0 + (q % L.cols) * L.dx + (j + 0.5) * L.p, L.y0 + Math.floor(q / L.cols) * L.dy];
/* ---------- one question: three rows of 32 letters ---------- */
let rows = [];
const rowsH = () => (phone ? 166 : 172);
function geo() {
  const [x, y, w, h] = boxRect,
    nw = phone ? 0 : 176,
    pw = (w - nw) / R;
  return {
    x: x + nw,
    pw,
    fs: Math.min(pw * (phone ? 1.12 : 0.86), 29),
    y: (j) => y + h - rowsH() + (phone ? 25 + j * 39 : 26 + j * 38) + (j === 3 ? (phone ? 4 : 9) : 0),
    top: y + h - rowsH(),
  };
}
const setRows = () => {
  rows = [0, 1, 2].map((j) => [...Array(R)].map((_, k) => ({ a: draws[(qi * 3 + j) * R + k], s: k, x: k })));
};
const inSlot = () => {
  const g = [0, 1, 2].map(() => Array(R));
  rows.forEach((r, j) => r.forEach((l) => (g[j][l.s] = l.a)));
  return g;
};
const tally = () => {
  const g = inSlot(),
    v = g[0].map((a, k) => verdict(a, g[1][k], g[2][k]));
  return { v, ok: v.filter((x) => x === gold[qi]).length, bad: v.filter((x) => x >= 0 && x !== gold[qi]).length };
};
function arrange(get) {
  rows.forEach((r, j) => {
    const free = new Set(r);
    for (let k = 0; k < R; k++) {
      const a = get(j, k);
      let b = null;
      for (const l of free) if (l.a === a && (!b || Math.abs(l.s - k) < Math.abs(b.s - k))) b = l;
      free.delete(b);
      b.to = k;
    }
    for (const l of r) l.s = l.to;
  });
  if (still.matches) rows.flat().forEach((l) => (l.x = l.s));
  wake();
}
const isBest = () => {
  const t = tally(),
    b = [0, 0];
  for (let k = 0; k < R; k++) {
    const v = verdict(...[0, 1, 2].map((j) => best[(qi * 3 + j) * R + k]));
    if (v === gold[qi]) b[0]++;
    else if (v >= 0) b[1]++;
  }
  return t.ok === b[0] && t.bad === b[1];
};
/* ---------- drawing ---------- */
function tick(t) {
  raf = 0;
  let live = false;
  const now = performance.now();
  for (const k in tw) {
    const w = tw[k];
    if (w.v !== w.b) {
      const u = clamp((now - w.t) / w.ms, 0, 1);
      w.v = u >= 1 ? w.b : mix(w.a, w.b, ease(u));
      live = true;
    }
  }
  for (const r of rows)
    for (const l of r) {
      if (drag?.l === l) continue;
      const d = l.s - l.x;
      if (d) {
        l.x = Math.abs(d) < 0.004 ? l.s : l.x + d * 0.17;
        live = true;
      }
    }
  dirty = false;
  if (open || atHome) draw(now);
  if (now < waveEnd) live = true;
  if (live || dirty) raf ||= requestAnimationFrame(tick);
}
const buckets = [...Array(8)].map(() => []),
  BASE = 40;
function draw(now) {
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, W, H);
  const A = homeRect && layout(homeRect),
    B = boxRect && open ? layout(boxRect) : null,
    u = open && B ? (A && tw.dock.v < 1 ? tw.dock.v : 1) : 0,
    p = open ? tw.rows.v : 0,
    G = open && boxRect ? geo() : null,
    wallA = clamp(1 - 1.7 * p, 0, 1);
  if (!A && !B) return;
  for (const b of buckets) b.length = 0;
  const flips = [];
  const fs = u <= 0 ? A.fs : u >= 1 ? B.fs : 0,
    ends =
      u > 0 && u < 1 ? [Math.min(homeRect[1], boxRect[1]) - 50, Math.max(homeRect[1] + homeRect[3], boxRect[1] + boxRect[3]) + 50] : null,
    front = ends && mix(ends[0], ends[1], u);
  for (let q = 0; q < N; q++) {
    const mine = p > 0 && q === qi;
    if (wallA <= 0 && !mine) continue;
    for (let j = 0; j < 3; j++) {
      const i = 3 * q + j;
      let z;
      if (u <= 0) z = at(A, q, j);
      else if (u >= 1) z = at(B, q, j);
      else {
        // a line passes down the page: above it the open wall, below it the home wall, and letters turn as it passes
        for (const [L, k] of [
          [A, 1],
          [B, -1],
        ]) {
          const z = at(L, q, j),
            s = clamp((k * (z[1] - L.fs * 0.35 - front)) / 46, 0, 1);
          if (s > 0.02) flips.push(z[0], z[1], cur[i], s, L.fs);
        }
        continue;
      }
      if (mine) continue;
      let code = cur[i];
      if (t0[i]) {
        const f = (now - t0[i]) / FLIP;
        if (f >= 1) {
          cur[i] = code = nxt[i];
          t0[i] = 0;
        } else if (f > 0) {
          flips.push(z[0], z[1], f < 0.5 ? code : nxt[i], (code & 15) === (nxt[i] & 15) ? 1 : Math.abs(Math.cos(Math.PI * f)), fs);
          continue;
        }
      }
      buckets[code >> 4].push(z[0], z[1], code & 15);
    }
  }
  c.textAlign = 'center';
  c.textBaseline = 'alphabetic';
  c.globalAlpha = wallA;
  for (let b = 0; b < 8; b++) {
    const l = buckets[b];
    if (!l.length) continue;
    c.font = `${fs}px ${FACE[b & 1]}`;
    c.fillStyle = COL[b >> 1];
    for (let k = 0; k < l.length; k += 3) c.fillText(AJ[l[k + 2]], l[k], l[k + 1]);
  }
  for (let k = 0; k < flips.length; k += 5) {
    const o = flips[k + 2],
      s = flips[k + 3],
      fs = flips[k + 4],
      mid = flips[k + 1] - fs * 0.35;
    c.setTransform(dpr, 0, 0, dpr * s, dpr * flips[k], dpr * (mid + fs * 0.35 * s));
    c.font = `${fs}px ${FACE[(o >> 4) & 1]}`;
    c.fillStyle = COL[o >> 5];
    c.fillText(AJ[o & 15], 0, 0);
  }
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  const h = open && (step === 0 || step === 3) && tw.rows.v < 0.01 ? (hover >= 0 ? hover : cursor) : -1;
  if (h >= 0) {
    const [a, y] = at(B, h, 0);
    c.fillStyle = INK;
    c.fillRect(a - B.p / 2, y + Math.min(B.fs * 0.12, 3), 3 * B.p, 1.5);
  }
  c.globalAlpha = 1;
  if (p > 0 && G) rowsDraw(G, p, B);
  words(now);
}
function rowsDraw(G, p, B) {
  const t = tally(),
    seen = tw.seen.v,
    g = inSlot();
  c.textAlign = 'center';
  rows.forEach((r, j) => {
    const y = G.y(j);
    c.globalAlpha = clamp(2 * p - 1, 0, 1);
    c.font = `${phone ? 13 : 16}px "DM Sans"`;
    c.fillStyle = INK2;
    c.textAlign = 'left';
    if (phone) c.fillText(D.models[j], boxRect[0], y - 13.5 - 2);
    else c.fillText(D.models[j], boxRect[0], y - 2);
    c.textAlign = 'center';
    for (const l of r) {
      const first = l === lead(j),
        s = first ? 1 : clamp(seen * 1.7 - (0.7 * l.x) / R, 0, 1);
      let x = G.x + (l.x + 0.5) * G.pw,
        yy = y + (phone ? G.fs * 0.35 - 2 : 0),
        f = G.fs;
      if (!first || p >= 1) {
        if (s * p < 0.004) {
          continue;
        }
      }
      if (first && p < 1) {
        const z = at(B, qi, j);
        x = mix(z[0], x, p);
        yy = mix(z[1], yy, p);
        f = mix(B.fs, f, p);
      }
      const v = t.v[l.s],
        known = seen > 0.02 || (p < 1 && step === 0),
        heavy = known && v === l.a;
      c.globalAlpha = first ? 1 : s * p;
      c.font = `${f}px ${FACE[+heavy]}`;
      c.fillStyle = known && l.a !== gold[qi] ? RED : INK;
      const up = drag?.l === l;
      c.fillText(AJ[l.a], x, yy - (up ? 5 : 0));
      if (up) c.fillRect(x - G.pw * 0.4, yy + 2, G.pw * 0.8, 1.5);
    }
  });
  const a = clamp(2 * p - 1, 0, 1),
    y = G.y(3) + (phone ? G.fs * 0.35 - 2 : 0),
    ly = phone ? G.y(3) - 22 : G.y(3) - 31;
  c.globalAlpha = a * seen;
  c.fillStyle = '#b9c3e6';
  c.fillRect(boxRect[0], ly, boxRect[2], 1);
  c.font = `${phone ? 13 : 16}px "DM Sans"`;
  c.fillStyle = INK2;
  c.textAlign = 'left';
  c.fillText('the panel says', boxRect[0], phone ? y + 22 : G.y(3) - 2);
  c.textAlign = 'center';
  t.v.forEach((v, k) => {
    const x = G.x + (k + 0.5) * G.pw,
      s = clamp(seen * 1.7 - (0.7 * k) / R, 0, 1);
    c.globalAlpha = a * s;
    if (v < 0) {
      c.fillStyle = '#7584bd';
      c.fillRect(x - G.pw * 0.16, y - G.fs * 0.34, G.pw * 0.32, 1);
    } else {
      c.font = `${G.fs}px ${FACE[1]}`;
      c.fillStyle = v === gold[qi] ? INK : RED;
      c.fillText(AJ[v], x, y);
    }
  });
  c.globalAlpha = 1;
}
let leadCol = 0;
const lead = (j) => (rows[j].home ??= rows[j].find((l) => l.s === leadCol));
/* ---------- words ---------- */
const pc = (x) => Math.round(100 * x) + '%',
  b_ = (x, k = '') => `<b${k && ` class="${k}"`}>${x}</b>`;
const STEPS = [
  () =>
    'Three language models answer 500 exam questions. Two equal letters decide and are set bold; otherwise the panel stays silent. Dark is right, red is wrong.',
  () => (cover ? 'Pick an answer, then see what the three models said when asked 32 times.' : `${mine()}${tell()}`),
  () =>
    `${lesson()} With perfect teamwork on all 500 questions, answering 70% of them, ${b_(pc(D.perfect.wrong), 'red')} of those answers would still be wrong.`,
  () =>
    plan().D
      ? 'The votes in blue must change. No way of working together does it with fewer. The number is for these three models on this exam.'
      : 'Teamwork alone is enough. Every model keeps its answers; only who errs together changes.',
];
/** After the best order: either teamwork was all the question lacked, or it was not. */
const TEAM = 112,
  ordered = () => rows.length && tried && isBest();
let tried = false;
function lesson() {
  if (!ordered()) return 'Each model keeps its 32 answers. Only who errs together changes.';
  const t = tally();
  return t.ok === R
    ? `All ${R} right. Teamwork was all it lacked.`
    : t.bad
      ? `Even the best order leaves ${t.bad} of ${R} wrong. Here the votes themselves must change.`
      : 'The best order leaves no wrong answer, only silence.';
}
const opt = (k) => `${AJ[k]}, ${esc(D.q[qi][1][k].replace(/\.$/, ''))}`,
  mine = () => {
    const m = answered.get(qi);
    return m === undefined || m < 0 ? '' : m === gold[qi] ? 'You are right. ' : 'You said ' + opt(m) + '. ';
  },
  tell = () => `The right answer is ${opt(gold[qi])}. Below each round is what two or more of them agree on.`;
let lastScore = '';
function words(now) {
  const k = count(false);
  if (!open) {
    if (atHome)
      set($('#homecap2'), `Three models, 500 questions: ${pc(k.n / N)} answered, <span class="red">${pc(k.w / k.n)} of those wrong</span>`);
    return;
  }
  let s = '',
    h = '';
  if (step === 0 || step === 3) {
    const q = hover >= 0 ? hover : cursor;
    h =
      q >= 0
        ? esc(D.q[q][0])
        : step === 0
          ? (phone ? '' : 'The exam is MMLU-Pro, easiest questions first. In each group: ') + D.models.join(', ') + '.'
          : `In this round ${k.n} of 500 questions are answered, ${k.w} of them wrong.${plan().D && !phone ? ` On average ${plan().D.toFixed(3)} votes per question change.` : ''}`;
  }
  if (step === 0) s = `${b_(pc(k.n / N))} answered, ${b_(pc(k.w / k.n), 'red')} of those wrong`;
  if (step === 1 || step === 2) {
    const t = tally();
    s = cover ? 'What would you say?' : `${b_(t.ok)} right, ${b_(t.bad, 'red')} wrong, ${b_(R - t.ok - t.bad)} silent`;
    h = cover
      ? ''
      : step === 1
        ? '32 rounds of the same question'
        : isBest()
          ? 'No order does better.'
          : 'Drag a letter onto another in its row to swap them.';
  }
  if (step === 3) {
    const v = Math.floor((plan().D * 1500) / 3 + 1e-6);
    s = v ? `At least ${b_(v, 'blue')} of 1,500 votes must change` : `${b_(0, 'blue')} votes must change`;
  }
  $('#m-team').hidden = !(step === 2 && ordered() && tally().bad);
  set($('#m-num'), s);
  set($('#m-hint'), h);
  $('#m-hint').classList.toggle('asks', (hover >= 0 || cursor >= 0) && (step === 0 || step === 3));
  set($('#m-text'), STEPS[step]());
}
/* ---------- steps ---------- */
function question(q, col = 0) {
  qi = q;
  tried = false;
  leadCol = col;
  setRows();
  cover = !answered.has(q);
  const [t, o] = D.q[q],
    len = t.length + (o.join('').length > 420 ? 200 : 0);
  const m = $('#m-q').classList;
  m.toggle('mid', len >= 100 && len < 230);
  m.toggle('long', len >= 230);
  $('#m-ask').textContent = t;
  $('#m-ask').scrollTop = 0;
  $('#m-opts').innerHTML = o
    .map((x, k) => `<li><button type="button" data-k="${k}"><i>${AJ[k]}</i><span>${esc(x)}</span></button></li>`)
    .join('');
  mark();
}
function mark() {
  const m = answered.get(qi);
  document.querySelectorAll('#m-opts button').forEach((b, k) => {
    b.disabled = !cover;
    b.className = cover ? '' : k === gold[qi] ? 'right' : k === m ? 'miss' : '';
    b.setAttribute(
      'aria-label',
      AJ[k] + ', ' + D.q[qi][1][k] + (cover ? '' : k === gold[qi] ? ', the right answer' : k === m ? ', your answer' : ''),
    );
  });
  $('#m-see').hidden = !(step === 1 && cover);
}
function reveal(m) {
  answered.set(qi, m);
  cover = false;
  mark();
  go2('seen', 1, 900);
  if (phone) measure();
  wake();
}
function go(n, first) {
  n = clamp(n, 0, 3);
  clear();
  const was = step;
  step = n;
  hover = cursor = -1;
  drag = null;
  markStep($('#m-steps'), n);
  const one = n === 1 || n === 2;
  $('#m-q').classList.toggle('on', one);
  for (const [s, on] of [
    ['#m-again', n === 0],
    ['#m-other', one],
    ['#m-order', n === 2],
    ['#m-limits', n === 3],
    ['#majority-page .paper.end', n === 3],
  ])
    $(s).hidden = !on;
  if (one && !rows.length) question(D.first[0], round);
  if (n === 2 && cover) (answered.set(qi, -1), (cover = false));
  mark();
  if (open) measure();
  if (one) {
    go2('seen', cover ? 0 : 1, first ? 0 : n === 2 && was !== 1 ? 900 : 500);
    go2('rows', 1, first ? 0 : 850);
  } else go2('rows', 0, first ? 0 : 750);
  if (n === 0) show(inRound(round), first ? -1 : was === 3 ? 1300 : 500);
  if (n === 3) show(inPlan(plan()), first ? -1 : was === 0 ? 1500 : 700);
  if (n === 1 && was === 2 && !first) arrange((j, k) => draws[(qi * 3 + j) * R + k]);
  if (open) {
    const u = '#majority/' + (n + 1);
    if (hash() !== u) setHash(u, 1);
    label();
  }
  wake();
}
function label() {
  const b = $('#m-box');
  if (step === 0 || step === 3) {
    const k = count(true);
    b.setAttribute(
      'aria-label',
      `${N} questions, three letters each. ${k.n} answered, ${k.w} of them wrong${step === 3 ? `, ${k.b} votes changed` : ''}. Use the arrow keys to read the questions, Enter to open one.`,
    );
    b.setAttribute('role', 'application');
    b.tabIndex = 0;
  } else {
    b.setAttribute('role', 'group');
    b.setAttribute('aria-label', 'One question, three models, 32 rounds');
    b.tabIndex = -1;
  }
}
const again = () => {
  round = (round + 1) % R;
  show(inRound(round), 900);
  if (open) label();
};
function limits() {
  cellC = +$('#m-c').value;
  cellA = +$('#m-a').value;
  const p = plan();
  $('#m-cv').textContent = p.c + '%';
  $('#m-av').textContent = p.a + '%';
  $('#m-c').setAttribute('aria-valuetext', p.c + '%');
  $('#m-a').setAttribute('aria-valuetext', p.a + '%');
  if (step === 3 && open) {
    show(inPlan(p), 650);
    label();
  }
  wake();
}
/* ---------- where things are ---------- */
function size(w, h) {
  dpr = Math.min(devicePixelRatio || 1, 2);
  if (W !== w || H !== h || canvas.width !== Math.round(w * dpr)) {
    W = w;
    H = h;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    canvas.style.width = w + 'px';
    canvas.style.height = h + 'px';
  }
}
/** Long answers get smaller type until all ten can be read without scrolling. */
function fit() {
  for (const e of [$('#m-ask'), $('#m-opts')]) {
    e.style.fontSize = '';
    if (!open || phone || step < 1 || step > 2) continue;
    let z = parseFloat(getComputedStyle(e).fontSize);
    while (e.scrollHeight > e.clientHeight + 1 && z > 12) e.style.fontSize = (z -= 0.5) + 'px';
  }
}
function measure() {
  if (D && !open && atHome) words();
  phone = innerWidth < 700;
  const st = $('#stage2');
  if (open) {
    const bx = $('#m-box'),
      J = $('#majority-page');
    bx.style.setProperty('--boxh', '0px');
    bx.style.setProperty('--rows', rowsH() + 'px');
    const used = J.querySelector('main').getBoundingClientRect().bottom - J.getBoundingClientRect().top,
      one = step === 1 || step === 2;
    let h = Math.max(phone ? 630 : 400, Math.round(innerHeight - used - (phone ? 0 : 22)));
    if (phone && one) h = $('#m-q').scrollHeight + rowsH() + 14;
    bx.style.setProperty('--boxh', h + 'px');
    const r = bx.getBoundingClientRect();
    boxRect = [r.left + scrollX, r.top + scrollY, r.width, r.height];
    st.style.left = st.style.top = '0px';
    size(
      document.documentElement.clientWidth,
      Math.ceil(
        Math.max(boxRect[1] + boxRect[3] + 14, homeRect && tw.dock.v < 1 ? Math.min(innerHeight, homeRect[1] + homeRect[3] + 8) : 0),
      ),
    );
    off = [scrollX, scrollY];
  } else if (atHome) {
    const r = $('#slot2').getBoundingClientRect(),
      e = 6;
    if (r.width) {
      st.style.left = r.left + scrollX - e + 'px';
      st.style.top = r.top + scrollY - e + 'px';
      size(r.width + 2 * e, r.height + 2 * e);
      homeRect = [e, e, r.width, r.height];
    }
  }
  fit();
  wake();
}
/* ---------- hands ---------- */
const tripletAt = (x, y) => {
  const L = layout(boxRect);
  x += scrollX;
  y += scrollY;
  const a = Math.round((x - L.x0 - 1.5 * L.p) / L.dx),
    b = Math.round((y - L.y0 + L.fs * 0.35) / L.dy);
  if (a < 0 || b < 0 || a >= L.cols || b >= L.rows) return -1;
  return Math.abs(x - L.x0 - a * L.dx - 1.5 * L.p) <= 1.5 * L.p + 6 ? b * L.cols + a : -1;
};
const letterAt = (x, y) => {
  const G = geo();
  x += scrollX;
  y += scrollY;
  for (let j = 0; j < 3; j++)
    if (Math.abs(y - (G.y(j) - G.fs * (phone ? 0 : 0.35))) < 19) {
      const k = Math.floor((x - G.x) / G.pw);
      if (k >= 0 && k < R) return [j, k];
    }
  return null;
};
const pickQ = (q) => {
  const col = step === 0 ? round : 0;
  question(q, col);
  tw.seen.v = tw.seen.b = 0;
  go(1);
};
function hands() {
  const bx = $('#m-box');
  bx.addEventListener('pointermove', (e) => {
    if (drag) {
      drag.l.x = clamp((e.clientX + scrollX - geo().x) / geo().pw - 0.5, 0, R - 1);
      wake();
      return;
    }
    if (step === 0 || step === 3) {
      const q = tripletAt(e.clientX, e.clientY);
      if (q !== hover) {
        hover = q;
        wake();
      }
      bx.style.cursor = q < 0 ? '' : 'pointer';
    } else bx.style.cursor = step === 2 && letterAt(e.clientX, e.clientY) ? 'grab' : '';
  });
  bx.addEventListener('pointerleave', () => {
    if (hover >= 0) {
      hover = -1;
      wake();
    }
  });
  bx.addEventListener('pointerdown', (e) => {
    if (step !== 2) return;
    clear();
    const h = letterAt(e.clientX, e.clientY);
    if (!h) return;
    e.preventDefault();
    drag = { j: h[0], l: rows[h[0]].find((l) => l.s === h[1]) };
    bx.setPointerCapture(e.pointerId);
    wake();
  });
  const drop = () => {
    if (!drag) return;
    const { j, l } = drag,
      k = Math.round(l.x),
      o = rows[j].find((m) => m.s === k);
    if (o !== l) {
      o.s = l.s;
      l.s = k;
    }
    drag = null;
    if (still.matches) {
      l.x = l.s;
      o.x = o.s;
    }
    wake();
  };
  bx.addEventListener('pointerup', drop);
  bx.addEventListener('pointercancel', drop);
  bx.addEventListener('click', (e) => {
    if (step === 0 || step === 3) {
      const q = tripletAt(e.clientX, e.clientY);
      if (q >= 0) pickQ(q);
    }
  });
  $('#m-opts').addEventListener('click', (e) => {
    const b = e.target.closest('button');
    if (b && cover) reveal(+b.dataset.k);
  });
  $('#m-see').onclick = () => reveal(-1);
  $('#m-again').onclick = again;
  $('#m-other').onclick = () => {
    clear();
    const l = D.first,
      q = l[(l.indexOf(qi) + 1) % l.length],
      s = step;
    go2('seen', 0, 0);
    question(q, 0);
    if (s === 2 && cover) {
      answered.set(q, -1);
      cover = false;
    }
    mark();
    measure();
    if (!cover) go2('seen', 1, 700);
  };
  $('#m-shuffle').onclick = () => {
    clear();
    const p = [0, 1, 2].map((j) => {
      const a = [...draws.subarray((qi * 3 + j) * R, (qi * 3 + j + 1) * R)];
      for (let k = R - 1; k > 0; k--) {
        const o = (Math.random() * (k + 1)) | 0;
        [a[k], a[o]] = [a[o], a[k]];
      }
      return a;
    });
    arrange((j, k) => p[j][k]);
  };
  const bestNow = () => {
    clear();
    tried = true;
    arrange((j, k) => best[(qi * 3 + j) * R + k]);
  };
  $('#m-best').onclick = bestNow;
  $('#m-team').onclick = () => {
    clear();
    go2('seen', 0, 0);
    question(TEAM, 0);
    answered.set(TEAM, answered.get(TEAM) ?? -1);
    cover = false;
    mark();
    measure();
    go2('seen', 1, 700);
    later(1900, bestNow);
    $('#m-best').focus({ preventScroll: true });
  };
  $('#m-c').oninput = $('#m-a').oninput = limits;
  $('#m-back').onclick = goBack(() => route());
  addEventListener('keydown', (e) => {
    if (!open || e.altKey || e.metaKey || e.ctrlKey || e.target.matches('input')) return;
    if (document.activeElement === bx && (step === 0 || step === 3)) {
      const L = layout(boxRect),
        d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: L.cols, ArrowUp: -L.cols }[e.key];
      if (d) {
        e.preventDefault();
        const q = cursor < 0 ? 0 : cursor + d;
        if (q >= 0 && q < N) cursor = q;
        $('#m-live').textContent = D.q[cursor][0];
        wake();
        return;
      }
      if ((e.key === 'Enter' || e.key === ' ') && cursor >= 0) {
        e.preventDefault();
        pickQ(cursor);
        $('#m-opts button').focus();
        return;
      }
      if (e.key === 'Escape') {
        cursor = -1;
        bx.blur();
        wake();
        return;
      }
    }
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      go(step + (e.key === 'ArrowRight' ? 1 : -1));
    }
  });
}
/* ---------- the home page, in and out ---------- */
let beat = 0;
function alive() {
  clearTimeout(beat);
  if (!atHome || open || still.matches) return;
  beat = setTimeout(
    () => {
      const r = $('#slot2').getBoundingClientRect();
      if (!document.hidden && r.bottom > 0 && r.top < innerHeight) {
        round = (round + 1) % R;
        show(inRound(round), 3600);
      }
      alive();
    },
    waveEnd > performance.now() ? waveEnd - performance.now() + 1500 : 1500,
  );
}
export const isOpen = () => open;
export function home(on) {
  atHome = on;
  if (!open) $('#stage2').classList.toggle('away', !on);
  if (on && !open) {
    measure();
    alive();
  } else clearTimeout(beat);
}
export function enter(n, animate) {
  if (open) {
    if (n !== step) go(n);
    return;
  }
  const r = $('#slot2').getBoundingClientRect(),
    J = $('#majority-page');
  clearTimeout(beat);
  const from = r.width ? [r.left, r.top, r.width, r.height] : null;
  open = true;
  toProject(J, animate, () => open);
  $('#stage2').classList.remove('away');
  homeRect = from;
  go2('dock', animate && from ? 0 : 1, 0);
  rows = [];
  step = 0;
  go(n, !animate);
  if (animate) show(inRound(round), -1);
  go2('dock', 1, animate ? 950 : 0);
  arrived(J, animate);
}
export function leave() {
  if (!open) return;
  open = false;
  clear();
  hover = cursor = -1;
  step = 0;
  toHome($('#majority-page'));
  go2('rows', 0, 0);
  go2('seen', 0, 0);
  go2('dock', 0, 0);
  show(inRound(round), -1);
  $('#stage2').classList.toggle('away', !atHome);
  measure();
  alive();
}
export async function start(f) {
  route = f;
  [D] = await Promise.all([loadJSON('majority.json'), ...FACE.map((n) => document.fonts.load(`20px ${n}`, 'A'))]);
  draws = num(D.draws);
  best = num(D.best);
  gold = Uint8Array.from(D.q, (q) => q[2].charCodeAt(0) - 65);
  plans = D.plans.map((p) => ({ ...p, new: num(p.new), old: num(p.old) }));
  D.C = [...new Set(plans.map((p) => p.c))].sort((a, b) => a - b);
  D.A = [...new Set(plans.map((p) => p.a))].sort((a, b) => a - b);
  $('#stage2').append((canvas = document.createElement('canvas')));
  c = canvas.getContext('2d');
  $('#m-c').max = D.C.length - 1;
  $('#m-a').max = D.A.length - 1;
  $('#m-c').value = cellC = D.C.indexOf(70);
  $('#m-a').value = cellA = D.A.indexOf(5);
  limits();
  document.querySelectorAll('#m-steps button').forEach((b, i) => (b.onclick = () => go(i)));
  phone = innerWidth < 700;
  show(inRound(0), -1);
  hands();
  addEventListener('resize', () => {
    memo.clear();
    measure();
  });
  document.addEventListener('visibilitychange', alive);
}
