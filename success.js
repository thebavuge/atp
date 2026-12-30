import { nav } from './nav.js';
import { $, call, copy, limits } from './site.js';

export default async function success() {
const id = new URLSearchParams(nav.search).get('session_id');
const say = (title, lead) => { $('#title').textContent = title; $('#lead').textContent = lead; };
const scene = window.pageScene;
async function wait() {
  if (!id) return say('No checkout found.', 'If you paid, your key is on your dashboard.');
  for (let i = 0; i < 40; i++) {
    try {
      const r = await call('/api/checkout/status', { session_id: id });
      if (r.ready) {
        say('You are in. Here is your key.', `ATP ${r.plan}, for ${r.devices} ${r.devices === 1 ? 'computer' : 'computers'}. ${limits(r.max_wpm, r.runs_per_day, r.max_scripts).join('. ')}.`);
        $('#key').textContent = r.key; $('#done').hidden = false; $('#copy').onclick = () => copy(r.key);
        return (await scene)?.celebrate('THANKYOU');
      }
    } catch (e) {
      if (e.status === 401) return say('Please sign in again.', 'Your payment is safe. Sign in and your key will be on your dashboard.');
      if (e.status === 404) return say('This checkout belongs to another account.', 'Sign in with the account you paid from to see the key.');
    }
    await new Promise((r) => setTimeout(r, i < 10 ? 1200 : 3000));
  }
  say('This is taking longer than usual.', 'If the payment went through, your key will appear on your dashboard. You will not be charged twice.');
}
wait();
}
