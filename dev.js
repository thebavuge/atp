import { nav } from './nav.js';
import { $, busy, call, el } from './site.js';

export default async function dev() {
const mail = $('#mail'), pay = $('#pay'), acts = $('#acts');
if (mail) { const d = await call('/api/dev/mail'); mail.append(...(d.mail.length ? d.mail.map((m) => el('li', {}, el('div', {}, el('h3', {}, m.subject), el('p', { class: 'soft' }, `To ${m.to}`)))) : [el('li', {}, 'Nothing yet.')])); }
if (pay) pay.onclick = busy(async () => nav.assign((await call('/api/dev/pay', { session_id: new URLSearchParams(nav.search).get('session_id') })).url));
if (acts) for (const [a, t] of [['basic', 'Switch to Basic'], ['plus', 'Switch to Plus'], ['pro', 'Switch to Pro'], ['cancel', 'Cancel at month end'], ['end', 'End now'], ['refund', 'Refund']]) acts.append(el('button', { class: 'btn line', type: 'button', onclick: busy(async () => nav.assign((await call('/api/dev/change', { action: a })).url)) }, t));
}
