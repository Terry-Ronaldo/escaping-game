import * as THREE from 'three';
import { makeModel, inv } from './items.js';
import { player } from './player.js';

export const QUIZ = [
  { loc: '1F · 前台登记簿', q: '什么东西明明是你的，别人却比你更常用？', ans: ['名字', '姓名', '我的名字', '我的姓名'], hint: '别人想叫住你时常用它。', ok: '答对了。柜台下的黄铜抽屉弹开了锁。' },
  { loc: '2F · 204 梳妆台', q: '什么东西长满了牙齿，却从来不咬人，每天还要在头发上走一趟？', ans: ['梳子', '发梳', '木梳'], hint: '梳妆台上常能找到。', ok: '答对了。梳妆台上的搪瓷盒扣子松开了。' },
  { loc: '3F · 阅读室', q: '什么东西一旦被你说出名字，它就会被打破？', ans: ['沉默', '安静', '寂静', '静默'], hint: '想想你开口之前，房间是什么状态。', ok: '答对了。设备间里的墨绿铁盒解锁了。' },
  { loc: '4F · 电台室', q: '什么东西有四条腿却不会走路，你一坐上去，它就在背后支持你？', ans: ['椅子', '靠背椅', '座椅'], hint: '看一眼电台桌前。', ok: '答对了。电台旁的钥匙柜弹开了锁扣。' }
];

export const qs = { solved: [false, false, false, false], done: {}, started: false };
const mk = (id, f, kind, p, o = {}) => ({ id, f, kind, p, home: p.slice(), scale: 1, r: 2.4, ...o });

export const nodes = [
  mk('card0', 0, 'card', [10, 1.1, 1.4], { quiz: 0, scale: 1.6 }),
  mk('drawer', 0, 'drawer', [9.3, 0.55, 1.83], { need: 0, give: 'key204', label: '黄铜抽屉', scale: 1.2, msg: '抽屉里是一把圆头黄铜钥匙：204 客房钥匙。远处隐约传来雨靴声……' }),
  mk('branch', 0, 'info', [13.6, 0.3, 22], { msg: '粗树枝横在正门外，被山雨刮倒后封死了出口。后院铁门才是唯一的出路。' }),
  mk('card1', 1, 'card', [20.5, 4.85, 0.85], { quiz: 1, scale: 1.2 }),
  mk('enamel', 1, 'enamel', [21.0, 4.85, 0.85], { need: 1, give: 'keyEquip', label: '搪瓷盒', scale: 0.9, msg: '搪瓷盒里是一把带青绿标签的短钥匙：三层设备间钥匙。' }),
  mk('card2', 2, 'card', [18.5, 8.75, 2.5], { quiz: 2, scale: 1.5 }),
  mk('iron', 2, 'iron', [17.2, 9.4, 10.15], { need: 2, give: 'fuse', label: '墨绿铁盒', msg: '铁盒里躺着一根白瓷备用保险丝。把它装进旁边的游戏电箱。' }),
  mk('ebox', 2, 'ebox', [15.2, 9.3, 8.62], { scale: 1.3 }),
  mk('card3', 3, 'card', [18.5, 12.9, 1.65], { quiz: 3, scale: 1.4 }),
  mk('cabinet', 3, 'cabinet', [21.6, 13.0, 1.17], { need: 3, give: 'keyGate', label: '钥匙柜', scale: 1.2, msg: '柜子里挂着系墨绿布环的长柄铁门钥匙。回到一层的后院去吧。' })
];

const LOCK_MSG = {
  key204: '房门锁着，需要 204 客房钥匙（圆头黄铜钥匙）',
  keyEquip: '设备间锁着，需要设备间钥匙（青绿标签）',
  keyGate: '后院铁门锁着，需要长柄铁门钥匙'
};

export function buildQuest() {
  const g = new THREE.Group();
  for (const n of nodes) {
    if (n.kind === 'info') continue;
    const m = makeModel(n.kind);
    m.scale.setScalar(n.scale);
    m.position.set(n.p[0], n.p[1], n.p[2]);
    n.mesh = m;
    if (n.kind === 'ebox') { const led = m.userData.led; led.material = led.material.clone(); n.led = led; }
    g.add(m);
  }
  const br = new THREE.Group(), bm = new THREE.MeshStandardMaterial({ color: 0x4a3524, roughness: 1 });
  const log = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 2.2, 8), bm);
  log.rotation.z = Math.PI / 2;
  const twig = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.04, 0.9, 6), bm);
  twig.rotation.set(0.5, 0, 1.2);
  twig.position.set(0.3, 0.12, 0.2);
  br.add(log, twig);
  br.position.set(13.6, 0.12, 22.4);
  br.rotation.y = 0.4;
  g.add(br);
  return g;
}

export function resetQuest() {
  qs.solved = [false, false, false, false];
  qs.done = {};
  qs.started = false;
  for (const n of nodes) {
    if (!n.mesh) continue;
    n.mesh.position.set(n.home[0], n.home[1], n.home[2]);
    n.mesh.rotation.set(0, 0, 0);
    if (n.led) { n.led.material.color.set(0xff3a2a); n.led.material.emissive.set(0xff3a2a); }
  }
}

export function nodeText(n) {
  if (n.kind === 'card') return qs.solved[n.quiz] ? '再看一遍题卡' : '查看题卡';
  if (n.kind === 'info') return '查看';
  if (qs.done[n.id]) return null;
  if (n.kind === 'ebox') return inv.fuse ? '装入备用保险丝' : '查看游戏电箱';
  return qs.solved[n.need] ? '打开' + n.label : n.label + '（锁着）';
}

export function useNode(n, api) {
  if (n.kind === 'card') { api.quiz(n.quiz); return; }
  if (n.kind === 'info') { api.toast(n.msg); return; }
  if (qs.done[n.id]) return;
  if (n.kind === 'ebox') {
    if (!inv.fuse) { api.toast('电箱的保险丝座是空的，红灯亮着。需要一根备用保险丝'); return; }
    inv.fuse = false; inv.power = true; qs.done[n.id] = true;
    n.led.material.color.set(0x38e060); n.led.material.emissive.set(0x38e060);
    api.toast('保险丝装好了，电箱亮起绿灯——后院门锁恢复供电');
    api.pick(); api.got('power');
    return;
  }
  if (!qs.solved[n.need]) { api.toast('锁着。找到对应的题卡，答对才能打开'); return; }
  qs.done[n.id] = true;
  inv[n.give] = true;
  if (n.id === 'drawer') n.mesh.position.z += 0.14;
  else { n.mesh.rotation.x = -0.4; n.mesh.position.y += 0.03; }
  api.toast(n.msg);
  api.pick();
  api.got(n.give);
}

export function tryDoor(d, api) {
  if (d.open) {
    if (d.id === 'gate') return;
    const [x0, z0, x1, z1] = d.r;
    if (player.x > x0 - 0.5 && player.x < x1 + 0.5 && player.z > z0 - 0.5 && player.z < z1 + 0.5 && Math.abs(player.y - d.f * 4) < 1) { api.toast('门口有东西挡着'); return; }
    d.open = false; api.door(d);
    return;
  }
  if (d.lock && !inv[d.lock]) { api.toast(LOCK_MSG[d.lock]); return; }
  if (d.id === 'gate' && !inv.power) { api.toast('锁座的指示灯是红色的——门锁还没有通电'); return; }
  d.open = true;
  api.door(d);
}

export function objective() {
  if (!qs.done.drawer) return qs.solved[0] ? '答对了：打开前台柜台下的黄铜抽屉' : '前台登记簿上夹着一张题卡，去看看';
  if (!qs.done.enamel) return qs.solved[1] ? '打开梳妆台上的搪瓷盒' : '拿 204 钥匙去二层，查看 204 梳妆台上的题卡';
  if (!qs.done.iron) return qs.solved[2] ? '用设备间钥匙进入三层设备间，打开墨绿铁盒' : '去三层阅读室，查看桌上的题卡';
  if (!qs.done.ebox) return '把备用保险丝装进设备间的游戏电箱，恢复后院门锁供电';
  if (!qs.done.cabinet) return qs.solved[3] ? '打开电台旁的钥匙柜' : '去四层电台室，查看电台桌上的题卡';
  return '回到一层，用铁门钥匙打开后院铁门，逃出旅店';
}

const norm = (s) => s.toLowerCase().replace(/[\s\p{P}\p{S}]+/gu, '');
export function checkAnswer(i, text) {
  const t = norm(text);
  if (!t) return false;
  return QUIZ[i].ans.some((a) => t === a || (t.includes(a) && t.length <= a.length + 3));
}
export function solveQuiz(i) { qs.solved[i] = true; }
