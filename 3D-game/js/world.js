import * as THREE from 'three';
import { CELL, W, D, H, FLOORS, ROOMS, grid, doors, doorAt, stairOff } from './layout.js';

const B = {};
const bk = (m) => B[m] || (B[m] = { p: [], u: [], i: [] });
const UV = {
  y: (p) => [p[0] / 4, p[2] / 4],
  x: (p, b) => [p[0] / 4, (p[1] - b) / H],
  z: (p, b) => [p[2] / 4, (p[1] - b) / H]
};
function quad(m, pts, mode, b = 0) {
  const g = bk(m), o = g.p.length / 3;
  for (const p of pts) { g.p.push(p[0], p[1], p[2]); g.u.push(...UV[mode](p, b)); }
  g.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
}
const fy = (m, y, x0, z0, x1, z1, s) => {
  const p = [[x0, y, z0], [x0, y, z1], [x1, y, z1], [x1, y, z0]];
  quad(m, s > 0 ? p : p.reverse(), 'y');
};
const fx = (m, x, y0, y1, z0, z1, s, b) => {
  const p = [[x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1]];
  quad(m, s > 0 ? p : p.reverse(), 'z', b);
};
const fz = (m, z, y0, y1, x0, x1, s, b) => {
  const p = [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]];
  quad(m, s > 0 ? p : p.reverse(), 'x', b);
};
function box(m, x0, y0, z0, x1, y1, z1) {
  fy(m, y1, x0, z0, x1, z1, 1);
  fy(m, y0, x0, z0, x1, z1, -1);
  fx(m, x0, y0, y1, z0, z1, -1, y0);
  fx(m, x1, y0, y1, z0, z1, 1, y0);
  fz(m, z0, y0, y1, x0, x1, -1, y0);
  fz(m, z1, y0, y1, x0, x1, 1, y0);
}

const gv = (cx, cz) => (cx < 0 || cz < 0 || cx >= W || cz >= D ? 0 : grid[cz * W + cx]);
const isOpen = (cx, cz, k) => {
  const v = gv(cx, cz);
  return v === 1 || v === 3 || (v === 2 && !!doorAt((cx + .5) * CELL, (cz + .5) * CELL, k)) || (v === 4 && k === 0);
};
const DIRS = [[-1, 0], [1, 0], [0, -1], [0, 1]];
function sideWalls(cx, cz, k, y0, y1, m) {
  const x0 = cx * CELL, x1 = x0 + CELL, z0 = cz * CELL, z1 = z0 + CELL;
  for (const [dx, dz] of DIRS) {
    if (isOpen(cx + dx, cz + dz, k)) continue;
    if (dx < 0) fx(m, x0, y0, y1, z0, z1, 1, y0);
    else if (dx > 0) fx(m, x1, y0, y1, z0, z1, -1, y0);
    else if (dz < 0) fz(m, z0, y0, y1, x0, x1, 1, y0);
    else fz(m, z1, y0, y1, x0, x1, -1, y0);
  }
}

export const lamps = [];
function lamp(x, y, z, f) {
  box('lamp', x - .25, y - .12, z - .25, x + .25, y, z + .25);
  lamps.push({ x, y: y - .3, z, f });
}

export function buildWorld(M) {
  for (let cz = 0; cz < D; cz++) for (let cx = 0; cx < W; cx++) {
    const v = gv(cx, cz);
    if (!v) continue;
    const x0 = cx * CELL, x1 = x0 + CELL, z0 = cz * CELL, z1 = z0 + CELL;
    if (v === 3) {
      sideWalls(cx, cz, 0, 0, FLOORS * H, 'wall1');
      fy('ceil', FLOORS * H, x0, z0, x1, z1, -1);
      const off = stairOff(x0 + CELL / 2, z0 + CELL / 2);
      for (let k = 0; k < FLOORS - 1; k++) box('stair', x0, k * H + off - .3, z0, x1, k * H + off, z1);
      continue;
    }
    for (let k = 0; k < FLOORS; k++) {
      if (!isOpen(cx, cz, k)) continue;
      const y0 = k * H, y1 = y0 + H;
      if (v === 4) {
        fy('stone', 0, x0, z0, x1, z1, 1);
        sideWalls(cx, cz, 0, 0, H, 'stone');
        continue;
      }
      fy('floor' + k, y0, x0, z0, x1, z1, 1);
      fy('ceil', y1, x0, z0, x1, z1, -1);
      sideWalls(cx, cz, k, y0, y1, 'wall' + k);
      if (v === 2) {
        const d = doorAt(x0 + CELL / 2, z0 + CELL / 2, k);
        if (d && d.id !== 'gate') {
          fy('ceil', y0 + 2.4, x0, z0, x1, z1, -1);
          fz('wall' + k, z0, y0 + 2.4, y1, x0, x1, -1, y0);
          fz('wall' + k, z1, y0 + 2.4, y1, x0, x1, 1, y0);
        }
      }
    }
  }

  /* 灯位：每间房、走廊和楼梯口，后院另有一盏檐灯 */
  for (let k = 0; k < FLOORS; k++) {
    const y = (k + 1) * H;
    for (const r of ROOMS) lamp((r.r[0] + r.r[2]) / 2, y, (r.r[1] + r.r[3]) / 2, k);
    for (const x of [10, 19, 28]) { lamp(x, y, 6.75, k); lamp(x, y, 17.25, k); }
    for (const z of [10, 14]) { lamp(8.25, y, z, k); lamp(29.75, y, z, k); }
  }
  lamp(27.5, 3.4, 25, 0);

  const group = new THREE.Group();
  for (const key in B) {
    const g = B[key];
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(g.p, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(g.u, 2));
    geo.setIndex(g.i);
    geo.computeVertexNormals();
    group.add(new THREE.Mesh(geo, M[key]));
  }

  /* 门扇：以铰链侧为轴的枢轴组，打开时转 90 度 */
  for (const d of doors) {
    const [x0, z0, x1, z1] = d.r;
    const w = x1 - x0, hgt = d.id === 'gate' ? 2.6 : 2.4;
    const pivot = new THREE.Group();
    pivot.position.set(x0, d.f * H, (z0 + z1) / 2);
    const leaf = new THREE.Mesh(new THREE.BoxGeometry(w - .04, hgt, .1), d.id === 'gate' ? M.gate : M.door);
    leaf.position.set(w / 2, hgt / 2, 0);
    pivot.add(leaf);
    group.add(pivot);
    d.mesh = pivot;
  }
  return group;
}

export function updateDoors(dt) {
  for (const d of doors) {
    const target = d.open ? -Math.PI / 2 * .98 : 0;
    d.mesh.rotation.y += (target - d.mesh.rotation.y) * Math.min(1, dt * 8);
  }
}
