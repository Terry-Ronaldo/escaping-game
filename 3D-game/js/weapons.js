import * as THREE from 'three';
import { solidAt, floorOf } from './layout.js';
import { enemyHit, stunEnemy } from './enemy.js';
import { inv } from './items.js';

export const wGroup = new THREE.Group();
export const wh = { hit() {}, pop() {}, shot() {} };
const darts = [], zones = [];
const dGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.12, 8).rotateX(Math.PI / 2);
const dMat = new THREE.MeshStandardMaterial({ color: 0xe8742a, roughness: 0.8 });
const tGeo = new THREE.SphereGeometry(0.017, 8, 6);
const tMat = new THREE.MeshStandardMaterial({ color: 0xf5a64a, roughness: 0.8 });
const zGeo = new THREE.CircleGeometry(1.8, 28).rotateX(-Math.PI / 2);
const zMat = new THREE.MeshBasicMaterial({ color: 0x4fe0c0, transparent: true, opacity: 0.28, depthWrite: false });
const bGeo = new THREE.SphereGeometry(0.09, 10, 8);
const bMat = new THREE.MeshStandardMaterial({ color: 0xaaf5e6, transparent: true, opacity: 0.45, roughness: 0.1 });

export function fireDart(pos, dir) {
  if (inv.darts <= 0) return false;
  inv.darts--;
  const m = new THREE.Mesh(dGeo, dMat);
  const tip = new THREE.Mesh(tGeo, tMat);
  tip.position.z = 0.06;
  m.add(tip);
  const p = pos.clone().addScaledVector(dir, 0.5);
  m.position.copy(p);
  wGroup.add(m);
  darts.push({ m, p, v: dir.clone().multiplyScalar(24), life: 3 });
  wh.shot();
  return true;
}

export function throwJar(x, y, z, yaw) {
  if (inv.jars <= 0) return false;
  inv.jars--;
  const f = floorOf(y), fx = -Math.sin(yaw), fz = -Math.cos(yaw);
  let d = 0;
  while (d < 3.5 && !solidAt(x + fx * (d + 0.5), z + fz * (d + 0.5), f)) d += 0.5;
  const g = new THREE.Group(), bs = [];
  g.add(new THREE.Mesh(zGeo, zMat));
  for (let i = 0; i < 9; i++) {
    const b = new THREE.Mesh(bGeo, bMat), a = Math.random() * 6.28, r = Math.random() * 1.4;
    b.position.set(Math.cos(a) * r, 0.2, Math.sin(a) * r);
    b.scale.setScalar(0.5 + Math.random() * 1.2);
    g.add(b); bs.push(b);
  }
  const zx = x + fx * d, zz = z + fz * d;
  g.position.set(zx, y + 0.04, zz);
  wGroup.add(g);
  zones.push({ g, bs, x: zx, z: zz, f, t: 6 });
  wh.pop();
  return true;
}

export function slowAt(x, z, f) {
  for (const q of zones) if (q.f === f && Math.hypot(q.x - x, q.z - z) < 1.8) return true;
  return false;
}

export function updateWeapons(dt, t) {
  for (let i = darts.length - 1; i >= 0; i--) {
    const d = darts[i];
    let dead = false;
    d.life -= dt;
    for (let s = 0; s < 3 && !dead; s++) {
      const h = dt / 3;
      d.v.y -= 2.5 * h;
      d.p.addScaledVector(d.v, h);
      const f = floorOf(d.p.y);
      if (enemyHit(d.p.x, d.p.y, d.p.z, 0.05)) { stunEnemy(4); wh.hit(); dead = true; }
      else if (solidAt(d.p.x, d.p.z, f) || d.p.y < f * 4 + 0.02 || d.p.y > f * 4 + 3.9) dead = true;
    }
    if (dead || d.life <= 0) { wGroup.remove(d.m); darts.splice(i, 1); continue; }
    d.m.position.copy(d.p);
    d.m.lookAt(d.p.x + d.v.x, d.p.y + d.v.y, d.p.z + d.v.z);
  }
  for (let i = zones.length - 1; i >= 0; i--) {
    const q = zones[i];
    q.t -= dt;
    if (q.t <= 0) { wGroup.remove(q.g); zones.splice(i, 1); continue; }
    q.g.scale.setScalar(Math.min(1, q.t));
    q.bs.forEach((b, k) => { b.position.y = 0.15 + ((t * 0.45 + k * 0.31) % 1) * 1.1; });
  }
}

export function resetWeapons() {
  for (const d of darts) wGroup.remove(d.m);
  for (const q of zones) wGroup.remove(q.g);
  darts.length = 0;
  zones.length = 0;
}
