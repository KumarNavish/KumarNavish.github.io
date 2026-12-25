// The home page and the address. The module of a work and its data are fetched when it is first wanted.
import { $, hash, moved, set, still, setHash, cameFromHome, toProject, toHome, arrived } from './frame.mjs';
import { place } from './address.mjs';
import * as table from './home.mjs';
import * as rooms from './rooms.mjs';
import { title } from './film.mjs';
import * as knowing from './known.mjs';

const films = [...document.querySelectorAll('.film-page')].map((e) => e.id.slice(0, -5)); // every work has one
const roomOf = (id) => $(`.room[data-id="${id}"]`);
const pageOf = (id) => $(`#${id}-page`);

const started = {}; // the modules that are ready
const coming = {};
const wanted = (id) =>
  (coming[id] ??= import(`./${id}.mjs`)
    .then(async (m) => {
      await m.start(() => route());
      return (started[id] = m);
    })
    .catch((e) => {
      delete coming[id];
      throw e;
    }));
const quietly = (promise) => promise.catch((e) => console.warn('Not loaded:', e.message));
const SORRY = 'The film could not be loaded. Please reload the page.';

/* A page can stand there with its words before its film is ready. */
let bare = null;
function showBare(id) {
  if (bare === id) return;
  leaveBare();
  bare = id;
  table.rest();
  $('#room').classList.add('away');
  pageOf(id).classList.add('bare');
  toProject(pageOf(id), false, () => true);
  arrived(pageOf(id), false);
}
function leaveBare() {
  if (bare) {
    pageOf(bare).classList.remove('bare');
    pageOf(bare).hidden = true;
  }
  bare = null;
  delete document.documentElement.dataset.open;
}

/** The question flies from where it was chosen to its place in the film. */
let chosen = null,
  picked = null; // the thing on the photograph that was pressed
const choose = (a, id) => {
  picked = a.closest('.thing')?.querySelector('.hold');
  const r = document.createRange();
  r.selectNode(a.lastChild);
  const { left, top } = r.getBoundingClientRect();
  chosen = { left, top, size: parseFloat(getComputedStyle(a).fontSize) };
  setHash(`#${id}`);
  route();
  chosen = picked = null;
};

/** A film that was chosen and is still on its way: { id, from }. */
let going = null;
/** It is not wanted any more: the home page is there again, as if it had never been chosen. */
function stay() {
  const { id, from } = going;
  going = null;
  from.stop?.();
  title.show(0);
  toHome(pageOf(id));
  pageOf(id).classList.remove('off');
  rooms.back(id);
}

let turn = 0,
  now; // the work whose address was last followed
async function route(animate = true) {
  const mine = ++turn,
    to = place(hash(), films, films),
    id = to.project;
  const here = Object.keys(started).find((k) => k !== id && started[k].isOpen()),
    words = here && !id && knowing.carried(pageOf(here)),
    before = here && (id ? started[here].pass() : started[here].leave());
  if (going && going.id !== id) stay();
  const other = id !== now; // the browser tells of one step twice
  now = id;
  if (!id) {
    if (bare) {
      const was = bare;
      leaveBare();
      $('#home').hidden = false;
      $('#home').classList.remove('off');
      $('#home').style.cssText = '';
      scrollTo(0, 0);
      rooms.back(was);
    }
    knowing.show(roomOf, words);
    delete document.documentElement.dataset.open;
    if (to.section && !to.native) $('#' + (to.section === 'top' ? 'home' : to.section)).scrollIntoView();
    return;
  }
  if (other) cameFromHome(animate && !here); // the name at the top leads to the home page, not to the film before
  let m = started[id];
  if (m?.isOpen()) return m.enter(to.step);
  // The picture itself answers at once; the film takes over as soon as it is there.
  const again = going, // the same address once more
    from = again?.from ?? before ?? (animate && !still.matches && !$('#home').hidden ? rooms.begin(id, picked) : null);
  if (from && !again) {
    going = { id, from };
    if (to.step < 0) title.fly(pageOf(id).querySelector('h1').textContent, chosen);
    from.titled = true;
    toProject(pageOf(id), !before, () => going?.id === id || started[id]?.isOpen());
  } else if (!from && !m) showBare(id);
  try {
    m ??= await wanted(id);
  } catch (e) {
    console.warn('Not loaded:', e.message);
    if (mine !== turn) return;
    title.show(0);
    set(pageOf(id).querySelector('.text'), SORRY);
    if (going) {
      going.from.stop?.();
      arrived(pageOf(id), true);
    }
    return;
  }
  if (mine !== turn) return;
  going = null;
  if (bare) leaveBare();
  m.enter(to.step, from);
  delete document.documentElement.dataset.open;
}

// every way from the home page into a film: the rooms
for (const a of document.querySelectorAll('.ask, .thing')) {
  const id = a.hash.slice(1).split('/')[0],
    room = a.closest('.room');
  (room ?? a).addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && quietly(wanted(id)));
  a.addEventListener('focus', () => quietly(wanted(id)));
  a.addEventListener('click', (e) => {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.button) return;
    e.preventDefault();
    choose(a, id);
  });
}
for (const id of films) {
  const next = pageOf(id).querySelector('.next');
  next.onclick = (e) => {
    e.preventDefault();
    choose(next, next.hash.slice(1).split('/')[0]);
  };
  // the next film is fetched once this one is over
  new MutationObserver(() => pageOf(id).hasAttribute('data-end') && !pageOf(id).hidden && quietly(wanted(next.hash.slice(1).split('/')[0]))).observe(pageOf(id), { attributeFilter: ['data-end'] });
  pageOf(id)
    .querySelector('header a')
    .addEventListener('click', (e) => {
      if (bare !== id && pageOf(id).querySelector('h1') && started[id]) return; // otherwise the module of the work answers
      e.preventDefault();
      if (!bare) bare = id;
      setHash(location.pathname + location.search);
      route();
    });
}

const again = () => {
  moved();
  route();
};
addEventListener('popstate', again);
addEventListener('hashchange', again);
{
  table.start(!!place(hash(), films, films).project);
  rooms.start((id) => quietly(wanted(id)));
  route(false);
}
