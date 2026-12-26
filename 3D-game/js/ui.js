import { ACTIONS, FIXED, settings, saveSettings, resetKeys, keyName } from './settings.js';

export const $ = (id) => document.getElementById(id);
const SCREENS = ['menu', 'mode', 'settings', 'pause', 'ending'];
const RESERVED = ['F11', 'Digit1', 'Digit2', 'Digit3', 'Digit4'];
const SL = [
  ['sens', 'sensVal', (v) => v.toFixed(2)],
  ['volume', 'volVal', (v) => Math.round(v * 100) + '%'],
  ['fov', 'fovVal', (v) => Math.round(v) + '°'],
  ['brightness', 'briVal', (v) => v.toFixed(2)]
];
let returnTo = 'menu';
let listening = null;

export function show(name) {
  for (const s of SCREENS) $('screen-' + s).classList.toggle('hidden', s !== name);
}
export function hideAll() {
  for (const s of SCREENS) $('screen-' + s).classList.add('hidden');
}

export function renderKeyTable() {
  const box = $('keyTable');
  box.innerHTML = '';
  for (const a of ACTIONS) {
    const row = document.createElement('div');
    row.className = 'krow';
    row.innerHTML = `<span>${a.label}</span>`;
    const b = document.createElement('button');
    b.className = 'kbtn';
    b.textContent = keyName(settings.keys[a.id]);
    b.onclick = () => { listening = a.id; renderKeyTable(); markWaiting(a.id); };
    b.dataset.a = a.id;
    row.appendChild(b);
    box.appendChild(row);
  }
  for (const [k, t] of FIXED) {
    const row = document.createElement('div');
    row.className = 'krow fixed';
    row.innerHTML = `<span>${t}</span><kbd>${k}</kbd>`;
    box.appendChild(row);
  }
}

function markWaiting(id) {
  const b = document.querySelector(`.kbtn[data-a='${id}']`);
  if (b) { b.textContent = '按下新按键……'; b.classList.add('wait'); }
}

function finishListen(code) {
  const id = listening;
  listening = null;
  if (code && code !== 'Escape' && !RESERVED.includes(code)) {
    const other = Object.keys(settings.keys).find((k) => k !== id && settings.keys[k] === code);
    if (other) settings.keys[other] = settings.keys[id];
    settings.keys[id] = code;
    saveSettings();
    document.dispatchEvent(new CustomEvent('settings-changed'));
  }
  renderKeyTable();
}

addEventListener('keydown', (e) => {
  if (!listening) return;
  e.preventDefault();
  e.stopPropagation();
  finishListen(e.code);
}, true);
addEventListener('mousedown', (e) => {
  if (!listening) return;
  e.preventDefault();
  e.stopPropagation();
  finishListen('Mouse' + e.button);
}, true);

function syncSettingsUI() {
  for (const [id, lab, f] of SL) {
    $(id).value = settings[id];
    $(lab).textContent = f(+settings[id]);
  }
  $('invertY').checked = settings.invertY;
  $('showTips').checked = settings.showTips;
  renderKeyTable();
}

export function openSettings(from) {
  returnTo = from;
  syncSettingsUI();
  show('settings');
}

export function initUI(cb) {
  $('btnPlay').onclick = () => show('mode');
  $('btnModeBack').onclick = () => show('menu');
  $('btnTutorial').onclick = () => cb.onStart('tutorial');
  $('btnDirect').onclick = () => cb.onStart('direct');
  $('btnSettings').onclick = () => openSettings('menu');
  $('btnQuit').onclick = () => { if (window.native) window.native.quit(); else window.close(); };
  $('btnCloseSettings').onclick = () => { listening = null; show(returnTo); };
  $('btnResetKeys').onclick = () => { resetKeys(); listening = null; renderKeyTable(); document.dispatchEvent(new CustomEvent('settings-changed')); };
  $('btnFullscreen').onclick = () => {
    if (window.native) { window.native.toggleFullscreen(); return; }
    if (document.fullscreenElement) document.exitFullscreen();
    else if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen();
  };
  $('btnResume').onclick = () => cb.onResume();
  $('btnPauseSettings').onclick = () => openSettings('pause');
  $('btnToMenu').onclick = () => cb.onToMenu();
  $('btnAgain').onclick = () => cb.onRestart();
  $('btnEndMenu').onclick = () => cb.onToMenu();
  for (const [id, lab, f] of SL) {
    $(id).oninput = (e) => {
      settings[id] = +e.target.value;
      $(lab).textContent = f(settings[id]);
      saveSettings();
      document.dispatchEvent(new CustomEvent('settings-changed'));
    };
  }
  $('invertY').onchange = (e) => { settings.invertY = e.target.checked; saveSettings(); };
  $('showTips').onchange = (e) => { settings.showTips = e.target.checked; saveSettings(); document.dispatchEvent(new CustomEvent('settings-changed')); };
  addEventListener('contextmenu', (e) => e.preventDefault());
}
