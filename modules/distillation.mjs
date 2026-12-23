// The first project: 160 everyday sentences without their last word, each with all the words that could stand there, and what is left of them in a small file.
import { K } from './maths.mjs';
import { $, clamp, mix, set, esc, loadJSON } from './frame.mjs';
import { Gap, V } from './gap.mjs';
import { plan, cells } from './tree.mjs';
import { Press, rgba, fade } from './press.mjs';
import { Page, corner, ease, fit } from './sheet.mjs';
import { BLUE, CORNER, INK, RED, inkBits } from './ink.mjs';
const cRed = rgba(RED),
  WHITE = 0xffffffff,
  KNOWN = 0.1; // counted as known: the file leaves the rest open by at most this much
let G, P, page;
/* ---------- one gap, set as a page of print ---------- */
/** The words of a tile that is t times as high as it is wide. */
const layout = (g, t) =>
  ((g.plans ??= {})[t] ??= plan(
    g.shares(1),
    (g.words = g.w.map((w) => P.shape(w))).map((o) => (o.w / o.h) * t),
  ));
const made = (g, T, tall) => {
  const m = ((g.made ??= {})[tall] ??= { c: new Float64Array(4 * (g.w.length + 1)) });
  if (m.at !== T) cells(layout(g, tall), g.shares(T), m.c);
  m.at = T;
  return m.c;
};
/** On the home page tiles are higher than wide and have an arrangement of their own; on the way every word glides from one to the other. */
const cellsAt = (g, T, tall) => {
  if (tall === 1) return made(g, T, 1);
  if (!page.open || !page.moving) return made(g, T, (homeTall = Math.round(tall * 20) / 20 || 1));
  const a = made(g, T, 1),
    u = clamp((tall - 1) / (page.moving.tall - 1), 0, 1);
  return made(g, T, homeTall).map((v, k) => mix(a[k], v, u));
};
let homeTall = 1;
const chance = (k) => {
  k = Math.imul(k ^ (k >>> 16), 0x45d9f3b);
  k = Math.imul(k ^ (k >>> 16), 0x45d9f3b);
  return ((k ^ (k >>> 16)) >>> 0) / 4294967296;
};
/** What is too fine to set: lines of marks, on average as dark as set words. */
function grain(seed, x, y, w, h, col, a) {
  const d = P.dpr,
    n = Math.max(1, Math.round(h / (2.1 * d))),
    l = h / n;
  for (let r = 0; r < n; r++)
    for (let at = 0, k = 0; at < w; k++) {
      const e = chance(seed * 7919 + r * 131 + k),
        m = Math.min(w - at, (2 + 7 * e * e) * d);
      P.tint(x + at, y + r * l + l * 0.2, m, l * 0.6, fade(col, a * (0.3 + 0.45 * chance(seed + r * 17 + k * 7))));
      at += m + 1.1 * d;
    }
}
/** Gap g in a tile s wide and tall times as high (device px). fold: how far everything but the four words has melted into one field. */
function print(g, i, x, y, s, T, fold, ink, tall = 1) {
  const c = cellsAt(g, T, tall),
    S = s * tall,
    n = g.w.length,
    red = fade(cRed, ink),
    dark = fade(inkBits(ink), clamp(ink / 0.1, 0, 1)),
    m = g.p[n] + 0,
    rest = g.rest(T);
  P.tint(x, y, s, S, fade(WHITE, clamp(ink / 0.1, 0, 1)));
  const word = (k, col, pad) => {
    const X = x + c[4 * k] * s,
      Y = y + c[4 * k + 1] * S,
      w = c[4 * k + 2] * s,
      h = c[4 * k + 3] * S,
      q = Math.min(w, h);
    if (h < 0.7 || w < 0.7) return;
    P.word(g.words[k], X + pad * q, Y + pad * 0.7 * q, w - 2 * pad * q, h - 1.4 * pad * q, col);
  };
  if (fold > 0) P.tint(x, y + (1 - rest) * S, s, rest * S, fade(cRed, ink * fold));
  if (fold < 1) {
    for (let k = K; k < n; k++) word(k, red, 0.09);
    if (m > 0) grain(i, x, y + c[4 * n + 1] * S, s, c[4 * n + 3] * S, cRed, ink * (1 - fold));
  }
  for (let k = 0; k < K; k++) word(k, dark, 0.08);
  return rest;
}
/** The number that is saved for everything else, in its field. */
function number(x, y, s, rest, a) {
  if (a < 0.02) return;
  const c = P.c,
    h = rest * s,
    z = Math.min(s * 0.32, h * 0.9);
  if (z < 7 * P.dpr) return; // a very small share needs no number
  c.globalAlpha = a;
  c.fillStyle = '#fff';
  c.textAlign = 'center';
  c.font = `400 ${z}px Fraunces`;
  c.fillText(Math.round(rest * 100) + '%', x + s / 2, y + s - h / 2 + z * 0.35);
  c.textAlign = 'left';
}
/* ---------- the sheet ---------- */
const T = () => page.v('T'),
  inkOf = (g, i) => {
    const know = page.part('know', i),
      two = page.part('two', i);
    if (!know) return 1;
    const t = T();
    return mix(1, 1 - (two < 1 ? mix(g.width(t, false), two && g.width(t, true), two) : g.width(t, true)), know);
  };
let known = 0,
  alone = null; // the place of the one sentence that is shown before all others
function draw() {
  const d = P.dpr,
    t = T(),
    c = P.c,
    { now } = page,
    f = page.open && focus();
  P.begin();
  c.setTransform(1, 0, 0, 1, 0, 0);
  P.clip(0, 0, P.W, P.H);
  known = 0;
  alone = page.rect('alone') ?? alone;
  const solo = page.open && alone ? page.v('solo') : 0,
    order = [...G.keys()].filter((i) => i !== ONE).concat(ONE);
  c.strokeStyle = CORNER;
  c.lineWidth = d;
  for (const i of order) {
    const g = G[i],
      here = solo > 0 && i === ONE ? ease(solo) : 0,
      [x, y, s] = [0, 1, 2].map((k) => (here ? mix(now[3 * i + k], alone[k], here) : now[3 * i + k]) * d),
      seen = solo > 0 && i !== ONE ? 1 - page.part('solo', i) : 1,
      own = inkOf(g, i),
      ink = own * seen,
      fold = page.open ? page.part('fold', i) : 0;
    if (own >= 1 - KNOWN - 1e-9) known++;
    if (seen < 0.01) continue;
    const rest = print(g, i, x, y, s, t, fold, ink, page.tall);
    c.setTransform(1, 0, 0, 1, 0, 0);
    number(x, y, s, rest, ink * clamp(2 * fold - 1, 0, 1));
    if (own < 0.3) {
      c.globalAlpha = seen * clamp((0.3 - own) / 0.1, 0, 1);
      c.beginPath();
      corner(c, x, y, s);
      c.stroke();
    }
  }
  if (page.open) {
    if (solo < 1) for (const h of page.phone && page.nr < 2 && page.hover < 0 && page.cursor < 0 ? [] : f) {
      c.globalAlpha = 1 - solo;
      c.strokeStyle = INK;
      c.lineWidth = 1.5 * d;
      c.strokeRect((now[3 * h] - 1.5) * d, (now[3 * h + 1] - 1.5) * d, (now[3 * h + 2] + 3) * d, (now[3 * h + 2] + 3) * d);
    }
    f.forEach((i, k) => large(i, k, t, d));
  }
  P.unclip();
  P.end();
  return P.more;
}
/** The enlarged sentences on the right: always in full colour; when the file is asked, a blue bracket shows between which borders it leaves open. */
function large(i, k, t, d) {
  const r = page.rect('big' + k);
  if (!r) return;
  const a = page.v('side'),
    c = P.c,
    g = G[i],
    x = r[0] * d,
    y = r[1] * d,
    s = r[2] * d,
    fold = page.v('fold'),
    rest = print(g, i, x, y, s, t, fold, a);
  c.setTransform(1, 0, 0, 1, 0, 0);
  number(x, y, s, rest, a * clamp(2 * fold - 1, 0, 1));
  const [lo, hi] = g.allows(t, two && page.v('two') > 0.5),
    b = a * page.v('know');
  if (b < 0.02 || page.nr < 2 || hi - lo < 0.01) return;
  c.globalAlpha = b;
  c.fillStyle = BLUE;
  const y0 = y + s * (1 - hi),
    y1 = y + s * (1 - lo),
    l = 1.5 * d,
    q = 7 * d;
  c.fillRect(x + s + 3 * d, y0 - l / 2, q, l);
  c.fillRect(x + s + 3 * d, y1 - l / 2, q, l);
  c.fillRect(x + s + 3 * d + q - l, y0, l, y1 - y0);
}
/* ---------- words ---------- */
const PAIR = [0, 1]; // two sentences with nearly the same file
let ONE = 0, // the sentence that is shown first, alone
  two = false,
  focused = '';
const focus = () => {
  const h = page.hover >= 0 ? page.hover : page.cursor;
  return page.nr < 2 ? [h >= 0 ? h : ONE] : h >= 0 && !PAIR.includes(h) ? [h, PAIR[1]] : PAIR;
};
const pc = (x) => (x >= 0.0095 ? Math.round(100 * x) : x > 0.0005 ? 'under 1' : 0) + '%',
  b_ = (x) => `<b>${x}</b>`,
  spoken = { '␣': 'a space', '↵': 'a new line' },
  say = (w) => esc(spoken[w] ?? w),
  line = (g) => `${esc(g.s)} <span class="gap"></span>`,
  list = (g, t) => {
    const p = g.shares(t);
    return `${[0, 1, 2, 3].map((j) => `<dt>${say(g.w[j])}</dt><dd>${pc(p[j])}</dd>`).join('')}<dt class="red">all other words</dt><dd class="red">${pc(g.rest(t))}</dd>`;
  };
const STEPS = [
  () => 'A big AI guesses the next word. The larger a word, the likelier it finds it.',
  () =>
    'To teach a small AI, someone must save these guesses, for millions of sentences. So only the four likeliest words are kept, and one number for all the rest.',
  () =>
    'An AI can answer strictly or freely. The number was saved for free answers. For strict ones, the small AI can only guess how sure to be.',
  () => {
    const t = T();
    return !two
      ? 'Save that number for both, strict and free.'
      : t < 1.01 || t > 1.99
        ? 'Save that number for both. Two more bytes, and nothing is left to guess.'
        : 'Save that number for both. Only in between must the small AI still guess.';
  },
];
function words() {
  const sure = `${b_(G.length)} sentences. In ${b_(known)} the small AI still knows how sure to be.`;
  if (!page.open) {
    if (page.home) set($('#homecap'), `${G.length} sentences. The last word is missing.`);
    return;
  }
  const s = page.nr,
    many = s === 1 ? Math.round(5 * (V / 5) ** (1 - clamp(page.v('fold'), 0, 1))) : 0;
  set(
    page.$('num'),
    s === 0
      ? page.solo
        ? 'One sentence. Its last word is missing.'
        : `${b_(G.length)} sentences. The last word is missing.`
      : s === 1
        ? `Each sentence needs ${b_(many.toLocaleString('en'))} numbers.`
        : sure,
  );
  set(
    page.$('note'),
    s < 2 ? 'Dark: the four likeliest words. Red: all others.' : 'Red: all other words together. Paler: more is left to guess.',
  );
  set(page.$('text'), STEPS[s]());
  page.$('act').textContent =
    s === 0 ? (page.solo ? 'Show 160 sentences' : 'Show one') : s === 1 ? (page.tw.fold.b ? 'Show all words' : 'Keep only these') : two ? 'Take it away' : 'Save one more number';
  const t = T(),
    f = focus(),
    key = [f, s, t.toFixed(3), two, page.phone].join();
  if (document.activeElement !== page.$('T') || page.tw.T.v === page.tw.T.b) page.$('T').value = t;
  page.$('T').setAttribute('aria-valuetext', t < 1.01 ? 'strict' : t > 1.99 ? 'free' : 'between strict and free');
  if (key === focused) return;
  focused = key;
  const h = page.hover >= 0 ? page.hover : page.cursor;
  set(
    page.$('say'),
    page.phone && h >= 0 && s < 2
      ? `${line(G[h])} ${say(G[h].w[0])}, ${say(G[h].w[1])}`
      : s < 2
        ? 'One open AI. It also finishes cut-off words.'
        : s === 2
          ? 'One open AI. Counted: within 10 of 100.'
          : 'One open AI.',
  );
  set(page.$('line'), line(G[ONE]));
  set(page.$('list'), list(G[ONE], t));
  f.forEach((i, k) => {
    const g = G[i],
      head = `<p class="s">${line(g)}</p>`;
    if (s < 2) set(page.$('cap' + k), `${head}<dl>${list(g, t)}</dl>`);
    else {
      const [lo, hi] = g.allows(t, two);
      set(
        page.$('cap' + k),
        `${head}<p class="blue">${hi - lo < 0.01 ? `small AI: ${pc(g.rest(t))}` : `small AI: ${Math.round(100 * lo)} to ${Math.round(100 * hi)}%`}</p>`,
      );
    }
  });
  page.box.setAttribute(
    'aria-label',
    `160 sentences, with the words that could come last${s > 1 ? `. In ${known} the small AI still knows how sure to be` : ''}. Use the arrow keys to read them.`,
  );
}
const told = (i) => `${G[i].s} … ${[0, 1, 2, 3].map((j) => say(G[i].w[j])).join(', ')}, all other words ${pc(G[i].rest(T()))}`;
/* ---------- steps ---------- */
function step(n, first, was) {
  const ms = first ? 0 : 1;
  two = false;
  page.$('heat').hidden = n < 2;
  page.$('act').hidden = n === 2;
  page.alone(n === 0, 900 * ms);
  page.to('two', 0, 500 * ms);
  if (n === 0) {
    page.to('know', 0, 700 * ms);
    page.to('T', 1, 700 * ms);
    page.to('fold', 0, 1300 * ms, 500);
  }
  if (n === 1) {
    page.to('know', 0, 600 * ms);
    page.to('fold', 1, 1700 * ms, was === 0 ? 700 : 0);
    page.to('T', 1, 700 * ms);
  }
  if (n === 2) {
    page.to('fold', 1, 900 * ms, 200);
    // first as the number was saved, then to the other end
    page.to('know', first ? 1 : 0, 400 * ms);
    page.to('T', 2, 1300 * ms, 500);
    page.later(first ? 900 : 2600, () => {
      page.to('know', 1);
      page.to('T', 1, 4200);
    });
  }
  if (n === 3) {
    page.to('fold', 1, 900 * ms);
    page.to('know', 1, 600 * ms);
    page.to('T', 1, 700 * ms);
  }
}
/* ---------- the home page: all words of all sentences, at rest ---------- */
function at(on) {
  if (!on) return;
  page.to('T', 1);
  page.to('fold', 0);
  page.to('two', 0);
  page.to('know', 0);
  page.to('side', 0);
  page.to('solo', 0);
}
export const isOpen = () => page.open;
export const home = (on) => page.show(on);
export const enter = (n, animate) => page.enter(n, animate);
export const leave = () => page.leave();
export async function start(route) {
  const [data] = await Promise.all([
    loadJSON('distillation.json'),
    document.fonts.load('400 40px Fraunces'),
    document.fonts.load('40px Wall'),
    document.fonts.load('16px "DM Sans"'),
  ]);
  G = data.map((d) => new Gap(d));
  ONE = G.findIndex((g) => g.s === 'Who ate the last piece of');
  P = new Press($('#stage'), '"Wall"');
  page = new Page({
    id: 'distillation',
    key: 'd',
    stageId: '#stage',
    slotId: '#slot',
    n: G.length,
    steps: 4,
    long: 1.6,
    size: (w, h, d) => P.size(w, h, d),
    layout: (n, r) => fit(n, r, true),
    draw,
    words,
    step,
    at,
    told,
    route,
    pick: (i) => {
      page.cursor = page.cursor === i ? -1 : i;
      page.wake();
    },
  });
  for (const [k, v] of Object.entries({ T: 1, fold: 0, know: 0, two: 0, side: 0, solo: 0 })) page.add(k, v);
  P.onchange = () => page.wake();
  page.$('T').oninput = (e) => {
    page.clear();
    page.to('T', +e.target.value);
  };
  page.$('T').onpointerdown = () => {
    page.clear();
    page.to('T', T());
  };
  page.$('act').onclick = () => {
    page.clear();
    if (page.nr === 0) page.alone(!page.solo, 1300);
    else if (page.nr === 1) page.to('fold', page.tw.fold.b ? 0 : 1, 1500);
    else {
      two = !two;
      page.to('two', two ? 1 : 0, 1900);
    }
    focused = '';
  };
}
