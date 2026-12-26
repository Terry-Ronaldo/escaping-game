import { settings, saveSettings } from './settings.js';
import { $, show, hideAll, initUI } from './ui.js';
import { SPAWN, doors, floorOf } from './layout.js';
import { player, input, wasPressed, pressedCode, endFrame, clearInput, lockPointer, unlockPointer, resetPlayer, updatePlayer } from './player.js';
import { resetInv, resetPickups, updatePickups } from './items.js';
import { resetQuest, objective } from './quest.js';
import { resetWeapons, updateWeapons, wh } from './weapons.js';
import { enemy, eh, refreshNav, activateEnemy, placeEnemy, updateEnemy, enemyDistance, inSafeRoom } from './enemy.js';
import { updateDoors } from './world.js';
import { sfx, initAudio, setChase } from './audio.js';
import { toast, refreshHints, updateHud, drawMap } from './hud.js';
import { ui, initInteract, updateInteract, resetInteract } from './interact.js';
import { tut, tutFlag, startTutorial, endTutorial, updateTutorial } from './tutorial.js';

export const st = { playing: false, paused: false, ended: false, caught: false, mode: 'direct', t: 0, caughtN: 0, lastSafe: 0 };
const SAFE_SPOTS = [[11, 3.4], [19.5, 3.5], [21.5, 3.8], [22, 3.8]];
let cv = null, lastStepN = 0, mapT = 0;

export function initFlow(canvas) {
  cv = canvas;
  initUI({ onStart: startGame, onResume: resumeGame, onToMenu: toMenu, onRestart: () => startGame('direct') });
  initInteract();
  $('btnTutSkip').textContent = 'Tab 跳过教程';
  $('btnTutSkip').onclick = skipTutorial;
  document.addEventListener('lockchange', onLock);
  canvas.addEventListener('click', () => { if (st.playing && !st.paused && !st.ended && ui.quiz < 0 && !player.locked) lockPointer(canvas); });
  eh.sight = () => sfx.sting();
  eh.door = () => { if (enemyDistance() < 16) sfx.door(); };
  eh.step = () => sfx.enemyStep(enemyDistance());
  eh.caught = onCaught;
  wh.shot = () => sfx.shot();
  wh.hit = () => { sfx.hit(); tutFlag('hit'); };
  wh.pop = () => { sfx.pop(); tutFlag('jar'); };
  refreshHints();
}

export function startGame(mode) {
  initAudio();
  Object.assign(st, { playing: true, paused: false, ended: false, caught: false, mode, t: 0, caughtN: 0, lastSafe: 0 });
  hideAll();
  resetInv(); resetQuest(); resetPickups(); resetWeapons(); resetInteract();
  for (const d of doors) d.open = false;
  resetPlayer(SPAWN.x, SPAWN.z, SPAWN.f, SPAWN.yaw);
  endTutorial();
  activateEnemy(false);
  refreshNav();
  $('hud').classList.remove('hidden');
  $('mapPanel').classList.add('hidden');
  $('fade').style.opacity = 0;
  refreshHints();
  if (mode === 'tutorial') startTutorial();
  player.enabled = true;
  input.block = false;
  clearInput();
  lockPointer(cv);
  toast(mode === 'tutorial' ? '新手教程开始：跟着右上角的提示操作' : '你在前台醒来，树枝封死了正门。先看看登记簿', 4);
}

function pauseGame() {
  st.paused = true;
  input.block = true;
  clearInput();
  show('pause');
}

function resumeGame() {
  hideAll();
  st.paused = false;
  input.block = false;
  clearInput();
  lockPointer(cv);
}

function onLock() {
  if (player.locked || !st.playing || st.paused || st.ended || st.caught || ui.quiz >= 0) return;
  pauseGame();
}

function toMenu() {
  st.playing = false; st.paused = false;
  player.enabled = false;
  unlockPointer();
  resetInteract();
  endTutorial();
  setChase(false);
  $('hud').classList.add('hidden');
  $('mapPanel').classList.add('hidden');
  show('menu');
}

function finishTutorial() {
  settings.tutorialDone = true;
  saveSettings();
  startGame('direct');
  toast('教程完成，正式游戏开始。祝你好运', 4);
}

function skipTutorial() { startGame('direct'); }

function onCaught() {
  if (st.caught || st.ended || !st.playing) return;
  st.caught = true; st.caughtN++;
  player.enabled = false;
  sfx.caught();
  $('fade').style.opacity = 1;
  setTimeout(() => {
    if (!st.playing) return;
    const f = st.lastSafe, s = SAFE_SPOTS[f];
    resetPlayer(s[0], s[1], f, Math.PI);
    enemy.state = 'patrol';
    placeEnemy(29.75, 17.25, (f + 2) % 4);
    $('fade').style.opacity = 0;
    st.caught = false;
    player.enabled = !st.paused;
    toast('你被抓住了，回到了最近的安全房。答案和道具都还在', 4);
  }, 1100);
}

function win() {
  st.ended = true;
  player.enabled = false;
  setChase(false);
  sfx.win();
  unlockPointer();
  const m = Math.floor(st.t / 60), s = Math.floor(st.t % 60);
  $('endTitle').textContent = '你逃出来了';
  $('endText').textContent = '铁门在身后合上，雨声渐远，下山的小路亮着微光。';
  $('endStats').textContent = `用时 ${m} 分 ${String(s).padStart(2, '0')} 秒 · 被抓 ${st.caughtN} 次`;
  $('hud').classList.add('hidden');
  $('mapPanel').classList.add('hidden');
  show('ending');
}

export function tick(dt, t) {
  if (!st.playing || st.paused) { endFrame(); return; }
  dt = Math.min(dt, 0.05);
  st.t += dt;
  if (tut.active && pressedCode('Tab')) { skipTutorial(); endFrame(); return; }
  updatePlayer(dt);
  const f = floorOf(player.y);
  if (inSafeRoom(player.x, player.z, f)) st.lastSafe = f;
  const sn = Math.floor(player.bob / Math.PI);
  if (player.moving && sn !== lastStepN) sfx.step(player.sprinting);
  lastStepN = sn;
  updateInteract();
  updateEnemy(dt);
  updateWeapons(dt, t);
  updateDoors(dt);
  updatePickups(t);
  updateTutorial(dt, { toast, finish: finishTutorial });
  if (wasPressed('map') && ui.quiz < 0) $('mapPanel').classList.toggle('hidden');
  mapT -= dt;
  if (mapT <= 0 && !$('mapPanel').classList.contains('hidden')) { mapT = 0.12; drawMap(f); }
  setChase(enemy.active && !enemy.dummy && enemy.state === 'chase');
  updateHud(dt, objective());
  if (!st.ended && f === 0 && player.z > 31.55) win();
  endFrame();
}
