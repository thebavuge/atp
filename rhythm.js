// Shows ATP's realism: every bar is the wait before one key, and the text is typed with those waits.
// Same rules as the app. The rhythm changes, but the run still lands exactly on the speed that was set.
import { $, el } from './site.js';
const TEXT = 'Every key has its own time. Easy ones come quickly, awkward ones take longer.';
const WPM = 70, NEAR = { a: 's', e: 'r', i: 'o', o: 'p', s: 'd', t: 'y', n: 'm', r: 't', l: 'k', k: 'j', y: 'u' };
const HAND = 'qwertasdfgzxcvb';
const STYLES = { Even: null, Light: { vary: 0.12, think: 0.02, typo: 0 }, Natural: { vary: 0.24, think: 0.06, typo: 0.02, travel: true }, Full: { vary: 0.34, think: 0.1, typo: 0.045, travel: true, tire: true } };
const between = (a, b) => a + Math.random() * (b - a);
const bell = () => Math.sqrt(-2 * Math.log(1 - Math.random())) * Math.cos(2 * Math.PI * Math.random());

function strokes(s) {
  const out = [], spread = () => Math.min(3, Math.max(0.35, Math.exp(bell() * s.vary)));
  let pause = 0;
  [...TEXT].forEach((c, i) => {
    let w = s ? spread() : 1; const before = TEXT[i - 1] || ' ', low = c.toLowerCase();
    if (s?.travel) w *= (c !== low ? 1.25 : 1) * (HAND.includes(low) === HAND.includes(before.toLowerCase()) ? 1.15 : 0.85);
    if (s?.tire) w *= 1 + 0.3 * Math.exp(-i / 20) + (0.2 * i) / TEXT.length;
    if (s && before === ' ' && i && Math.random() < s.think) pause += between(0.35, 0.9);
    if (s && NEAR[c] && Math.random() < s.typo) { out.push({ key: NEAR[c], w: spread(), p: pause, slip: true }, { key: '', w: 0.8, p: between(0.12, 0.35), slip: true }); pause = 0; }
    out.push({ key: c, w, p: pause }); pause = s && '.,'.includes(c) ? between(0.2, 0.5) : 0;
  });
  // Scale it all to the exact length of the text at WPM, as the app does.
  const whole = (TEXT.length * 12) / WPM, pauses = out.reduce((n, k) => n + k.p, 0), shrink = pauses ? Math.min(1, (whole * 0.4) / pauses) : 0;
  const scale = (whole - pauses * shrink) / out.reduce((n, k) => n + k.w, 0);
  return out.map((k) => ({ ...k, wait: k.w * scale + k.p * shrink }));
}

export function rhythm(box, onKey) {
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const text = el('p', { class: 'out caret', 'aria-hidden': 'true' }), bars = el('div', { class: 'bars', 'aria-hidden': 'true' }), note = el('p', { class: 'small soft' });
  const picks = Object.keys(STYLES).map((n) => el('button', { type: 'button', class: 'pick', 'aria-pressed': 'false', onclick: () => play(n) }, n));
  box.append(el('div', { class: 'picks', role: 'group', 'aria-label': 'Realism' }, ...picks), text, bars, note);
  let turn = 0, seen = still;
  async function play(name) {
    const me = ++turn, keys = strokes(STYLES[name]), most = Math.max(...keys.map((k) => k.wait), 0.5);
    picks.forEach((p) => p.setAttribute('aria-pressed', p.textContent === name));
    bars.replaceChildren(...keys.map((k) => { const b = el('i', { class: k.slip ? 'slip' : '' }); b.style.height = `${Math.max(4, (k.wait / most) * 100)}%`; return b; }));
    note.textContent = `Each bar is the wait before a key. ${name === 'Even' ? 'Every wait is the same.' : 'Yellow is a mistake being fixed.'} It averages ${WPM} WPM either way.`;
    if (still) { text.textContent = TEXT; for (const b of bars.children) b.classList.add('on'); return; }
    let done = '', due = performance.now();
    for (const [i, k] of keys.entries()) {
      due += k.wait * 1000; const left = due - performance.now(); // each key has its own due time, so delays do not add up
      if (left > 0) await new Promise((r) => setTimeout(r, left));
      if (me !== turn || !box.isConnected) return;
      done = k.key ? done + k.key : done.slice(0, -1); text.textContent = done; bars.children[i].classList.add('on'); if (/\S/.test(k.key)) onKey?.(k.key);
    }
  }
  if (still) play('Natural'); else new IntersectionObserver(([e]) => { if (e.isIntersecting && !seen) { seen = true; play('Full'); } }, { threshold: 0.4 }).observe(box);
}
