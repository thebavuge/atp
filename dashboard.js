import { nav } from './nav.js';
import { $, busy, call, copy, day, el, site, toast, when } from './site.js';

export default async function dashboard() {
const root = $('#dash');
const section = (title, right, ...kids) => el('section', { class: 'sect' }, el('div', { class: 'row' }, el('h3', {}, title), right), ...kids);
const button = (text, fn, cls = 'btn line') => el('button', { class: cls, type: 'button', onclick: busy(fn) }, text);
const MASK = 'ATP-•••••-•••••-•••••-•••••';

// Asks in place, so nothing is lost to a stray click.
function confirmIn(host, text, yes, fn) {
  if ($('.note', host)) return;
  const n = el('div', { class: 'note' }, el('p', {}, text), el('div', { class: 'row' }, button(yes, async () => { await fn(); n.remove(); }), button('Keep it', async () => n.remove(), 'link')));
  host.append(n); $('button', n).focus();
}

// What this plan includes, from the same table as the pricing page.
async function included(plan) {
  const s = await site, i = ['trial', ...s.plans.map((p) => p.id)].indexOf(plan);
  return el('details', {}, el('summary', {}, 'Everything in your plan'), el('table', { class: 'compare mine' }, ...s.compare.map((g) => el('tbody', {}, el('tr', { class: 'group' }, el('th', { colspan: 2, scope: 'rowgroup' }, g.group)),
    ...g.rows.map((r) => el('tr', { class: r.values[i] ? '' : 'none' }, el('th', { scope: 'row' }, r.name), el('td', {}, r.values[i] === true ? 'Yes' : r.values[i] || 'No')))))));
}

function keySection(l, what) {
  let shown = null;
  const text = el('p', { class: 'key' }, MASK);
  const fetchKey = async () => (shown ||= (await call('/api/keys/reveal', { license: l.id })).key);
  const toggle = button('Show key', async () => {
    if (text.textContent === MASK) { text.textContent = await fetchKey(); toggle.textContent = 'Hide key'; } else { text.textContent = MASK; toggle.textContent = 'Show key'; }
  });
  const [cls, label] = l.status === 'revoked' ? ['off', 'Turned off'] : !l.live ? ['off', 'Ended'] : l.status === 'past_due' ? ['warn', 'Payment failed'] : ['', 'Active'];
  const s = section(l.kind === 'trial' ? 'Temporary key' : `ATP ${l.plan_name}`, el('span', { class: `tag ${cls}` }, label));
  if (!l.live) { s.append(el('p', { class: 'soft' }, l.status === 'revoked' ? 'This key was turned off after a refund, a payment dispute or a safety check.' : `This plan ended on ${day(l.expires_at)}.`)); return s; }
  s.append(text, el('div', { class: 'row gap' }, button('Copy key', async () => copy(await fetchKey()), 'btn'), toggle,
    l.kind === 'paid' && button('Replace key', async () => confirmIn(s, 'The old key stops working on every computer, and each one will need the new key.', 'Replace it', async () => { await call('/api/keys/replace', { license: l.id }); toast('Your key was replaced'); await load(); }), 'link')));
  if (l.runs_per_day !== null) {
    const used = Math.min(l.runs_used_today, l.runs_per_day), bar = el('i');
    s.append(section('Runs today', el('b', {}, `${used} of ${l.runs_per_day}`), el('div', { class: 'meter', 'aria-hidden': 'true' }, bar), el('p', { class: 'small soft' }, `Starts again ${when(l.resets_at)}.`)));
    requestAnimationFrame(() => requestAnimationFrame(() => { bar.style.transform = `scaleX(${used / l.runs_per_day})`; }));
  }
  s.append(section('Computers', el('b', {}, `${Math.min(l.devices.length, l.max_devices)} of ${l.max_devices}`), l.devices.length
    ? el('ul', { class: 'list' }, ...l.devices.map((d) => el('li', {}, el('div', {}, d.name, el('div', { class: 'small soft' }, `Added ${day(d.added_at)}`)),
      button('Remove', async () => { await call('/api/keys/remove-device', { license: l.id, device: d.id }); toast('Computer removed'); await load(); }, 'link'))))
    : el('ol', { class: 'steps' }, el('li', {}, el('a', { href: '/download' }, 'Download ATP'), ' and open it.'), el('li', {}, 'Paste your key to add this computer.'), el('li', {}, 'Read ', el('a', { href: '/guides' }, 'how to type your first text'), '.'))));
  if (what) s.append(what);
  return s;
}

function deleteForm(host, email) {
  if ($('form', host)) return;
  const input = el('input', { id: 'confirm', name: 'email', type: 'email', autocomplete: 'off', required: true });
  const f = el('form', { onsubmit: async (e) => {
    e.preventDefault();
    try { await call('/api/account/delete', { email: input.value }); nav.assign('/'); } catch (err) { toast(err.message); }
  } }, el('label', { for: 'confirm' }, `This cannot be undone. Type ${email} to confirm.`), input, el('br'), el('br'),
  el('div', { class: 'row' }, el('button', { class: 'btn line', type: 'submit' }, 'Delete my account'), button('Keep it', async () => f.remove(), 'link')));
  host.append(f); input.focus();
}

async function load() {
  let d;
  try { d = await call('/api/dashboard'); } catch (e) { if (e.status === 401) return nav.replace('/login'); root.replaceChildren(el('p', { class: 'note' }, e.message)); return; }
  const live = d.licenses.filter((l) => l.live), old = d.licenses.filter((l) => !l.live), paid = live.find((l) => l.kind === 'paid');
  const left = el('div', {}, ...await Promise.all(live.map(async (l) => keySection(l, await included(l.plan).catch(() => null)))));
  if (!live.length) left.append(section('No key yet', null, el('p', { class: 'soft' }, 'Choose a plan and your key appears here right away.'), el('br'), el('div', { class: 'row' }, el('a', { class: 'btn', href: '/pricing' }, 'See the plans'), d.trial.available && el('a', { href: '/free-key' }, 'Get a free 24 hour key'))));
  left.append(...old.slice(0, 3).map((l) => keySection(l)));
  const more = el('details', {}, el('summary', {}, 'More account options'), el('div', { class: 'stack' },
    button('Sign out everywhere', async () => { await call('/api/auth/logout-all', {}); nav.assign('/login'); }, 'link'),
    el('a', { href: '/login?forgot=1' }, 'Change password'), button('Delete account', async () => deleteForm(more, d.email), 'link')));
  const account = section('Account', null, el('p', {}, d.email), button('Sign out', async () => { await call('/api/auth/logout', {}); nav.assign('/'); }, 'link'), more);
  const right = el('div', {},
    section('Plan', null, el('p', {}, !paid ? 'You are not on a plan.' : paid.status === 'past_due' ? `The last payment did not go through. Update your card before ${day(paid.expires_at)} to keep your key working.`
      : paid.cancel_at ? `ATP ${paid.plan_name} ends on ${day(paid.cancel_at)}.` : `ATP ${paid.plan_name} renews on ${day(paid.expires_at)}.`), el('br'),
    paid || (d.billing && old.some((l) => l.kind === 'paid')) ? button('Manage billing', async () => nav.assign((await call('/api/billing/portal', {})).url)) : el('a', { href: '/pricing' }, 'See the plans')),
    account);
  root.replaceChildren(el('div', { class: 'dash' }, left, right));
}
load();
}
