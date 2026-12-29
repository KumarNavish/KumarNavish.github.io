// The equation in words and numbers, and the hands that change it. Touch one of its parts and the papers it stands for rise from the table.
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
export function read(box, L, P) {
  const c = +box.dataset.c, eq = el('div', 'eq'), signs = P.signs[c] && el('p', 'signs', P.signs[c]), hands = P.hands[c] ?? [], tool = []; let shape = '', parts = [];
  box.append(eq); if (signs) box.append(signs); if (hands.length) box.append(...hands.map((h) => {
    if (h.options) { const g = el('div', 'pick'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', h.label); g.append(el('span', '', h.label), ...h.options.map((o, i) => { const b = el('button', '', o); b.type = 'button'; b.addEventListener('click', () => L.hand({ [h.k]: i })); return b; })); tool.push((v) => { const n = Math.round(v[h.k] ?? 0); [...g.querySelectorAll('button')].forEach((b, i) => { b.classList.toggle('on', i === n); b.ariaPressed = i === n; }); }); return g; }
    const l = el('label', 'hand'), r = el('input'), o = el('output'); r.type = 'range'; r.min = h.min; r.max = h.max; r.step = h.step ?? 1; r.addEventListener('input', () => L.hand({ [h.k]: +r.value })); l.append(el('span', '', h.label), r, o); let seen;
    tool.push((v) => { const x = v[h.k] ?? h.min; if (x === seen) return; seen = x; if (+r.value !== x) r.value = x; r.style.setProperty('--at', (x - h.min) / (h.max - h.min)); const t = h.show ? h.show(x) : Math.round(x) + (h.unit ?? ''); o.textContent = t; r.ariaValueText = t; }); return l; }));
  return () => {
    if (L.c !== c) return; const now = P.eq(c, L.h), like = now.map((t) => (typeof t === 'string' ? `|${t}` : t.g ?? '.')).join(' ');
    if (like !== shape) { shape = like; parts = now.map((t) => { if (typeof t === 'string') return el('span', 'op', t); const e = el('span', 'part'); e.append(el('b'), el('i')); if (t.g) { e.tabIndex = 0; for (const [k, on] of [['pointerenter', 1], ['focus', 1], ['pointerleave', 0], ['blur', 0]]) e.addEventListener(k, () => L.raise(on ? t.g : '')); } return e; }); eq.replaceChildren(...parts); }
    now.forEach((t, i) => { if (typeof t === 'string') return; const e = parts[i], cls = `part ${t.k ?? ''}`, v = String(t.v); if (e.className !== cls) e.className = cls; if (e.firstChild.textContent !== v) e.firstChild.textContent = v; if (e.lastChild.textContent !== t.s) e.lastChild.textContent = t.s; }); for (const f of tool) f(L.h);
  };
}
// the parts of a sheet that can be moved directly
export function grips(root) {
  let key = '', list = [], set = null;
  return (L, P, on, show) => {
    const now = show ? P.grips(L.c, L.h, (v) => L.hand(v)) : [], k = now.map((g) => g.name).join('|'); set = now; root.style.visibility = now.length ? 'visible' : 'hidden';
    if (k !== key) { key = k; list = now.map((g, i) => { const b = el('button'); b.type = 'button'; b.ariaLabel = g.name; if (g.move) { b.className = 'move'; const go = (e) => { const r = b.getBoundingClientRect(), G = set[i]; G?.move((e.clientX - r.left) / r.width, 1 - (e.clientY - r.top) / r.height); }; b.addEventListener('pointerdown', (e) => { b.setPointerCapture(e.pointerId); go(e); }); b.addEventListener('pointermove', (e) => { if (e.buttons) go(e); }); } else b.addEventListener('click', () => set[i]?.tap()); return b; }); root.replaceChildren(...list); }
    now.forEach((g, i) => { const [x, y, w, h] = on([g.x, g.y, g.w, g.h]), s = list[i].style; s.transform = `translate(${x}px,${y}px)`; s.width = `${w}px`; s.height = `${h}px`; });
  };
}
