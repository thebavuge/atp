// Shared by every page: the menu, the footer notice, calls to the server and the plan table.
import { sample } from './sample.js';
import { nav } from './nav.js';
export const $ = (s, el = document) => el.querySelector(s);
export function el(tag, props = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (k === 'class') n.className = v;
    else if (v === true) n.setAttribute(k, '');
    else if (v !== false && v != null) n.setAttribute(k, v);
  }
  n.append(...kids.filter((k) => k != null && k !== false));
  return n;
}
export async function call(path, body) {
  return sample(path, body); // nothing leaves this page
}
export function toast(text) {
  $('.toast')?.remove();
  const t = el('div', { class: 'toast', role: 'status' }, text);
  document.body.append(t); setTimeout(() => t.remove(), 3500);
}
export const copy = (text) => navigator.clipboard.writeText(text).then(() => toast('Key copied'), () => toast('Select the key and copy it by hand'));
export const day = (s) => new Date(s * 1000).toLocaleDateString(undefined, { day: 'numeric', month: 'long', year: 'numeric' });
export const when = (s) => new Date(s * 1000).toLocaleString(undefined, { day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' });
// Runs a click handler once at a time and shows any problem as a toast.
export const busy = (fn) => async (e) => {
  const b = e.currentTarget; if (b.disabled) return; b.disabled = true;
  try { await fn(e); } catch (err) { if (err.status === 401) nav.assign('/login'); else toast(err.message); } finally { b.disabled = false; }
};
// A plan's limits in words. null means unlimited.
export const limits = (wpm, runs, scripts) => [
  wpm === null ? 'Unlimited typing speed' : `Types up to ${wpm} WPM`, runs === null ? 'Unlimited runs' : `${runs} runs a day`, scripts === null ? 'Unlimited saved scripts' : `${scripts} saved script${scripts === 1 ? '' : 's'}`];
export let site = call('/api/site');
export async function choose(plan) {
  const s = await site;
  if (!s.user) return nav.assign(`/signup?next=${encodeURIComponent(`/pricing?plan=${plan}`)}`);
  try { nav.assign((await call('/api/checkout', { plan })).url); }
  catch (e) { if (e.code === 'has_plan') { toast(e.message); setTimeout(() => nav.assign('/dashboard'), 1600); } else throw e; }
}

const btn = $('.menu-btn');
if (btn) {
  const set = (open) => { document.documentElement.classList.toggle('menu-open', open); btn.setAttribute('aria-expanded', open); btn.textContent = open ? 'Close' : 'Menu'; if (!open) btn.focus({ preventScroll: true }); };
  btn.addEventListener('click', () => set(btn.getAttribute('aria-expanded') !== 'true'));
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && btn.getAttribute('aria-expanded') === 'true') set(false); });
  for (const a of document.querySelectorAll('.bar nav a')) { a.addEventListener('click', () => document.documentElement.classList.remove('menu-open')); }
}

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, mouse = matchMedia('(hover: hover) and (pointer: fine)').matches;
// A card leans toward the cursor and its light follows.
function tilt(card) {
  if (calm || !mouse) return card;
  card.addEventListener('pointermove', (e) => {
    const r = card.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    for (const [k, v] of [['--rx', `${(0.5 - y) * 7}deg`], ['--ry', `${(x - 0.5) * 9}deg`], ['--mx', `${x * 100}%`], ['--my', `${y * 100}%`]]) card.style.setProperty(k, v);
  });
  card.addEventListener('pointerleave', () => { card.style.setProperty('--rx', '0deg'); card.style.setProperty('--ry', '0deg'); });
  return card;
}
// Headings are typed out, a key at a time. The plain text comes back afterwards, and screen readers get it throughout.
export async function typeOut(h, onKey) {
  if (calm) return;
  const html = h.innerHTML, letters = [];
  h.setAttribute('aria-label', h.innerText.replace(/\s+/g, ' '));
  for (const node of [...h.childNodes]) if (node.nodeType === 3) node.replaceWith(...node.textContent.trim().split(' ').flatMap((word, i) => {
    const w = el('span', { class: 'w', 'aria-hidden': 'true' }, ...[...word].map((c) => { const s = el('span', { class: 'ch' }, c); letters.push(s); return s; }));
    return i ? [' ', w] : [w];
  }));
  h.classList.add('typed');
  if (h.dataset.type !== undefined) await new Promise((r) => { const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { o.disconnect(); r(); } }, { threshold: 0.6 }); o.observe(h); });
  // Paced by the clock, so a slow computer skips ahead and never leaves a heading half typed.
  const began = performance.now();
  for (const [i, s] of letters.entries()) { s.classList.add('on'); const ahead = i * 55 - (performance.now() - began); if (ahead > 0) { onKey?.(s.textContent); await new Promise((r) => setTimeout(r, ahead)); } }
  await new Promise((r) => setTimeout(r, 700));
  if (letters[0]?.isConnected) h.innerHTML = html;
  h.removeAttribute('aria-label');
}

// Cursor follower: a spring, so it trails and settles. Off for touch and for people who ask for less motion.
if (mouse && !calm) {
  const dot = el('div', { class: 'dot', 'aria-hidden': 'true' }), at = { x: 0, y: 0, vx: 0, vy: 0 }, to = { x: 0, y: 0 };
  document.body.append(dot);
  let last = 0, raf = 0;
  const step = (ms) => {
    const dt = Math.min(0.032, (ms - last) / 1000); last = ms;
    for (const [p, v] of [['x', 'vx'], ['y', 'vy']]) { at[v] += ((to[p] - at[p]) * 260 - at[v] * 24) * dt; at[p] += at[v] * dt; }
    dot.style.transform = `translate(${at.x}px, ${at.y}px)`;
    raf = Math.abs(to.x - at.x) + Math.abs(to.y - at.y) + Math.abs(at.vx) + Math.abs(at.vy) > 0.3 ? requestAnimationFrame(step) : 0;
  };
  addEventListener('pointermove', (e) => {
    to.x = e.clientX; to.y = e.clientY;
    if (!dot.classList.contains('on')) { Object.assign(at, to); dot.classList.add('on'); }
    dot.classList.toggle('over', Boolean(e.target.closest?.('a, button, input')));
    if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); }
  }, { passive: true });
  document.documentElement.addEventListener('pointerleave', () => dot.classList.remove('on'));
}

export function mount() {
site = call('/api/site');
for (const a of document.querySelectorAll('.bar nav a')) a.toggleAttribute('aria-current', a.getAttribute('href') === nav.pathname);
for (const h of document.querySelectorAll('[data-type]')) typeOut(h);
site.then((s) => {
  const account = $('[data-account]'); account.textContent = s.user ? 'Dashboard' : 'Sign in'; account.setAttribute('href', s.user ? '/dashboard' : '/login');
  for (const box of document.querySelectorAll('[data-plans]')) box.append(...s.plans.map((p) => tilt(el('article', { class: p.id === 'plus' ? 'plan main' : 'plan', 'data-plan': p.id },
    el('h3', {}, p.name), el('p', { class: 'soft' }, p.tagline),
    el('p', { class: 'price' }, `$${p.price / 100}`, el('small', {}, ' a month')),
    el('ul', {}, ...[...limits(p.maxWpm, p.runsPerDay, p.maxScripts), `${p.devices} ${p.devices === 1 ? 'computer' : 'computers'}`].map((t) => el('li', {}, t))),
    el('button', { class: p.id === 'plus' ? 'btn' : 'btn line', type: 'button', onclick: busy(() => choose(p.id)) }, `Choose ${p.name}`)))));
  // What each plan gets of one feature: <p data-limit="runs"> becomes four small labelled values.
  const rows = s.compare.flatMap((g) => g.rows);
  for (const box of document.querySelectorAll('[data-limit]')) box.append(...['Free key', ...s.plans.map((p) => p.name)].map((name, i) => { const v = rows.find((r) => r.id === box.dataset.limit).values[i]; return el('div', { class: v ? '' : 'none' }, el('dt', {}, name), el('dd', {}, v === true ? 'Yes' : v || 'No')); }));
}).catch(() => { for (const b of document.querySelectorAll('[data-plans]')) b.replaceWith(el('p', { class: 'lead' }, 'The plans could not load. Please refresh the page.')); });
}
