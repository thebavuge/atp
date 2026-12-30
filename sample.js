// Stands in for the server in this preview. It keeps made-up data in memory and forgets it on reload.
const PLANS = [{"id":"basic","name":"Basic","price":500,"devices":1,"maxWpm":60,"runsPerDay":5,"maxScripts":1,"maxProcesses":1,"maxSteps":5,"maxDocuments":1,"features":["typing","scripts","profiles","stats","automation"],"tagline":"Everyday typing, handled."},{"id":"plus","name":"Plus","price":1500,"devices":2,"maxWpm":120,"runsPerDay":25,"maxScripts":5,"maxProcesses":5,"maxSteps":25,"maxDocuments":5,"features":["typing","scripts","profiles","stats","automation","slides","natural_timing","typos","variables","long_scripts"],"tagline":"With a natural rhythm."},{"id":"pro","name":"Pro","price":3000,"devices":3,"maxWpm":null,"runsPerDay":null,"maxScripts":null,"maxProcesses":null,"maxSteps":null,"maxDocuments":null,"features":["typing","scripts","profiles","stats","automation","slides","natural_timing","typos","variables","long_scripts","queue","schedule","data_merge","realism_full"],"tagline":"Everything, with no limits."}]; const COMPARE = [{"group":"Limits","rows":[{"id":"speed","name":"Words a minute","values":["40","60","120","Unlimited"]},{"id":"runs","name":"Runs a day","values":["3","5","25","Unlimited"]},{"id":"saved","name":"Saved scripts","values":["1","1","5","Unlimited"]},{"id":"length","name":"Characters in a script","values":["10,000","10,000","100,000","100,000"]},{"id":"computers","name":"Computers","values":["1","1","2","3"]}]},{"group":"Realism","rows":[{"id":"rhythm","name":"Uneven rhythm, drifting speed and pauses","values":[false,false,true,true]},{"id":"typos","name":"Typos that get corrected","values":[false,false,true,true]},{"id":"full","name":"Finger travel, late corrections, warming up and tiring","values":[false,false,false,true]}]},{"group":"Automation","rows":[{"id":"processes","name":"Saved processes","values":[false,"1","5","Unlimited"]},{"id":"steps","name":"Steps in each","values":[false,"5","25","Unlimited"]},{"id":"documents","name":"Documents in one go","values":[false,"1","5","Unlimited"]}]},{"group":"Writing","rows":[{"id":"scripts","name":"Scripts with waits, keys and repeats","values":[true,true,true,true]},{"id":"variables","name":"Blanks to fill in, such as names and dates","values":[false,false,true,true]},{"id":"slides","name":"Slide decks","values":[false,false,true,true]},{"id":"data","name":"One script for every row of a spreadsheet","values":[false,false,false,true]}]},{"group":"Running","rows":[{"id":"profiles","name":"Speed profiles","values":[false,true,true,true]},{"id":"stats","name":"Typing history and stats","values":[false,true,true,true]},{"id":"queue","name":"Several scripts in a row","values":[false,false,false,true]},{"id":"schedule","name":"Start at a set time","values":[false,false,false,true]}]}];
const now = () => Math.floor(Date.now() / 1000), DAY = 86400;
const fail = (status, code, message) => { throw Object.assign(new Error(message), { status, code }); };
let user = null, keys = [], trialAt = 0, pending = null, checkout = null, n = 0;
// Sample keys hold letters that real keys never use, so none can be mistaken for a working one.
const newKey = () => `ATP-SAMPL-EONLY-DEMO0-${String(++n).padStart(5, '0')}`;
const plan = (id) => PLANS.find((p) => p.id === id);
const TRIAL = { maxWpm: 40, runsPerDay: 3, maxScripts: 1 };
const caps = (id) => { const p = id === 'trial' ? TRIAL : plan(id); return { max_wpm: p.maxWpm, runs_per_day: p.runsPerDay, max_scripts: p.maxScripts }; };
const live = (l) => l.status !== 'revoked' && l.status !== 'ended' && l.expires_at > now();
const paid = () => keys.find((l) => l.kind === 'paid' && live(l));
const pc = (name, ago) => ({ id: name, name, added_at: now() - ago });
const add = (id, devices = []) => keys.unshift({ id: `lic_${++n}`, key: newKey(), kind: id === 'trial' ? 'trial' : 'paid', plan: id, status: 'active', expires_at: now() + (id === 'trial' ? 1 : 30) * DAY, cancel_at: null, devices, runs: devices.length ? 9 : 0 });
export function signInSample() { user = { email: 'sam@example.com' }; keys = []; add('plus', [pc('Windows computer', 1500), pc('Mac', 2 * DAY)]); }
const mine = () => user || fail(401, 'signed_out', 'Please sign in first.');
const find = (id) => keys.find((l) => l.id === id);
const limit = (l) => (l.plan === 'trial' ? 1 : plan(l.plan).devices);

const ROUTES = {
  '/api/site': () => ({ user, google: true, apple: true, plans: PLANS, compare: COMPARE, trial: TRIAL, downloads: Object.fromEntries(['windows', 'macArm', 'macIntel', 'linux', 'deb', 'all'].map((k) => [k, 'sample:' + k])) }),
  '/api/auth/signup': (b) => { pending = 'signup'; return { challenge: 'sample', email: b.email }; },
  '/api/auth/login': (b) => { pending = 'login'; return { challenge: 'sample', email: b.email }; },
  '/api/auth/forgot': (b) => { pending = 'login'; return { challenge: 'sample', email: b.email }; },
  '/api/auth/verify': () => { if (pending === 'signup') { user = { email: 'sam@example.com' }; keys = []; trialAt = 0; } else signInSample(); return { ok: true }; },
  '/api/auth/reset': () => { signInSample(); return { ok: true }; },
  '/api/auth/resend': () => ({ ok: true }),
  '/api/auth/logout': () => { user = null; return { ok: true }; },
  '/api/auth/logout-all': () => { user = null; return { ok: true }; },
  '/api/account/delete': (b) => { if (b.email.trim().toLowerCase() !== mine().email) fail(400, 'bad_request', 'Type the email on this account to confirm.'); if (paid()) fail(409, 'has_plan', 'Your plan is still running. Cancel it under Manage billing, and delete the account once it has ended.'); user = null; keys = []; return { ok: true }; },
  '/api/dashboard': () => ({ email: mine().email, billing: true, licenses: keys.filter((l) => l.kind === 'paid' || live(l)).map(({ key, ...l }) => ({ ...l, plan_name: l.plan === 'trial' ? 'Temporary' : plan(l.plan).name, live: live(l), max_devices: limit(l), ...caps(l.plan), runs_used_today: l.runs, resets_at: (Math.floor(now() / DAY) + 1) * DAY })),
    trial: { available: !paid() && !trialAt, next_at: trialAt ? trialAt + 7 * DAY : null, has_plan: Boolean(paid()) } }),
  '/api/keys/reveal': (b) => ({ key: find(b.license).key }),
  '/api/keys/replace': (b) => { const l = find(b.license); l.key = newKey(); l.devices = []; return { key: l.key }; },
  '/api/keys/remove-device': (b) => { const l = find(b.license); l.devices = l.devices.filter((d) => d.id !== b.device); return { ok: true }; },
  '/api/trial/start': () => { mine(); return { gate: 'sample', wait: 5 }; },
  '/api/trial/claim': () => { trialAt = now(); add('trial'); return { key: keys[0].key, expires_at: keys[0].expires_at }; },
  '/api/checkout': (b) => { mine(); if (paid()) fail(409, 'has_plan', 'You already have a plan. You can switch it from your dashboard.'); checkout = { plan: b.plan, done: false }; return { url: '/dev/checkout?session_id=sample' }; },
  '/api/dev/pay': () => { if (!checkout || checkout.done) fail(400, 'bad_request', 'Choose a plan first.'); checkout.done = true; add(checkout.plan); checkout.lic = keys[0]; return { url: '/success?session_id=sample' }; },
  '/api/checkout/status': () => { mine(); if (!checkout?.done) return { ready: false }; const p = plan(checkout.lic.plan); return { ready: true, key: checkout.lic.key, plan: p.name, devices: p.devices, ...caps(p.id) }; },
  '/api/billing/portal': () => ({ url: '/dev/billing' }),
  '/api/dev/change': (b) => {
    const l = paid() || fail(400, 'bad_request', 'There is no active sample plan.');
    if (plan(b.action)) { l.plan = b.action; l.cancel_at = null; } else if (b.action === 'cancel') l.cancel_at = l.expires_at; else { l.status = b.action === 'refund' ? 'revoked' : 'ended'; l.expires_at = now(); }
    return { url: '/dashboard' };
  },
};
export async function sample(path, body) { await new Promise((r) => setTimeout(r, 180)); return structuredClone(ROUTES[path](body)); }
