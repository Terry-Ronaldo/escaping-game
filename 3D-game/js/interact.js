import * as THREE from 'three';
import { settings, keyName } from './settings.js';
import { player, input, wasPressed, pressedCode, clearInput, lockPointer, unlockPointer } from './player.js';
import { inv, PICKUPS } from './items.js';
import { doors, floorOf, H } from './layout.js';
import { nodes, qs, QUIZ, nodeText, useNode, tryDoor, checkAnswer, solveQuiz } from './quest.js';
import { fireDart, throwJar } from './weapons.js';
import { enemy, activateEnemy, placeEnemy } from './enemy.js';
import { toast, setPrompt } from './hud.js';
import { sfx } from './audio.js';
import { tut, tutFlag } from './tutorial.js';
import { $ } from './ui.js';

export const ui = { quiz: -1 };
export const lightOn = { on: false };
const ORDER = ['flashlight', 'launcher', 'jar', 'none'];
const NAMES = { launcher: '软弹发射器', flashlight: '手电筒', dart: '软弹', jar: '泡泡罐' };
const has = (id) => id === 'flashlight' ? inv.flashlight : id === 'launcher' ? inv.launcher : id === 'jar' ? inv.jars > 0 : true;
const fw = new THREE.Vector3(), tmp = new THREE.Vector3(), eye = new THREE.Vector3();
let focus = null;

function startChase() {
  if (tut.active || enemy.active) return;
  qs.started = true;
  activateEnemy(true, false);
  placeEnemy(29.75, 6.75, 0);
}

const api = {
  quiz: (i) => openQuiz(i),
  toast,
  pick: () => sfx.pick(),
  got: (id) => { if (id === 'key204') startChase(); else if (id === 'power') sfx.power(); },
  door: () => { sfx.door(); tutFlag('door'); }
};

function aim() {
  const cp = Math.cos(player.pitch);
  fw.set(-Math.sin(player.yaw) * cp, Math.sin(player.pitch), -Math.cos(player.yaw) * cp);
  eye.set(player.x, player.y + 1.6, player.z);
}

function takePickup(p) {
  p.taken = true;
  p.mesh.visible = false;
  p.give();
  toast(p.msg);
  sfx.pick();
}

function updateFocus() {
  focus = null;
  if (!player.enabled || ui.quiz >= 0) { setPrompt(null); return; }
  aim();
  const f = floorOf(player.y);
  let best = 1e9;
  const test = (x, y, z, r, label, act) => {
    tmp.set(x - eye.x, y - eye.y, z - eye.z);
    const d = tmp.length();
    if (d > r) return;
    const dot = d > 0.01 ? tmp.dot(fw) / d : 1;
    if (dot < 0.55 && d > 0.9) return;
    const sc = d - dot * 1.6;
    if (sc < best) { best = sc; focus = { label, act }; }
  };
  for (const n of nodes) {
    if (n.f !== f) continue;
    const t = nodeText(n);
    if (t) test(n.p[0], n.p[1] + 0.1, n.p[2], n.r, t, () => useNode(n, api));
  }
  for (const p of PICKUPS) if (!p.taken && p.f === f) test(p.p[0], p.p[1] + 0.1, p.p[2], 2.4, '拾取' + NAMES[p.kind], () => takePickup(p));
  for (const d of doors) {
    if (d.f !== f) continue;
    const name = d.id === 'gate' ? '后院铁门' : '房门';
    const label = d.open ? '关上' + name : (d.lock && !inv[d.lock]) || (d.id === 'gate' && !inv.power) ? '打开' + name + '（锁着）' : '打开' + name;
    test((d.r[0] + d.r[2]) / 2, f * H + 1.1, (d.r[1] + d.r[3]) / 2, 2.3, label, () => tryDoor(d, api));
  }
  setPrompt(focus ? `${keyName(settings.keys.interact)} · ${focus.label}` : null);
}

function cycle(dir) {
  let i = ORDER.indexOf(inv.sel);
  for (let n = 0; n < 4; n++) {
    i = (i + dir + 4) % 4;
    if (has(ORDER[i])) { inv.sel = ORDER[i]; return; }
  }
}

function toggleLight() {
  if (!inv.flashlight) { toast('还没有手电筒'); return; }
  lightOn.on = !lightOn.on;
  sfx.click();
}

function useHand() {
  aim();
  if (inv.sel === 'launcher') { if (!fireDart(eye.clone(), fw.clone())) toast('没有软弹了'); }
  else if (inv.sel === 'jar') { if (!throwJar(player.x, player.y, player.z, player.yaw)) toast('没有泡泡罐了'); }
  else if (inv.sel === 'flashlight') toggleLight();
}

export function updateInteract() {
  updateFocus();
  if (!player.enabled || ui.quiz >= 0) return;
  if (!has(inv.sel)) inv.sel = 'none';
  ORDER.forEach((id, i) => { if (pressedCode('Digit' + (i + 1)) && has(id)) inv.sel = id; });
  if (wasPressed('interact') && focus) focus.act();
  if (wasPressed('flashlight')) toggleLight();
  if (wasPressed('fire')) useHand();
  if (wasPressed('bubble')) { if (!throwJar(player.x, player.y, player.z, player.yaw)) toast('没有泡泡罐了'); }
}

export function openQuiz(i) {
  ui.quiz = i;
  tutFlag('quiz');
  const q = QUIZ[i];
  $('quizLoc').textContent = q.loc;
  $('quizQ').textContent = q.q;
  $('quizMsg').textContent = qs.solved[i] ? '已经解答过了：' + q.ans[0] : '';
  $('quizMsg').className = qs.solved[i] ? 'good' : '';
  $('quiz').classList.remove('hidden');
  input.block = true;
  clearInput();
  unlockPointer();
  setTimeout(() => $('quizInput').focus(), 30);
  sfx.click();
}

export function closeQuiz() {
  if (ui.quiz < 0) return;
  ui.quiz = -1;
  $('quiz').classList.add('hidden');
  $('quizInput').blur();
  input.block = false;
  clearInput();
  lockPointer(document.querySelector('#stage canvas'));
}

function submit() {
  const i = ui.quiz;
  if (i < 0) return;
  if (checkAnswer(i, $('quizInput').value)) {
    solveQuiz(i);
    $('quizMsg').textContent = QUIZ[i].ok;
    $('quizMsg').className = 'good';
    $('quizInput').value = '';
    sfx.ok();
    setTimeout(() => { if (ui.quiz === i) closeQuiz(); }, 1500);
  } else {
    $('quizMsg').textContent = '不对，再想想。答错不会受罚，可以重试，也可以展开提示。';
    $('quizMsg').className = 'bad';
    sfx.bad();
  }
}

export function resetInteract() {
  ui.quiz = -1;
  lightOn.on = false;
  $('quiz').classList.add('hidden');
  $('quizInput').value = '';
  setPrompt(null);
}

export function initInteract() {
  $('quizSubmit').onclick = submit;
  $('quizClose').onclick = closeQuiz;
  $('quizHintBtn').onclick = () => {
    if (ui.quiz < 0) return;
    $('quizMsg').textContent = '提示：' + QUIZ[ui.quiz].hint;
    $('quizMsg').className = '';
    $('quizInput').focus();
  };
  addEventListener('wheel', (e) => { if (player.enabled && player.locked && ui.quiz < 0) cycle(e.deltaY > 0 ? 1 : -1); }, { passive: true });
  addEventListener('keydown', (e) => {
    if (ui.quiz < 0) return;
    if (e.code === 'Escape') { e.preventDefault(); closeQuiz(); }
    else if (e.code === 'Enter' && !e.isComposing && e.keyCode !== 229) { e.preventDefault(); submit(); }
  });
}
