import { nav } from './nav.js';
import { $ } from './site.js';

export default async function guides() {
const all = [...document.querySelectorAll('.faq details')], find = $('#find');
find.addEventListener('input', () => {
  const want = find.value.toLowerCase().split(/\s+/).filter(Boolean);
  for (const d of all) { d.hidden = !want.every((w) => d.textContent.toLowerCase().includes(w)); d.open = want.length > 0 && !d.hidden && all.filter((x) => !x.hidden).length === 1; }
  for (const s of document.querySelectorAll('.faq')) s.hidden = ![...s.querySelectorAll('details')].some((d) => !d.hidden);
  $('#none').hidden = all.some((d) => !d.hidden);
});
}
