import * as THREE from 'three';

const rnd = (a, b) => a + Math.random() * (b - a);
function mk(size, fn) {
  const c = document.createElement('canvas');
  c.width = c.height = size;
  fn(c.getContext('2d'), size, size);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}
function speck(g, w, h, n, a) {
  for (let i = 0; i < n; i++) {
    const v = rnd(0, 255) | 0;
    g.fillStyle = `rgba(${v},${v},${v},${a})`;
    g.fillRect(rnd(0, w), rnd(0, h), rnd(1, 4), rnd(1, 4));
  }
}
const planks = (b, vr) => (g, w, h) => {
  const rows = 8, ph = h / rows;
  for (let r = 0; r < rows; r++) {
    let x = rnd(-60, 0);
    while (x < w) {
      const len = rnd(90, 200), k = rnd(-vr, vr);
      g.fillStyle = `rgb(${(b[0] + k) | 0},${(b[1] + k * .7) | 0},${(b[2] + k * .5) | 0})`;
      g.fillRect(x, r * ph, len, ph);
      g.fillStyle = 'rgba(0,0,0,.45)';
      g.fillRect(x, r * ph, len, 2);
      g.fillRect(x, r * ph, 2, ph);
      x += len;
    }
  }
  speck(g, w, h, 900, .06);
};
const tiles = (g, w, h) => {
  const n = 4, s = w / n;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
    const k = rnd(-12, 12);
    g.fillStyle = `rgb(${(88 + k) | 0},${(104 + k) | 0},${(92 + k) | 0})`;
    g.fillRect(i * s, j * s, s, s);
  }
  g.strokeStyle = 'rgba(0,0,0,.5)';
  g.lineWidth = 3;
  for (let i = 0; i <= n; i++) {
    g.beginPath();
    g.moveTo(i * s, 0); g.lineTo(i * s, h);
    g.moveTo(0, i * s); g.lineTo(w, i * s);
    g.stroke();
  }
  speck(g, w, h, 800, .07);
};
/* 墙面下部的深色木护墙：贴图覆盖 4 米层高，护墙约 1.1 米 */
const wain = (g, w, h) => {
  g.fillStyle = '#4a2f1b';
  g.fillRect(0, h * .73, w, h * .27);
  g.fillStyle = '#2b1a0e';
  g.fillRect(0, h * .73, w, 4);
  for (let x = 0; x < w; x += w / 8) g.fillRect(x, h * .73, 2, h * .27);
};
const plaster = (base) => (g, w, h) => {
  g.fillStyle = base;
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 60; i++) {
    const x = rnd(0, w), y = rnd(0, h * .75), r = rnd(6, 20);
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${rnd(70, 110) | 0},${rnd(50, 70) | 0},30,${rnd(.04, .09)})`);
    gr.addColorStop(1, 'rgba(80,60,30,0)');
    g.fillStyle = gr;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  speck(g, w, h, 700, .05);
  wain(g, w, h);
};
const brick = (g, w, h) => {
  g.fillStyle = '#2f3a33';
  g.fillRect(0, 0, w, h);
  const bh = h / 16, bw = w / 6;
  for (let r = 0; r < 16; r++) for (let c = -1; c < 6; c++) {
    const k = rnd(-10, 10);
    g.fillStyle = `rgb(${(74 + k) | 0},${(92 + k) | 0},${(78 + k) | 0})`;
    g.fillRect(c * bw + (r % 2 ? bw / 2 : 0) + 1, r * bh + 1, bw - 2, bh - 2);
  }
  speck(g, w, h, 800, .06);
  wain(g, w, h);
};
const stone = (g, w, h) => {
  g.fillStyle = '#3d3f3f';
  g.fillRect(0, 0, w, h);
  for (let i = 0; i < 70; i++) {
    const k = rnd(-18, 18), s = rnd(26, 50);
    g.fillStyle = `rgb(${(96 + k) | 0},${(98 + k) | 0},${(98 + k) | 0})`;
    g.fillRect(rnd(0, w), rnd(0, h), s, s * rnd(.6, 1));
  }
  speck(g, w, h, 900, .08);
};

export function makeMaterials() {
  const std = (map, o = {}) => new THREE.MeshStandardMaterial({ map, roughness: .85, metalness: 0, ...o });
  return {
    floor0: std(mk(256, planks([108, 68, 38], 16)), { roughness: .55 }),
    floor1: std(mk(256, planks([122, 80, 48], 16)), { roughness: .6 }),
    floor2: std(mk(256, tiles), { roughness: .5 }),
    floor3: std(mk(256, planks([96, 60, 34], 20)), { roughness: .55 }),
    wall0: std(mk(256, plaster('#c4ad84'))),
    wall1: std(mk(256, plaster('#cfc3ab'))),
    wall2: std(mk(256, brick)),
    wall3: std(mk(256, plaster('#b79f7c'))),
    ceil: std(mk(256, planks([64, 40, 24], 10))),
    stone: std(mk(256, stone), { roughness: .4 }),
    stair: std(mk(256, planks([120, 80, 48], 14))),
    lamp: new THREE.MeshBasicMaterial({ color: 0xffe2a8 }),
    door: std(null, { color: 0x6b4426, roughness: .7 }),
    gate: std(null, { color: 0x4b5a50, roughness: .5, metalness: .6 })
  };
}
