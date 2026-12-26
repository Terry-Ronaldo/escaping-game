# 雨夜打烊

**第一人称 3D 密室逃生游戏 · 纯前端 · Three.js · 无需构建**

> 山雨刮倒的树枝封死了山间旅店的正门，后院铁门是唯一的出口。
> 你需要解开四层楼里的脑筋急转弯题卡、找回钥匙与保险丝，同时躲开在走廊里巡逻的雨衣追逐者。

![雨夜打烊 · 旅店外观](assets/art/01-hotel-exterior.png)

## 游戏特色

- **四层可探索旅店**：前台、客房、设备间、阁楼电台与后院，两座楼梯贯通四层，可绕路甩开追逐者。
- **脑筋急转弯题卡**：在场景里找到题卡，输入答案解锁抽屉、搪瓷盒、铁盒与钥匙柜；支持同义答案与中文输入。
- **追逐与躲避**：雨衣追逐者会巡逻、听声、追逐与搜查；关闭的门、转角和双楼梯都能帮你断开视线。
- **拖延道具**：软弹发射器命中后击退追逐者，泡泡罐制造减速区域；手电筒和路线图辅助探索。
- **完整游戏循环**：主菜单、新手教程、可改键设置、暂停、被抓回到安全房、通关统计与再来一次。
- **纯前端实现**：Three.js 渲染、原生 JavaScript ES Modules、Web Audio 合成音效、程序化材质，无任何构建工具依赖。
- **可选桌面版**：附带电 Electron 外壳，可打包成 Windows 安装程序。

## 游戏截图

| | |
| :---: | :---: |
| ![一层前台](assets/art/02-lobby-front-desk.png) 一层 · 前台与主楼梯 | ![二层走廊](assets/art/03-floor2-corridor-204.png) 二层 · 客房走廊与 204 |
| ![三层设备间](assets/art/04-floor3-equipment-room.png) 三层 · 员工设备区 | ![四层阁楼](assets/art/05-floor4-attic-radio.png) 四层 · 阁楼电台与观景台 |
| ![后院出口](assets/art/06-backyard-exit.png) 一层 · 后院逃生出口 | ![道具设定](assets/art/07-props-sheet.png) 通关道具与拖延武器 |
| ![雨衣追逐者](assets/art/08-character-raincoat.png) 雨衣追逐者 | [四层平面图（交互式 HTML）](docs/four-floor-map.html) |

## 在线试玩

部署到 GitHub Pages 后，可直接在浏览器中游玩：

> 将下方链接中的 `<用户名>` 与 `<仓库名>` 替换为你的 GitHub 信息。
> **在线试玩**：https://`<用户名>`.github.io/`<仓库名>`/

也可以下载 [Releases](../../releases) 中的 Windows 桌面版安装包。

## 本地运行

游戏使用 ES Modules 与 import map，浏览器不允许从 `file://` 直接加载模块，因此需要通过本地 HTTP 服务打开：

```bash
# 方式一：Python（推荐，系统自带即可）
python -m http.server 8080

# 方式二：Node.js
npx serve .
```

然后访问 <http://localhost:8080>。

### 桌面版（可选）

```bash
npm install
npm start        # 以 Electron 窗口运行
npm run dist     # 打包 Windows NSIS 安装包到 dist/
```

## 操作说明

| 操作 | 默认按键 | 说明 |
| --- | --- | --- |
| 前进 / 后退 / 左右平移 | `W` `S` `A` `D` | 鼠标控制视角 |
| 冲刺 | `Shift` | 消耗体力，脚步更快也更响 |
| 交互 | `E` | 拾取道具、开关门、查看题卡、开锁 |
| 手电筒 | `F` | 拿到手电筒后可用 |
| 使用手持道具 | 鼠标左键 | 发射软弹 |
| 投掷泡泡罐 | `G` | 在地面生成减速泡泡区 |
| 打开 / 关闭路线图 | `M` | 查看当前楼层平面与自身位置 |
| 切换手持道具 | `1` – `4` / 滚轮 | — |
| 暂停 / 离开答题 | `Esc` | — |
| 提交答案 | `Enter` | — |
| 切换全屏 | `F11` | 设置中也有全屏按钮 |

所有操作按键都可以在「设置 · 操作按键」中重新绑定，鼠标灵敏度、音量、视野 FOV、亮度与 Y 轴反转同样可调。

## 通关流程

1. **一层 · 前台**：查看登记簿上的题卡并答对，打开柜台下的黄铜抽屉，拿到 **204 客房钥匙**。
2. **二层 · 204 客房**：答对梳妆台上的题卡，打开搪瓷盒，拿到 **三层设备间钥匙**；布草间可拾取手电筒与软弹。
3. **三层 · 阅读室与设备间**：答对阅读室题卡，进入设备间打开墨绿铁盒，取得 **备用保险丝**，把它装进游戏电箱，为后院门锁恢复供电。
4. **四层 · 阁楼电台室**：答对电台桌上的题卡，打开钥匙柜，拿到 **后院铁门钥匙**。
5. **回到一层 · 后院**：用铁门钥匙打开后院铁门，逃出旅店。

> 两层楼都有东西两侧楼梯；东梯靠近后院，西梯可以经餐厅绕回出口。被追逐者抓住时会回到最近经过的安全房，已解开的答案、关键道具和恢复的供电都会保留。

<details>
<summary><b>题卡与参考答案（点击展开，含剧透）</b></summary>

| 位置 | 题目 | 可接受答案 |
| --- | --- | --- |
| 一层 · 前台登记簿 | 什么东西明明是你的，别人却比你更常用？ | 名字 / 姓名 / 我的名字 / 我的姓名 |
| 二层 · 204 梳妆台 | 什么东西长满了牙齿，却从来不咬人，每天还要在头发上走一趟？ | 梳子 / 发梳 / 木梳 |
| 三层 · 阅读室 | 什么东西一旦被你说出名字，它就会被打破？ | 沉默 / 安静 / 寂静 / 静默 |
| 四层 · 电台室 | 什么东西有四条腿却不会走路，你一坐上去，它就在背后支持你？ | 椅子 / 靠背椅 / 座椅 |

</details>

## 项目结构

```text
.
├── index.html              # 游戏入口：主菜单、设置、HUD、答题框等界面
├── css/
│   └── style.css           # 全部界面样式
├── js/
│   ├── main.js             # 渲染器、场景、灯光与主循环
│   ├── flow.js             # 游戏状态机：开始 / 暂停 / 被抓 / 通关 / 教程
│   ├── player.js           # 第一人称移动、视角、体力、指针锁定
│   ├── world.js            # 旅店建筑、门与灯光
│   ├── layout.js           # 四层网格布局、楼梯、碰撞与房间定义
│   ├── props.js            # 场景家具与陈设模型
│   ├── items.js            # 道具与可拾取物模型
│   ├── quest.js            # 题卡、答案判定、开锁与流程目标
│   ├── enemy.js            # 追逐者 AI：巡逻 / 追逐 / 搜查 / 寻路
│   ├── weapons.js          # 软弹发射器与泡泡罐
│   ├── interact.js         # 交互检测、开门与答题界面
│   ├── tutorial.js         # 新手教程引导
│   ├── hud.js              # HUD、提示、按键提示与路线图绘制
│   ├── audio.js            # Web Audio 程序化音效与环境声
│   ├── textures.js         # 程序化材质
│   ├── settings.js         # 设置项与按键绑定
│   └── ui.js               # 菜单与设置界面逻辑
├── vendor/
│   └── three/              # Three.js r180 本地副本（three.module.js、three.core.js、LICENSE）
├── assets/
│   └── art/                # 概念图、菜单背景与 README 截图
├── electron/               # 可选桌面版外壳（main.js、preload.js）
├── docs/
│   ├── concept-design.md   # 概念设计文档
│   ├── image-prompts.md    # 图像生成提示词
│   └── four-floor-map.html # 四层平面图
├── package.json            # Electron 运行与打包脚本
├── .gitignore
└── README.md
```

## 技术栈

- **[Three.js](https://threejs.org/) 0.180**：WebGL 3D 渲染，本地化在 `vendor/three/`，不依赖外部 CDN。
- **原生 JavaScript ES Modules**：模块化拆分，零构建、零框架。
- **Web Audio API**：程序化生成雨声、脚步、雷声与各类交互音效。
- **Canvas 2D**：绘制楼层路线图。
- **Electron（可选）**：将同一套前端资源封装为 Windows 桌面应用。

## 部署到 GitHub Pages

```bash
git init
git add .
git commit -m "chore: initial commit"
git branch -M main
git remote add origin https://github.com/<用户名>/<仓库名>.git
git push -u origin main
```

然后在仓库页面进入 **Settings → Pages**：

1. **Source** 选择 `Deploy from a branch`；
2. **Branch** 选择 `main` 和 `/ (root)`；
3. 保存后等待一分钟，访问 `https://<用户名>.github.io/<仓库名>/`。

`.gitignore` 已排除 `node_modules/`、`dist/`、`rainy-night-closing/`、`output/`、`tmp/` 等依赖与构建产物，只需要提交源码和静态资源。

## 许可与致谢

- 游戏内使用的 [Three.js](https://threejs.org/) 采用 MIT 许可证，许可文本见 [`vendor/three/LICENSE`](vendor/three/LICENSE)。
- 本项目目前未声明开源许可证（`package.json` 中为 `UNLICENSED`）。如果计划公开分发或允许他人复用代码，请在仓库中添加合适的 `LICENSE` 文件。
