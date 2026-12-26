import * as THREE from 'three';
import { CELL, W, D, H, grid, ROOMS, SAFE, doorAt, stairOff, groundAt, floorOf, solidAt } from './layout.js';
import { hitProp } from './props.js';
import { player } from './player.js';
import { slowAt } from './weapons.js';

const N = W * D, L = 7;
const DX = [1, -1, 0, 0], DZ = [0, 0, 1, -1];
const walkA = new Uint8Array(L * N), hA = new Float32Array(L * N);
const dist = new Int16Array(L * N), queue = new Int32Array(L * N);
const SR = {};
for (let f = 0; f < 4; f++) SR[f] = ROOMS.find((q) => q.id === SAFE[f]).r;
export const inSafeRoom = (x, z, f) => { const r = SR[f]; return x >= r[0] && x <= r[2] && z >= r[1] && z <= r[3]; };
const inSafeZone = (x, z, f) => { const r = SR[f]; return x >= r[0] && x <= r[2] && z >= r[1] && z <= r[3] + 0.5; };

/* 导航层：0-3 为各层平地，4-6 为三段楼梯 */
export function refreshNav() {
  for (let l = 0; l < L; l++) for (let c = 0; c < N; c++) {
    const n = l * N + c, v = grid[c], cx = c % W, cz = (c / W) | 0;
    const x = (cx + 0.5) * CELL, z = (cz + 0.5) * CELL;
    hA[n] = l < 4 ? l * H : (l - 4) * H + stairOff(x, z);
    let ok = false;
    if (v) {
      if (l >= 4) ok = v === 3;
      else if (v === 1) ok = !inSafeZone(x, z, l) && !hitProp(x, z, l, 0.1);
      else if (v === 4) ok = l === 0;
      else if (v === 2) { const d = doorAt(x, z, l); ok = !!d && d.id !== 'gate' && !d.lock && !inSafeZone(x, z, l); }
    }
    walkA[n] = ok ? 1 : 0;
  }
}

function nodeAt(x, z, y) {
  const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL);
  if (cx < 0 || cz < 0 || cx >= W || cz >= D) return -1;
  const c = cz * W + cx;
  if (grid[c] === 3) {
    const o = stairOff(x, z);
    let best = 4, bd = 99;
    for (let k = 0; k < 3; k++) { const d = Math.abs(k * H + o - y); if (d < bd) { bd = d; best = 4 + k; } }
    return best * N + c;
  }
  return Math.max(0, Math.min(3, Math.round(y / H))) * N + c;
}

function bfs(goal) {
  dist.fill(-1);
  if (goal < 0 || !walkA[goal]) return false;
  let h = 0, t = 0;
  queue[t++] = goal; dist[goal] = 0;
  while (h < t) {
    const n = queue[h++], l = (n / N) | 0, c = n - l * N, cx = c % W, cz = (c / W) | 0, d = dist[n] + 1, hh = hA[n];
    for (let k = 0; k < 4; k++) {
      const nx = cx + DX[k], nz = cz + DZ[k];
      if (nx < 0 || nz < 0 || nx >= W || nz >= D) continue;
      const c2 = nz * W + nx, st = grid[c2] === 3;
      for (let l2 = st ? 4 : 0, le = st ? 7 : 4; l2 < le; l2++) {
        const n2 = l2 * N + c2;
        if (dist[n2] >= 0 || !walkA[n2] || Math.abs(hA[n2] - hh) > 0.6) continue;
        dist[n2] = d; queue[t++] = n2;
      }
    }
  }
  return true;
}

function pick(n) {
  const l = (n / N) | 0, c = n - l * N, cx = c % W, cz = (c / W) | 0, want = dist[n] - 1, hh = hA[n];
  for (let k = 0; k < 4; k++) {
    const nx = cx + DX[k], nz = cz + DZ[k];
    if (nx < 0 || nz < 0 || nx >= W || nz >= D) continue;
    const c2 = nz * W + nx, st = grid[c2] === 3;
    for (let l2 = st ? 4 : 0, le = st ? 7 : 4; l2 < le; l2++) {
      const n2 = l2 * N + c2;
      if (dist[n2] === want && walkA[n2] && Math.abs(hA[n2] - hh) <= 0.6) return n2;
    }
  }
  return -1;
}

export const enemy = { active: false, dummy: false, state: 'patrol', x: 0, y: 0, z: 0, yaw: 0, tn: -1, goal: -1, last: [0, 0, 0], loseT: 0, searchT: 0, stunT: 0, recalc: 0, wait: 0, retry: 0, hearCd: 0, walk: 0, stepN: 0, moving: false, mesh: null, parts: null };
const e = enemy;
export const eh = { sight() {}, caught() {}, door() {}, step() {} };

const PTS = [];
for (const [x, z] of [[8.25, 6.75], [19, 6.75], [29.75, 6.75], [8.25, 17.25], [19, 17.25], [29.75, 17.25], [8.25, 10.25], [8.25, 13.75], [29.75, 10.25], [29.75, 13.75], [27, 2.75], [23.5, 12], [11.25, 21.2], [19.25, 21.2], [27, 21.2], [14, 12]]) PTS.push([x, z]);

function setGoal(x, z, y) {
  e.goal = nodeAt(x, z, y);
  e.tn = -1;
  if (!bfs(e.goal)) e.goal = -1;
  return e.goal >= 0;
}
function pickPatrol() {
  const pf = floorOf(player.y);
  for (let t = 0; t < 14; t++) {
    const r = Math.random();
    let f = r < 0.5 ? pf : r < 0.75 ? Math.min(3, pf + 1) : Math.max(0, pf - 1);
    if (t > 6) f = (Math.random() * 4) | 0;
    const p = PTS[(Math.random() * PTS.length) | 0];
    if (setGoal(p[0], p[1], f * H)) { e.state = 'patrol'; return; }
  }
}

function walkPath(dt, speed) {
  if (e.wait > 0) { e.wait -= dt; return 'moving'; }
  if (e.tn < 0) {
    const n0 = nodeAt(e.x, e.z, e.y);
    if (n0 < 0 || dist[n0] < 0) return 'lost';
    if (dist[n0] === 0) return 'arrived';
    e.tn = pick(n0);
    if (e.tn < 0) return 'lost';
    const c = e.tn % N;
    if (grid[c] === 2) {
      const d = doorAt(((c % W) + 0.5) * CELL, (((c / W) | 0) + 0.5) * CELL, (e.tn / N) | 0);
      if (d && !d.open) { d.open = true; e.wait = 0.45; eh.door(d); return 'moving'; }
    }
  }
  const c = e.tn % N, tx = ((c % W) + 0.5) * CELL, tz = (((c / W) | 0) + 0.5) * CELL;
  const dx = tx - e.x, dz = tz - e.z, dl = Math.hypot(dx, dz), st = speed * dt;
  if (dl > 1e-4) e.yaw = Math.atan2(dx, dz);
  if (dl <= st) { e.x = tx; e.z = tz; e.tn = -1; } else { e.x += (dx / dl) * st; e.z += (dz / dl) * st; }
  e.y = groundAt(e.x, e.z, e.y);
  e.walk += Math.min(st, dl);
  e.moving = true;
  return 'moving';
}

function sees() {
  if (Math.abs(player.y - e.y) > 2.2) return false;
  const dx = player.x - e.x, dz = player.z - e.z, d = Math.hypot(dx, dz);
  if (d > 18) return false;
  if (d > 3 && (dx * Math.sin(e.yaw) + dz * Math.cos(e.yaw)) / d < 0.3) return false;
  const f = floorOf(e.y);
  for (let s = 0.5; s < d; s += 0.4) if (solidAt(e.x + (dx / d) * s, e.z + (dz / d) * s, f)) return false;
  return true;
}

export function updateEnemy(dt) {
  if (!e.active || !e.mesh) return;
  e.moving = false;
  if (e.stunT > 0) { e.stunT -= dt; animate(dt); return; }
  if (e.dummy) { animate(dt); return; }
  const pf = floorOf(player.y), safe = inSafeRoom(player.x, player.z, pf);
  const seen = !safe && sees();
  const dd = Math.hypot(player.x - e.x, player.z - e.z) + Math.abs(player.y - e.y) * 2.5;
  e.retry -= dt; e.hearCd -= dt; e.recalc -= dt;
  if (seen) {
    if (e.state !== 'chase') eh.sight();
    e.state = 'chase'; e.loseT = 0; e.last = [player.x, player.z, player.y];
    if (e.recalc <= 0) { e.recalc = 0.35; setGoal(player.x, player.z, player.y); }
  } else if (e.state === 'chase') {
    e.loseT += dt;
    if (e.loseT > 2.5) { e.state = 'search'; e.searchT = 8; setGoal(e.last[0], e.last[1], e.last[2]); }
  } else if (!safe && player.noise > 0 && dd < player.noise && e.hearCd <= 0) {
    e.hearCd = 0.8; e.state = 'search'; e.searchT = 8;
    setGoal(player.x, player.z, player.y);
  }
  if (!safe && dd < 1.0 && Math.abs(player.y - e.y) < 1.6) { eh.caught(); return; }

  const slow = slowAt(e.x, e.z, floorOf(e.y)) ? 2.5 / 4.6 : 1;
  const base = e.state === 'chase' ? 4.6 : e.state === 'search' ? 2.6 : 2.2;
  const res = walkPath(dt, base * slow);
  if (e.state === 'search') {
    e.searchT -= dt;
    if (res === 'arrived') e.yaw += dt * 1.2;
    if (e.searchT <= 0) pickPatrol();
  }
  if (res === 'arrived' && e.state === 'patrol') { e.wait = 1.2; pickPatrol(); }
  else if (res === 'lost' && e.retry <= 0) { e.retry = 0.6; if (e.state === 'chase') e.state = 'search', e.searchT = 4; pickPatrol(); }
  const s = Math.floor(e.walk / 1.15);
  if (s !== e.stepN) { e.stepN = s; eh.step(); }
  animate(dt);
}

function animate(dt) {
  const m = e.mesh, p = e.parts, stun = e.stunT > 0;
  m.position.set(e.x, e.y, e.z);
  let dy = e.yaw - m.rotation.y;
  while (dy > Math.PI) dy -= Math.PI * 2;
  while (dy < -Math.PI) dy += Math.PI * 2;
  m.rotation.y += dy * Math.min(1, dt * 10);
  const sw = e.moving ? Math.sin(e.walk * 3.2) * 0.7 : 0;
  p.legL.rotation.x = sw; p.legR.rotation.x = -sw;
  p.armL.rotation.x = stun ? -2.2 : -sw * 0.6;
  p.armR.rotation.x = stun ? -2.2 : sw * 0.6;
  p.body.rotation.x = stun ? -0.3 : 0;
}

const mt = (c) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9 });
export function buildEnemy() {
  const g = new THREE.Group(), body = new THREE.Group();
  g.add(body);
  const part = (par, geo, c, x, y, z) => { const m = new THREE.Mesh(geo, mt(c)); m.position.set(x, y, z); par.add(m); return m; };
  const limb = (x, y, h, r, c) => { const p = new THREE.Group(); p.position.set(x, y, 0); part(p, new THREE.CylinderGeometry(r, r, h, 8), c, 0, -h / 2, 0); body.add(p); return p; };
  const legL = limb(-0.12, 0.95, 0.95, 0.09, 0x2b221a), legR = limb(0.12, 0.95, 0.95, 0.09, 0x2b221a);
  for (const l of [legL, legR]) part(l, new THREE.CylinderGeometry(0.105, 0.115, 0.3, 8), 0x1b1b1b, 0, -0.8, 0.02);
  const armL = limb(-0.34, 1.42, 0.7, 0.065, 0x3b4226), armR = limb(0.34, 1.42, 0.7, 0.065, 0x3b4226);
  for (const a of [armL, armR]) part(a, new THREE.BoxGeometry(0.1, 0.12, 0.1), 0x6b5442, 0, -0.76, 0);
  part(body, new THREE.CylinderGeometry(0.27, 0.38, 1.0, 12), 0x3b4226, 0, 0.95, 0);
  part(body, new THREE.BoxGeometry(0.66, 0.16, 0.34), 0x3b4226, 0, 1.45, 0);
  const hood = part(body, new THREE.SphereGeometry(0.25, 12, 10), 0x2f361f, 0, 1.68, 0);
  hood.scale.set(1, 1.12, 1.1);
  part(body, new THREE.BoxGeometry(0.2, 0.22, 0.06), 0x0c0a08, 0, 1.64, 0.2);
  part(body, new THREE.BoxGeometry(0.34, 0.05, 0.3), 0x2f361f, 0, 1.82, 0.12);
  body.traverse((o) => { if (o.isMesh) o.castShadow = false; });
  e.mesh = g;
  e.parts = { legL, legR, armL, armR, body };
  g.visible = false;
  return g;
}

export function placeEnemy(x, z, f) {
  e.x = x; e.z = z; e.y = f * H; e.tn = -1; e.stunT = 0; e.wait = 0; e.loseT = 0; e.walk = 0;
  if (e.mesh) { e.mesh.position.set(x, e.y, z); e.mesh.visible = e.active; }
  if (e.active && !e.dummy) pickPatrol();
}
export function activateEnemy(on, dummy = false) {
  e.active = on; e.dummy = dummy;
  if (e.mesh) e.mesh.visible = on;
}
export const stunEnemy = (sec) => { e.stunT = sec; };
export function enemyHit(x, y, z, r = 0.1) {
  return e.active && Math.abs(x - e.x) < 0.42 + r && Math.abs(z - e.z) < 0.42 + r && y > e.y - 0.05 && y < e.y + 1.95;
}
export function enemyDistance() {
  if (!e.active) return 999;
  return Math.hypot(player.x - e.x, player.z - e.z) + Math.abs(player.y - e.y) * 2.5;
}
