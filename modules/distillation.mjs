// The first project: every word a model knows for a blank, drawn to size, and what is left of it in a small file.
import { K, decode, suffix, record, shareBounds, ranked } from './maths.mjs';
import { $, clamp, mix, still, set, esc, hash, setHash, load, toProject, arrived, toHome, goBack, markStep } from './frame.mjs';
import { sentences, single, pair as twins } from './content.mjs';
import { buildTree, sums, firstCells, cellOf, rankAt, headCells } from './tree.mjs';
import { Press, setWall, rgba, fade } from './press.mjs';
const lerp4 = (a, b, t) => a.map((x, i) => mix(x, b[i], t));
const INK = rgba('#14182b'),
  RED = rgba('#cf3517');
const FONT = '"Wall"';
/* ---------- data: every entry the model knows, and for each sentence its score of every entry ---------- */
let vocab,
  byWord,
  press,
  bits,
  route = () => {};
/* A piece that is no whole word gets a hyphen, as at the end of a line; one that continues a word gets it in front. */
const shown = (id) => {
  const s = vocab[id] ?? '',
    t = s.trim();
  if (!t) return s === '' ? 'unused' : s.includes('\n') ? '\u21b5' : '\u2423';
  if (!/^[A-Za-z]+$/.test(t)) return t;
  return /^\s/.test(s) ? ((bits[id >> 3] >> (id & 7)) & 1 ? t : t + '-') : '-' + t;
};
const SIGN = { '\u21b5': 'a new line', '\u2423': 'a space', unused: 'an unused entry' },
  spoken = (w) => SIGN[w] ?? w;
const near = (a) => Math.exp(Math.round(Math.log(clamp(a, 0.2, 8)) * 25) / 25);
/* Walls that will be needed soon are arranged beside the page, so that nothing on it stops. */
let helper = null,
  jobs = new Map();
const has = (b, kind, asp, down) => b.trees[kind]?.k === kind + near(asp).toFixed(2) + down;
function ahead(b, kind, asp, down) {
  if (has(b, kind, asp, down)) return Promise.resolve();
  asp = near(asp);
  const k = kind + asp.toFixed(2) + down;
  return new Promise((done) => {
    const here = () => {
      b.tree(kind, asp, down);
      done();
    };
    try {
      if (!helper) {
        helper = new Worker(new URL('./tree-worker.mjs', import.meta.url), { type: 'module' });
        helper.onmessage = ({ data: [j, t] }) => {
          const o = jobs.get(j);
          if (!o) return;
          jobs.delete(j);
          if (o.b.trees[o.kind] === o.was) o.b.trees[o.kind] = { k: o.k, ...t };
          o.done();
        };
        helper.onerror = (e) => {
          e.preventDefault();
          const all = [...jobs.values()];
          jobs.clear();
          for (const o of all) o.here();
        };
      }
      const a = new Float64Array(b.V);
      for (let i = 0; i < b.V; i++) a[i] = b.aspect(i);
      const j = b.id + k;
      jobs.set(j, { b, kind, k, was: b.trees[kind], done, here });
      helper.postMessage([j, b.z, a, asp, down, K]);
    } catch {
      here();
    }
  });
}
class Blank {
  constructor(id, scores) {
    this.id = id;
    this.sentence = sentences[id];
    Object.assign(this, scores);
    this.S = new Float64Array(this.V + 1);
    this.T = 0;
    this.trees = {};
    this.cache = [];
    suffix(this.z, 1, this.S);
    const m1 = this.S[K];
    suffix(this.z, 2, this.S);
    const p = [...Array(K)].map((_, i) => this.S[i] - this.S[i + 1]);
    this.rec = record(p, this.S[K], m1);
  }
  word(i) {
    return this.ids ? shown(this.ids[i]) : (this.words[i] ?? '·');
  }
  len(i) {
    if (!this.ids) return this.lengths[i];
    const s = vocab[this.ids[i]];
    return s === undefined ? 6 : s.charCodeAt(0) === 32 ? s.length - 1 : s.length + 1;
  }
  shape(i) {
    return (this.cache[i] ??= press.shape(this.word(i)));
  }
  aspect(i) {
    if (i < 4600) {
      const o = this.shape(i);
      return o.w / o.h;
    }
    return 0.7 * Math.max(1.4, this.len(i));
  }
  at(T) {
    if (T !== this.T) {
      suffix(this.z, T, this.S);
      this.T = T;
    }
    return this.S;
  }
  tree(kind, asp, down) {
    asp = near(asp);
    const k = kind + asp.toFixed(2) + down;
    if (this.trees[kind]?.k !== k) this.trees[kind] = { k, ...buildTree(this, asp, down, K) };
    return this.trees[kind];
  }
  Q(t, T) {
    return sums(t, this.at(T), T);
  }
  band(T, two) {
    return shareBounds(this.rec, this.V - K, T, two);
  }
}
const blanks = new Map(),
  file = (name) => load(`distillation/${name}.bin`);
const blank = (id) => {
  if (!blanks.has(id)) {
    const b = file(id).then((f) => new Blank(id, decode(f)));
    blanks.set(id, b);
    b.catch(() => blanks.delete(id));
  }
  return blanks.get(id);
};
/** The first wall comes in a small file of its own: the scores in order, the first words, and only the length of the others. */
async function firstBlank() {
  const f = await file('first'),
    n = new DataView(f).getUint32(0, true),
    o = JSON.parse(new TextDecoder().decode(new Uint8Array(f, 4, n)));
  return new Blank(single[0], { ...ranked(o.values, o.counts), words: o.words, lengths: new Uint8Array(f, 4 + n) });
}
/* ---------- motion: every quantity on screen is a critically damped spring ---------- */
const springs = {};
const spring = (n, v, w = 7) => (springs[n] = { v, to: v, s: 0, w });
spring('T', 1, 16);
spring('fold', 0, 4.6);
spring('mu', 0, 7);
spring('pair', 0, 7);
spring('two', 0, 6);
spring('band', 0, 6);
spring('dock', 1, 6.5);
spring('swap', 1, 6);
const J = $('#distillation-page'),
  V = (n) => springs[n].v,
  to = (n, v) => {
    springs[n].to = v;
    wake();
  },
  jump = (n, v) => {
    Object.assign(springs[n], { v, to: v, s: 0 });
    wake();
  };
let breath = 0,
  last = 0,
  raf = 0,
  dirty = true,
  fly = null;
const wake = () => {
  dirty = true;
  raf ||= requestAnimationFrame(tick);
};
let timers = [];
const later = (ms, f) => timers.push(setTimeout(f, still.matches ? 0 : ms)),
  clear = () => {
    timers.forEach(clearTimeout);
    timers = [];
  };
function tick(t) {
  raf = 0;
  const dt = Math.min(0.034, (t - last) / 1000 || 0.016);
  last = t;
  let live = false;
  for (const [n, s] of Object.entries(springs)) {
    if (s.v === s.to && !s.s) continue;
    if (still.matches) {
      s.v = s.to;
      s.s = 0;
      live = true;
      continue;
    }
    if (n === 'T' && s.w < 16 && Math.abs(s.v - s.to) < 0.006) {
      s.v = s.to;
      s.s = 0;
      s.w = 16;
      live = true;
      continue;
    }
    const x = s.v - s.to,
      e = Math.exp(-s.w * dt),
      c = s.s + s.w * x;
    s.v = s.to + (x + c * dt) * e;
    s.s = (s.s - s.w * c * dt) * e;
    if (Math.abs(s.v - s.to) < 2e-4 && Math.abs(s.s) < 2e-3) {
      s.v = s.to;
      s.s = 0;
    }
    live = true;
  }
  if (fly) live = stepFly(t) || live;
  if (breathing() && visible()) {
    breath += dt;
    springs.T.v = springs.T.to = 1.025 + 0.125 * Math.sin(breath * 0.5);
    springs.T.s = 0;
    live = true;
  }
  draw();
  dirty = false;
  if (live || dirty || press.more) raf ||= requestAnimationFrame(tick);
}
/* ---------- where things are ---------- */
let solo,
  pair,
  step = 0,
  open = false,
  lifted = false,
  two = false,
  hover = null,
  picked = null,
  phone = false,
  slotRect,
  full,
  halves;
const view = [
  { k: 1, cx: 0.5, cy: 0.5 },
  { k: 1, cx: 0.5, cy: 0.5 },
];
const rel = (r) => {
  const s = $('#stage').getBoundingClientRect();
  return [r.left - s.left, r.top - s.top, r.width, r.height];
};
function measure() {
  phone = innerWidth < 700;
  const bx = $('#box');
  if (open) {
    bx.style.setProperty('--boxh', '0px');
    const min = phone ? 330 : 300;
    // The wall takes what the words leave, so the page is one screen wherever that is possible.
    const used = J.querySelector('main').getBoundingClientRect().bottom - J.getBoundingClientRect().top;
    bx.style.setProperty('--boxh', Math.max(min, Math.round(innerHeight - used - (phone ? 0 : 22))) + 'px');
  }
  const st = $('#stage');
  if (open) {
    st.style.left = st.style.top = '0px';
    press.size(document.documentElement.clientWidth, Math.max(innerHeight, J.offsetHeight), Math.min(devicePixelRatio || 1, 2));
    const r = rel(bx.getBoundingClientRect()),
      g = phone ? 14 : 40,
      e = phone ? 36 : 98;
    full = r;
    const w = (r[2] - g) / 2;
    halves = [
      [r[0], r[1], w - e, r[3]],
      [r[0] + w + g, r[1], w - e, r[3]],
    ];
  } else {
    const r = $('#slot').getBoundingClientRect();
    st.style.left = r.left + scrollX + 'px';
    st.style.top = r.top + scrollY + 'px';
    if (r.width) {
      press.size(r.width, r.height, Math.min(devicePixelRatio || 1, 2));
      slotRect = [0, 0, r.width, r.height];
    }
  }
  wake();
}
const asp = (r) => r[2] / r[3];
const homeTree = (b) => b.tree('home', asp(slotRect), true),
  soloTree = (b) => (open ? b.tree('full', asp(full), phone) : homeTree(b)),
  halfTree = (b) => b.tree('half', asp(halves[0]), true);
/** The walls on screen now: which blank, where, how strongly. */
function scene() {
  const mu = V('mu'),
    dock = V('dock'),
    a = 1,
    out = [];
  if (!open && !slotRect) return [];
  if (!open) return [{ b: solo, r: slotRect, tree: soloTree(solo), alpha: V('swap'), fold: 0, side: 0, mu: 0 }];
  let r = lerp4(full, halves[0], mu);
  if (dock > 0 && slotRect) r = lerp4(r, slotRect, dock);
  if (mu < 1 && !(pair && solo === pair[0]))
    out.push({ b: solo, r, tree: soloTree(solo), alpha: a * clamp(1 - 2.3 * mu, 0, 1) * V('swap'), mu: 0, side: 0 });
  if (pair && (mu > 0 || solo === pair[0])) {
    out.push({
      b: pair[0],
      r,
      tree: mu < 1 && solo === pair[0] ? soloTree(pair[0]) : halfTree(pair[0]),
      alpha: solo === pair[0] ? a * V('swap') : a * clamp((mu - 0.4) / 0.6, 0, 1),
      mu: solo === pair[0] ? mu : 1,
      side: 0,
    });
    if (mu > 0) out.push({ b: pair[1], r: halves[1], tree: halfTree(pair[1]), alpha: a * clamp((mu - 0.4) / 0.6, 0, 1), mu: 1, side: 1 });
  }
  return out;
}
const pct = (x) =>
  x >= 0.0995
    ? (x * 100).toFixed(0) + '%'
    : x >= 0.001
      ? (x * 100).toFixed(1) + '%'
      : x >= 1e-5
        ? (x * 100).toFixed(3) + '%'
        : '1 in ' + Math.round(1 / x).toLocaleString('en');
const BLUE = '#3f5bc0',
  cBlue = rgba(BLUE),
  MORPH = 1200,
  cA = new Float64Array(4 * MORPH),
  cB = new Float64Array(4 * MORPH),
  share = (x) => (x >= 0.0995 ? (x * 100).toFixed(0) + '%' : (x * 100).toFixed(1) + '%');
function draw() {
  const T = V('T'),
    P = press,
    d = P.dpr,
    fold = V('fold'),
    c = P.c,
    dock = V('dock');
  P.begin();
  const walls = scene();
  for (const w of walls) {
    if (w.alpha < 0.004) continue;
    const b = w.b,
      S = b.at(T),
      R = w.r.map((x) => x * d),
      vw = view[w.side],
      m = S[K],
      down = w.mu > 0.5 || phone || !open,
      o = { ink: INK, rest: RED, alpha: w.alpha, down, grain: 1 + (4.4 * clamp((T - 1.1) / 0.7, 0, 1)) / Math.max(1, vw.k) ** 2 };
    let head;
    if (w.mu > 0 && w.mu < 1) {
      const A = b.trees.full,
        B = halfTree(b);
      head = [0, 1, 2, 3].map((i) => lerp4(cellOf(A, S, i), cellOf(B, S, i), w.mu));
      w.tree = w.mu > 0.5 ? B : A;
    } else head = headCells(w.tree, S);
    const Q = b.Q(w.tree, T);
    if (open && dock > 0.002 && fold < 0.01 && w.mu === 0 && b.trees.home) {
      // every large word goes from its place on the home page to its place here
      const A = b.trees.home,
        qa = b.Q(A, T),
        u = 1 - dock,
        h0 = headCells(A, S);
      firstCells(A, qa, MORPH, cA);
      firstCells(w.tree, Q, MORPH, cB);
      for (let i = 4 * K; i < 4 * MORPH; i++) cB[i] = mix(cA[i], cB[i], u);
      head = head.map((h, i) => lerp4(h0[i], h, u));
      o.cells = cB;
      o.skip = MORPH;
      o.from = { tree: A, Q: qa, a: clamp(1 - 2.5 * u, 0, 1) };
      o.body = clamp((u - 0.55) / 0.45, 0, 1);
      o.paper = clamp((u - 0.8) / 0.2, 0, 1);
    }
    w.m = m;
    w.S = S;
    w.Q = Q;
    const f = open ? fold : 0,
      rest0 = down ? [0, 1 - m, 1, m] : [1 - m, 0, m, 1],
      rest = w.mu > 0 && w.mu < 1 ? lerp4(phone ? [0, 1 - m, 1, m] : [1 - m, 0, m, 1], [0, 1 - m, 1, m], w.mu) : rest0;
    const X = (u) => R[0] + R[2] / 2 + (u - vw.cx) * vw.k * R[2],
      Y = (v) => R[1] + R[3] / 2 + (v - vw.cy) * vw.k * R[3];
    const bd = V('band') * w.mu;
    let y0, y1;
    if (bd > 0.01) {
      const p = b.band(T, false),
        q = b.band(T, true),
        lo = mix(p[0], q[0], V('two')),
        hi = mix(p[1], q[1], V('two'));
      y0 = Y(1 - hi);
      y1 = Y(1 - lo);
      w.lo = lo;
      w.hi = hi;
      o.under = () => {
        if (f > 0.01) P.tint(R[0], y0, R[2], y1 - y0, fade(cBlue, 0.15 * bd * f * w.alpha));
      };
    }
    o.fold = f;
    o.headCells = head;
    setWall(P, b, w.tree, Q, R, vw, o);
    c.save();
    c.setTransform(1, 0, 0, 1, 0, 0);
    c.beginPath();
    c.rect(R[0] - 2 * d, R[1] - 2 * d, R[2] + 4 * d, R[3] + 4 * d);
    c.clip();
    const rx = X(rest[0]),
      ry = Y(rest[1]),
      rw = rest[2] * vw.k * R[2],
      rh = rest[3] * vw.k * R[3];
    if (f > 0.02) {
      c.globalAlpha = w.alpha * Math.min(1, f * 2);
      c.strokeStyle = '#cf3517';
      c.lineWidth = 1.5 * d;
      c.strokeRect(rx + 0.75 * d, ry + 0.75 * d, rw - 1.5 * d, rh - 1.5 * d);
    }
    if (bd > 0.01 && f < 0.98) {
      c.globalAlpha = w.alpha * bd * (1 - f);
      c.fillStyle = '#cf3517';
      c.fillRect(rx, ry - d, rw, 2 * d);
    }
    if (f > 0.3) {
      const s = clamp(Math.min(rh * 0.62, rw * 0.34), 12 * d, 112 * d),
        a = w.alpha * clamp((f - 0.3) / 0.5, 0, 1);
      c.globalAlpha = a;
      c.fillStyle = '#cf3517';
      c.font = `400 ${s}px Fraunces`;
      c.textAlign = 'center';
      c.textBaseline = 'alphabetic';
      let ty = ry + rh / 2 + s * 0.34;
      if (rh < s * 1.05) ty = ry + rh - (rh - s * 0.7) / 2;
      c.fillText(share(m), rx + rw / 2, ty);
      if (s > 44 * d) {
        c.font = `400 ${17 * d}px "DM Sans"`;
        c.fillText('everything else', rx + rw / 2, ty + 27 * d);
      }
      c.textAlign = 'left';
    }
    for (const h of open ? [picked, hover] : []) {
      if (!h || h.b !== b || (f > 0.5 && h.i >= K)) continue;
      const q = cellOf(w.tree, h.i < K ? S : Q, h.i);
      let x = X(q[0]),
        y = Y(q[1]),
        ww = q[2] * vw.k * R[2],
        hh = q[3] * vw.k * R[3];
      const e = 7 * d;
      if (ww < e) {
        x -= (e - ww) / 2;
        ww = e;
      }
      if (hh < e) {
        y -= (e - hh) / 2;
        hh = e;
      }
      c.globalAlpha = w.alpha;
      c.strokeStyle = h.i < K ? '#14182b' : '#cf3517';
      c.lineWidth = 1.25 * d;
      c.strokeRect(x, y, ww, hh);
    }
    c.restore();
    if (bd > 0.01) limits(c, d, w, R, y0, y1, ry, w.alpha * bd, f);
  }
  P.end();
  lastScene = walls;
  if (open) words(walls, T, fold);
}
/** What the saved file allows, said on the picture: both edges with their shares, a bracket beside them, the true share in red. */
function limits(c, d, w, R, y0, y1, yt, a, f) {
  const top = R[1],
    end = R[1] + R[3],
    x = R[0] + R[2],
    seen = a * clamp((w.hi - w.lo) * 60 - 0.1, 0, 1),
    q = (phone ? 6 : 10) * d,
    fs = (phone ? 12.5 : 17) * d,
    tx = x + q + (phone ? 3 : 9) * d,
    l = 1.5 * d,
    red = f < 0.98;
  y0 = clamp(y0, top, end);
  y1 = clamp(y1, top, end);
  c.save();
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.textAlign = 'left';
  c.textBaseline = 'alphabetic';
  c.globalAlpha = seen;
  c.fillStyle = BLUE;
  c.fillRect(R[0], y0 - l / 2, R[2] + q, l);
  c.fillRect(R[0], y1 - l / 2, R[2] + q, l);
  c.fillRect(x + q - l / 2, y0, l, y1 - y0);
  c.font = `400 ${fs}px "DM Sans"`;
  let h = clamp(y0 + fs * 0.35, top + fs * 0.75, end),
    g = clamp(y1 + fs * 0.35, top, end);
  if (g - h < fs * 1.25) {
    const e = (h + g) / 2;
    h = e - fs * 0.63;
    g = e + fs * 0.63;
    if (g > end) {
      h -= g - end;
      g = end;
    }
  }
  c.fillText(share(w.hi), tx, h);
  c.fillText(share(w.lo), tx, g);
  let y = clamp(yt + fs * 0.35, top + fs * 0.75, end);
  if (seen > 0.1) {
    if (Math.abs(y - h) < fs) y = h + fs * 1.05;
    else if (Math.abs(y - g) < fs) y = g - fs * 1.05;
  }
  // the sentence goes into the longest free stretch beside the bracket, or just outside it
  const inside = (
      red
        ? [
            [h + 6 * d, y - fs],
            [y + 5 * d, g - fs],
          ]
        : [[h + 6 * d, g - fs]]
    ).sort((u, v) => v[1] - v[0] - u[1] + u[0]),
    rooms = [...inside, [g + 8 * d, end], [top, h - fs - 6 * d]];
  if (phone) {
    const s = 'the file allows any border in here';
    c.font = `400 ${12.5 * d}px "DM Sans"`;
    const L = c.measureText(s).width,
      r = rooms.find((r) => r[1] - r[0] > L);
    if (r) {
      c.save();
      c.translate(tx + 11 * d, (r[0] + r[1] + L) / 2);
      c.rotate(-Math.PI / 2);
      c.fillText(s, 0, 0);
      c.restore();
    }
  } else {
    const lh = 18.5 * d,
      H = lh * 4,
      r = rooms.find((r) => r[1] - r[0] >= H);
    if (r) {
      c.font = `400 ${15 * d}px "DM Sans"`;
      const s = r === rooms[0] ? (r[0] + r[1] - H) / 2 : r[0] === top ? r[1] - H : r[0];
      ['the file', 'allows any', 'border', 'in here'].forEach((t, i) => c.fillText(t, tx, s + lh * i + 15 * d));
    }
  }
  if (red) {
    c.globalAlpha = a * (1 - f);
    c.fillStyle = '#cf3517';
    c.font = `400 ${fs}px "DM Sans"`;
    c.fillRect(x, yt - d, q, 2 * d);
    c.fillText(share(w.m), tx, y);
  }
  c.restore();
}
let lastScene = [];
/* ---------- the few words ---------- */
const STEPS = [
  () =>
    `A large model reads this sentence and scores every word and word piece it knows for the blank. All of them, more than 150,000, drawn to size.`,
  () => 'Saving that takes 304 kilobytes for one blank. So people keep the four best words and one number for everything else: 20 bytes.',
  (l) =>
    V('T') > 1.7 || !l[1]
      ? 'Two sentences whose files nearly match. Such files are written at temperature 2, where rare words count more, and used at 1.'
      : `The two files still nearly match, but everything else is ${pct(l[0].m)} here and ${pct(l[1].m)} there. One file allows anything from <em>${pct(l[0].lo)} to ${pct(l[0].hi)}</em>.`,
  (l) =>
    `Save the rest’s share at a second temperature: two more bytes. ${l[1] ? `${two ? 'The file now allows' : 'Without it the file allows'} <em>${pct(l[0].lo)} to ${pct(l[0].hi)}</em> on the left, <em>${pct(l[1].lo)} to ${pct(l[1].hi)}</em> on the right.` : ''}`,
];
const ord = (n) => {
  const v = n % 100;
  return n.toLocaleString('en') + (['th', 'st', 'nd', 'rd'][(v - 20) % 10] || ['th', 'st', 'nd', 'rd'][v] || 'th');
};
let note = '';
function sentence(b) {
  const h = hover?.b === b ? hover : picked?.b === b ? picked : null;
  const w = h ? b.word(h.i) : '';
  return `${esc(b.sentence)} <span class="gap${h && h.i < K ? ' ink' : ''}">${esc(w ? spoken(w) : '') || '&nbsp;'}</span>`;
}
function words(l, T, fold) {
  set($('#s0'), sentence(solo));
  if (pair) {
    set($('#s1'), sentence(pair[0]));
    set($('#s2'), sentence(pair[1]));
  }
  set($('#text'), STEPS[step](V('mu') > 0.98 ? l.filter((w) => w.mu === 1) : []));
  const h = hover || picked;
  if (h && step < 2) {
    const S = h.b.at(T),
      p = S[h.i] - S[h.i + 1];
    set($('#say'), `<b>${esc(spoken(h.b.word(h.i)))}</b>, ${pct(p)}<br>${ord(h.i + 1)}`);
  } else set($('#say'), note || (step === 0 ? (phone ? 'Touch or pinch the wall.' : 'Point at a word.<br>Scroll to go closer.') : ''));
  const by =
    step === 0
      ? 0
      : step === 1
        ? Math.round(20 * (303872 / 20) ** (1 - clamp(fold, 0, 1)))
        : step === 2
          ? 20
          : Math.round(20 + 2 * V('two'));
  set($('#bytes'), by ? by.toLocaleString('en') + ' bytes' : '');
  $('#Tv').textContent = T.toFixed(2);
  if (document.activeElement !== $('#T') || springs.T.to !== +$('#T').value) $('#T').value = springs.T.to;
  $('#box').classList.toggle(
    'in',
    view.some((v) => v.k > 1.001),
  );
  $('#whole').hidden = !view.some((v) => v.k > 1.001);
}
/* ---------- steps ---------- */
function go(n, first) {
  n = clamp(n, 0, 3);
  clear();
  const was = step;
  step = n;
  picked = hover = null;
  note = '';
  fly = null;
  unzoom(first);
  markStep($('#steps'), n);
  const duo = n === 2 || n === 3,
    vis = (s, on) => $(s).classList.toggle('off', !on);
  vis('#s0', n < 2);
  vis('#s1', duo);
  vis('#s2', duo);
  $('#ask').hidden = n !== 0;
  $('#bytes').hidden = n === 0;
  $('#acts').hidden = !duo;
  $('#two').hidden = n !== 3;
  $('#lift').hidden = n !== 2;
  J.querySelector('.paper.end').hidden = n !== 3;
  $('#ticks').hidden = n < 2;
  $('#other').hidden = n > 0;
  if (n === 2 && was < 2) lifted = false;
  if (n === 3) {
    two = still.matches;
    if (!two)
      later(1700, () => {
        two = true;
        press2();
      });
  }
  press2();
  $('#lift').textContent = lifted ? 'Cover it again' : 'Lift the blank';
  const fold = n === 0 || (n === 2 && lifted) ? 0 : 1,
    mu = duo ? 1 : 0,
    turn = mu !== springs.mu.to;
  if (turn && springs.fold.to < 1 && !first) {
    to('fold', 1);
    later(700, () => to('mu', mu));
    later(1350, () => to('fold', fold));
  } else {
    to('mu', mu);
    if (turn && fold < 1) later(650, () => to('fold', fold));
    else to('fold', fold);
  }
  springs.T.w = 16;
  to('T', [1, 1, 2, 1.2][n]);
  if (n === 2 && !still.matches)
    later(turn ? 1900 : 1000, () => {
      springs.T.w = 1.9;
      to('T', 1);
    });
  to('band', duo ? 1 : 0);
  if (open) {
    const u = '#distillation/' + (n + 1);
    if (hash() !== u) setHash(u, 1);
    label();
  }
  if (open) measure();
  wake();
}
/* Whatever plays by itself stops where it is as soon as someone touches the page. */
const halt = () => {
  if (step === 2) {
    clear();
    to('fold', lifted ? 0 : 1);
    to('mu', 1);
  }
  if (springs.T.w < 16) {
    springs.T.w = 16;
    springs.T.s = 0;
    to('T', V('T'));
  }
};
const press2 = () => {
  to('two', two && step === 3 ? 1 : 0);
  document.querySelectorAll('[data-two]').forEach((b) => b.setAttribute('aria-pressed', String(!!+b.dataset.two === two)));
};
const label = () => {
  const b = solo;
  $('#box').setAttribute(
    'aria-label',
    step < 2
      ? `Every word the model knows, area equal to chance. Likeliest: ${[0, 1, 2, 3].map((i) => b.word(i)).join(', ')}.`
      : 'Two walls with nearly the same saved record, and the range of rest shares that record allows.',
  );
};
function unzoom(now) {
  view.forEach((v, i) => {
    if (v.k === 1) return;
    if (now || still.matches) Object.assign(v, { k: 1, cx: 0.5, cy: 0.5 });
    else flyTo(i, 1, 0.5, 0.5, 650);
  });
}
function flyTo(side, k, cx, cy, ms = 1500) {
  const v = view[side];
  fly = { side, t0: performance.now(), ms, k0: v.k, k1: k, x0: v.cx, y0: v.cy, x1: cx, y1: cy };
  if (still.matches) {
    Object.assign(v, { k, cx, cy });
    fly = null;
  }
  wake();
}
function stepFly(t) {
  const f = fly,
    u = clamp((t - f.t0) / f.ms, 0, 1),
    e = u < 0.5 ? 4 * u ** 3 : 1 - (2 - 2 * u) ** 3 / 2,
    v = view[f.side];
  v.k = f.k0 * (f.k1 / f.k0) ** e;
  const den = 1 / f.k0 - 1 / f.k1,
    g = Math.abs(den) < 1e-9 ? e : (1 / f.k0 - 1 / v.k) / den;
  v.cx = mix(f.x0, f.x1, g);
  v.cy = mix(f.y0, f.y1, g);
  hold(v);
  if (u >= 1) {
    fly = null;
    return false;
  }
  return true;
}
const hold = (v) => {
  const h = 0.5 / v.k;
  v.cx = clamp(v.cx, h, 1 - h);
  v.cy = clamp(v.cy, h, 1 - h);
};
/* ---------- hands ---------- */
const cellAt = (w, i) => cellOf(w.tree, i < K ? w.S : w.Q, i);
const wallAt = (x, y) => {
  const s = $('#stage').getBoundingClientRect();
  x -= s.left;
  y -= s.top;
  for (const w of lastScene) {
    const [a, b, c, d] = w.r;
    if (w.alpha > 0.5 && x >= a && y >= b && x < a + c && y < b + d) {
      const v = view[w.side];
      return {
        w,
        u: (x - a - c / 2) / (v.k * c) + v.cx,
        v: (y - b - d / 2) / (v.k * d) + v.cy,
        fx: (x - a) / c - 0.5,
        fy: (y - b) / d - 0.5,
      };
    }
  }
  return null;
};
function point(x, y) {
  const h = wallAt(x, y);
  if (!h || (V('mu') > 0 && V('mu') < 1)) return null;
  const i = rankAt(h.w.tree, h.w.Q, clamp(h.u, 0, 1), clamp(h.v, 0, 1));
  return i >= K && V('fold') > 0.5 && open ? null : { b: h.w.b, i };
}
const sethover = (h) => {
  if (hover?.i !== h?.i || hover?.b !== h?.b) {
    hover = h;
    wake();
  }
};
function zoomAt(x, y, f) {
  const h = wallAt(x, y);
  if (!h) return;
  fly = null;
  const v = view[h.w.side],
    q = cellAt(h.w, rankAt(h.w.tree, h.w.Q, clamp(h.u, 0, 1), clamp(h.v, 0, 1)));
  // no closer than one word filling most of the wall
  const k = clamp(v.k * f, 1, Math.max(3, f > 1 ? Math.min(0.6 / q[2], 0.6 / q[3]) : 0, f > 1 ? 0 : v.k));
  v.cx = h.u - h.fx / k;
  v.cy = h.v - h.fy / k;
  v.k = k;
  hold(v);
  wake();
}
function hands() {
  const bx = $('#box'),
    pts = new Map();
  let moved = 0;
  bx.addEventListener(
    'wheel',
    (e) => {
      const fits = document.documentElement.scrollHeight <= innerHeight + 4;
      if (!fits && !e.ctrlKey && !view.some((v) => v.k > 1.001)) return;
      e.preventDefault();
      zoomAt(e.clientX, e.clientY, Math.exp(-clamp(e.deltaY * (e.deltaMode ? 20 : 1), -160, 160) * (e.ctrlKey ? 0.012 : 0.0032)));
      sethover(point(e.clientX, e.clientY));
    },
    { passive: false },
  );
  bx.addEventListener('pointerdown', (e) => {
    pts.set(e.pointerId, [e.clientX, e.clientY]);
    moved = 0;
    if (e.pointerType === 'touch') sethover(point(e.clientX, e.clientY));
    if (view.some((v) => v.k > 1.001) || pts.size > 1) bx.setPointerCapture(e.pointerId);
  });
  bx.addEventListener('pointermove', (e) => {
    const o = pts.get(e.pointerId);
    if (!o) {
      sethover(point(e.clientX, e.clientY));
      return;
    }
    const n = [e.clientX, e.clientY];
    moved += Math.hypot(n[0] - o[0], n[1] - o[1]);
    if (pts.size === 2) {
      const q = [...pts].find(([i]) => i !== e.pointerId)[1],
        a = Math.hypot(o[0] - q[0], o[1] - q[1]),
        b = Math.hypot(n[0] - q[0], n[1] - q[1]);
      zoomAt((n[0] + q[0]) / 2, (n[1] + q[1]) / 2, b / Math.max(a, 1));
    }
    const h = wallAt(e.clientX, e.clientY);
    if (h) {
      const v = view[h.w.side];
      if (v.k > 1.001) {
        fly = null;
        const s = 1 / pts.size;
        v.cx -= ((n[0] - o[0]) * s) / (v.k * h.w.r[2]);
        v.cy -= ((n[1] - o[1]) * s) / (v.k * h.w.r[3]);
        hold(v);
        wake();
      }
    }
    pts.set(e.pointerId, n);
  });
  for (const t of ['pointerup', 'pointercancel'])
    bx.addEventListener(t, (e) => {
      pts.delete(e.pointerId);
    });
  bx.addEventListener('pointerleave', (e) => {
    if (e.pointerType !== 'touch') sethover(null);
  });
  bx.addEventListener('dblclick', (e) => {
    const h = wallAt(e.clientX, e.clientY);
    if (h) flyTo(h.w.side, clamp(view[h.w.side].k * 4, 1, 3e5), h.u, h.v, 600);
  });
  for (const t of ['pointerdown', 'wheel', 'keydown']) J.addEventListener(t, halt, { capture: true, passive: true });
  $('#T').addEventListener('input', (e) => {
    springs.T.w = 16;
    let v = +e.target.value;
    if (Math.abs(v - 1) < 0.012) v = 1;
    if (v > 1.99) v = 2;
    to('T', v);
  });
  $('#lift').onclick = () => {
    lifted = !lifted;
    $('#lift').textContent = lifted ? 'Cover it again' : 'Lift the blank';
    to('fold', lifted ? 0 : 1);
  };
  document.querySelectorAll('[data-two]').forEach(
    (b) =>
      (b.onclick = () => {
        clear();
        two = !!+b.dataset.two;
        press2();
      }),
  );
  $('#whole').onclick = () => {
    picked = null;
    note = '';
    unzoom();
  };
  $('#ask').onsubmit = (e) => {
    e.preventDefault();
    ask($('#word').value);
  };
  $('#other').onclick = other;
  $('#back').onclick = goBack(() => route());
  addEventListener('keydown', (e) => {
    if (!open || e.altKey || e.metaKey || e.ctrlKey) return;
    const inField = e.target.matches('input');
    if (e.key === 'Escape') {
      picked = null;
      note = '';
      unzoom();
      return;
    }
    if (inField) return;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      go(step + (e.key === 'ArrowRight' ? 1 : -1));
    } else if (e.key === '+' || e.key === '=' || e.key === '-') {
      const r = $('#box').getBoundingClientRect();
      zoomAt(r.left + r.width * (step > 1 ? 0.25 : 0.5), r.top + r.height / 2, e.key === '-' ? 1 / 1.5 : 1.5);
    } else if (e.key === '0') unzoom();
  });
}
function ask(s) {
  s = s.trim();
  picked = null;
  note = '';
  if (!s) return;
  let id = byWord.get(' ' + s) ?? byWord.get(' ' + s.toLowerCase()) ?? byWord.get(s);
  if (id === undefined) {
    let j = s.length - 1;
    while (j > 0 && (id = byWord.get(' ' + s.slice(0, j))) === undefined) j--;
    if (id === undefined) {
      note = 'No such word in its vocabulary.';
      wake();
      return;
    }
    note = `<b>${esc(s)}</b> is not one entry; the model<br>writes it in pieces. Here is <b>${esc(s.slice(0, j))}-</b>.`;
  }
  const i = solo.rank[id],
    q = cellOf(soloTree(solo), i < K ? solo.at(springs.T.to) : solo.Q(soloTree(solo), springs.T.to), i),
    k = clamp(Math.min(0.3 / q[2], 0.24 / q[3]), 1, 3e5);
  solo.T = 0;
  hover = null;
  picked = { b: solo, i };
  flyTo(0, k, clamp(q[0] + q[2] / 2, 0.5 / k, 1 - 0.5 / k), clamp(q[1] + q[3] / 2, 0.5 / k, 1 - 0.5 / k), 1100 + 260 * Math.log10(k));
  if (note) {
    const p = solo.at(V('T'));
    note += `<br>${ord(i + 1)}, ${pct(p[i] - p[i + 1])}`;
    const keep = note;
    note = keep;
  }
}
async function other() {
  const l = single,
    n = l[(l.indexOf(solo.id) + 1) % l.length];
  unzoom();
  picked = hover = null;
  to('swap', 0);
  let b;
  try {
    b = await blank(n);
  } catch {
    to('swap', 1);
    return;
  }
  b.at(1);
  later(330, () => {
    solo = b;
    soloTree(b);
    homecap();
    label();
    to('swap', 1);
  });
}
/* ---------- in and out ---------- */
const homecap = () => set($('#homecap'), `${esc(solo.sentence)} <span class="gap">&nbsp;</span>`);
let touched = false,
  atHome = false;
const breathing = () => !open && atHome && !touched && !still.matches,
  visible = () => {
    const r = $('#slot').getBoundingClientRect();
    return !document.hidden && r.bottom > 0 && r.top < innerHeight;
  };
export const isOpen = () => open;
export function home(on) {
  atHome = on;
  if (!open) $('#stage').classList.toggle('away', !on);
  if (on && !open) measure();
}
export function enter(n, animate) {
  if (open) {
    go(n);
    return;
  }
  const r = $('#slot').getBoundingClientRect();
  open = true;
  toProject(J, animate, () => open);
  $('#stage').classList.remove('away');
  jump('fold', 0);
  jump('mu', 0);
  jump('band', 0);
  go(n, true);
  if (r.width) slotRect = [r.left, r.top, r.width, r.height];
  jump('dock', animate ? 1 : 0);
  to('dock', 0);
  arrived(J, animate);
  if (!animate) {
    for (const s of Object.values(springs)) {
      s.v = s.to;
      s.s = 0;
    }
  }
}
export function leave() {
  if (!open) return;
  clear();
  fly = null;
  unzoom(true);
  picked = hover = null;
  note = '';
  open = false;
  step = 0;
  toHome(J);
  jump('fold', 0);
  jump('mu', 0);
  jump('dock', 1);
  jump('band', 0);
  springs.T.w = 16;
  to('T', 1);
  $('#stage').classList.toggle('away', !atHome);
  measure();
}
/** Lay the project page out unseen and arrange its walls ahead of time, so that opening it does not stall. */
function prepare() {
  if (open) {
    for (const b of pair) ahead(b, 'half', asp(halves[0]), true);
    return;
  }
  const bx = $('#box');
  J.style.visibility = 'hidden';
  J.hidden = false;
  bx.style.setProperty('--boxh', '0px');
  set($('#s0'), sentence(solo));
  $('#text').textContent = STEPS[0]();
  const ph = innerWidth < 700,
    used = J.querySelector('main').getBoundingClientRect().bottom - J.getBoundingClientRect().top,
    w = bx.clientWidth,
    h = Math.max(ph ? 330 : 300, Math.round(innerHeight - used - (ph ? 0 : 22)));
  J.hidden = true;
  J.style.visibility = '';
  delete $('#text')._h;
  ahead(solo, 'full', w / h, ph);
  const g = ph ? 14 : 40,
    e = ph ? 36 : 98,
    a = ((w - g) / 2 - e) / h;
  for (const b of pair) ahead(b, 'half', a, true);
}
/** Everything the project's own page needs beyond the first wall. */
let rest = null;
export const complete = () =>
  (rest ??= (async () => {
    const [w, b, full, ...two] = await Promise.all([file('words'), file('whole'), file(single[0]), ...twins.map(blank)]);
    bits = new Uint8Array(b);
    vocab = JSON.parse(new TextDecoder().decode(w));
    byWord = new Map(vocab.map((s, i) => [s, i]));
    const f = decode(full);
    solo.ids = f.ids;
    solo.rank = f.rank;
    blanks.set(solo.id, Promise.resolve(solo));
    pair = two;
    prepare();
  })().catch((e) => {
    rest = null;
    throw e;
  }));
export async function start(again) {
  route = again;
  const slot = $('#slot');
  const fonts = Promise.all([
    document.fonts.load('400 40px Fraunces'),
    document.fonts.load('40px Wall'),
    document.fonts.load('16px "DM Sans"'),
  ]);
  const [scores] = await Promise.all([firstBlank(), fonts]);
  press = new Press($('#stage'), FONT);
  press.onchange = wake;
  solo = scores;
  document.querySelectorAll('#steps button').forEach((b, i) => (b.onclick = () => go(i)));
  const r = slot.getBoundingClientRect();
  if (r.width) await ahead(solo, 'home', r.width / r.height, true);
  homecap();
  hands();
  addEventListener('resize', measure);
  addEventListener(
    'scroll',
    () => {
      if (breathing()) wake();
    },
    { passive: true },
  );
  document.addEventListener('visibilitychange', wake);
  slot.addEventListener('pointermove', (e) => {
    if (open || e.pointerType === 'touch') return;
    touched = true;
    const r = slot.getBoundingClientRect();
    to('T', clamp(0.85 + (0.65 * (e.clientX - r.left)) / r.width, 0.85, 1.5));
  });
  document.fonts.ready.then(measure);
}
