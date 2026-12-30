import { nav } from './nav.js';
import { $, choose, el, site, toast } from './site.js';

export default async function pricing() {
const s = await site;
$('[data-compare]').append(el('thead', {}, el('tr', {}, el('td', {}), ...['Free key', ...s.plans.map((p) => p.name)].map((n) => el('th', { scope: 'col' }, n)))),
  ...s.compare.map((g) => el('tbody', {}, el('tr', { class: 'group' }, el('th', { colspan: 5, scope: 'rowgroup' }, g.group)),
    ...g.rows.map((r) => el('tr', {}, el('th', { scope: 'row' }, r.name), ...r.values.map((v) => el('td', { class: v ? '' : 'none' }, v === true ? 'Yes' : v || 'No')))))));
const dials = ['speed', 'runs', 'scripts'].map((k) => $(`#p-${k}`));
function pick(e) {
  const [wpm, runs, scripts] = dials.map((d) => { $(`output[for=${d.id}]`).textContent = d.value; d.style.setProperty('--at', `${((d.value - d.min) / (d.max - d.min)) * 100}%`); return Number(d.value); });
  const ok = (cap, want) => cap === null || cap >= want, fit = s.plans.find((p) => ok(p.maxWpm, wpm) && ok(p.runsPerDay, runs) && ok(p.maxScripts, scripts));
  $('.picker .answer').textContent = `${fit.name}, $${fit.price / 100}`;
  if (e) document.querySelectorAll('[data-plan]').forEach((c) => c.classList.toggle('fits', c.dataset.plan === fit.id));
}
dials.forEach((d) => d.addEventListener('input', pick)); pick();
// Someone who picked a plan, then signed up, goes straight on to checkout.
const plan = new URLSearchParams(nav.search).get('plan');
if (plan && s.user) { nav.search = ''; choose(plan).catch((e) => toast(e.message)); }
}
