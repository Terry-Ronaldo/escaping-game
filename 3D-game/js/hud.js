import { settings, keyName } from './settings.js';
import { inv, PICKUPS } from './items.js';
import { FLOOR_NAMES, ROOM_NAMES, ROOMS, grid, W, D, doors, floorOf, cellAt } from './layout.js';
import { nodes, qs } from './quest.js';
import { player } from './player.js';
import { enemy } from './enemy.js';
import { $ } from './ui.js';

let toastT = 0, lastInv = '', lastTag = '', lastObj = '', lastPrompt = null;
const k = (a) => keyName(settings.keys[a]);

export function toast(msg, sec = 3.4) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.remove('hidden');
  toastT = sec;
}

export function setPrompt(txt) {
  if (txt === lastPrompt) return;
  lastPrompt = txt;
  const p = $('prompt');
  if (!txt) p.classList.add('hidden');
  else { p.textContent = txt; p.classList.remove('hidden'); }
}

export function refreshHints() {
  $('keyHints').innerHTML = settings.showTips
    ? `${k('forward')} ${k('left')} ${k('back')} ${k('right')} 移动 · ${k('sprint')} 冲刺 · ${k('interact')} 交互<br>${k('flashlight')} 手电 · ${k('fire')} 使用手持 · ${k('bubble')} 泡泡罐 · ${k('map')} 路线图 · Esc 暂停`
    : '';
}

const KEYS = [['key204', '204 钥匙'], ['keyEquip', '设备钥匙'], ['fuse', '保险丝'], ['keyGate', '铁门钥匙']];
const HANDS = [['flashlight', '1', '手电筒'], ['launcher', '2', '软弹枪'], ['jar', '3', '泡泡罐'], ['none', '4', '空手']];
const have = (id) => id === 'flashlight' ? inv.flashlight : id === 'launcher' ? inv.launcher : id === 'jar' ? inv.jars > 0 : true;
const cnt = (id) => id === 'launcher' ? inv.darts : id === 'jar' ? inv.jars : '';

function renderInv() {
  let h = '';
  for (const [id, t] of KEYS) if (inv[id]) h += `<div class='slot on'>${t}</div>`;
  for (const [id, n, t] of HANDS) h += `<div class='slot${inv.sel === id ? ' on' : ''}' style='${have(id) ? '' : 'opacity:.3'}'><i>${n}</i>${t}<s>${cnt(id)}</s></div>`;
  if (h !== lastInv) { lastInv = h; $('inv').innerHTML = h; }
}

export function updateHud(dt, obj) {
  if (toastT > 0) { toastT -= dt; if (toastT <= 0) $('toast').classList.add('hidden'); }
  const f = floorOf(player.y), v = cellAt(player.x, player.z);
  let name = '走廊';
  if (v === 3) name = '楼梯';
  else if (v === 4) name = '后院';
  else ROOMS.forEach((r, i) => { const q = r.r; if (player.x >= q[0] && player.x <= q[2] && player.z >= q[1] && player.z <= q[3]) name = ROOM_NAMES[f][i]; });
  const tag = FLOOR_NAMES[f] + ' · ' + name;
  if (tag !== lastTag) { lastTag = tag; $('floorTag').textContent = tag; }
  if (obj !== lastObj) { lastObj = obj; $('objText').textContent = obj; }
  const bar = $('staminaBar');
  bar.style.width = (player.stamina * 100).toFixed(0) + '%';
  bar.style.background = player.tired ? '#c0503a' : '';
  $('chaseWarn').classList.toggle('hidden', !(enemy.active && !enemy.dummy && enemy.state === 'chase'));
  renderInv();
}

export function drawMap(f) {
  const c = $('mapCanvas'), g = c.getContext('2d');
  const s = Math.min(c.width / (W * 0.5), c.height / (D * 0.5)), cs = 0.5 * s;
  const ox = (c.width - W * cs) / 2, oz = (c.height - D * cs) / 2;
  $('mapTitle').textContent = FLOOR_NAMES[f] + ' 路线图';
  g.fillStyle = '#0d0f14';
  g.fillRect(0, 0, c.width, c.height);
  for (let cz = 0; cz < D; cz++) for (let cx = 0; cx < W; cx++) {
    const v = grid[cz * W + cx];
    if (!v || v === 2 || (v === 4 && f > 0)) continue;
    g.fillStyle = v === 3 ? '#4a6a7a' : v === 4 ? '#3a3f3a' : '#3b3326';
    g.fillRect(ox + cx * cs, oz + cz * cs, cs + 0.5, cs + 0.5);
  }
  for (const d of doors) {
    if (d.f !== f) continue;
    g.fillStyle = d.lock && !inv[d.lock] ? '#c0503a' : '#e8a951';
    g.fillRect(ox + d.r[0] * s, oz + d.r[1] * s, (d.r[2] - d.r[0]) * s, Math.max(3, (d.r[3] - d.r[1]) * s));
  }
  g.font = '10px sans-serif';
  g.textAlign = 'center';
  g.fillStyle = '#d8c8a8';
  ROOMS.forEach((r, i) => g.fillText(ROOM_NAMES[f][i], ox + (r.r[0] + r.r[2]) / 2 * s, oz + (r.r[1] + r.r[3]) / 2 * s));
  g.fillStyle = '#8fb0c4';
  g.fillText('主梯', ox + 4 * s, oz + 12 * s);
  g.fillText('服务梯', ox + 34 * s, oz + 12 * s);
  g.font = '13px sans-serif';
  for (const n of nodes) if (n.f === f && n.kind === 'card') { g.fillStyle = qs.solved[n.quiz] ? '#777' : '#6fa8dc'; g.fillText('◆', ox + n.p[0] * s, oz + n.p[2] * s + 4); }
  g.fillStyle = '#e8742a';
  for (const p of PICKUPS) if (p.f === f && !p.taken) g.fillText('■', ox + p.p[0] * s, oz + p.p[2] * s + 4);
  if (f === 0) { g.fillStyle = '#6fdc8c'; g.fillText('↗', ox + 27.5 * s, oz + 30.5 * s); }
  if (floorOf(player.y) === f) {
    g.save();
    g.translate(ox + player.x * s, oz + player.z * s);
    g.rotate(-player.yaw);
    g.fillStyle = '#ff5a4a';
    g.beginPath(); g.moveTo(0, -7); g.lineTo(5, 6); g.lineTo(-5, 6); g.closePath(); g.fill();
    g.restore();
  }
}
