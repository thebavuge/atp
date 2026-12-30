import { PAGES } from './pages.js';
import { nav } from './nav.js';
import { mount, toast } from './site.js';
import home from './home.js';
import scene_page from './scene-page.js';
import auth from './auth.js';
import pricing from './pricing.js';
import dashboard from './dashboard.js';
import success from './success.js';
import free_key from './free-key.js';
import download from './download.js';
import dev from './dev.js';
import features from './features.js';
import guides from './guides.js';
const RUN = { 'home': home, 'scene-page': scene_page, 'auth': auth, 'pricing': pricing, 'dashboard': dashboard, 'success': success, 'free-key': free_key, 'download': download, 'dev': dev, 'features': features, 'guides': guides };
const name = (path) => (path === '/' ? 'home' : 'view-' + path.slice(1).replace('/', '-'));
const byName = Object.fromEntries(Object.keys(PAGES).map((p) => [name(p), p]));
let silent = false;
nav.show = () => {
  const [title, body, script] = PAGES[nav.pathname] || PAGES['/404'];
  document.title = title;
  document.querySelector('main').outerHTML = body;
  document.querySelector('#scene').replaceWith(Object.assign(document.createElement('canvas'), { id: 'scene', ariaHidden: 'true' }));
  document.documentElement.classList.remove('has-scene', 'menu-open');
  const menu = document.querySelector('.menu-btn'); menu.textContent = 'Menu'; menu.setAttribute('aria-expanded', 'false');
  scrollTo({ top: 0, behavior: 'instant' });
  const want = '#' + name(nav.pathname);
  if (location.hash !== want && !(want === '#home' && !location.hash)) { silent = true; location.hash = want; setTimeout(() => { silent = false; }, 60); }
  mount();
  window.pageScene = nav.pathname === '/' ? null : RUN['scene-page']().catch(() => null);
  if (script) RUN[script]().catch((e) => { console.error(e); toast('This sample page hit a problem. Please reload.'); });
};
addEventListener('hashchange', () => { if (!silent) { const p = location.hash ? byName[location.hash.slice(1)] : '/'; if (p && p !== nav.pathname) nav.assign(p); } });
addEventListener('click', (e) => {
  const a = e.target.closest('a[href]'); if (!a) return;
  const to = a.getAttribute('href'); e.preventDefault();
  if (to === '#main') return document.querySelector('main').scrollIntoView();
  if (to.startsWith('#')) return document.querySelector(to)?.scrollIntoView({ behavior: 'smooth' });
  const social = /^\/auth\/(google|apple)\//.exec(to);
  if (social) { sampleSocial(social[1]); return; }
  if (to.startsWith('/')) nav.assign(to); else toast('Downloads work once ATP 1.0 is released on the live site.');
});
import { signInSample } from './sample.js';
function sampleSocial(p) { signInSample(); toast(`On the live site, ${p === 'google' ? 'Google' : 'Apple'} opens here. You are signed in as a sample customer.`); nav.assign('/dashboard'); }
nav.pathname = byName[location.hash.slice(1)] || '/';
nav.show();
