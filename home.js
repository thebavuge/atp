import { nav } from './nav.js';
import { $, typeOut } from './site.js';
import { automate } from './automate.js';
import { rhythm } from './rhythm.js';
import { createScene } from './scene.js';

export default async function home() {

const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const ramp = (x, a, b) => { const v = Math.min(1, Math.max(0, (x - a) / (b - a))); return v * v * (3 - 2 * v); };
const TEXT = 'Hi team,\n\nThe Q3 numbers are in and the summary is ready to read. Comments by Friday, please.\n\nThanks!';

// The camera climbs over the keys while you scroll, they fall dark behind the plans, and the last screen brings them back.
const plans = $('#pricing'), last = $('.last');
const place = (node) => node.getBoundingClientRect().top / innerHeight;
const view = () => {
  const y = scrollY / innerHeight, back = 1 - ramp(place(last), 0.1, 0.75);
  return { travel: ramp(y, 0.1, 1.1) * (1 - back), dim: (ramp(y, 0.3, 1) * 0.8 + (1 - ramp(place(plans), 0.2, 0.9)) * 0.1) * (1 - back) + back * 0.3, word: 1 - ramp(place(last), 0.05, 0.6) };
};
let scene = null;
const h1 = $('.hero h1'), typing = still ? null : typeOut(h1, (c) => scene?.type(c, 2));
try { scene = await createScene($('#scene'), { card: $('.glass'), word: $('.word'), still, view }); } catch (e) { console.warn('Scene off:', e.message); }

// Visitors can press the keys too.
let yours = 0;
addEventListener('keydown', (e) => { if (!e.repeat && !e.ctrlKey && !e.metaKey && !e.altKey && e.key.length === 1) { yours = performance.now(); scene?.type(e.key, 1); } });

// The demo types at exactly the speed on the dial: five characters to a word, measured against the clock.
const out = $('.glass .out'), bar = $('.meter i'), dial = $('#wpm'), caps = Object.fromEntries([...document.querySelectorAll('.cap')].map((c) => [c.dataset.do, c]));
let at = 0, state = 'idle', prev = 0;
const show = () => { const n = Math.floor(at); out.textContent = TEXT.slice(0, n); bar.style.transform = `scaleX(${n / TEXT.length})`; };
const setState = (s) => { state = s; caps.start.classList.toggle('lit', s === 'typing'); caps.pause.classList.toggle('lit', s === 'paused'); };
const speed = () => { $('.wpm output').textContent = dial.value; dial.style.setProperty('--at', `${((dial.value - dial.min) / (dial.max - dial.min)) * 100}%`); };
const doing = {
  start() { if (state === 'done') at = 0; setState('typing'); },
  pause() { if (state === 'typing') setState('paused'); else if (state === 'paused') setState('typing'); },
  stop() { at = 0; show(); setState('idle'); },
};
dial.addEventListener('input', () => { speed(); if (!still && state !== 'typing') doing.start(); });
for (const [k, c] of Object.entries(caps)) c.addEventListener('click', () => {
  if (still) { at = k === 'stop' ? 0 : TEXT.length; show(); return; }
  doing[k](); c.classList.add('down'); setTimeout(() => c.classList.remove('down'), 160);
});
speed();
automate($('[data-automate]'), (c) => scene?.type(c, 2));
rhythm($('[data-rhythm]'), (c) => scene?.type(c, 2));
function tick(ms) {
  if (!out.isConnected) return;
  requestAnimationFrame(tick);
  const dt = Math.min(1, (ms - prev) / 1000); prev = ms;
  if (state !== 'typing') return;
  const from = Math.floor(at); at = Math.min(TEXT.length, at + (dt * dial.value * 5) / 60);
  const to = Math.floor(at); if (to === from) return;
  show(); if (/\S/.test(TEXT[to - 1])) scene?.type(TEXT[to - 1], 2);
  if (to === TEXT.length) { setState('done'); setTimeout(() => { if (state === 'done') doing.start(); }, 3500); }
}
if (still) { at = TEXT.length; show(); } else {
  requestAnimationFrame(tick);
  new IntersectionObserver(([e]) => { if (e.isIntersecting && state === 'idle' && !at) doing.start(); else if (!e.isIntersecting && state === 'typing') setState('idle'); else if (e.isIntersecting && state === 'idle') setState('typing'); }, { threshold: 0.4 }).observe($('.glass'));
  // On the first screen the keys go on typing by themselves.
  typing.then(async () => { const line = 'youwriteitatptypesit'; for (let i = 0; h1.isConnected; i++) { await sleep(190 + Math.random() * 160); if (!document.hidden && scrollY < innerHeight * 0.7 && performance.now() - yours > 1500) scene?.type(line[i % line.length], 3); } });
}
}
