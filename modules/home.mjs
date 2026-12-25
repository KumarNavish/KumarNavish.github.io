/* The photograph at the top of the home page: a table, and on it the four current works. While nobody does anything, one small thing on it moves every few seconds:
 * a word becomes likelier, a pin is set again. That is a short film that lies exactly over its place and begins and ends as the photograph is. It is fetched
 * after the page is there, and only for a wide window. Under the pointer a thing moves at once. */
import { $, still } from './frame.mjs';

const EVERY = 6500, // milliseconds from one film to the next
  FIRST = 3800;
let things = [],
  running = false,
  timer = 0,
  last = -1,
  plays = null;
const wide = globalThis.matchMedia?.('(min-width: 900px) and (min-aspect-ratio: 4/5)') ?? { matches: false },
  /** May something move by itself here? */
  may = () => running && wide.matches && !still.matches && !navigator.connection?.saveData && !document.hidden && scrollY < 0.5 * innerHeight;

function play(thing) {
  const v = thing.querySelector('video');
  if (plays || !may()) return;
  plays = v;
  v.currentTime = 0;
  const over = () => {
    v.classList.remove('on');
    plays = null;
  };
  v.onended = () => setTimeout(over, 60);
  v.play().then(() => v.classList.add('on'), over);
}
function next(wait = EVERY) {
  clearTimeout(timer);
  if (!running) return;
  timer = setTimeout(() => {
    if (!things.some((t) => t.matches(':hover'))) play(things[(last = (last + 1) % things.length)]);
    next();
  }, wait);
}
/** Another page has the window now. */
export function rest() {
  running = false;
  clearTimeout(timer);
}
/** The home page is there again. */
export function go() {
  $('#room').className = 'stage away';
  $('#room').style.translate = '';
  if (running) return;
  running = true;
  next(FIRST);
}
/** quiet: another page opens at once, the table waits. */
export function start(quiet) {
  things = [...document.querySelectorAll('.thing')];
  for (const t of things) t.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && play(t));
  if (!quiet) go();
}
