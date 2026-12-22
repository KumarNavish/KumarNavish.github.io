// What all projects share: the address, small helpers, data, and going in and out of the home page.

// Some viewers show the page in a frame that may not touch its address; the place in the page is then kept here.
let kept = null;
export const hash = () => kept ?? location.hash;
export const setHash = (address, same) => {
  try {
    same ? history.replaceState(null, '', address) : history.pushState(null, '', address);
  } catch {
    kept = address;
  }
};
/** The browser itself has moved: its address counts again. */
export const moved = () => (kept = null);

export const $ = (selector) => document.querySelector(selector);
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const mix = (a, b, t) => a + (b - a) * t;
export const still = matchMedia('(prefers-reduced-motion:reduce)');
export const set = (e, html) => {
  if (e._h !== html) {
    e._h = html;
    e.innerHTML = html;
  }
};
export const esc = (s) => s.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);

/** A file from data/, unpacked if it is packed with gzip. */
export async function load(path) {
  const answer = await fetch(new URL('../data/' + path, import.meta.url));
  if (!answer.ok) throw Error(`${path}: ${answer.status}`);
  const buffer = await answer.arrayBuffer(),
    head = new Uint8Array(buffer, 0, 2);
  if (head[0] !== 0x1f || head[1] !== 0x8b) return buffer;
  return new Response(new Blob([buffer]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
export const loadJSON = async (path) => JSON.parse(new TextDecoder().decode(await load(path)));

let homeY = 0,
  fromHome = false;
const title = document.title;
export const cameFromHome = (yes) => (fromHome = yes);
/** The home page fades while a project's page comes; `busy` says whether that project is still open afterwards. */
export function toProject(page, animate, busy) {
  const home = $('#home');
  if (!home.hidden) homeY = scrollY;
  document.title = page.querySelector('h1').textContent;
  page.hidden = false;
  if (animate) {
    page.classList.add('off');
    home.style.cssText = `position:fixed;left:0;right:0;top:${-homeY}px`;
    home.classList.add('off');
    setTimeout(() => {
      if (busy()) home.hidden = true;
    }, 380);
  } else home.hidden = true;
  scrollTo(0, 0);
}
export function arrived(page, animate) {
  page.offsetWidth;
  page.classList.remove('off');
  if (animate) page.querySelector('h1').focus({ preventScroll: true });
}
export function toHome(page) {
  const home = $('#home');
  document.title = title;
  page.hidden = true;
  home.hidden = false;
  home.style.cssText = '';
  home.offsetWidth;
  home.classList.remove('off');
  scrollTo(0, homeY);
}
export const goBack = (route) => (e) => {
  e.preventDefault();
  if (kept !== null) {
    kept = '';
    route();
  } else if (history.length > 1 && fromHome) history.back();
  else {
    setHash(location.pathname + location.search);
    route();
  }
};
/** Marks the step in the row of steps. */
export const markStep = (nav, n) =>
  nav.querySelectorAll('button').forEach((b, i) => (i === n ? b.setAttribute('aria-current', 'step') : b.removeAttribute('aria-current')));
