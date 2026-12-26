import * as THREE from 'three';

const INV0 = { key204: false, keyEquip: false, keyGate: false, fuse: false, flashlight: false, launcher: false, darts: 0, jars: 0, power: false, sel: 'flashlight' };
export const inv = { ...INV0 };
export function resetInv() { Object.assign(inv, INV0); }

const MC = {};
const mt = (c, o) => {
  const k = c + (o ? JSON.stringify(o) : '');
  return MC[k] || (MC[k] = new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, metalness: 0.1, ...o }));
};
const add = (g, geo, c, x, y, z, o, rot) => {
  const m = new THREE.Mesh(geo, mt(c, o));
  m.position.set(x, y, z);
  if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
  g.add(m);
  return m;
};
const BX = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const CY = (r, h, s = 14) => new THREE.CylinderGeometry(r, r, h, s);
const GL = { emissive: 0x6a5a30, emissiveIntensity: 0.6 };
const HZ = [0, 0, Math.PI / 2];

function key(g, head, tag, long) {
  const L = long ? 0.22 : 0.15;
  add(g, CY(0.011, L), head, L / 2 - 0.02, 0.014, 0, { metalness: 0.7 }, HZ);
  add(g, new THREE.TorusGeometry(0.03, 0.009, 8, 16), head, -0.04, 0.014, 0, { metalness: 0.7 }, [Math.PI / 2, 0, 0]);
  add(g, BX(0.055, 0.012, 0.035), tag, -0.1, 0.01, 0.01, long ? null : GL);
  add(g, BX(0.03, 0.012, 0.03), head, L - 0.03, 0.014, -0.02, { metalness: 0.7 });
}

/* 单位：米；原点在模型底面中心 */
export function makeModel(kind) {
  const g = new THREE.Group();
  switch (kind) {
    case 'card':
      add(g, BX(0.26, 0.012, 0.18), 0xf2e6c8, 0, 0.006, 0, GL);
      add(g, BX(0.2, 0.002, 0.012), 0x7a5a30, 0, 0.013, -0.03);
      add(g, BX(0.14, 0.002, 0.012), 0x7a5a30, 0, 0.013, 0.01);
      break;
    case 'drawer':
      add(g, BX(0.5, 0.2, 0.05), 0x9d7a2e, 0, 0.1, 0, { metalness: 0.5 });
      add(g, CY(0.025, 0.04), 0xd9b457, 0, 0.1, 0.04, { metalness: 0.7 }, [Math.PI / 2, 0, 0]);
      break;
    case 'enamel':
      add(g, BX(0.3, 0.14, 0.2), 0x7d93a3, 0, 0.07, 0);
      add(g, BX(0.32, 0.04, 0.22), 0x9fb2bf, 0, 0.16, 0);
      break;
    case 'iron':
      add(g, BX(0.42, 0.24, 0.26), 0x24362c, 0, 0.12, 0);
      add(g, BX(0.44, 0.03, 0.28), 0x8a7a3a, 0, 0.255, 0, { metalness: 0.6 });
      add(g, BX(0.06, 0.1, 0.02), 0xc7a24a, 0, 0.14, 0.135, { metalness: 0.7 });
      break;
    case 'cabinet':
      add(g, BX(0.7, 0.9, 0.12), 0x4a2f1b, 0, 0.45, 0);
      for (let i = 0; i < 6; i++) add(g, BX(0.04, 0.08, 0.03), 0xc9a24a, -0.25 + (i % 3) * 0.25, 0.3 + Math.floor(i / 3) * 0.3, 0.075, { metalness: 0.7 });
      break;
    case 'ebox': {
      add(g, BX(0.55, 0.7, 0.12), 0x59625e, 0, 0.35, 0, { metalness: 0.5 });
      add(g, BX(0.4, 0.3, 0.02), 0x2c3430, 0, 0.42, 0.07);
      g.userData.led = add(g, new THREE.SphereGeometry(0.035, 10, 8), 0xff3a2a, 0.17, 0.6, 0.08, { emissive: 0xff3a2a, emissiveIntensity: 1.4 });
      break;
    }
    case 'keyGold': key(g, 0xcfa43a, 0xc9a24a); break;
    case 'keyTeal': key(g, 0xc4c8cc, 0x2f8a78); break;
    case 'keyIron': key(g, 0x5d6166, 0x2f4a36, true); break;
    case 'fuse':
      add(g, CY(0.022, 0.13), 0xece7dc, 0, 0.025, 0, null, HZ);
      add(g, CY(0.025, 0.025), 0x888b8e, 0.07, 0.025, 0, { metalness: 0.7 }, HZ);
      add(g, CY(0.025, 0.025), 0x888b8e, -0.07, 0.025, 0, { metalness: 0.7 }, HZ);
      break;
    case 'flashlight':
      add(g, CY(0.035, 0.2), 0xe8742a, 0, 0.04, 0, null, HZ);
      add(g, CY(0.048, 0.05), 0x2b2b2b, 0.11, 0.04, 0, null, HZ);
      add(g, CY(0.03, 0.01), 0xfff3c8, 0.14, 0.04, 0, { emissive: 0xffe9a0, emissiveIntensity: 0.8 }, HZ);
      break;
    case 'launcher':
      add(g, BX(0.26, 0.09, 0.05), 0xe8e6e0, 0, 0.1, 0);
      add(g, BX(0.1, 0.09, 0.055), 0xe8742a, 0.14, 0.105, 0);
      add(g, BX(0.05, 0.1, 0.045), 0x33302c, -0.06, 0.03, 0);
      add(g, BX(0.2, 0.02, 0.056), 0xe8742a, -0.02, 0.16, 0);
      break;
    case 'dart':
      add(g, CY(0.013, 0.1), 0xe8742a, 0, 0.02, 0, null, HZ);
      add(g, new THREE.SphereGeometry(0.014, 8, 6), 0xf5a64a, 0.05, 0.02, 0);
      break;
    case 'jar':
      add(g, CY(0.055, 0.11), 0x4fc9b0, 0, 0.055, 0, { transparent: true, opacity: 0.7, roughness: 0.1 });
      add(g, CY(0.045, 0.03), 0xe8dcc0, 0, 0.125, 0);
      break;
    default: add(g, BX(0.1, 0.1, 0.1), 0xffffff, 0, 0.05, 0);
  }
  return g;
}

export const PICKUPS = [
  { id: 'launcher', kind: 'launcher', p: [17.8, 1.0, 22.25], msg: '拿到软弹发射器（1 发软弹）', give() { inv.launcher = true; inv.darts += 1; inv.sel = 'launcher'; } },
  { id: 'flash', kind: 'flashlight', p: [24.6, 5.12, 11.5], msg: '拿到手电筒，按手电键开关', give() { inv.flashlight = true; } },
  { id: 'dart1', kind: 'dart', p: [21.5, 4.9, 12.6], msg: '拿到 1 发软弹', give() { inv.darts += 1; } },
  { id: 'jar2', kind: 'jar', p: [27, 8.95, 22.25], msg: '拿到泡泡罐', give() { inv.jars += 1; } },
  { id: 'jar3', kind: 'jar', p: [27, 12.95, 21.4], msg: '拿到泡泡罐', give() { inv.jars += 1; } }
];

export function buildPickups() {
  const group = new THREE.Group();
  for (const p of PICKUPS) {
    const m = makeModel(p.kind);
    m.scale.setScalar(1.6);
    p.mesh = m;
    p.taken = false;
    p.f = Math.floor((p.p[1] + 0.3) / 4);
    m.position.set(p.p[0], p.p[1], p.p[2]);
    group.add(m);
  }
  return { group, list: PICKUPS };
}

export function resetPickups() {
  for (const p of PICKUPS) { p.taken = false; p.mesh.visible = true; }
}

export function updatePickups(t) {
  PICKUPS.forEach((p, i) => {
    if (p.taken) return;
    p.mesh.rotation.y = t * 1.2;
    p.mesh.position.y = p.p[1] + Math.sin(t * 2 + i) * 0.03;
  });
}
