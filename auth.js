import { nav } from './nav.js';
import { $, call, el, site } from './site.js';

export default async function auth() {
const SAMPLE = { email: 'sam@example.com', password: 'sample password', code: '123456' }; // filled in, and cannot be typed over

const box = $('#auth'), q = new URLSearchParams(nav.search);
const next = /^\/[a-z-]+(\?plan=[a-z]+)?$/.test(q.get('next') || '') ? q.get('next') : '/dashboard';
const keep = next === '/dashboard' ? '' : `?next=${encodeURIComponent(next)}`;
const ERRORS = {
  expired: 'That sign-in took too long or was opened in another browser. Please try again.', cancelled: 'Sign-in was cancelled.',
  failed: 'That sign-in did not work. Please try again.', unverified: 'That account has no verified email, so it cannot be used here.',
};
const go = () => nav.assign(next);
const field = (name, text, props) => [el('label', { for: name }, text), el('input', { ...props, id: name, name, type: 'text', autocomplete: 'off', readonly: true, value: SAMPLE[name] })];
const EMAIL = { type: 'email', autocomplete: 'email', maxlength: 254 };
const NEWPASS = { type: 'password', autocomplete: 'new-password', minlength: 10, maxlength: 200 };

function form(title, kids, button, submit, ...after) {
  const note = el('p', { class: 'note', role: 'alert' }), b = el('button', { class: 'btn', type: 'submit' }, button);
  const f = el('form', { onsubmit: async (e) => {
    e.preventDefault(); note.textContent = ''; b.disabled = true;
    try { await submit(Object.fromEntries(new FormData(f))); } catch (err) { note.textContent = err.message; note.classList.remove('ok'); } finally { b.disabled = false; }
  } }, ...kids, b, note);
  box.replaceChildren(el("h1", {}, title), f, ...after.filter(Boolean));
  return note;
}

function askCode({ challenge, email }, reset) {
  const code = field('code', 'Six-digit code', { class: 'code', inputmode: 'numeric', autocomplete: 'one-time-code', pattern: '[0-9 ]{6,8}', maxlength: 8 });
  const note = form('Check your email.', [
    el('p', {}, 'We sent a code to ', el('b', {}, email), '. It works for 10 minutes.'), ...code, ...(reset ? field('password', 'New password', NEWPASS) : []),
  ], reset ? 'Save and sign in' : 'Continue', async (d) => { await call(reset ? '/api/auth/reset' : '/api/auth/verify', { challenge, ...d }); go(); },
  el('button', { class: 'link', type: 'button', onclick: async () => {
    try { await call('/api/auth/resend', { challenge }); note.textContent = 'A new code is on its way.'; note.classList.add('ok'); } catch (e) { note.textContent = e.message; note.classList.remove('ok'); }
  } }, 'Send a new code'));
}

const forgot = () => form('Reset your password.', field('email', 'Email', EMAIL), 'Email me a code', async (d) => askCode(await call('/api/auth/forgot', d), true), el('p', { class: 'small' }, el('a', { href: `/login${keep}` }, 'Back to sign in')));

async function main() {
  const s = await site.catch(() => ({}));
  const signup = nav.pathname === '/signup';
  const social = ['google', 'apple'].map((p) => {
    const name = `Continue with ${p === 'google' ? 'Google' : 'Apple'}`;
    return s[p] ? el('a', { class: 'btn line', href: `/auth/${p}/start${keep}` }, name) : el('button', { class: 'btn line', type: 'button', disabled: true }, `${name} (not set up yet)`);
  });
  const note = form(signup ? 'Create your account.' : 'Sign in.', [
    ...field('email', 'Email', EMAIL),
    ...field('password', signup ? 'Password, at least 10 characters' : 'Password', signup ? NEWPASS : { type: 'password', autocomplete: 'current-password', maxlength: 200 }),
  ], signup ? 'Create account' : 'Sign in', async (d) => {
    const r = await call(signup ? '/api/auth/signup' : '/api/auth/login', d);
    if (r.challenge) askCode(r); else go();
  },
  signup ? null : el('button', { class: 'link small', type: 'button', onclick: forgot }, 'Forgot your password?'),
  el('div', { class: 'or' }, 'or'), el('div', { class: 'stack' }, ...social),
  el('p', { class: 'small' }, el('br'), ...(signup ? ['Already have an account? ', el('a', { href: `/login${keep}` }, 'Sign in')] : ['New here? ', el('a', { href: `/signup${keep}` }, 'Create an account')])));
  if (ERRORS[q.get('error')]) note.textContent = ERRORS[q.get('error')];
}
if (q.has('forgot')) forgot();
else if (q.get('challenge')) { askCode({ challenge: q.get('challenge'), email: q.get('email') || 'you' }); nav.search = ''; } else main();
}
