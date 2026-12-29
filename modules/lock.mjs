// The address at the foot of the page. It stands nowhere in this repository in readable form: `SEALED` is encrypted, and the key is made from the photos that a visitor touches.
// Which photos these are is not written down here either, so a program that only reads the source has to look at the pictures too, and `rounds` makes every try cost some computing.
export const SEALED = { salt: '3et9123KecNiywpZrLtKVA==', iv: '2gn1ejywoYI6Xgqq', text: 'Ea4b7ElnEx5ghYMBCulKRnE+pxQ4R1CDIwRCj/ZcM1XfehPYk6IiNkXUPzLWLrhmCvLcC0G3eyHoR1MaNJBsd9ZudqVVvrxd1QtmVLJjxVE=', rounds: 3e6 }, PHOTOS = 16;
const bytes = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));

/** Returns the address if `touched` (numbers of photos, from 0) are the right ones, otherwise null. */
export async function open(touched, sealed = SEALED) {
  const word = new TextEncoder().encode([...touched].sort((a, b) => a - b).join(' ')), from = await crypto.subtle.importKey('raw', word, 'PBKDF2', false, ['deriveKey']);
  const key = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-512', salt: bytes(sealed.salt), iterations: sealed.rounds }, from, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
  try { return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes(sealed.iv) }, key, bytes(sealed.text))).trim(); } catch { return null; }
}

/** Puts the photos into `form` and unfolds the address in it once the right ones are touched. */
export function lock(form) {
  const sheet = form.querySelector('.cuts'), go = form.querySelector('.go'), say = form.querySelector('[role=status]'), touched = new Set(); let busy = false;
  for (let i = 0; i < PHOTOS; i++) {
    const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-label', `Photo ${i + 1}`); b.setAttribute('aria-pressed', 'false'); b.style.setProperty('--at', `${i % 4 / 3 * 100}% ${Math.floor(i / 4) / 3 * 100}%`);
    b.addEventListener('click', () => { if (busy) return; const on = !touched.has(i); on ? touched.add(i) : touched.delete(i); b.setAttribute('aria-pressed', on); say.textContent = ''; }); sheet.append(b);
  }
  new IntersectionObserver(([e], me) => { if (e.isIntersecting) { form.classList.add('near'); me.disconnect(); } }, { rootMargin: '1200px' }).observe(form); // the photos are fetched when the reader comes near
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); if (busy) return; if (!touched.size) { say.textContent = 'Touch the photos first.'; return; }
    busy = true; go.disabled = true; say.textContent = 'Unfolding. This takes a moment.'; const address = await open(touched).catch(() => undefined); busy = go.disabled = false;
    if (!address) { say.textContent = address === null ? 'It stays folded. Look at the photos once more.' : 'This browser cannot unfold it.'; return; }
    const slip = form.querySelector('.slip'), a = slip.querySelector('a'), copy = slip.querySelector('button'); a.textContent = address; a.href = `mailto:${address}`; say.textContent = '';
    copy.addEventListener('click', async () => { await navigator.clipboard.writeText(address); copy.textContent = 'Copied'; }); form.classList.add('open'); slip.inert = false; a.focus({ preventScroll: true });
  });
}
