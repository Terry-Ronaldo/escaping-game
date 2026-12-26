export const ACTIONS = [
  { id: 'forward', label: '前进', def: 'KeyW' },
  { id: 'back', label: '后退', def: 'KeyS' },
  { id: 'left', label: '向左平移', def: 'KeyA' },
  { id: 'right', label: '向右平移', def: 'KeyD' },
  { id: 'sprint', label: '冲刺', def: 'ShiftLeft' },
  { id: 'interact', label: '交互：拾取 / 开门 / 看题卡 / 开锁', def: 'KeyE' },
  { id: 'flashlight', label: '手电筒开关（拿到后）', def: 'KeyF' },
  { id: 'fire', label: '使用手持道具（发射软弹）', def: 'Mouse0' },
  { id: 'bubble', label: '投掷泡泡罐', def: 'KeyG' },
  { id: 'map', label: '打开 / 关闭楼层路线图', def: 'KeyM' }
];

export const FIXED = [
  ['Esc', '暂停菜单 / 离开答题界面'],
  ['Enter', '答题时提交答案'],
  ['1 - 4 / 滚轮', '切换手持道具'],
  ['F11', '切换全屏']
];

const KEY = 'rainnight.settings.v1';
const DEF = { keys: {}, sens: 1, volume: 0.8, fov: 75, brightness: 1, invertY: false, showTips: true, tutorialDone: false };

function defaultKeys() {
  const o = {};
  for (const a of ACTIONS) o[a.id] = a.def;
  return o;
}

export const settings = (() => {
  let s;
  try { s = { ...DEF, ...JSON.parse(localStorage.getItem(KEY) || '{}') }; } catch (e) { s = { ...DEF }; }
  s.keys = { ...defaultKeys(), ...(s.keys || {}) };
  return s;
})();

export function saveSettings() {
  try { localStorage.setItem(KEY, JSON.stringify(settings)); } catch (e) { /* ignore */ }
}

export function resetKeys() {
  settings.keys = defaultKeys();
  saveSettings();
}

export function codeOf(id) { return settings.keys[id]; }

const N = {
  ShiftLeft: '左 Shift', ShiftRight: '右 Shift', Space: '空格', ControlLeft: '左 Ctrl', AltLeft: '左 Alt',
  Tab: 'Tab', Enter: 'Enter', ArrowUp: '↑', ArrowDown: '↓', ArrowLeft: '←', ArrowRight: '→',
  Mouse0: '鼠标左键', Mouse1: '鼠标中键', Mouse2: '鼠标右键',
  Backquote: '`', Minus: '-', Equal: '=', Comma: ',', Period: '.', Slash: '/'
};

export function keyName(c) {
  if (N[c]) return N[c];
  if (c.startsWith('Key')) return c.slice(3);
  if (c.startsWith('Digit')) return c.slice(5);
  if (c.startsWith('Numpad')) return '小键盘 ' + c.slice(6);
  return c;
}
