// What the pages of the projects share: one sheet of equal tiles that is there on the home page and in every step, and moves with them.
import { $, clamp, mix, still, hash, setHash, toProject, arrived, toHome, goBack, markStep } from './frame.mjs';
export const ease = (u) => (u < 0.5 ? 4 * u ** 3 : 1 - (2 - 2 * u) ** 3 / 2);
export const smooth = (u) => ((u = clamp(u, 0, 1)), u * u * (3 - 2 * u));
/** The place of n equal tiles in a rect that makes them largest and fills the rows; full: no row may have a gap. */
export function fit(n, [x, y, w, h], full = false) {
  let L = null,
    top = 0;
  for (let C = 1; C <= n; C++) {
    if (full && n % C) continue;
    const R = Math.ceil(n / C),
      p = Math.min((w + 3) / C, (h + 3) / R);
    // a last row with gaps counts against a layout
    const good = p * (1 - (0.5 * (C * R - n)) / C);
    if (good > top) [top, L] = [good, { C, R, p }];
  }
  const g = Math.max(1.5, Math.min(3, L.p * 0.08));
  L.p = Math.min((w + g) / L.C, (h + g) / L.R);
  return { ...L, q: L.p, x, y, s: L.p - g, w: L.C * L.p - g, h: L.R * L.p - g };
}
/** The same for the home page: no row has a gap, and the tiles grow taller until the sheet fills the rect. */
function filled(n, r, phone) {
  const L = fit(n, r, true),
    g = L.p - L.s,
    t = phone ? 1 : clamp(((r[3] + g) / L.R - g) / L.s, 1, 1.6);
  L.q = L.s * t + g;
  return { ...L, t, h: L.R * L.q - g };
}
/** One hairline corner keeps the place of a tile without ink. */
export function corner(c, x, y, s) {
  const l = Math.max(3, s * 0.15);
  c.moveTo(x + 0.5, y + 0.5 + l);
  c.lineTo(x + 0.5, y + 0.5);
  c.lineTo(x + 0.5 + l, y + 0.5);
}

export class Page {
  /**
   * id: of the project; key: the letter of its elements; n: things on tiles; steps: how many.
   * layout(n, rect): the places of the tiles, if they shall not be square.
   * long: on a phone, the height of the sheet by its width, however far the page is then scrolled.
   * tiles, rank(i): only if things change their places: how many places there are, and the place of thing i, or -1 if it is not on the sheet.
   * size(w, h, dpr), draw(now), words(): the picture and what is written about it; step(n, first): what a step changes;
   * pick(i): a tile was chosen; at(on): the home page shows it or not.
   */
  constructor(o) {
    Object.assign(this, o);
    this.el = $(`#${this.id}-page`);
    this.tiles ??= this.n;
    this.now = new Float64Array(3 * this.n);
    this.a = new Float64Array(3 * this.n);
    this.b = new Float64Array(3 * this.n);
    this.open = this.home = this.phone = false;
    this.nr = 0;
    this.tall = 1; // height of a tile by its width
    this.hover = this.cursor = -1;
    this.tw = {};
    this.timers = [];
    this.raf = 0;
    this.tick = this.tick.bind(this);
    this.box = this.$('box');
    this.stage = $(this.stageId);
    this.slot = $(this.slotId);
    this.hands();
  }
  $(name) {
    return document.getElementById(`${this.key}-${name}`);
  }
  /* ---------- motion ---------- */
  wake() {
    this.raf ||= requestAnimationFrame(this.tick);
  }
  add(name, v) {
    this.tw[name] = { v, a: v, b: v, t: 0, ms: 1 };
  }
  v(name) {
    return this.tw[name].v;
  }
  to(name, b, ms = 0, wait = 0) {
    const w = this.tw[name];
    if (still.matches || !ms) Object.assign(w, { v: b, a: b, b });
    else if (w.b !== b || w.v !== b) Object.assign(w, { a: w.v, b, t: performance.now() + wait, ms });
    this.wake();
  }
  /** One thing alone and large, before the sheet of all of them. */
  alone(on, ms) {
    this.solo = on;
    this.hover = this.cursor = -1;
    this.el.toggleAttribute('data-solo', on);
    this.to('solo', on ? 1 : 0, ms);
    this.to('side', on ? 0 : 1, ms / 2, on ? 0 : ms / 2);
    this.measure(ms);
  }
  /** The part of a motion that belongs to tile i: they start one after the other, from the left. */
  part(name, i, spread = 0.45) {
    const v = this.tw[name].v;
    if (v <= 0 || v >= 1) return v;
    const L = this.L,
      at = L ? clamp((this.now[3 * i] - L.x) / L.w, 0, 1) * 0.75 + ((i * 0.618034) % 1) * 0.25 : 0;
    return smooth(v * (1 + spread) - spread * at);
  }
  later(ms, f) {
    this.timers.push(setTimeout(f, still.matches ? 0 : ms));
  }
  clear() {
    this.timers.forEach(clearTimeout);
    this.timers = [];
  }
  tick() {
    this.raf = 0;
    const now = performance.now();
    let live = false;
    for (const w of Object.values(this.tw))
      if (w.v !== w.b) {
        const u = clamp((now - w.t) / w.ms, 0, 1);
        w.v = u >= 1 ? w.b : mix(w.a, w.b, u);
        live = true;
      }
    if (this.moving) {
      const u = (now - this.moving.t) / this.moving.ms;
      for (let i = 0; i < this.n; i++) {
        const e = u >= 1.25 ? 1 : ease(clamp(u - 0.25 * ((i * 0.618034) % 1), 0, 1));
        for (let k = 3 * i; k < 3 * i + 3; k++) this.now[k] = mix(this.a[k], this.b[k], e);
      }
      this.tall = mix(this.moving.tall, this.L.t ?? 1, ease(clamp(u, 0, 1)));
      if (u >= 1.25) this.moving = null;
      live = true;
    }
    if (this.open || this.home) {
      if (this.draw(now)) live = true;
      this.words();
    }
    if (live) this.wake();
  }
  /* ---------- where things are ---------- */
  place(L, ms) {
    this.L = L;
    this.a.set(this.now);
    for (let i = 0; i < this.n; i++) {
      const k = this.rank ? this.rank(i) : i;
      if (k < 0) {
        for (let j = 3 * i; j < 3 * i + 3; j++) this.b[j] = this.now[j];
        continue;
      }
      this.b[3 * i] = L.x + (k % L.C) * L.p;
      this.b[3 * i + 1] = L.y + Math.floor(k / L.C) * L.q;
      this.b[3 * i + 2] = L.s;
    }
    if (still.matches || !ms) {
      this.moving = null;
      this.now.set(this.b);
      this.tall = L.t ?? 1;
    } else this.moving = { t: performance.now(), ms, tall: this.tall };
  }
  /** The rect of an element of the page, or null where the page does not show it. */
  rect(e) {
    const r = (typeof e === 'string' ? this.$(e) : e)?.getBoundingClientRect();
    return r?.width && r.height ? [r.left + scrollX, r.top + scrollY, r.width, r.height] : null;
  }
  measure(ms = 0) {
    this.phone = innerWidth < 700;
    const st = this.stage.style;
    if (this.open) {
      // the sheet takes what the words leave, so that the page is one screen wherever that is possible
      this.box.style.setProperty('--boxh', '0px');
      const used = this.el.querySelector('main').getBoundingClientRect().bottom - this.el.getBoundingClientRect().top;
      const left = Math.max(this.phone ? 280 : 300, Math.round(innerHeight - used - (this.phone ? 4 : 22)));
      this.box.style.setProperty('--boxh', (this.phone && this.long ? Math.round(this.box.clientWidth * this.long) : left) + 'px');
      this.fitted?.();
      const r = this.rect(this.box);
      if (!r) return; // a window without width
      st.left = st.top = '0px';
      this.size(
        document.documentElement.clientWidth,
        Math.ceil(Math.max(r[1] + r[3] + 14, this.moving || ms ? innerHeight : 0)),
        Math.min(devicePixelRatio || 1, 2),
      );
      const s = this.rect('sheet');
      if (s) this.place((this.layout ?? fit)(this.tiles, s), ms);
      this.placed?.(ms);
    } else if (this.home) {
      const r = this.slot.getBoundingClientRect(),
        e = 6;
      if (!r.width) return;
      st.left = r.left + scrollX - e + 'px';
      st.top = r.top + scrollY - e + 'px';
      this.size(r.width + 2 * e, r.height + 2 * e, Math.min(devicePixelRatio || 1, 2));
      const L = filled(this.tiles, [e, e, r.width, r.height], this.phone);
      this.place(L, 0);
      // the line about the paper follows the sheet
      this.slot.nextElementSibling.style.translate = `0 ${Math.round(L.h - r.height)}px`;
    }
    this.wake();
  }
  /* ---------- steps ---------- */
  go(n, first) {
    n = clamp(n, 0, this.steps - 1);
    this.clear();
    const was = this.nr;
    this.nr = n;
    this.hover = this.cursor = -1;
    markStep(this.$('steps'), n);
    this.el.dataset.step = n + 1;
    this.el.querySelector('.paper.end').hidden = n !== this.steps - 1;
    this.step(n, first, was);
    this.words();
    this.measure(first ? 0 : 850);
    const u = `#${this.id}/${n + 1}`;
    if (hash() !== u) setHash(u, 1);
  }
  /* ---------- in and out ---------- */
  show(on) {
    this.home = on;
    if (!this.open) this.stage.classList.toggle('away', !on);
    if (on && !this.open) this.measure();
    this.at?.(on && !this.open);
  }
  enter(n, animate) {
    if (this.open) {
      if (n !== this.nr) this.go(n);
      return;
    }
    const r = this.slot.getBoundingClientRect();
    this.at?.(false);
    this.open = true;
    toProject(this.el, animate, () => this.open);
    this.stage.classList.remove('away');
    if (animate && r.width) {
      this.place(filled(this.tiles, [r.left, r.top, r.width, r.height], this.phone), 0);
    } else animate = false;
    this.go(n, !animate);
    arrived(this.el, animate);
  }
  leave() {
    if (!this.open) return;
    this.open = false;
    this.clear();
    this.moving = null;
    this.hover = this.cursor = -1;
    this.nr = 0;
    toHome(this.el);
    this.stage.classList.toggle('away', !this.home);
    this.measure();
    this.at?.(this.home);
  }
  /** The home page shows it and it can be seen. */
  seen() {
    const r = this.slot.getBoundingClientRect();
    return this.home && !this.open && !document.hidden && r.bottom > 0 && r.top < innerHeight;
  }
  /* ---------- hands ---------- */
  tile(x, y) {
    const L = this.L;
    if (!L || this.solo || !this.rect('sheet')) return -1;
    const a = Math.floor((x + scrollX - L.x) / L.p),
      b = Math.floor((y + scrollY - L.y) / L.q),
      i = b * L.C + a;
    return a < 0 || b < 0 || a >= L.C || i >= this.tiles ? -1 : i;
  }
  hands() {
    const { box } = this,
      on = (e) => {
        const i = this.tile(e.clientX, e.clientY);
        if (i !== this.hover) {
          this.hover = i;
          this.wake();
        }
      };
    box.addEventListener('pointermove', on);
    box.addEventListener('pointerdown', on);
    box.addEventListener('pointerleave', (e) => {
      if (e.pointerType === 'touch' || this.hover < 0) return;
      this.hover = -1;
      this.wake();
    });
    box.addEventListener('click', (e) => {
      const i = this.tile(e.clientX, e.clientY);
      if (i >= 0) this.pick?.(i);
    });
    this.$('steps')
      .querySelectorAll('button')
      .forEach((b, i) => (b.onclick = () => this.go(i)));
    this.$('back').onclick = goBack(() => this.route());
    addEventListener('resize', () => this.measure());
    addEventListener('keydown', (e) => {
      if (!this.open || e.altKey || e.metaKey || e.ctrlKey || e.target.matches('input')) return;
      if (document.activeElement === box) {
        const d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: this.L.C, ArrowUp: -this.L.C }[e.key];
        if (d && !this.solo) {
          e.preventDefault();
          const i = this.cursor < 0 ? 0 : this.cursor + d;
          if (i >= 0 && i < this.tiles) this.cursor = i;
          this.words();
          this.$('live').textContent = this.told(this.cursor);
          this.wake();
          return;
        }
        if (!d && (e.key === 'Enter' || e.key === ' ') && this.cursor >= 0) {
          e.preventDefault();
          this.pick?.(this.cursor);
          return;
        }
        if (e.key === 'Escape') {
          this.cursor = -1;
          box.blur();
          this.wake();
          return;
        }
      }
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
        e.preventDefault();
        this.go(this.nr + (e.key === 'ArrowRight' ? 1 : -1));
      }
    });
  }
}
