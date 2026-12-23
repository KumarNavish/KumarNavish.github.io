/* The third project: photos a network keeps while it learns. Ink = 1 - p(right species), at 24 measured moments; every number on screen is counted from it.
 * data/memory/:
 *  large/       the kept photos in their own proportions, for the one shown large
 *  photos.bin   the JPEG files one after the other, 128 px square: first the photos the network keeps, then new ones of the same species
 *  memory.json  names[species]; group: species learned at a time; kept: photos in the whole memory; bytes[photo]: file sizes;
 *               example: the photo shown large first. Of the photos whose bird spans at least two thirds of the width (judged by eye) and whose
 *               crop is not mirrored, it is the one with the largest fall of p in the third step;
 *               lab[kept photo], labU[new photo]: species; slot[kept photo]: its place, eight to a species, 20 species;
 *               looksMean[24]: how often a photo had been looked at; box[24][kept photo]: a crop [x, y, width, height, mirrored 0 or 1];
 *               arms.stored (always the same photo) and arms.fresh (a new crop at every look), each with p, crop, pred [24][kept photo] and
 *               pU, predU [24][new photo]: chance of the right species, the same for the crop, and the species named. */
import { $, clamp, mix, still, set, esc, hash, setHash, load, loadJSON, toProject, arrived, toHome, goBack, markStep } from './frame.mjs';
const INK = '#14182b',
  INK2 = '#3b4b86',
  RED = '#cf3517',
  BLUE = '#3f5bc0',
  LAST = 23,
  REST = 1,
  SP = 20;
const ease = (u) => (u < 0.5 ? 4 * u ** 3 : 1 - (2 - 2 * u) ** 3 / 2),
  sm = (u) => {
    u = clamp(u, 0, 1);
    return u * u * (3 - 2 * u);
  };
let D,
  pics,
  sheets,
  open = false,
  atHome = false,
  step = 0,
  phone = false,
  route = () => {},
  canvas,
  c,
  dpr = 1,
  W = 0,
  H = 0,
  raf = 0,
  last = 0,
  homeAt = null,
  box = null,
  hover = null,
  cursor = null,
  shifted = false,
  timers = [],
  loop = 0;
const clear = () => {
    timers.forEach(clearTimeout);
    timers = [];
  },
  later = (ms, f) => timers.push(setTimeout(f, still.matches ? 0 : ms));
const wake = () => {
  raf ||= requestAnimationFrame(tick);
};
/* ---------- time in training: a place between the 24 measured moments ---------- */
const pos = { v: REST, to: REST, auto: 0 };
const near = () => Math.round(pos.v),
  between = (a, i) => {
    const k = Math.min(LAST - 1, Math.floor(pos.v)),
      f = pos.v - k;
    return mix(a[k][i], a[k + 1][i], f);
  };
/* ---------- the shift: one clock for the sheet, every photo starts at its own moment ---------- */
const sh = { v: 0, to: 0 },
  SPREAD = 1250,
  ONE = 1500,
  FULL = SPREAD + ONE;
/* ---------- sheets of photos: A trained on unchanged photos, B on new crops, U photos it never saw ---------- */
class Sheet {
  constructor(n, ink, crop, say, first, slot) {
    Object.assign(this, { n, ink, crop, say, first, slot });
    this.a = new Float64Array(3 * n);
    this.b = new Float64Array(3 * n);
    this.now = new Float64Array(3 * n);
    this.t = 0;
    this.ms = 0;
    this.on = 0;
    this.from = 0;
    this.goal = 0;
    this.inks = new Float64Array(n);
  }
  to(L, ms, wait = 0) {
    this.a.set(this.now);
    for (let i = 0; i < this.n; i++) {
      const [x, y] = place(L, this.slot[i], this.per);
      this.b.set([x, y, L.s], 3 * i);
    }
    this.t = performance.now() + wait;
    this.ms = still.matches ? 0 : ms;
    if (!this.ms) this.now.set(this.b);
  }
  show(on, ms) {
    this.from = this.on;
    this.goal = +on;
    this.t1 = performance.now();
    this.ms1 = still.matches ? 0 : ms;
    if (!this.ms1) this.on = +on;
  }
}
/* A grid keeps the eight (or six) photos of a species together: as a column, or as half a row. */
function grid(r, per, modes, align = 0) {
  let L = null;
  for (const m of modes) {
    const C = m === 'column' ? SP : m === 'half' ? SP / 2 : m === 'pair' ? 2 * per : per,
      R = (SP * per) / C,
      p = Math.min((r[2] + 2) / C, (r[3] + 2) / R);
    if (!L || p > L.p * 1.02) L = { m, C, R, p };
  }
  L.s = L.p - Math.max(2, L.p * 0.055);
  L.w = L.C * L.p - (L.p - L.s);
  L.h = L.R * L.p - (L.p - L.s);
  L.x = r[0] + (r[2] - L.w) * align;
  L.y = r[1];
  L.per = per;
  return L;
}
/** On the home page the photos simply follow each other, in the fewest columns that fill the width and still fit the height. */
function homeGrid(r) {
  if (phone) return grid(r, 8, ['half', 'pair'], 0.5);
  const n = D.lab.length;
  let L = null;
  for (let C = 8; !L; C++) {
    const R = Math.ceil(n / C),
      p = (r[2] + 2) / C;
    if (p * R <= r[3] + 2) L = { m: 'flow', C, R, p };
  }
  const g = Math.max(2, L.p * 0.055);
  L.p = Math.min((r[2] + g) / L.C, (r[3] + g) / L.R);
  L.s = L.p - g;
  L.w = L.C * L.p - g;
  L.h = L.R * L.p - g;
  L.x = r[0] + (r[2] - L.w) / 2;
  L.y = r[1];
  L.per = 8;
  L.rank = D.rank;
  return L;
}
function place(L, slot, per) {
  if (L.m === 'flow') {
    const k = L.rank[slot];
    return [L.x + (k % L.C) * L.p, L.y + ((k / L.C) | 0) * L.p];
  }
  const s = (slot / per) | 0,
    k = slot % per,
    [a, b] =
      L.m === 'column'
        ? [s, k]
        : L.m === 'half'
          ? [s % 10, ((s / 10) | 0) * per + k]
          : L.m === 'pair'
            ? [(s & 1) * per + k, s >> 1]
            : [k, s];
  return [L.x + a * L.p, L.y + b * L.p];
}
const colOf = (L, x, y) => {
  const a = Math.floor((x - L.x) / L.p),
    b = Math.floor((y - L.y) / L.p);
  if (a < 0 || b < 0 || a >= L.C || b >= L.R) return -1;
  return L.m === 'column'
    ? a * L.per + b
    : L.m === 'half'
      ? (((b / L.per) | 0) * 10 + a) * L.per + (b % L.per)
      : L.m === 'pair'
        ? (b * 2 + ((a / L.per) | 0)) * L.per + (a % L.per)
        : b * L.per + a;
};
/* ---------- drawing ---------- */
function tick(t) {
  raf = 0;
  const now = performance.now(),
    dt = Math.min(40, now - last || 16);
  last = now;
  let live = false;
  if (pos.auto) {
    pos.v = Math.min(pos.to, pos.v + dt * pos.auto);
    if (pos.v >= pos.to) pos.auto = 0;
    live = true;
  } else if (pos.v !== pos.to) {
    pos.v = still.matches || Math.abs(pos.v - pos.to) < 0.004 ? pos.to : mix(pos.v, pos.to, 1 - Math.exp(-dt / 110));
    live = true;
  }
  if (sh.v !== sh.to) {
    sh.v = still.matches ? sh.to : sh.to > sh.v ? Math.min(sh.to, sh.v + dt) : Math.max(sh.to, sh.v - 2.2 * dt);
    live = true;
  }
  for (const s of Object.values(sheets)) {
    if (s.on !== s.goal) {
      const u = clamp((now - s.t1) / s.ms1, 0, 1);
      s.on = u >= 1 ? s.goal : mix(s.from, s.goal, u);
      live = true;
    }
    if (s.ms) {
      const e = now - s.t,
        end = e >= s.ms * 1.25;
      for (let i = 0; i < s.n; i++) {
        const u = end ? 1 : ease(clamp((e - s.ms * 0.25 * (((i * 61) % s.n) / s.n)) / s.ms, 0, 1));
        for (let k = 3 * i; k < 3 * i + 3; k++) s.now[k] = mix(s.a[k], s.b[k], u);
      }
      if (end) s.ms = 0;
      live = true;
    }
  }
  if (open || atHome) draw();
  if (live) raf ||= requestAnimationFrame(tick);
}
/** Photo i of a sheet at this moment: its ink, the part of the photo that is printed, how far it has turned, and the frame of the crop to come. */
function state(s, i) {
  const q = s.ink ? between(s.ink, i) : 0,
    o = { ink: 1 - q, src: [0, 0, 128, 128], turn: 1, mark: 0, crop: null };
  if (!sh.v || !s.crop) return o;
  const x = (i * 0.618034) % 1,
    L = s.L,
    col = L ? (s.b[3 * i] - L.x) / L.w : 0,
    u = clamp((sh.v - SPREAD * (0.78 * col + 0.22 * x)) / ONE, 0, 1);
  if (!u) return o;
  const k = Math.min(LAST - 1, Math.floor(pos.v)),
    f = pos.v - k,
    g = sm((f - 0.35) / 0.3),
    b0 = D.box[k][i],
    b1 = D.box[k + 1][i],
    b = [0, 1, 2, 3].map((j) => mix(b0[j], b1[j], g)),
    m = mix(b0[4] ? -1 : 1, b1[4] ? -1 : 1, g);
  const a = sm(u / 0.34),
    z = sm((u - 0.26) / 0.74);
  o.mark = a;
  o.crop = b;
  o.zoom = z;
  o.src = [mix(0, b[0], z), mix(0, b[1], z), mix(128, b[2], z), mix(128, b[3], z)];
  o.turn = m < 0 ? mix(1, m, sm((u - 0.3) / 0.45)) : mix(1, m, z);
  o.ink = mix(o.ink, 1 - between(s.crop, i), z);
  return o;
}
function corners(x, y, w, h, l) {
  c.moveTo(x, y + l);
  c.lineTo(x, y);
  c.lineTo(x + l, y);
  c.moveTo(x + w - l, y);
  c.lineTo(x + w, y);
  c.lineTo(x + w, y + l);
  c.moveTo(x + w, y + h - l);
  c.lineTo(x + w, y + h);
  c.lineTo(x + w - l, y + h);
  c.moveTo(x + l, y + h);
  c.lineTo(x, y + h);
  c.lineTo(x, y + h - l);
}
function draw() {
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, W, H);
  c.imageSmoothingQuality = 'high';
  for (const s of Object.values(sheets)) {
    if (s.on < 0.003) continue;
    for (let i = 0; i < s.n; i++) {
      const o = state(s, i),
        x = s.now[3 * i],
        y = s.now[3 * i + 1],
        w = s.now[3 * i + 2],
        pic = pics[s.first + i],
        [sx, sy, sw, sh_] = o.src;
      s.inks[i] = o.ink;
      const soft = loop ? veil(i) : 1;
      // ink on white: the dots of the paper come back only where a photo has gone
      c.fillStyle = '#fff';
      c.globalAlpha = clamp((o.ink * soft) / 0.1, 0, 1) * s.on;
      c.fillRect(x, y, w, w);
      c.globalAlpha = clamp(o.ink, 0, 1) * s.on * soft;
      if (o.turn !== 1) {
        c.save();
        c.translate(x + w / 2, 0);
        c.scale(o.turn || 0.001, 1);
        c.drawImage(pic, sx, sy, sw, sh_, -w / 2, y, w, w);
        c.restore();
      } else c.drawImage(pic, sx, sy, sw, sh_, x, y, w, w);
      // where the ink has gone, one hairline corner keeps the place; before a shift four close in on the part that will be shown
      const bare = Math.max(clamp(1 - (o.ink * soft) / 0.22, 0, 1), o.mark * (1 - (o.zoom || 0)) * (o.ink < 0.5 ? 1 : 0.6));
      if (bare > 0.01) {
        c.globalAlpha = bare * s.on;
        c.strokeStyle = o.mark && o.zoom < 1 ? BLUE : '#a9b6e0';
        c.lineWidth = 1;
        c.beginPath();
        let q = [x + 0.5, y + 0.5, w - 1, w - 1];
        if (o.crop) {
          const [X, Y, B, C] = o.crop,
            k = w / sw,
            to = [x + (X - sx) * k, y + ((Y - sy) * w) / sh_, B * k, (C * w) / sh_];
          q = q.map((v, j) => mix(v, to[j], o.mark * (1 - o.zoom)));
        }
        const l = Math.max(3, w * 0.15);
        if (o.mark && o.zoom < 1) corners(q[0], q[1], q[2], q[3], l);
        else {
          c.moveTo(q[0], q[1] + l);
          c.lineTo(q[0], q[1]);
          c.lineTo(q[0] + l, q[1]);
        }
        c.stroke();
      }
    }
    const h = hover || cursor;
    if (h && h.s === s && open) {
      const i = h.i;
      c.globalAlpha = s.on;
      c.strokeStyle = INK;
      c.lineWidth = 1.5;
      c.strokeRect(s.now[3 * i] - 1.5, s.now[3 * i + 1] - 1.5, s.now[3 * i + 2] + 3, s.now[3 * i + 2] + 3);
    }
  }
  c.globalAlpha = 1;
  words();
}
/* ---------- words ---------- */
const b_ = (x, k = '') => `<b${k && ` class="${k}"`}>${x}</b>`,
  name = (l) => esc(D.names[l]),
  pc = (x) => (x > 0.995 && x < 1 ? 'over 99%' : x < 0.01 ? 'under 1%' : Math.round(100 * x) + '%');
const teach = (s) => {
    let n = 0;
    for (const v of s.inks) n += v > 0.1;
    return n;
  },
  wrong = (said, is) => said.reduce((n, p, i) => n + (p !== is[i]), 0),
  misread = (arm) => wrong(arm.predU[near()], D.labU);
const left = (n) => `${b_(D.lab.length)} photos. The AI is unsure about ${b_(n)}.`,
  bare = (html) => html.replace(/<\/?b>/g, '');
const STEPS = [
  () =>
    `An AI learns to recognise ${D.names.length} kinds of birds. It keeps a few photos, like flashcards, and looks at them again and again.`,
  () =>
    pos.to === LAST && pos.v > LAST - 0.5
      ? `After ${Math.round(D.looksT[LAST][0])} looks it knows every flashcard. But of new photos of the same birds it gets ${misread(D.arms.stored)} of ${D.labU.length} wrong.`
      : `${phone ? 'Above' : 'Left'}, its flashcards. ${phone ? 'Below' : 'Right'}, new photos of the same birds, which it never practises on.`,
  () =>
    shifted
      ? 'Move the camera a little, and it is unsure again. It had learned the photo, not the bird.'
      : 'It has seen each flashcard many times, always exactly the same. What if the photo had been taken from a little closer?',
  () =>
    (shifted
      ? 'The camera has moved. On the left the AI is unsure again, on the right it hardly notices.'
      : 'If it sees each flashcard cropped a little differently every time, it learns the bird better.') +
    '<small>As a research question: What do memorised examples still teach a network?</small>',
];
function told() {
  return hover || cursor || null;
}
function words() {
  const A = sheets.A;
  if (!open) {
    if (atHome) set($('#homecap3'), bare(left(teach(A))).replace('photos', 'bird photos'));
    return;
  }
  const k = near(),
    q = told(),
    looks = Math.round(between(D.looksT, 0)),
    st = D.arms.stored,
    fr = D.arms.fresh,
    fails = (arm) => `${b_(misread(arm), 'red')} of ${D.labU.length}`;
  let l = left(teach(A)),
    r = '',
    say = '';
  if (step === 0) r = `The paler a photo, the surer the AI is of the bird. The birds ${phone ? 'in the lower half' : 'on the right'} come later.`;
  if (step === 2)
    r = shifted ? 'Counted: less than 90% sure. A random crop of each photo, some mirrored.' : 'The paler a photo, the surer the AI is of the bird.';
  if (step === 1) {
    l = `Flashcards: ${b_(wrong(st.pred[k], D.lab))} of ${D.lab.length} wrong`;
    r = `New photos: ${fails(st)} wrong`;
  }
  if (step === 3) {
    const h = (t, s, arm) => {
      const unsure = `unsure of ${b_(teach(s))}`,
        m = `${misread(arm)} of ${D.labU.length} new photos wrong`;
      return phone ? `${unsure}<small><i>${t.toLowerCase()}</i>${m}</small>` : `${t}: ${unsure}<small>${m}</small>`;
    };
    l = h('Always the same photo', A, st);
    r = h('A new view each time', sheets.B, fr);
  }
  set($('#f-l'), l);
  set($('#f-r'), r);
  if (q) {
    const lab = q.s === sheets.U ? D.labU[q.i] : D.lab[q.i],
      arm = q.s === sheets.B ? fr : st,
      pred = (q.s === sheets.U ? arm.predU : arm.pred)[k][q.i];
    say =
      name(lab) +
      (shifted && step > 1
        ? `, camera moved: ${pc(1 - q.s.inks[q.i])} sure`
        : pred === lab
          ? `, named rightly, ${pc(1 - q.s.inks[q.i])} sure`
          : `, taken for: ${name(pred)}`);
  }
  set($('#f-say'), say || (step === 1 || step === 3 ? 'The paler a photo, the surer the AI is.' : 'One AI, trained once'));
  $('#f-looks').textContent = looks;
  if (!drag) $('#f-t').value = pos.v;
  if (step === 0 || step === 2) one(q && q.s === A ? q.i : D.example, k);
}
let drag = false,
  oneKey = '';
/** A kept photo in its own proportions; until it has come, the small square one in the proportions it will have. */
const larges = {};
function large(i) {
  larges[i] ??= load(`memory/large/${i}.webp`)
    .then((b) => createImageBitmap(new Blob([b], { type: 'image/webp' })))
    .then((pic) => {
      larges[i] = pic;
      oneKey = '';
      wake();
    })
    .catch((e) => console.warn('Not loaded:', e.message));
  return larges[i] instanceof ImageBitmap ? larges[i] : pics[i];
}
const sideWidth = () => (phone ? box[2] : step === 0 ? Math.min(296, box[2] * 0.25) : Math.min(320, box[2] * 0.265));
/** One photo, large enough to see, with what the AI says about it. */
function one(i, k) {
  const st = D.arms.stored,
    p = 1 - sheets.A.inks[i],
    o = state(sheets.A, i),
    z = step === 2 ? o.zoom || 0 : 0,
    key = [i, k, step, p.toFixed(3), z.toFixed(3), (o.mark || 0).toFixed(2)].join();
  if (key === oneKey) return;
  oneKey = key;
  const pic = large(i),
    b = D.box[k][i],
    W = phone ? (step === 0 ? box[2] * 0.6 : (box[2] - 12) / 2) : step === 0 ? sideWidth() : sideWidth() * 0.62,
    H = phone ? 150 : step === 0 ? box[3] - 104 : (box[3] - 16) / 2,
    shape = pic.width / pic.height,
    w = Math.round(Math.min(W, H * shape)),
    h = Math.round(w / shape),
    big = $('#f-big'),
    cut = $('#f-cut'),
    put = (e, f) => {
      e.style.width = w + 'px';
      e.style.height = h + 'px';
      e.width = Math.round(w * dpr);
      e.height = Math.round(h * dpr);
      const g = e.getContext('2d');
      g.imageSmoothingQuality = 'high';
      f(g, e.width, e.height);
    };
  put(big, (g, w, h) => {
    g.drawImage(pic, 0, 0, w, h);
    if (step === 2 && o.mark) {
      const f = w / 128,
        e = h / 128,
        frame = [b[0] * f + dpr, b[1] * e + dpr, b[2] * f - 2 * dpr, b[3] * e - 2 * dpr];
      g.globalAlpha = o.mark;
      g.lineWidth = 3 * dpr;
      g.strokeStyle = '#fff';
      g.strokeRect(...frame);
      g.lineWidth = 1.5 * dpr;
      g.strokeStyle = BLUE;
      g.strokeRect(...frame);
    }
  });
  cut.hidden = $('#f-two').hidden = step !== 2;
  const pred = st.pred[k][i],
    is = name(D.lab[i]);
  set(
    $('#f-one'),
    step === 0
      ? `<b>What bird is this?</b>The AI says: ${name(pred)}. ${pred === D.lab[i] ? 'Right' : `Wrong, it is a ${is}`}.`
      : `<b>${is}</b>The AI is ${pc(st.p[k][i])} sure.`,
  );
  if (step === 2) {
    cut.style.opacity = z;
    put(cut, (g, w, h) => {
      const f = pic.width / 128,
        e = pic.height / 128;
      if (b[4]) {
        g.translate(w, 0);
        g.scale(-1, 1);
      }
      g.drawImage(pic, b[0] * f, b[1] * e, b[2] * f, b[3] * e, 0, 0, w, h);
    });
    set($('#f-two'), z > 0.98 ? `<b>The same bird</b>Now it is ${pc(p)} sure.` : '');
  }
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
function lay(ms) {
  const { A, B, U } = sheets;
  if (!open) {
    if (homeAt) {
      A.L = homeGrid(homeAt);
      A.to(A.L, ms);
    }
    return;
  }
  const [x, y, w, h] = box;
  if (step === 0 || step === 2) {
    A.L = phone ? grid(box, 8, ['half']) : grid([x, y, w - sideWidth() - 38, h], 8, ['column', 'pair']);
    A.to(A.L, ms);
    B.L = A.L;
    B.to(B.L, ms);
  }
  if (step === 1) {
    if (phone) {
      A.L = grid([x, y, w, (h - 44) / 2], 8, ['pair']);
      const f = A.L.p;
      U.L = grid([x, y + A.L.h + 44, 12 * f - 2, h], 6, ['pair']);
    } else {
      const g = 64,
        p = Math.min((w - g) / 28, (h + 2) / 10);
      A.L = grid([x, y, 16 * p - 2, 10 * p], 8, ['pair']);
      U.L = grid([x + w - 12 * p + 2, y, 12 * p - 2, 10 * p], 6, ['pair']);
    }
    A.to(A.L, ms);
    if (U.on < 0.01) U.to(U.L, 0);
    else U.to(U.L, ms);
  }
  if (step === 3) {
    const g = phone ? 14 : 48,
      v = (w - g) / 2;
    A.L = grid([x, y, v, h], 8, phone ? ['row'] : ['pair']);
    B.L = grid([x + v + g, y, v, h], 8, phone ? ['row'] : ['pair']);
    A.to(A.L, ms);
    B.to(B.L, ms);
  }
}
function measure(ms = 0) {
  phone = matchMedia('(max-width: 699px)').matches;
  const st = $('#stage3'),
    J = $('#memory-page');
  if (open) {
    const bx = $('#f-box');
    bx.style.setProperty('--boxh', '0px');
    const used = J.querySelector('main').getBoundingClientRect().bottom - J.getBoundingClientRect().top;
    let h = Math.max(phone ? 300 : 322, Math.round(innerHeight - used - (phone ? 0 : 22)));
    if (phone) {
      const w = bx.clientWidth;
      h = step === 1 ? Math.round((w / 16) * 10 * 2 + 44) : step === 3 ? Math.round(((w - 14) / 2 / 8) * 20) : Math.round((w / 10) * 16);
      // the sheet and its slider share one screen, as long as the photos stay large enough to see
      if (step === 1 || step === 3) h = Math.min(h, Math.max(step === 1 ? 324 : 280, Math.floor(innerHeight - used - 4)));
    }
    bx.style.setProperty('--boxh', h + 'px');
    const r = bx.getBoundingClientRect();
    box = [r.left + scrollX, r.top + scrollY, r.width, r.height];
    st.style.left = st.style.top = '0px';
    size(
      document.documentElement.clientWidth,
      Math.ceil(Math.max(box[1] + box[3] + 14, homeAt ? Math.min(innerHeight, homeAt[1] + homeAt[3] + 10) : 0)),
    );
    if (phone && step === 1) {
      const p = Math.min((r.width + 2) / 16, (r.height - 42) / 20);
      $('#f-r').style.top = `${10 * p + 4}px`;
    } else $('#f-r').style.top = '';
  } else if (atHome) {
    const r = $('#slot3').getBoundingClientRect(),
      e = 6;
    if (r.width) {
      st.style.left = r.left + scrollX - e + 'px';
      st.style.top = r.top + scrollY - e + 'px';
      size(r.width + 2 * e, r.height + 2 * e);
      homeAt = [e, e, r.width, r.height];
    }
  }
  oneKey = '';
  lay(ms);
  if (open) {
    const R = step === 1 ? sheets.U.L : step === 3 ? sheets.B.L : null;
    $('#f-r').style.left = R ? R.x - box[0] + 'px' : '';
  }
  wake();
}
/* ---------- steps ---------- */
function shift(on, now) {
  shifted = on;
  sh.to = on ? FULL : 0;
  if (now || still.matches) sh.v = sh.to;
  $('#f-shift').textContent = on ? 'Move it back' : 'Move the camera';
  wake();
}
function go(n, first) {
  n = clamp(n, 0, 3);
  clear();
  step = n;
  hover = cursor = null;
  pos.auto = 0;
  markStep($('#f-steps'), n);
  {
    const N = $('#f-steps'),
      b = N.children[n];
    N.scrollLeft = b.offsetLeft - N.offsetLeft - (N.clientWidth - b.offsetWidth) / 2;
  }
  $('#memory-page').dataset.step = n + 1;
  for (const [s, on] of [
    ['#f-shiftp', n === 2 || n === 3],
    ['#f-time', n === 1 || n === 3],
    ['#memory-page .paper.end', n === 3],
    ['#f-side', n === 0 || n === 2],
  ])
    $(s).hidden = !on;
  shift(false, first);
  const { A, B, U } = sheets;
  set($('#f-text'), STEPS[n]());
  measure(first ? 0 : 900);
  if (n === 3 && B.on < 0.01 && !first) {
    B.now.set(A.a);
    B.to(B.L, 900);
  }
  B.show(n === 3, first ? 0 : 600);
  U.show(n === 1, first ? 0 : n === 1 ? 700 : 250);
  if (n === 0) pos.to = REST;
  if (n > 1) pos.to = LAST;
  if (n === 1) {
    pos.to = 0;
    if (still.matches) pos.v = pos.to = LAST;
    else
      later(first ? 500 : 1300, () => {
        pos.to = LAST;
        pos.auto = LAST / 6500;
        wake();
      });
  }
  if (first) {
    if (n !== 1) pos.v = pos.to;
    else if (!still.matches) pos.v = 0;
  }
  if (open) {
    const u = '#memory/' + (n + 1);
    if (hash() !== u) setHash(u, 1);
    label();
  }
  say();
  wake();
}
let said = '';
function say() {
  const t = STEPS[step]();
  if (t !== said) {
    said = t;
    set($('#f-text'), t);
  }
}
function label() {
  const b = $('#f-box');
  b.setAttribute('role', 'application');
  b.setAttribute('aria-label', 'The flashcards, up to eight of each of 20 birds. Use the arrow keys to read them.');
}
const halt = () => {
  if (step === 1 && (pos.auto || timers.length)) {
    clear();
    pos.auto = 0;
    pos.to = near();
    wake();
  }
};
/* ---------- hands ---------- */
const photoAt = (x, y) => {
  x += scrollX;
  y += scrollY;
  for (const s of Object.values(sheets)) {
    if (s.goal < 1 || !s.L) continue;
    const j = colOf(s.L, x, y);
    if (j >= 0) {
      const i = s.slot.indexOf(j);
      if (i >= 0) return { s, i };
    }
  }
  return null;
};
function hands() {
  const bx = $('#f-box'),
    same = (a, b) => a?.s === b?.s && a?.i === b?.i,
    at = (e) => {
      const h = photoAt(e.clientX, e.clientY);
      if (!same(h, hover)) {
        hover = h;
        wake();
      }
    };
  bx.addEventListener('pointermove', at);
  bx.addEventListener('pointerdown', at);
  bx.addEventListener('pointerleave', (e) => {
    if (e.pointerType !== 'touch' && hover) {
      hover = null;
      wake();
    }
  });
  const T = $('#f-t');
  T.oninput = () => {
    clear();
    pos.auto = 0;
    pos.to = +T.value;
    drag = true;
    T.setAttribute('aria-valuetext', `looked at ${Math.round(D.looksT[pos.to][0])} times`);
    say();
    wake();
  };
  T.onchange = () => {
    drag = false;
    wake();
  };
  T.addEventListener('pointerdown', () => {
    clear();
    pos.auto = 0;
    pos.to = near();
    drag = true;
  });
  for (const e of ['pointerup', 'blur'])
    T.addEventListener(e, () => {
      drag = false;
    });
  $('#f-shift').onclick = () => {
    shift(!shifted);
    say();
  };
  $('#f-back').onclick = goBack(() => route());
  $('#memory-page').addEventListener(
    'keydown',
    (e) => {
      if (['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
      halt();
    },
    { capture: true },
  );
  addEventListener('keydown', (e) => {
    if (!open || e.altKey || e.metaKey || e.ctrlKey || e.target.matches('input')) return;
    if (document.activeElement === bx) {
      const s = cursor?.s || sheets.A,
        L = s.L,
        d = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] }[e.key];
      if (d) {
        e.preventDefault();
        const i = cursor?.i ?? 0,
          x = s.b[3 * i] + L.s / 2 + d[0] * L.p * (cursor ? 1 : 0),
          y = s.b[3 * i + 1] + L.s / 2 + d[1] * L.p * (cursor ? 1 : 0),
          j = s.slot.indexOf(colOf(L, x, y));
        if (j >= 0) cursor = { s, i: j };
        else if (cursor && d[0]) {
          const o = [sheets.A, sheets.B, sheets.U].find((o) => o !== s && o.goal === 1 && Math.sign(o.L.x - L.x) === d[0]);
          if (o) {
            const a = o.slot.indexOf(colOf(o.L, d[0] > 0 ? o.L.x + 2 : o.L.x + o.L.w - 2, y));
            if (a >= 0) cursor = { s: o, i: a };
          }
        }
        wake();
        requestAnimationFrame(() => {
          $('#f-live').textContent = $('#f-say').textContent;
        });
        return;
      }
      if (e.key === 'Escape') {
        cursor = null;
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
/* ---------- the home page: from full ink to blank paper, and softly again ---------- */
let fadeT = 0;
const veil = (i) => {
  const u = clamp((performance.now() - fadeT - 900 * (((i * 61) % D.lab.length) / D.lab.length)) / 900, 0, 1);
  return u;
};
let beat = 0;
function alive() {
  clearTimeout(beat);
  if (!atHome || open || still.matches) return;
  const visible = () => {
    const r = $('#slot3').getBoundingClientRect();
    return !document.hidden && r.bottom > 0 && r.top < innerHeight;
  };
  const run = () => {
    beat = setTimeout(() => {
      if (!visible()) return run();
      pos.to = LAST;
      pos.auto = 1 / 900;
      wake();
      const wait = () => {
        beat = setTimeout(() => {
          if (pos.auto) return wait();
          beat = setTimeout(() => {
            pos.v = pos.to = 0;
            fadeT = performance.now();
            loop = 1;
            const w = () => {
              if (performance.now() - fadeT < 1900 && loop) {
                wake();
                beat = setTimeout(w, 16);
              } else {
                loop = 0;
                run();
              }
            };
            w();
          }, 2600);
        }, 200);
      };
      wait();
    }, 1800);
  };
  run();
}
export const isOpen = () => open;
export function home(on) {
  const was = atHome;
  atHome = on;
  if (!open) $('#stage3').classList.toggle('away', !on);
  if (on && !open && !was) {
    loop = 0;
    pos.v = pos.to = still.matches ? 2 : REST;
    pos.auto = 0;
    measure();
    alive();
  } else if (!on) {
    clearTimeout(beat);
    loop = 0;
    pos.auto = 0;
  }
}
export function enter(n, animate) {
  if (open) {
    if (n !== step) go(n);
    return;
  }
  clearTimeout(beat);
  loop = 0;
  pos.auto = 0;
  const r = $('#slot3').getBoundingClientRect(),
    from = r.width ? [r.left, r.top, r.width, r.height] : null;
  open = true;
  const J = $('#memory-page'),
    A = sheets.A;
  toProject(J, animate, () => open);
  $('#stage3').classList.remove('away');
  homeAt = from;
  if (from && animate) {
    const L = homeGrid(from);
    A.to(L, 0);
    A.now.set(A.b);
    A.ms = 0;
  }
  go(n, !animate);
  arrived(J, animate);
}
export function leave() {
  if (!open) return;
  open = false;
  clear();
  hover = cursor = null;
  step = 0;
  toHome($('#memory-page'));
  shift(false, true);
  sheets.B.show(0, 0);
  sheets.U.show(0, 0);
  sheets.B.on = sheets.U.on = 0;
  pos.auto = 0;
  pos.v = pos.to = still.matches ? 2 : REST;
  $('#stage3').classList.toggle('away', !atHome);
  measure();
  alive();
}
export async function start(f) {
  route = f;
  let u;
  [D, u] = await Promise.all([loadJSON('memory/memory.json'), load('memory/photos.bin').then((b) => new Uint8Array(b))]);
  let o = 0;
  pics = await Promise.all(D.bytes.map((n) => createImageBitmap(new Blob([u.subarray(o, (o += n))], { type: 'image/jpeg' }))));
  D.rank = [];
  [...D.slot].sort((a, b) => a - b).forEach((v, k) => (D.rank[v] = k));
  D.looksT = D.looksMean.map((v) => [v]);
  const n = D.lab.length;
  sheets = {
    U: new Sheet(
      D.labU.length,
      D.arms.stored.pU,
      null,
      null,
      n,
      D.labU.map((_, i) => i),
    ),
    B: new Sheet(n, D.arms.fresh.p, D.arms.fresh.crop, null, 0, D.slot),
    A: new Sheet(n, D.arms.stored.p, D.arms.stored.crop, null, 0, D.slot),
  };
  sheets.U.per = 6;
  sheets.A.per = sheets.B.per = 8;
  sheets.A.on = sheets.A.goal = 1;
  $('#stage3').append((canvas = document.createElement('canvas')));
  c = canvas.getContext('2d');
  $('#f-t').max = LAST;
  document.querySelectorAll('#f-steps button').forEach((b, i) => (b.onclick = () => go(i)));
  phone = matchMedia('(max-width: 699px)').matches;
  hands();
  addEventListener('resize', () => measure());
  setInterval(() => {
    if (open) say();
  }, 150);
}
