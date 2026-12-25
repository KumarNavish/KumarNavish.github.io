/* The moving pictures of the home page, and the way from one of them into its film and back. Each is cut from its film (scripts/loops.mjs). Only the one
 * nearest to the middle of the window plays, and the one under the pointer; the others rest as a still. */
import { $, still } from './frame.mjs';
import * as table from './home.mjs';

const IN = 1000, // so long a picture grows to the whole window
  OUT = 900,
  EASE = 'cubic-bezier(.5,0,.15,1)';
const pics = [...document.querySelectorAll('.pic')],
  calm = () => still.matches || navigator.connection?.saveData;

/* ---------- playing ---------- */
let hovered = null,
  asked = 0,
  want = () => {}; // fetches a work
/** The picture whose middle is nearest to the middle of the window, if a good part of it is seen. boxes: [{ top, height }] */
export function nearest(boxes, high) {
  let best = -1,
    least = Infinity;
  boxes.forEach(({ top, height }, k) => {
    const seen = Math.min(top + height, high) - Math.max(top, 0),
      far = Math.abs(top + height / 2 - high / 2);
    if (seen > 0.6 * height && far < least) [best, least] = [k, far];
  });
  return best;
}
function choose() {
  asked = 0;
  const on = document.hidden || $('#home').hidden || $('#home').classList.contains('off') || calm() ? -1 : nearest(pics.map((p) => p.getBoundingClientRect()), innerHeight);
  pics.forEach((p, k) => play(p, (k === on || p === hovered) && !calm()));
}
/** Looks again which one plays. */
export const look = () => (asked ||= requestAnimationFrame(choose));
function play(p, on) {
  const v = p.querySelector('video');
  if (on === !!p.on) return;
  p.on = on;
  clearTimeout(p.ends);
  clearTimeout(p.wants);
  // who stays with a picture may open it: its work is fetched meanwhile
  if (on) p.wants = setTimeout(() => want(p.closest('.room').dataset.id), 700);
  if (on) return void v.play().then(() => p.on && p.classList.add('alive'), () => {});
  p.classList.remove('alive'); // the still comes back over it, then it stops
  p.ends = setTimeout(() => v.pause(), 500);
}

/* ---------- in and out ---------- */
const middle = (r) => [r.left + r.width / 2, r.top + r.height / 2];
/** How a thing at r lies when it fills the window. */
const filling = (r) => {
  const [x, y] = middle(r),
    s = Math.max(innerWidth / r.width, innerHeight / r.height);
  return `translate(${innerWidth / 2 - x}px,${innerHeight / 2 - y}px) scale(${s})`;
};
/** How the window lies when it fills r. */
const within = (r) => {
  const [x, y] = middle(r),
    s = Math.min(r.width / innerWidth, r.height / innerHeight);
  return `translate(${x - innerWidth / 2}px,${y - innerHeight / 2}px) scale(${s})`;
};
const seen = (r) => r.width && r.top + r.height / 2 > 0 && r.top + r.height / 2 < innerHeight;

/** Where a picture stands in the window. Of a thing on the photograph: the box round its corners. */
const box = (el) => {
  const r = el.getBoundingClientRect(),
    n = el.classList.contains('hold') && getComputedStyle(el).clipPath.match(/[\d.]+(?=%)/g)?.map((v) => v / 100);
  if (!n) return r;
  const [x, X, y, Y] = [0, 1].flatMap((k) => [Math.min, Math.max].map((f) => f(...n.filter((_, i) => i % 2 === k))));
  return new DOMRect(r.left + x * r.width, r.top + y * r.height, (X - x) * r.width, (Y - y) * r.height);
};

let from = null; // { id, el }: what was pressed
/** A question was chosen: its picture grows to the whole window, the film comes in its place. Answers at once; the film may still be on its way. */
export function begin(id, piece) {
  const el = piece ?? $(`.room[data-id="${id}"] .pic`);
  from = { id, el };
  const r = box(el),
    v = el.querySelector('video');
  if (still.matches || !seen(r)) return null;
  // the moment of the loop that is seen just now, or its still
  const live = !piece && el.classList.contains('alive') && v.readyState > 1,
    copy = live ? document.createElement('canvas') : (el.querySelector('img') ?? el).cloneNode();
  if (live) {
    [copy.width, copy.height] = [v.videoWidth, v.videoHeight];
    copy.getContext('2d').drawImage(v, 0, 0);
  }
  copy.className = 'grows';
  copy.style.cssText = `left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px`;
  if (piece) {
    const all = $('#table img'),
      o = all.getBoundingClientRect();
    copy.replaceChildren();
    copy.style.background = `url(${all.currentSrc}) ${o.left - r.left}px ${o.top - r.top}px / ${o.width}px ${o.height}px`;
    copy.style.webkitMask = copy.style.mask = 'radial-gradient(62% 62%, #000 80%, transparent)';
  }
  document.body.append(copy);
  copy.animate([{ transform: 'none' }, { transform: filling(r) }], { duration: IN, easing: EASE, fill: 'forwards' });
  // while the film is not there it stays as a pale ground for the question
  copy.animate({ opacity: [1, 1, 0.16] }, { duration: IN, fill: 'forwards' });
  table.rest();
  $('#room').classList.add('away');
  const at = performance.now();
  return {
    /** The film is there: what its player needs to come from here. */
    from({ door, at: picture, free }) {
      const wait = Math.max(0, 0.38 * IN - (performance.now() - at)),
        { cam } = picture(0, { idle: 0, calm: false, come: 0, trying: null });
      copy.animate({ opacity: 0 }, { duration: 420, delay: wait, fill: 'forwards' }).finished.then(() => copy.remove());
      $('#room').animate({ opacity: [0, 1] }, { duration: 520, delay: wait, fill: 'backwards' });
      return { cam: { ...cam, x: door.x, y: door.y, z: door.z ?? cam.z ?? 0, zoom: 0.62 * cam.zoom }, free, floor: 1 };
    },
    /** It does not come. */
    stop: () => copy.remove(),
  };
}
/** The film of this work is left: its last picture goes back into the room it came from. shown: the canvas shows it. */
export function back(id, shown) {
  const own = from?.id === id ? from.el : $(`.room[data-id="${id}"] .pic`),
    room = $('#room');
  from = null;
  // from a film that was not opened here: to its own room. The browser puts the page back to where it was a moment later
  if (!seen(box(own))) {
    const there = () => seen(box(own)) || own.scrollIntoView({ block: 'center', behavior: 'instant' });
    there();
    addEventListener('scroll', there);
    setTimeout(() => removeEventListener('scroll', there), 200);
  }
  const over = () => {
    document.documentElement.classList.remove('returning');
    table.go();
  };
  look();
  if (!shown || still.matches) return over();
  room.className = 'stage film leaves';
  const go = room.animate([{ transform: 'none', opacity: 1 }, { opacity: 0.9, offset: 0.3 }, { transform: within(box(own)), opacity: 0 }], { duration: OUT, easing: EASE });
  // somebody opened another film meanwhile: then the canvas is that film's
  go.finished.then(() => room.classList.contains('leaves') && over());
}

export function start(fetches = want) {
  want = fetches;
  // a picture is fetched when it is still one and a half windows away: who scrolls there finds it
  const soon = new IntersectionObserver(
    (list) => {
      for (const { isIntersecting, target } of list) if (isIntersecting) ((target.querySelector('img').loading = 'eager'), soon.unobserve(target));
    },
    { rootMargin: '150% 0px' },
  );
  for (const p of pics) {
    soon.observe(p);
    const li = p.closest('.room');
    li.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && ((hovered = p), look()));
    li.addEventListener('pointerleave', () => hovered === p && ((hovered = null), look()));
  }
  addEventListener('scroll', look, { passive: true });
  addEventListener('resize', look);
  document.addEventListener('visibilitychange', look);
  still.addEventListener?.('change', look);
  look();
}
