// The home page and the address. A project's module and its data are fetched when it is first wanted.
import { $, hash, moved, set, still, setHash, cameFromHome, toProject, arrived } from './frame.mjs';
import { place } from './address.mjs';

const items = [...document.querySelectorAll('#work [data-project]')];
const open = items.map((li) => li.dataset.project);
const started = {}; // the modules that are ready, by project
const coming = {};
const pageOf = (id) => $(`#${id}-page`);
const wait = (ms) => new Promise((done) => setTimeout(done, ms));

/** The module of a project with what its picture on the home page needs. */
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
/** The same with everything its own page needs. */
const complete = (id) => wanted(id);
const quietly = (promise) => promise.catch((e) => console.warn('Not loaded:', e.message));

const SORRY = 'The picture could not be loaded. Please reload the page.';
let choice = open[0];
/** Shows the picture of a project on the home page. */
function choose(id) {
  if (id !== choice) {
    choice = id;
    const chosen = items.find((li) => li.dataset.project === id),
      ask = chosen.querySelector('.ask'),
      y = ask.getBoundingClientRect().top;
    for (const li of items) {
      li.classList.toggle('on', li === chosen);
      li.querySelector('.ask').setAttribute('aria-expanded', String(li === chosen));
    }
    if (innerWidth < 700 && !$('#home').hidden) scrollBy(0, ask.getBoundingClientRect().top - y);
    for (const [other, m] of Object.entries(started)) if (other !== id) m.home(false);
  }
  const slot = items.find((li) => li.dataset.project === id).querySelector('.slot');
  wanted(id).then(
    (m) => {
      slot.textContent = '';
      if (choice === id) m.home(true);
    },
    (e) => {
      console.warn('Not loaded:', e.message);
      slot.textContent = SORRY;
    },
  );
}

/* A project's page can stand there with its words before its picture is ready. */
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

let turn = 0;
async function route(animate = true) {
  const mine = ++turn,
    to = place(hash(), open);
  for (const [id, m] of Object.entries(started)) if (id !== to.project && m.isOpen()) m.leave();
  if (!to.project) {
    if (bare) {
      leaveBare();
      $('#home').hidden = false;
      scrollTo(0, 0);
      choose(choice);
    }
    delete document.documentElement.dataset.open;
    if (paper(hash().slice(1))) return;
    if (to.section && !to.native) $('#' + (to.section === 'top' ? 'home' : to.section)).scrollIntoView();
    return;
  }
  cameFromHome(animate);
  choose(to.project);
  const all = complete(to.project);
  // From the home page the picture itself travels, if the rest of the data is there in a moment.
  let m = started[to.project]?.isOpen() ? started[to.project] : await Promise.race([all.catch(() => null), wait(animate ? 1000 : 0)]);
  if (mine !== turn) return;
  if (!m) {
    showBare(to.project);
    animate = false;
    try {
      m = await all;
    } catch (e) {
      console.warn('Not loaded:', e.message);
      if (mine === turn) set(pageOf(to.project).querySelector('.text'), SORRY);
      return;
    }
    if (mine !== turn) return;
  }
  bare = null;
  pageOf(to.project).classList.remove('bare');
  m.enter(to.step, animate && !still.matches);
  delete document.documentElement.dataset.open;
}

for (const li of items) {
  const id = li.dataset.project,
    ask = li.querySelector('.ask'),
    show = (e) => {
      e.preventDefault();
      setHash(`#${id}/1`);
      route();
    },
    soon = () => quietly(complete(id));
  li.querySelector('.slot').onclick = show;
  li.querySelector('.slot').addEventListener('pointerenter', soon);
  ask.addEventListener('pointerenter', (e) => {
    if (e.pointerType !== 'mouse') return;
    choose(id);
    soon();
  });
  ask.addEventListener('focus', () => {
    if (!ask.matches(':focus-visible')) return;
    choose(id);
    soon();
  });
  ask.onclick = (e) => {
    if (choice === id) return show(e);
    e.preventDefault();
    choose(id);
  };
  $(`#${id}-page`)
    .querySelector('header a')
    .addEventListener('click', (e) => {
      if (bare !== id) return; // otherwise the project's own module answers
      e.preventDefault();
      setHash(location.pathname + location.search);
      route();
    });
}

let papers = null;
const paperPictures = () => (papers ??= import('./published.mjs').then(async (m) => (await m.start(), m)));
/** The address of a paper chooses it. */
function paper(id) {
  const all = [...document.querySelectorAll('#papers>li')],
    n = all.findIndex((l) => l.id === id);
  if (n < 0) return false;
  const there = () => (innerWidth < 700 ? all[n] : $('#published')).scrollIntoView();
  there();
  quietly(paperPictures().then((m) => (m.choose(n), there())));
  return true;
}
const published = new IntersectionObserver(
  ([e]) => {
    if (!e.isIntersecting) return;
    published.disconnect();
    quietly(paperPictures());
  },
  { rootMargin: '500px' },
);
// the first screen comes alone; the papers follow as soon as the page is scrolled
addEventListener('scroll', () => published.observe($('#published')), { once: true, passive: true });

const again = () => {
  moved();
  route();
};
addEventListener('popstate', again);
addEventListener('hashchange', again);
if (place(hash(), open).project) route(false);
else {
  choose(choice);
  route(false);
}
