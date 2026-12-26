/* 楼层数据：四层共用同一个 38 x 32 米的 0.5 米网格
 * 格值：0 实体墙 / 1 平地 / 2 门洞 / 3 楼梯格 / 4 后院（仅一层）
 */
export const CELL = 0.5, W = 76, D = 64, H = 4, FLOORS = 4, MID = 38;
export const grid = new Uint8Array(W * D);
const R = (m) => Math.round(m / CELL);
const at = (cx, cz) => cz * W + cx;

export function carve(x0, z0, x1, z1, v = 1) {
  for (let cz = R(z0); cz < R(z1); cz++)
    for (let cx = R(x0); cx < R(x1); cx++) grid[at(cx, cz)] = v;
}

export const FLOOR_NAMES = ['1F', '2F', '3F', '4F'];

/* 房间顺序：N1 N2 N3 M1 M2 S1 S2 S3 */
export const ROOMS = [
  { id: 'N1', r: [7.5, 0.5, 15, 5] },
  { id: 'N2', r: [15.5, 0.5, 23, 5] },
  { id: 'N3', r: [23.5, 0.5, 30.5, 5] },
  { id: 'M1', r: [10, 8.5, 18.5, 15.5] },
  { id: 'M2', r: [19, 8.5, 28, 15.5] },
  { id: 'S1', r: [7.5, 19, 15, 23.5] },
  { id: 'S2', r: [15.5, 19, 23, 23.5] },
  { id: 'S3', r: [23.5, 19, 30.5, 23.5] }
];

export const ROOM_NAMES = [
  ['前台', '餐厅', '大堂', '厨房', '洗衣房', '封堵正门', '器材柜', '后院出口'],
  ['201', '204', '206', '客房休息区', '布草间', '205', '阅读角', '207'],
  ['储藏室', '阅读室', '陈列间', '设备间', '值班室', '员工休息室', '消防前室', '配件柜'],
  ['观景台', '电台室', '阁楼储物', '展陈区', '晒台', '茶水间', '木箱间', '小露台']
];

/* 带答题卡的安全房：每层的房间序号 */
export const SAFE = { 0: 'N1', 1: 'N2', 2: 'N2', 3: 'N2' };

for (const r of ROOMS) carve(...r.r);
carve(7, 5.5, 31, 8);
carve(7, 16, 31, 18.5);
carve(7, 5.5, 9.5, 18.5);
carve(28.5, 5.5, 31, 18.5);

/* 东西两座 U 形楼梯：下行进口 z 9~11.5，上楼出口 z 12.5~15，中间梯井墙 */
for (const mir of [false, true]) {
  const c = (a, z0, b, z1, v) => {
    const p = mir ? MID - b : a, q = mir ? MID - a : b;
    carve(p, z0, q, z1, v);
  };
  c(1, 9, 2, 15, 3);
  c(2, 9, 6, 11.5, 3);
  c(2, 12.5, 6, 15, 3);
  c(6, 9, 7, 11.5, 1);
  c(6, 12.5, 7, 15, 1);
}

/* 后院（一层）与铁门外的小路 */
carve(20, 24, 36, 31, 4);
carve(26, 31.5, 29, 32, 4);

export const DOOR_DEFS = [
  { id: 'N1', r: [10.5, 5, 11.5, 5.5], ax: 'x' },
  { id: 'N2', r: [18.5, 5, 19.5, 5.5], ax: 'x' },
  { id: 'N3', r: [26.5, 5, 27.5, 5.5], ax: 'x' },
  { id: 'S1', r: [10.5, 18.5, 11.5, 19], ax: 'x' },
  { id: 'S2', r: [18.5, 18.5, 19.5, 19], ax: 'x' },
  { id: 'S3', r: [26.5, 18.5, 27.5, 19], ax: 'x' },
  { id: 'M1', r: [13.5, 8, 14.5, 8.5], ax: 'x' },
  { id: 'M2', r: [22.5, 15.5, 23.5, 16], ax: 'x' },
  { id: 'back', r: [26.5, 23.5, 27.5, 24], ax: 'x', f0: true },
  { id: 'gate', r: [26, 31, 29, 31.5], ax: 'x', f0: true }
];
for (const d of DOOR_DEFS) carve(...d.r, 2);

/* 上锁的门：楼层序号:门 id -> 需要的钥匙 */
export const LOCKS = { '1:N2': 'key204', '2:M1': 'keyEquip', '0:gate': 'keyGate' };

export const doors = [];
const doorByCell = new Map();
for (let f = 0; f < FLOORS; f++) {
  for (const d of DOOR_DEFS) {
    if (d.f0 && f > 0) continue;
    const o = { key: f + ':' + d.id, f, id: d.id, r: d.r, ax: d.ax, open: false, lock: LOCKS[f + ':' + d.id] || null, mesh: null, t: 0 };
    doors.push(o);
    for (let cz = R(d.r[1]); cz < R(d.r[3]); cz++)
      for (let cx = R(d.r[0]); cx < R(d.r[2]); cx++) doorByCell.set(at(cx, cz) + ':' + f, o);
  }
}

export const usable = (v, f) => v === 1 || v === 2 || v === 3 || (v === 4 && f === 0);
export const cellAt = (x, z) => {
  const cx = Math.floor(x / CELL), cz = Math.floor(z / CELL);
  return (cx < 0 || cz < 0 || cx >= W || cz >= D) ? 0 : grid[at(cx, cz)];
};
export const doorAt = (x, z, f) => doorByCell.get(at(Math.floor(x / CELL), Math.floor(z / CELL)) + ':' + f);

/* 水平碰撞：点是否落在实体里（关着的门也算实体） */
export function solidAt(x, z, f) {
  const v = cellAt(x, z);
  if (v === 0) return true;
  if (v === 2) { const d = doorAt(x, z, f); return !d || !d.open; }
  if (v === 4 && f > 0) return true;
  return false;
}

/* 楼梯格内相对本层的高度：u 为到所在楼梯井外侧墙的距离（东梯镜像） */
export function stairOff(x, z) {
  const u = x < MID / 2 ? x : MID - x;
  if (u < 2) return H / 2;
  if (z < 12) return (6 - u) / 4 * (H / 2);
  return H / 2 + (u - 2) / 4 * (H / 2);
}

/* 脚下高度：在允许上台阶的范围内取最高的可站面 */
export function groundAt(x, z, feet) {
  const v = cellAt(x, z);
  let best = -1e9, low = 1e9;
  const lim = feet + 0.55;
  const add = (h) => { low = Math.min(low, h); if (h <= lim && h > best) best = h; };
  if (v === 3) { const o = stairOff(x, z); for (let k = 0; k < 3; k++) add(k * H + o); }
  else if (v) for (let k = 0; k < FLOORS; k++) if (usable(v, k)) add(k * H);
  return best > -1e8 ? best : (low < 1e8 ? low : feet);
}

export const floorOf = (y) => Math.max(0, Math.min(FLOORS - 1, Math.floor((y + 0.3) / H)));
export const SPAWN = { x: 11, z: 3.4, f: 0, yaw: 0 };
