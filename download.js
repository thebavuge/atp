import { nav } from './nav.js';
import { $, el, site } from './site.js';

export default async function download() {
const FILES = {
  windows: ['Windows', 'Windows 10 or newer'], macArm: ['Mac with Apple silicon', 'M1 or newer, macOS 12 or newer'], macIntel: ['Mac with Intel', 'macOS 12 or newer'],
  linux: ['Linux', 'Ubuntu 22.04 or similar, with an Xorg session'], deb: ['Linux package', '.deb for Ubuntu and Debian'], all: ['Every installer in one file', 'To keep on a USB stick'],
};
const FIRST = {
  windows: ['Windows', 'If you see "Windows protected your PC", choose More info, then Run anyway.'],
  mac: ['Mac', 'If the first open is blocked, go to System Settings, Privacy & Security, and choose Open Anyway. ATP also asks for the Accessibility permission, which lets it type for you.'],
  linux: ['Linux', 'Allow the file to run as a program, or run: sh ATP-1.0-Linux.run'],
};
const ua = navigator.userAgent, phone = /Android|iPhone|iPad|iPod|Mobile/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1); // iPads call themselves Macs
const system = phone ? '' : /Windows/.test(ua) ? 'windows' : /Macintosh/.test(ua) ? 'mac' : /Linux|X11/.test(ua) ? 'linux' : '';
const { downloads } = await site;
const get = (id, main, text) => (downloads[id] ? el('a', { class: main ? 'btn' : 'btn line', href: downloads[id], 'aria-label': `Download for ${FILES[id][0]}` }, text || 'Download') : el('span', { class: 'soft' }, 'Not released yet'));

$('#fit').textContent = phone ? 'ATP is for computers. Open this page on your Windows, Mac or Linux computer to install it.'
  : system === 'mac' ? 'Not sure which Mac you have? Open the Apple menu and choose About This Mac. M1 or newer means Apple silicon.'
  : system ? `For ${FILES[system][1]}.` : 'Choose the version for your computer below.';
const mine = { windows: ['windows'], mac: ['macArm', 'macIntel'], linux: ['linux'] }[system] || [];
if (mine.some((id) => downloads[id])) $('#mine').append(...mine.map((id, i) => get(id, i === 0, `Download for ${FILES[id][0]}`)));
else if (mine.length) $('#mine').append(el('p', { class: 'note' }, 'ATP 1.0 is not released here yet.'));
$('#files').append(...Object.entries(FILES).map(([id, [name, note]]) => el('li', {}, el('div', {}, el('b', {}, name), el('div', { class: 'small soft' }, note)), get(id, false))));
const order = Object.keys(FIRST).sort((a, b) => (b === system) - (a === system));
if (!mine.length) $('#every').open = true;
$('#first').append(...order.slice(0, system ? 1 : 3).map((k) => el('p', {}, el('b', {}, `${FIRST[k][0]}. `), FIRST[k][1])));
}
