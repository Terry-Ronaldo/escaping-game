import { settings } from './settings.js';
import { solidAt, groundAt, floorOf, SPAWN } from './layout.js';
import { hitProp } from './props.js';

export const player = { x: SPAWN.x, y: 0, z: SPAWN.z, vy: 0, yaw: 0, pitch: 0, stamina: 1, tired: false, locked: false, enabled: false, noise: 0, moving: false, sprinting: false, bob: 0 };
export const input = { block: true };
const down = new Set(), pressed = new Set();
export const isDown = (a) => down.has(settings.keys[a]);
export const wasPressed = (a) => pressed.has(settings.keys[a]);
export const pressedCode = (c) => pressed.has(c);
export const endFrame = () => pressed.clear();
export function clearInput() { down.clear(); pressed.clear(); }

addEventListener('keydown', (e) => {
  if (input.block) return;
  if (e.repeat) { e.preventDefault(); return; }
  down.add(e.code);
  pressed.add(e.code);
  if (e.code === 'Tab' || e.code === 'Space') e.preventDefault();
});
addEventListener('keyup', (e) => { down.delete(e.code); });
addEventListener('mousedown', (e) => {
  if (input.block || !player.locked) return;
  const c = 'Mouse' + e.button;
  down.add(c);
  pressed.add(c);
});
addEventListener('mouseup', (e) => { down.delete('Mouse' + e.button); });
addEventListener('mousemove', (e) => {
  if (input.block || !player.locked) return;
  const k = 0.0022 * settings.sens;
  player.yaw -= e.movementX * k;
  player.pitch -= e.movementY * k * (settings.invertY ? -1 : 1);
  player.pitch = Math.max(-1.45, Math.min(1.45, player.pitch));
});
document.addEventListener('pointerlockchange', () => {
  player.locked = !!document.pointerLockElement;
  document.dispatchEvent(new CustomEvent('lockchange'));
});
export function lockPointer(el) {
  try { const p = el.requestPointerLock(); if (p && p.catch) p.catch(() => {}); } catch (e) { /* ignore */ }
}
export function unlockPointer() {
  if (document.pointerLockElement) document.exitPointerLock();
}

export function resetPlayer(x, z, f, yaw) {
  Object.assign(player, { x, z, y: f * 4, vy: 0, yaw, pitch: 0, stamina: 1, tired: false, noise: 0, moving: false, sprinting: false });
}

const R = 0.28;
function blocked(x, z, f) {
  return solidAt(x - R, z - R, f) || solidAt(x + R, z - R, f) || solidAt(x - R, z + R, f) || solidAt(x + R, z + R, f) || hitProp(x, z, f, R);
}

export function updatePlayer(dt) {
  if (!player.enabled) return;
  dt = Math.min(dt, 0.05);
  const f = floorOf(player.y);
  const mx = (isDown('right') ? 1 : 0) - (isDown('left') ? 1 : 0);
  const mz = (isDown('forward') ? 1 : 0) - (isDown('back') ? 1 : 0);
  const want = mx !== 0 || mz !== 0;
  const spr = want && isDown('sprint') && !player.tired && player.stamina > 0;
  player.sprinting = spr;
  player.moving = want;
  if (spr) player.stamina = Math.max(0, player.stamina - dt * 0.2);
  else player.stamina = Math.min(1, player.stamina + dt * (want ? 0.12 : 0.22));
  if (player.stamina <= 0) player.tired = true;
  if (player.tired && player.stamina > 0.3) player.tired = false;
  const sp = spr ? 4.4 : 2.8;
  if (want) {
    const l = Math.hypot(mx, mz);
    const s = Math.sin(player.yaw), c = Math.cos(player.yaw);
    const dx = (-s * mz + c * mx) / l * sp * dt;
    const dz = (-c * mz - s * mx) / l * sp * dt;
    if (!blocked(player.x + dx, player.z, f)) player.x += dx;
    if (!blocked(player.x, player.z + dz, f)) player.z += dz;
    player.bob += dt * sp * 2.2;
  }
  player.noise = want ? (spr ? 14 : 7) : 0;
  const g = groundAt(player.x, player.z, player.y);
  if (g >= player.y - 0.02) {
    player.vy = 0;
    player.y += (g - player.y) * Math.min(1, dt * 18);
  } else {
    player.vy -= 18 * dt;
    player.y = Math.max(g, player.y + player.vy * dt);
  }
}

export function applyCamera(cam) {
  const bob = player.moving ? Math.sin(player.bob) * (player.sprinting ? 0.045 : 0.025) : 0;
  cam.position.set(player.x, player.y + 1.6 + bob, player.z);
  cam.rotation.order = 'YXZ';
  cam.rotation.set(player.pitch, player.yaw, 0);
}
