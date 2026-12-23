// The home page and the address. The module of a work and its data are fetched when it is first wanted.
import { $, hash, moved, set, still, setHash, cameFromHome, toProject, toHome, arrived } from './frame.mjs';
import { place } from './address.mjs';
import * as sheet from './home.mjs';
import { title } from './film.mjs';
import * as knowing from './known.mjs';

const films = [...document.querySelectorAll('.film-page')].map((e) => e.id.slice(0, -5)); // every work has one
/** The two places of the sheet: its element, and the questions beside it. */
const lists = [
  ['#sheet1', '#work>li'],
  ['#sheet2', '#papers>li'],
].map(([panel, li]) => ({ panel: $(panel), items: [...document.querySelectorAll(li)] }));
const idOf = (li) => li.dataset.project ?? li.id;
const itemOf = (id) => lists.flatMap((l) => l.items).find((li) => idOf(li) === id);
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

/** The sheet shows this work: its question is marked, and the words beside the sheet are about it. */
function mark(id, k) {
  const { panel, items } = lists[k],
    slot = panel.querySelector('.slot');
  for (const li of items) {
    const on = idOf(li) === id;
    if (on && !li.classList.contains('on')) {
      const [cap, line] = li.querySelector('.about').children;
      set(panel.querySelector('.sent'), cap.innerHTML);
      set(panel.querySelector('.p'), line.innerHTML);
      if (!still.matches) for (const e of [panel.querySelector('.sent'), panel.querySelector('.p')]) e.animate([{ opacity: 0 }, { opacity: 1 }], 500);
      // without the room the sheet is one picture: the first 160 of its cards
      if (document.documentElement.classList.contains('flat')) slot.innerHTML = `<img src="data/home/${id}.webp" alt="">`;
    }
    li.classList.toggle('on', on);
  }
}

/* A page can stand there with its words before its film is ready. */
let bare = null;
function showBare(id) {
  if (bare === id) return;
  leaveBare();
  bare = id;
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
let chosen = null;
const choose = (a, id) => {
  const words = a.lastChild,
    r = document.createRange();
  r.selectNode(words);
  const { left, top } = r.getBoundingClientRect();
  chosen = { left, top, size: parseFloat(getComputedStyle(a).fontSize) };
  setHash(`#${id}/1`);
  route();
  chosen = null;
};

/** A film that was chosen and is still on its way: { id, from }. */
let going = null;
/** It is not wanted any more: the home page is there again, as if it had never been chosen. */
function stay() {
  const { id } = going;
  going = null;
  title.show(0);
  toHome(pageOf(id));
  pageOf(id).classList.remove('off');
  sheet.back(id);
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
      sheet.back(was);
    }
    knowing.show(itemOf, words);
    delete document.documentElement.dataset.open;
    if (to.section && !to.native) $('#' + (to.section === 'top' ? 'home' : to.section)).scrollIntoView();
    return;
  }
  if (other) cameFromHome(animate && !here); // the name at the top leads to the home page, not to the film before
  let m = started[id];
  if (m?.isOpen()) return m.enter(to.step);
  // The sheet itself answers at once; the film takes over as soon as it is there.
  const again = going, // the same address once more
    from = again?.from ?? before ?? (animate && !still.matches && !$('#home').hidden ? sheet.begin(id) : null);
  if (from && !again) {
    going = { id, from };
    if (!to.step) title.fly(pageOf(id).querySelector('h1').textContent, chosen);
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
      sheet.rest();
      $('#room').classList.add('away');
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

lists.forEach(({ panel, items }, k) => {
  for (const li of items) {
    const id = idOf(li),
      ask = li.querySelector('.ask'),
      point = () => {
        sheet.point(id);
        quietly(wanted(id));
      };
    ask.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && point());
    ask.addEventListener('pointerleave', (e) => e.pointerType === 'mouse' && sheet.let_());
    ask.addEventListener('focus', () => ask.matches(':focus-visible') && point());
    ask.addEventListener('blur', sheet.let_);
    ask.onclick = (e) => {
      e.preventDefault();
      choose(ask, id);
    };
  }
  panel.addEventListener('pointerenter', (e) => e.pointerType === 'mouse' && quietly(wanted(idOf(items.find((li) => li.classList.contains('on'))))));
  panel.querySelector('.slot').onclick = () => items.find((li) => li.classList.contains('on')).querySelector('.ask').click();
});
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

/* ---------- background: the tiles turn over once when they are first seen ---------- */
const life = document.querySelector('.life');
new IntersectionObserver(
  ([e], o) => {
    if (!e.isIntersecting) return;
    o.disconnect();
    life.classList.add('seen');
  },
  { threshold: 0.35 },
).observe(life);

const again = () => {
  moved();
  route();
};
addEventListener('popstate', again);
addEventListener('hashchange', again);
{
  const direct = !!place(hash(), films, films).project;
  sheet.start(
    lists.map(({ panel, items }) => ({ slot: panel.querySelector('.slot'), ids: items.map(idOf) })),
    mark,
    direct,
  );
  route(false);
}
