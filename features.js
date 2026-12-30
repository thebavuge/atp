import { nav } from './nav.js';
import { $, el, site } from './site.js';
import { automate } from './automate.js';
import { rhythm } from './rhythm.js';

export default async function features() {
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, sleep = (ms) => new Promise((r) => setTimeout(r, ms));
automate($('[data-automate]')); rhythm($('[data-rhythm]'));

// How long a text takes: characters, twelve seconds a minute for every word of five.
const text = $('#text'), pace = $('#pace');
const { plans, trial } = await site;
const words = (s) => { const m = Math.floor(s / 60), h = Math.floor(m / 60); return h ? `${h} h ${m % 60} min` : m ? `${m} min ${Math.round(s % 60)} s` : `${Math.round(s)} s`; };
function reckon() {
  const v = text.value.trim(), typed = /^[\d,]{1,9}$/.test(v) ? Number(v.replaceAll(',', '')) * 5 : v.length, wpm = Number(pace.value);
  $('output[for=pace]').textContent = wpm; pace.style.setProperty('--at', `${((wpm - pace.min) / (pace.max - pace.min)) * 100}%`);
  $('.answer').textContent = words(((typed || 2500) * 12) / wpm);
  const fit = wpm <= trial.maxWpm ? 'Every plan, and the free key, types this fast.' : `${plans.filter((p) => p.maxWpm === null || p.maxWpm >= wpm).map((p) => p.name).join(' and ')} can type this fast.`;
  $('#fits').textContent = `${typed ? `${typed.toLocaleString()} characters.` : 'For 500 words.'} ${fit.replace('Basic and Plus and', 'Basic, Plus and')}`;
}
text.addEventListener('input', reckon); pace.addEventListener('input', reckon); reckon();

const onScreen = async (n) => { for (;;) { const r = n.getBoundingClientRect(); if (!n.isConnected) return false; if (!document.hidden && r.bottom > 0 && r.top < innerHeight) return true; await sleep(300); } };
const type = async (out, line, ms = 45) => { for (const c of line) { out.append(c); await sleep(ms * (0.6 + Math.random() * 0.8)); } };

async function script(box) {
  const out = $('.out', box), lines = [...box.querySelectorAll('li')];
  while (await onScreen(box)) {
    out.textContent = '';
    for (const li of lines) {
      lines.forEach((x) => x.classList.toggle('now', x === li)); const { say, wait, key, set } = li.dataset;
      if (set !== undefined) await sleep(600); if (wait) await sleep(Number(wait)); if (key !== undefined) { await sleep(250); out.append('\n'); await sleep(250); } if (say) await type(out, say);
    }
    lines.forEach((x) => x.classList.remove('now')); await sleep(3000);
  }
}
const SLIDES = [['Q3 in review', 'Sales rose in every region'], ['What worked', 'Shorter calls, faster replies'], ['Next steps', 'Hire two, launch in May']];
async function deck(box) {
  const t = $('b', box), p = $('p', box), film = [...box.querySelectorAll('.film i')], slide = $('.slide', box);
  while (await onScreen(box)) for (const [i, [a, b]] of SLIDES.entries()) {
    t.textContent = ''; p.textContent = ''; film.forEach((f, n) => f.classList.toggle('on', n <= i));
    slide.classList.remove('in'); void slide.offsetWidth; slide.classList.add('in'); await sleep(500); await type(t, a); await sleep(200); await type(p, b, 35); await sleep(1300);
  }
}
async function merge(box) {
  const rows = [...box.querySelectorAll('tbody tr')], out = $('.out', box);
  while (await onScreen(box)) for (const r of rows) {
    rows.forEach((x) => x.classList.toggle('now', x === r)); out.textContent = '';
    const [name, order] = [...r.children].map((c) => c.textContent); await sleep(300); await type(out, `Hi ${name}, order ${order} has shipped.`); await sleep(1300);
  }
}
if (still) {
  $('.script .out').textContent = 'Hello Priya,\nYour order is on its way.'; [$('.slide b').textContent, $('.slide p').textContent] = SLIDES[0]; $('.film i').classList.add('on');
  $('.merge tbody tr').classList.add('now'); $('.merge .out').textContent = 'Hi Priya, order 1042 has shipped.';
} else { script($('.box.script')); deck($('.deck')); merge($('.merge')); }
}
