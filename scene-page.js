import { nav } from './nav.js';
import { createScene } from './scene.js';

export default async function scene_page() {
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const keys = Boolean(document.querySelector('[data-keys]'));
const scene = await createScene(document.querySelector('#scene'), { still, keys, word: document.querySelector('.word'), view: () => ({ travel: 0, dim: 0.42, word: 1 }) }).catch(() => null);
function celebrate(word) { [...word].forEach((c, i) => setTimeout(() => scene?.type(c, 1), 300 + i * 160)); }
if (!still && keys) setInterval(() => { if (!document.hidden) scene?.type('ETAOINSHRDLU'[Math.floor(Math.random() * 12)], 9); }, 1500);

return { scene, celebrate };
}
