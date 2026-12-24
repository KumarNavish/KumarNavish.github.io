/* The opening of the home page: a table beside the words, seen from low over it, and on it 160 prints of birds. The camera stands still. Unseen hands lay them
 * out, handful after handful; the view moves a little, and most of them bleach, exactly as much as was measured. After a rest new prints are laid over them,
 * and what is covered is taken away. While nothing moves nothing is drawn. The canvas is the one of the films: while one is open the table rests. */
import { $, still, load, loadJSON } from './frame.mjs';
import { Cards, camera, clamp, keepUp, lens, mix, picture, stage } from './stage.mjs';
import { chance } from './film.mjs';
import { develop, layOut } from './nature.mjs';

export const N = 160;
const CW = 96, // a place on the table, in units of the floor, and a print on it
  CH = 72,
  W = 88,
  H = 66,
  COLS = 16,
  SET = 4, // the sets of pictures before it belong to the film that is open
  CALM = 1, // when the last print lies, all rests so long
  BATH = 1.3, // then each bleaches in so many seconds, at its own moment
  SPREAD = 1.1,
  STAY = 7.5, // and so long after the last one lay, new ones come
  now = () => performance.now() / 1000;

// where the prints lie: not one exactly in its row. A new one comes to lie exactly over the one before, so that this can be taken away
const X = Float64Array.from({ length: N }, (_, i) => ((i % COLS) + 0.5 - COLS / 2) * CW + 3.6 * (chance(i, 3) - 0.5)),
  Y = Float64Array.from({ length: N }, (_, i) => (Math.floor(i / COLS) + 0.5 - N / COLS / 2) * CH - 40 + 3.2 * (chance(i, 5) - 0.5)),
  SPIN = Float64Array.from({ length: N }, (_, i) => 0.044 * (chance(i, 7) - 0.5));
/** Which of the prints lies on place i in a round: other neighbours every time. */
export const which = (i, round) => (i + 53 * round) % N;
/** How strong a print is, `t` seconds after all lie: from `a`, how sure the AI is of the photo, to `b`, how sure it is after the small move. */
export function strength(a, b, i, t) {
  const u = develop(t - CALM - SPREAD * chance(i, 2), 0, 1, BATH);
  return { ink: mix(a, b, u.ink), rough: u.rough };
}
/** So long after all lie the last one has bleached. */
export const LASTS = CALM + SPREAD + BATH;

let room, slot, side, box, move;
let running = false,
  raf = 0,
  timer = 0,
  last = 0,
  round = -1,
  since = Infinity, // when the last print lay
  pile = Array.from({ length: N }, () => []); // on every place the prints that lie and fly there, the lowest first: { round, move: { start, T, at(t) } or nothing }

/** Where it stands in the window, how the camera sees it, and where it fades. */
function measure() {
  const w = document.documentElement.clientWidth,
    h = innerHeight,
    r = slot.getBoundingClientRect(),
    y = r.top + scrollY,
    phone = w < 700;
  stage().size(w, h);
  box = {
    free: [r.left, y, r.width, r.height],
    cam: camera({ zoom: phone ? (h / 844) * 1.16 : (h / 900) * 1.95, pitch: 52, yaw: -13, blur: phone ? 20 : 29, focus: [0, 0, 0] }),
    white: (phone
      ? [{ top: y, soft: 70 }, { bottom: h - y - r.height, soft: 90 }]
      : [{ left: r.left, soft: 0.5 * r.width }, { top: 1, soft: 0.24 * h }, { bottom: 1, soft: 0.3 * h }]
    ).map((o) => ({ ...o, clear: true })),
  };
}
/** Hands lay the next prints, from the visitor's side of the table, just outside the window. */
function lay(t) {
  const l = lens(box.cam, innerWidth, innerHeight, box.free),
    [x, , w] = box.free,
    hands = [0.8, 0.25].map((k) => l.touch(x + k * w, innerHeight + 30).slice(0, 2)),
    moves = layOut([...X.keys()].map((i) => [X[i], Y[i]]), { hands, seed: ++round + 1, start: t, every: 0.2, size: 14 });
  moves.forEach((move, i) => pile[i].push({ round, move }));
  since = Math.max(...moves.map((m) => m.T));
}
const CARDS = new Cards(4 * N);
/** Puts all prints where they are at time t: how many there are. */
function put(t) {
  let count = 0;
  move = !still.matches && t > since + CALM - 0.03 && t < since + LASTS;
  pile.forEach((p) => p.splice(0, Math.max(0, p.findLastIndex((q) => !q.move || t >= q.move.T)))); // all under it is covered
  for (let deep = 0; deep < 4; deep++)
    for (let i = 0; i < N; i++) {
      const q = pile[i][deep];
      if (!q) continue;
      if (q.move && t < q.move.start) {
        if (q.move.start - t < 0.4) move = true;
        continue;
      }
      const flies = q.move && t < q.move.T,
        o = flies ? q.move.at(t) : { x: X[i], y: Y[i], z: 0, spin: 0, axis: 0, turn: 0, bend: 0, curl: 0 },
        k = which(i, q.round),
        // the ones under new prints have bleached long ago
        s = strength(side.ink[0][k], side.ink[1][k], i, still.matches ? 0 : q.round < round ? 99 : t - since),
        next = pile[i][deep + 1]?.move;
      if (flies || s.rough > 0) move = true;
      CARDS.set(count++, { ...o, spin: o.spin + SPIN[i], w: W, h: H, ...s, own: 1.7 * i, front: picture(SET, side.look[k]), alpha: 1, shade: next ? clamp((next.T - t) / 0.12) : 1 }); // two shadows in one place would be darker
    }
  return count;
}
function draw() {
  raf = 0;
  timer = clearTimeout(timer) ?? 0;
  if (!running || !side || document.hidden || scrollY > 0.85 * innerHeight) return;
  const t = now();
  keepUp(last ? t - last : 0);
  if (round < 0 && still.matches) {
    round = 0;
    pile = pile.map(() => [{ round: 0 }]);
  } else if (!still.matches && (round < 0 || t > since + STAY)) lay(t);
  const show = () => stage().show({ cam: box.cam, cards: { n: put(t), data: CARDS.data }, floor: 1, white: box.white }, box.free);
  show();
  last = move ? t : 0;
  if (move) raf = requestAnimationFrame(draw);
  else {
    // nothing moves now: the picture gets as fine as it can be, and the table waits for what comes next
    if (keepUp(null)) show();
    if (still.matches) return;
    const wake = [...pile.flat().map((q) => (q.move?.start ?? 0) - 0.05), since + CALM, since + STAY].filter((v) => v > t);
    timer = setTimeout(again, Math.max(20, 1000 * (Math.min(...wake) - t) + 5));
  }
}
const again = () => running && (raf ||= requestAnimationFrame(draw));

/** Another page has the canvas now. */
export function rest() {
  cancelAnimationFrame(raf);
  clearTimeout(timer);
  raf = last = 0;
  running = false;
}
/** The canvas is the table's again. */
export function go() {
  if (running || !stage().gl) return;
  running = true;
  stage().guest = null;
  room.className = 'stage';
  room.style.translate = '';
  measure();
  again();
}
/** quiet: a film opens at once, the table waits. */
export function start(quiet) {
  room = $('#room');
  slot = $('#table');
  if (!stage().gl) return void (slot.innerHTML = '<img src="data/home/memory.webp" alt="">');
  room.append(stage().canvas);
  Promise.all([loadJSON('home/memory.json'), load('home/memory.webp').then((b) => createImageBitmap(new Blob([b], { type: 'image/webp' })))]).then(([{ look, ink }, all]) => {
    const w = Math.round(all.width / 16),
      h = Math.round((w * 3) / 4),
      n = 16 * Math.round(all.height / h);
    const set = stage().pictures(SET, { width: w, height: h, count: n });
    for (let i = 0; i < n; i++) set.set(i, (c) => c.drawImage(all, (i % 16) * w, Math.floor(i / 16) * h, w, h, 0, 0, w, h));
    set.ready();
    all.close();
    side = { look, ink };
    performance.mark('sheet');
    again();
  }, () => {});
  const fit = () => {
    if (!running) return;
    measure();
    again();
  };
  addEventListener('resize', fit);
  addEventListener('scroll', () => timer || again(), { passive: true });
  document.addEventListener('visibilitychange', () => {
    last = 0;
    again();
  });
  document.fonts?.ready.then(fit);
  if (!quiet) go();
}
