/* What this visitor knows by now: the works whose film they have seen to its end. On the home page such a question has its sentence under
 * it, where the hook was. Kept on this computer only; where a page may not keep anything (in a frame, for example), as long as it is open. */
import { still } from './frame.mjs';

const NAME = 'films seen';
/** kept: { get(), set(text) }, both may throw. */
export class Known {
  constructor(kept) {
    this.kept = kept;
    this.fresh = new Set(); // seen, and not yet shown on the home page
    let was;
    try {
      was = JSON.parse(kept.get());
    } catch {}
    this.all = new Set(Array.isArray(was) ? was : []);
  }
  learn(id) {
    if (this.all.has(id)) return;
    this.all.add(id);
    this.fresh.add(id);
    try {
      this.kept.set(JSON.stringify([...this.all]));
    } catch {}
  }
}
export const known = new Known({ get: () => localStorage.getItem(NAME), set: (text) => localStorage.setItem(NAME, text) });

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
/** Where the first letters of an element stand, and how large. */
const place = (e) => {
  const r = document.createRange();
  r.selectNodeContents(e);
  const { left, top, width } = r.getBoundingClientRect();
  return { x: left + width / 2, y: top, size: parseFloat(getComputedStyle(e).fontSize) };
};
/** The sentence at the top of a film that has been seen to its end: call it before the film goes. */
export const carried = (page) => (page.hasAttribute('data-end') && !page.hasAttribute('data-plain') && !still.matches ? { page, ...place(page.querySelector('.keep')) } : null);

/** Shows on the home page what is known. itemOf(id): its place in the list. from: what carried() gave, on the way back from a film: its
 * sentence comes along and lies down under its question; what else is new appears after it. */
export function show(itemOf, from) {
  for (const id of known.all) itemOf(id)?.classList.add('known');
  const news = [...known.fresh].map((id) => [id, itemOf(id)?.querySelector('.keep')]).filter(([, e]) => e);
  known.fresh.clear();
  if (still.matches) return;
  // the one whose film was just left, last seen, comes first
  news.reverse().forEach(([id, e], k) => bring(e, from?.page.id === id + '-page' ? from : null, k));
}
async function bring(e, from, k) {
  const appear = (ms, from = 'translateY(9px)') => {
    e.style.opacity = '';
    e.animate([{ opacity: 0, transform: from }, { opacity: 1, transform: 'none' }], { duration: ms, easing: 'cubic-bezier(.2,0,.1,1)' });
  };
  e.style.opacity = 0;
  let c;
  if (from) {
    // the same words over everything, first where they stood in the film
    c = document.body.appendChild(e.cloneNode(true));
    c.className = 'keep flying';
    c.style.opacity = 1;
    c.style.width = e.offsetWidth + 'px';
    const o = place(c),
      grow = from.size / o.size;
    c.style.transform = `translate(${from.x - o.x * grow}px,${from.y - o.y * grow}px) scale(${grow})`;
  }
  await wait(260); // now the page has its place again
  const r = e.getBoundingClientRect(),
    seen = r.height && r.top > 0 && r.bottom < innerHeight;
  if (c && seen) {
    const start = c.style.transform;
    // the question comes when the sentence is past it
    e.closest('.room').querySelector('.ask').animate({ opacity: [0, 0, 1] }, 1100);
    await c.animate([{ transform: start }, { transform: `translate(${r.left}px,${r.top}px)` }], { duration: 1000, easing: 'cubic-bezier(.55,0,.1,1)', fill: 'forwards' }).finished;
    // it lies down in the letters of the page
    appear(350, 'none');
    return void (c.animate({ opacity: 0 }, 250).onfinish = () => c.remove());
  }
  c?.animate({ opacity: [1, 0] }, { duration: 300, fill: 'forwards' }).finished.then(() => c.remove());
  await wait(1100 + 160 * k);
  appear(1100);
}
