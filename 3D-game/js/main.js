import * as THREE from 'three';
import { settings } from './settings.js';
import { $, show } from './ui.js';
import { makeMaterials } from './textures.js';
import { buildWorld, lamps } from './world.js';
import { buildProps } from './props.js';
import { buildPickups, makeModel, inv } from './items.js';
import { buildQuest } from './quest.js';
import { buildEnemy } from './enemy.js';
import { wGroup } from './weapons.js';
import { player, applyCamera } from './player.js';
import { setVolume, updateAudio } from './audio.js';
import { refreshHints } from './hud.js';
import { lightOn } from './interact.js';
import { initFlow, tick, st, startGame } from './flow.js';

addEventListener('error', (e) => { const t = $('loadTxt'); if (t) t.textContent = '出错了：' + e.message; console.error(e.error || e.message); });

/* ===== 渲染器与场景 ===== */
const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = settings.brightness;
$('stage').appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0b0d12);
scene.fog = new THREE.FogExp2(0x0b0d12, 0.04);
const camera = new THREE.PerspectiveCamera(settings.fov, innerWidth / innerHeight, 0.05, 120);
scene.add(camera);
scene.add(new THREE.HemisphereLight(0xb8c8e0, 0x3a2a1c, 0.6));

/* ===== 模型 ===== */
const M = makeMaterials();
scene.add(buildWorld(M));
scene.add(buildProps());
scene.add(buildPickups().group);
scene.add(buildQuest());
scene.add(buildEnemy());
scene.add(wGroup);

/* ===== 灯光：最近的 6 盏吊灯 + 手电筒 ===== */
const pool = [];
for (let i = 0; i < 6; i++) {
  const l = new THREE.PointLight(0xffd59a, 17, 14, 2);
  l.position.set(0, -50, 0);
  scene.add(l);
  pool.push(l);
}
let lt = 0;
function updateLights(dt) {
  lt -= dt;
  if (lt > 0) return;
  lt = 0.12;
  const py = player.y + 1.6;
  const sc = lamps.map((l) => ({ l, d: (l.x - player.x) ** 2 + ((l.y - py) * 2.2) ** 2 + (l.z - player.z) ** 2 }));
  sc.sort((a, b) => a.d - b.d);
  pool.forEach((p, i) => p.position.set(sc[i].l.x, sc[i].l.y, sc[i].l.z));
}
const spot = new THREE.SpotLight(0xfff0cc, 0, 20, Math.PI / 6, 0.5, 2);
spot.position.set(0.15, -0.1, 0);
const spotTarget = new THREE.Object3D();
spotTarget.position.set(0, 0, -5);
camera.add(spot, spotTarget);
spot.target = spotTarget;

/* ===== 手持道具 ===== */
const held = new THREE.Group();
held.position.set(0.26, -0.24, -0.5);
camera.add(held);
let heldSel = '';
function updateHeld() {
  if (heldSel !== inv.sel) {
    heldSel = inv.sel;
    held.clear();
    if (inv.sel === 'flashlight' || inv.sel === 'launcher' || inv.sel === 'jar') {
      const m = makeModel(inv.sel);
      if (inv.sel === 'jar') { m.scale.setScalar(2.2); m.position.y = -0.06; }
      else { m.scale.setScalar(1.9); m.rotation.y = Math.PI / 2; }
      held.add(m);
    }
  }
  held.position.y = -0.24 + (player.moving ? Math.sin(player.bob) * 0.01 : 0);
  spot.intensity = lightOn.on && inv.flashlight ? 90 : 0;
}

/* ===== 设置联动与窗口 ===== */
function applySettings() {
  camera.fov = settings.fov;
  camera.updateProjectionMatrix();
  renderer.toneMappingExposure = settings.brightness;
  setVolume(settings.volume);
  refreshHints();
}
document.addEventListener('settings-changed', applySettings);
addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});
addEventListener('keydown', (e) => { if (e.code === 'F11' && window.native) { e.preventDefault(); window.native.toggleFullscreen(); } });

initFlow(renderer.domElement);
setVolume(settings.volume);
window.__rn = { st, player, inv, startGame };

/* ===== 主循环 ===== */
let last = performance.now();
function loop(now) {
  requestAnimationFrame(loop);
  const dt = Math.min(0.1, (now - last) / 1000);
  last = now;
  tick(dt, now / 1000);
  if (st.playing) {
    applyCamera(camera);
    updateLights(dt);
    updateHeld();
    updateAudio(dt, !st.paused);
    renderer.render(scene, camera);
  }
}
requestAnimationFrame(loop);

$('loadBar').style.width = '100%';
setTimeout(() => { $('loader').classList.add('gone'); show('menu'); }, 300);
