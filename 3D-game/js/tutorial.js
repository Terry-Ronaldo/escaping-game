import { $ } from './ui.js';
import { settings, keyName } from './settings.js';
import { player, pressedCode } from './player.js';
import { inv } from './items.js';
import { qs } from './quest.js';
import { activateEnemy, placeEnemy } from './enemy.js';

const k = (a) => keyName(settings.keys[a]);
const fl = {};
export const tut = { active: false, i: 0, moved: 0, spr: 0, px: 0, pz: 0 };
export const tutFlag = (n) => { if (tut.active) fl[n] = true; };

const STEPS = [
  { t: '移动与视角', s: () => `用 ${k('forward')} / ${k('left')} / ${k('back')} / ${k('right')} 移动，移动鼠标转动视角。先在前台里走几步。`, ok: () => tut.moved > 3 },
  { t: '冲刺与体力', s: () => `按住 ${k('sprint')} 加速冲刺，屏幕下方的体力条会下降，松开后慢慢恢复。冲刺大约 1 秒试试。`, ok: () => tut.spr > 1 },
  { t: '查看题卡', s: () => `走近柜台上夹着发光题卡的登记簿，准星对准它，按 ${k('interact')} 查看题卡。`, ok: () => fl.quiz },
  { t: '回答题目', s: () => '在输入框里输入答案并按 Enter 提交，支持中文输入法。教程里的答案是“名字”；想要线索可以点“展开提示”。', ok: () => qs.solved[0] },
  { t: '打开抽屉', s: () => `答对后，对准柜台下的黄铜抽屉按 ${k('interact')}，取出 204 客房钥匙。`, ok: () => inv.key204 },
  { t: '开门与关门', s: () => `对准房门按 ${k('interact')} 开门，再按一次关门。关上的门能挡住追逐者的视线。现在把前台的门打开。`, ok: () => fl.door },
  { t: '拾取道具', s: () => `沿走廊去南侧“器材柜”房间（按 ${k('map')} 打开路线图，◆ 是题卡，■ 是道具），对准发光的软弹发射器按 ${k('interact')} 拾取。`, ok: () => inv.launcher },
  { t: '软弹发射器', s: () => `先打开房门。走廊里站着一个训练假人（不会伤人）。按数字键 2 手持发射器，对准它按 ${k('fire')} 发射，命中会让追逐者停住 4 秒。`, ok: () => fl.hit,
    in: () => { inv.darts = Math.max(inv.darts, 3); inv.sel = 'launcher'; activateEnemy(true, true); placeEnemy(19, 17.4, 0); } },
  { t: '泡泡罐', s: () => `按数字键 3 或 ${k('bubble')} 向面前投掷泡泡罐。泡泡区持续 6 秒，追逐者走进去会明显减速。`, ok: () => fl.jar,
    in: () => { inv.jars = Math.max(inv.jars, 1); } },
  { t: '躲避追逐者', s: () => '追逐者直线冲刺比你略快。关门、拐弯、换另一座楼梯都能断开视线；每层题卡所在的房间是安全房，追逐者不会进来。被抓后会回到最近的安全房，答案和道具都保留。按 Enter 进入正式游戏。', ok: () => pressedCode('Enter'),
    in: () => { activateEnemy(false); } }
];

function enter(i) {
  tut.i = i;
  const s = STEPS[i];
  $('tutStep').textContent = `新手教程 ${i + 1} / ${STEPS.length}`;
  $('tutTitle').textContent = s.t;
  $('tutText').textContent = s.s();
  if (s.in) s.in();
}

export function startTutorial() {
  for (const key in fl) delete fl[key];
  Object.assign(tut, { active: true, moved: 0, spr: 0, px: player.x, pz: player.z });
  $('tutPanel').classList.remove('hidden');
  enter(0);
}

export function endTutorial() {
  tut.active = false;
  $('tutPanel').classList.add('hidden');
  activateEnemy(false);
}

export function updateTutorial(dt, api) {
  if (!tut.active) return;
  tut.moved += Math.hypot(player.x - tut.px, player.z - tut.pz);
  tut.px = player.x; tut.pz = player.z;
  if (player.sprinting) tut.spr += dt;
  if (tut.i === 7 && inv.darts <= 0) { inv.darts = 2; api.toast('教程补给：再给你 2 发软弹'); }
  if (STEPS[tut.i].ok()) {
    if (tut.i + 1 >= STEPS.length) api.finish();
    else enter(tut.i + 1);
  }
}
