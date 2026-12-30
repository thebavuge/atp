import { nav } from './nav.js';
import { $, busy, call, copy, el, limits, site, when } from './site.js';

export default async function free_key() {
site.then((s) => { const l = $('#lead'); if (l.textContent.startsWith('One computer')) l.append(` ${limits(s.trial.maxWpm, s.trial.runsPerDay, s.trial.maxScripts).join('. ')}.`); }).catch(() => {});
const act = $('#act'), say = (t, l) => { $('#title').textContent = t; $('#lead').textContent = l; };
const scene = window.pageScene;
async function begin() {
  const g = await call('/api/trial/start', {}), n = el('p', { class: 'count', 'aria-hidden': 'true' }, String(g.wait));
  say('Making your key.', `It will be ready in ${g.wait} seconds.`); act.replaceChildren(n);
  const end = Date.now() + g.wait * 1000;
  const tick = setInterval(async () => {
    const left = Math.ceil((end - Date.now()) / 1000); n.textContent = String(Math.max(0, left));
    if (left > -1) return; // one spare second, so the server's clock agrees
    clearInterval(tick);
    try {
      const k = await call('/api/trial/claim', { gate: g.gate });
      say('Here is your key.', `It works until ${when(k.expires_at)}. Open ATP and paste it in.`);
      act.replaceChildren(el('p', { class: 'key' }, k.key), el('br'), el('div', { class: 'row' }, el('button', { class: 'btn', type: 'button', onclick: () => copy(k.key) }, 'Copy key'), el('a', { class: 'btn line', href: '/download' }, 'Download the app')));
      (await scene)?.celebrate('READY');
    } catch (e) { say('That did not work.', e.message); act.replaceChildren(el('button', { class: 'btn', type: 'button', onclick: () => nav.reload() }, 'Try again')); }
  }, 250);
}
try {
  const { trial } = await call('/api/dashboard');
  if (trial.has_plan) { say('You already have a plan.', 'Your key is on your dashboard and does more than the free one.'); act.append(el('a', { class: 'btn', href: '/dashboard' }, 'Go to your dashboard')); }
  else if (!trial.available) { say('You have had this week’s free key.', `The next one is ready on ${when(trial.next_at)}. If yours is still running, it is on your dashboard.`); act.append(el('div', { class: 'row' }, el('a', { class: 'btn', href: '/pricing' }, 'See the plans'), el('a', { href: '/dashboard' }, 'Go to your dashboard'))); }
  else act.append(el('button', { class: 'btn', type: 'button', onclick: busy(begin) }, 'Get my key'));
} catch (e) {
  act.append(e.status === 401 ? el('div', { class: 'row' }, el('a', { class: 'btn', href: '/signup?next=%2Ffree-key' }, 'Create an account'), el('a', { href: '/login?next=%2Ffree-key' }, 'I have an account')) : el('p', { class: 'note' }, e.message));
}
}
