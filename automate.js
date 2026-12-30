// Shows a process at work: the steps on one side, and the documents they are done to on the other.
import { el } from './site.js';
const STEPS = ['Open the document', 'Wait for its window', 'Click the spot you chose', 'Type its text', 'Next document'];
const DOCS = [['Weekly report', 'Sales are up in every region this week.'], ['Meeting notes', 'We agreed to launch in early May.'], ['Reply to Omar', 'Thanks, Monday at ten works for me.']];
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function automate(box, onKey) {
  const steps = STEPS.map((s) => el('li', {}, s)), out = el('p', { class: 'out caret' }), name = el('b', {}), count = el('span', { class: 'small soft' });
  const pointer = el('i', { class: 'pointer' }), win = el('div', { class: 'win' }, el('header', {}, name, count), el('div', { class: 'spot' }, out), pointer);
  box.append(el('ol', { class: 'todo' }, ...steps), el('div', { class: 'stage', 'aria-hidden': 'true' }, win));
  const open = (i) => { name.textContent = DOCS[i][0]; count.textContent = `${i + 1} of ${DOCS.length}`; out.textContent = ''; };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { open(0); out.textContent = DOCS[0][1]; win.classList.add('in'); return; }
  const now = async (i, ms) => { steps.forEach((s, n) => s.classList.toggle('now', n === i)); await sleep(ms); };
  for (;;) for (const [i, [, text]] of DOCS.entries()) {
    for (;;) { const r = box.getBoundingClientRect(); if (!box.isConnected) return; if (!document.hidden && r.bottom > 0 && r.top < innerHeight) break; await sleep(300); }
    win.classList.remove('in', 'click', 'aim'); await now(0, 500); open(i);
    win.classList.add('in'); await now(1, 800);
    win.classList.add('aim'); await now(2, 650); win.classList.add('click'); await sleep(250);
    await now(3, 0); for (const c of text) { out.append(c); if (c !== ' ') onKey?.(c); await sleep(30 + Math.random() * 60); }
    await sleep(700); await now(4, 600);
  }
}
