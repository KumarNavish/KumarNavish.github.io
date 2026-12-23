// The fourth project: the 60 photos that lie nearest to what an AI remembers as pizza. Pizzas in full colour, everything else pale; the count is taken from the sheet.
// data/drift/drift.json: names; kind[photo]: its name; left[lesson]: the 60 nearest to the stored average, in order; kept: photos kept of each kind;
// moved[k]: the 60 nearest to the average moved with kept[k] photos, after the last lesson. photos.webp: the photos in their order, 12 to a row, 192 px.
import { $, clamp, mix, still, set, load, loadJSON } from './frame.mjs';
import { Page, corner } from './sheet.mjs';
import { CORNER, INK } from './ink.mjs';
const N = 60,
  PALE = 0.35,
  S = 192;
let D,
  pics,
  page,
  canvas,
  c,
  dpr = 1,
  W = 0,
  H = 0,
  isPizza,
  place, // of every photo on the sheet, or -1
  list, // the photo at every place
  was, // strength of every photo when the sheet last changed
  lesson = 0,
  kept = 5,
  moved = false;
// shown large where this sheet has gained or lost them, otherwise the nearest that has: a pizza and another dish, for steps 2 and 3
const EXAMPLES = [[0, 10], [39, 113], [87, 112]];
const last = () => D.left.length - 1,
  pizzas = (l) => l.filter((i) => isPizza[i]).length;
/** Full rows that fill the rect; the tiles may be a little wider or higher than square. */
function layout(n, [x, y, w, h]) {
  let L = null;
  for (const C of [6, 10, 12]) {
    const R = n / C,
      g = page.phone ? 2 : 3,
      p = (w + g) / C,
      s = p - g,
      t = clamp(((h + g) / R - g) / s, 0.75, 1.45),
      off = Math.abs(Math.log(((h + g) / R - g) / s));
    if (!L || off < L.off) L = { C, R, p, s, t, q: s * t + g, x, y, w, h: R * (s * t + g) - g, off };
  }
  return L;
}
/* ---------- the sheet ---------- */
const there = (i) => mix(was[i], place[i] < 0 ? 0 : 1, page.v('swap'));
/** Another sixty: photos that stay go to their new place, those that leave fade, those that come rise into theirs. */
function show(l, ms = 0) {
  if (l === list) return;
  const old = place;
  was = Float64Array.from(was, (_, i) => there(i));
  list = l;
  place = new Int16Array(D.kind.length).fill(-1);
  l.forEach((i, k) => (place[i] = k));
  const L = page.L;
  if (L)
    for (let i = 0; i < place.length; i++)
      if (place[i] >= 0 && old[i] < 0 && was[i] < 0.02) page.now.set([L.x + (place[i] % L.C) * L.p, L.y + (Math.floor(place[i] / L.C) + 0.45) * L.q, L.s], 3 * i);
  page.tw.swap.v = page.tw.swap.b = 0;
  page.to('swap', 1, ms * 0.8);
  if (L) page.place(L, ms);
  page.wake();
}
function photo(g, i, x, y, w, h) {
  const a = S * Math.min(1, w / h),
    b = S * Math.min(1, h / w);
  g.drawImage(pics[i], (S - a) / 2, (S - b) / 2, a, b, x, y, w, h);
}
function draw() {
  const { now, tall } = page;
  c.setTransform(dpr, 0, 0, dpr, 0, 0);
  c.clearRect(0, 0, W, H);
  c.imageSmoothingQuality = 'high';
  // while photos are on their way a corner keeps every place
  if (page.v('swap') < 1 && page.L) {
    c.strokeStyle = CORNER;
    c.lineWidth = 1;
    c.beginPath();
    for (let k = 0; k < N; k++) corner(c, page.L.x + (k % page.L.C) * page.L.p, page.L.y + Math.floor(k / page.L.C) * page.L.q, page.L.s);
    c.stroke();
  }
  for (const top of [false, true])
    for (let i = 0; i < place.length; i++) {
      const a = isPizza[i] === top ? there(i) : 0;
      if (a < 0.004) continue;
      const x = now[3 * i],
        y = now[3 * i + 1],
        w = now[3 * i + 2];
      c.globalAlpha = a;
      c.fillStyle = '#fff';
      c.fillRect(x, y, w, w * tall);
      c.globalAlpha = a * (top ? 1 : PALE);
      photo(c, i, x, y, w, w * tall);
    }
  c.globalAlpha = 1;
  const h = at();
  if (page.open && h >= 0) {
    const i = 3 * list[h];
    c.strokeStyle = INK;
    c.lineWidth = 1.5;
    c.strokeRect(now[i] - 1.5, now[i + 1] - 1.5, now[i + 2] + 3, now[i + 2] * tall + 3);
  }
  return false;
}
/* ---------- words ---------- */
const at = () => (page.hover >= 0 ? page.hover : page.cursor),
  name = (i) => D.names[D.kind[i]],
  b_ = (x) => `<b>${x}</b>`;
const number = (h) => `number ${h + 1} of 60`;
const STEPS = [
  'An AI has learned its first four dishes. Search your photos for pizza: of the first 60, 22 are pizza.',
  'Each new dish changes how it sees all photos. Its idea of pizza stays where it was, and other dishes slip in.',
  'A few old photos of every dish show how its view has changed. So it can find pizza again.<small>As a research question: How far has a class moved while the network kept learning, and how much should classes share?</small>',
];
/** The two photos at the right: a pizza and another dish that this sheet has gained or lost. */
function pair() {
  const s = page.nr,
    h = at(),
    from = s === 1 ? D.left[0] : D.left[last()],
    gone = (l, m, pizza) => l.filter((i) => isPizza[i] === pizza && !m.includes(i)),
    choose = (l, k) => (l.includes(k) ? k : l[0]);
  let two;
  if (!s || list === from) two = [EXAMPLES[0][0], choose(list.filter((i) => !isPizza[i]), EXAMPLES[0][1])].map((i) => [i, number(list.indexOf(i))]);
  else if (s === 1) two = [[choose(gone(from, list, true), EXAMPLES[1][0]), 'has gone'], [choose(gone(list, from, false), EXAMPLES[1][1]), 'has slipped in']];
  else two = [[choose(gone(list, from, true), EXAMPLES[2][0]), 'comes back'], [choose(gone(from, list, false), EXAMPLES[2][1]), 'goes']];
  if (h >= 0) {
    const i = list[h],
      k = isPizza[i] ? 0 : 1;
    two[k] = [i, number(h)];
  }
  return two;
}
let shown = '';
function large() {
  if (page.phone) return;
  const two = pair(),
    e = page.$('big0'),
    w = Math.round(e.clientWidth * dpr),
    key = [...two.flat(), w].join();
  if (!w || key === shown) return;
  shown = key;
  two.forEach(([i, t], k) => {
    const g = page.$('big' + k);
    g.hidden = i === undefined;
    set(page.$('cap' + k), i === undefined ? '' : `<span class="s">${name(i)}</span>${t}`);
    if (i === undefined) return;
    g.width = g.height = w;
    const q = g.getContext('2d');
    q.imageSmoothingQuality = 'high';
    photo(q, i, 0, 0, w, w);
  });
}
const photos = (k) => `${k} ${k === 1 ? 'photo' : 'photos'}`;
function words() {
  const n = pizzas(list);
  if (!page.open) {
    if (page.home) set($('#homecap4'), `Search for pizza${list === D.left[last()] ? '' : ', with a few old photos kept'}: ${n} of the first 60 are pizza`);
    return;
  }
  const s = page.nr,
    k = D.kept[kept];
  set(page.$('num'), `The first ${b_(60)} photos: ${b_(n)} are pizza`);
  set(
    page.$('note'),
    s === 0
      ? 'In full colour, the pizzas. Pale, everything else.'
      : s === 1
        ? `Pizzas after 4, 8, 12, 16, 20 and 24 dishes: ${D.left.map(pizzas).join(', ')}.`
        : n < pizzas(D.left[last()])
          ? `Without this correction: ${pizzas(D.left[last()])}. So few photos make it worse.`
          : `Without this correction: ${pizzas(D.left[last()])}.`,
  );
  set(page.$('text'), STEPS[s]);
  page.$('act').textContent = moved ? 'Undo the correction' : 'Correct its idea';
  page.$('what').textContent = s === 1 ? 'dishes learned:' : 'photos kept of each dish:';
  page.$('sv').textContent = s === 1 ? 4 * (lesson + 1) : k;
  const h = at();
  set(page.$('say'), page.phone && h >= 0 ? told(h) : 'A small AI trained for this page on free photos, with the paper’s procedure.');
  page.box.setAttribute('aria-label', `The first 60 photos found for pizza, ${n} are pizza. Use the arrow keys to read them.`);
  large();
}
const told = (h) => `${name(list[h])}, ${number(h)}`;
/* ---------- steps ---------- */
const sheet = () => (page.nr === 0 ? D.left[0] : page.nr === 1 ? D.left[lesson] : moved ? D.moved[kept] : D.left[last()]);
function slider() {
  const s = page.$('s');
  s.max = page.nr === 1 ? last() : D.kept.length - 1;
  s.value = page.nr === 1 ? lesson : kept;
  s.setAttribute('aria-valuetext', page.nr === 1 ? `${4 * (lesson + 1)} dishes learned` : photos(D.kept[kept]));
}
function step(n, first) {
  page.$('slide').hidden = n === 0;
  page.$('act').hidden = n !== 2;
  lesson = 0;
  kept = 5;
  moved = false;
  if (still.matches || first) {
    lesson = n === 1 ? last() : 0;
    moved = n === 2;
  }
  slider();
  show(sheet(), first ? 0 : 1100);
  if (still.matches || first) return;
  if (n === 1)
    for (let k = 1; k <= last(); k++)
      page.later(500 + 1500 * k, () => {
        lesson = k;
        slider();
        show(sheet(), 1100);
      });
  if (n === 2)
    page.later(1900, () => {
      moved = true;
      show(sheet(), 1400);
    });
}
/* ---------- the home page: left behind, and moved along with 20 kept photos ---------- */
let beat = 0;
function home_(on) {
  clearTimeout(beat);
  if (!on) return;
  let k = 0;
  const both = [D.left[last()], D.moved[5]];
  show(both[still.matches ? 1 : 0]);
  if (still.matches) return;
  const next = () =>
    (beat = setTimeout(() => {
      if (page.seen()) show(both[(k = 1 - k)], 1800);
      next();
    }, 4600));
  next();
}
export const isOpen = () => page.open;
export const home = (on) => page.show(on);
export const enter = (n, animate) => page.enter(n, animate);
export const leave = () => page.leave();
export async function start(route) {
  let file;
  [D, file] = await Promise.all([loadJSON('drift/drift.json'), load('drift/photos.webp'), document.fonts.load('400 40px Fraunces')]);
  const all = await createImageBitmap(new Blob([file], { type: 'image/webp' }));
  pics = await Promise.all(D.kind.map((_, i) => createImageBitmap(all, (i % 12) * S, Math.floor(i / 12) * S, S, S)));
  all.close();
  isPizza = D.kind.map((k) => D.names[k] === 'Pizza');
  was = new Float64Array(D.kind.length);
  place = new Int16Array(D.kind.length).fill(-1);
  canvas = document.createElement('canvas');
  c = canvas.getContext('2d');
  $('#stage4').append(canvas);
  page = new Page({
    id: 'drift',
    key: 'r',
    stageId: '#stage4',
    slotId: '#slot4',
    n: D.kind.length,
    tiles: N,
    layout,
    rank: (i) => place[i],
    steps: 3,
    size(w, h, d) {
      dpr = d;
      shown = '';
      if (W === w && H === h && canvas.width === Math.round(w * d)) return;
      [W, H] = [w, h];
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
    pick(k) {
      page.cursor = k;
      page.wake();
    },
  });
  page.add('swap', 1);
  show(D.left[last()]);
  page.$('s').oninput = (e) => {
    page.clear();
    if (page.nr === 1) lesson = +e.target.value;
    else {
      kept = +e.target.value;
      moved = true;
    }
    slider();
    show(sheet(), 900);
  };
  page.$('act').onclick = () => {
    page.clear();
    moved = !moved;
    show(sheet(), 1400);
  };
}
