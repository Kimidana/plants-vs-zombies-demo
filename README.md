# 植物大战僵尸 Demo（Plants vs Zombies Demo）

> 一个用于学习与练习的经典塔防玩法原创 Demo。使用 **Vite + TypeScript + HTML5 Canvas** 从零实现。
>
> ⚠️ 本项目为个人学习用途的原创实现，不使用、不复制任何商业游戏的受版权保护素材。所有植物、僵尸、阳光等图形均为 Canvas 程序化绘制的原创卡通造型。

---

## 📸 游戏截图

游戏主界面（Day 1）：

![游戏主界面](./docs/screenshots/gameplay.png)

---

## 🎮 项目简介

项目还原了《植物大战僵尸》最核心的玩法闭环：

- 在 **5 行 × 9 列** 的草坪上种植植物
- 用 **向日葵** 生产阳光，用 **豌豆射手** 自动攻击同排僵尸
- 撑过 **120 秒** 即获胜；任何僵尸走到草坪最左侧即失败

Day 1 的目标是**能跑、能玩、架构可扩展**，而不是堆砌特效。项目结构按「实体 / 系统 / 渲染 / UI」分层，后续每天可以独立迭代新增内容而不破坏已有代码。

---

## 🛠 技术栈

| 类别 | 技术 | 说明 |
| --- | --- | --- |
| 构建工具 | [Vite 5](https://vitejs.dev/) | 秒级启动、开箱即用的 HMR |
| 语言 | [TypeScript 5](https://www.typescriptlang.org/) | 严格模式（`strict`），全量类型标注 |
| 渲染 | HTML5 Canvas 2D | 游戏场景使用 Canvas 绘制 |
| UI | 原生 DOM + CSS3 | HUD、卡片栏、弹窗等使用 DOM 实现 |
| 测试 | [Playwright](https://playwright.dev/)（本机 Edge） | 真实浏览器端到端测试 |
| 运行时 | Node.js 20+ | 仅用于开发与构建 |

**为什么用 Canvas + DOM 混合？**
Canvas 适合高频重绘的游戏场景（草坪、植物、僵尸、子弹），DOM 适合静态信息展示与表单交互（阳光数值、卡片、按钮、弹窗）。两者结合，既有游戏性能，又有无障碍与可维护性。

---

## ✅ 环境要求

- **Node.js** ≥ 20（推荐 20 LTS 或更高）
- **npm** ≥ 9
- 现代桌面浏览器（Chrome / Edge / Firefox / Safari 最新版）

检查环境：

```bash
node --version
npm --version
```

---

## 🚀 安装与启动

```bash
# 1. 克隆仓库
git clone https://github.com/Kimidana/plants-vs-zombies-demo.git
cd plants-vs-zombies-demo

# 2. 安装依赖
npm install

# 3. 启动开发服务器
npm run dev
```

启动后浏览器打开终端中提示的地址（默认 <http://localhost:5173/>）即可游玩。

### 生产构建

```bash
npm run build      # 类型检查 + 打包到 dist/
npm run preview    # 本地预览构建产物
```

### 运行自动化测试

```bash
npm run typecheck    # TypeScript 类型检查
npm run test         # 运行全部浏览器端到端测试（需先启动 npm run dev）
```

> 测试使用 Playwright 驱动本机 Microsoft Edge，无需额外下载浏览器内核。
> 若本机没有 Edge，可执行 `npx playwright install chromium` 后把测试中的 `channel: 'msedge'` 改为默认 Chromium。

---

## 🕹 玩法说明

1. 点击 **「开始游戏」**。
2. 点击下方 **植物卡片** 选中植物（也可按键盘 `1` / `2`）。
3. 点击草坪格子种植。
4. 点击场上掉落的 **阳光** 进行收集（向日葵也会产阳光）。
5. 存活 120 秒即为胜利。

### 操作快捷键

| 按键 | 功能 |
| --- | --- |
| `1` | 选择向日葵 |
| `2` | 选择豌豆射手 |
| `Esc` / 鼠标右键 | 取消当前选择 |
| `C` | 收集场上所有已落地阳光（辅助键） |

### 数值配置

| 项目 | 数值 |
| --- | --- |
| 初始阳光 | 150 |
| 向日葵造价 / 生命 | 50 / 300，每 8 秒产 25 阳光 |
| 豌豆射手造价 / 生命 | 100 / 300，每 1.4 秒发射一颗 |
| 豌豆伤害 / 速度 | 20 / 420 px/s |
| 普通僵尸生命 / 速度 | 200 / 22 px/s |
| 僵尸啃食伤害 | 60 / 秒 |
| 游戏时长 | 120 秒 |
| 僵尸生成间隔 | 8.5 秒 → 2.6 秒（随时间递减） |

全部数值集中在 [`src/utils/constants.ts`](./src/utils/constants.ts)，方便后续平衡性调整。

---

## ✨ 当前已实现功能（Day 1）

### 游戏主界面
- [x] 游戏标题与 Day 1 版本标识
- [x] 5 行 × 9 列草坪网格，棋盘格配色
- [x] 植物选择卡片（含图标、名称、造价）
- [x] 当前阳光数量实时显示
- [x] 开始 / 暂停 / 重新开始按钮
- [x] 剩余时间倒计时与进度条
- [x] 游戏结束（胜利 / 失败）弹窗与统计

### 植物系统
- [x] **向日葵**：消耗 50 阳光，每 8 秒生产 25 阳光
- [x] **豌豆射手**：消耗 100 阳光，自动检测同一行僵尸并发射豌豆
- [x] 点击卡片选择 → 点击格子种植
- [x] 格子占用检测、阳光不足拦截
- [x] 种植弹出动画、受击闪烁、生命条
- [x] 僵尸啃食植物，植物血量归零后消失

### 阳光系统
- [x] 初始 150 阳光
- [x] 向日葵周期性产出
- [x] 天空随机掉落阳光
- [x] 点击收集，收集时播放飘字与动画
- [x] 未收集的阳光超时自动消失
- [x] 阳光数量实时同步到 UI

### 僵尸系统
- [x] 普通僵尸从右侧随机行出现
- [x] 持续向左移动（行走动画）
- [x] 受到豌豆伤害、血量归零后倒地消失
- [x] 啃食阻挡的植物
- [x] 生成频率随时间逐渐加快
- [x] 到达草坪左侧判定失败

### 战斗系统
- [x] 豌豆射手自动索敌（仅攻击本行前方僵尸）
- [x] 豌豆具有飞行速度与拖尾
- [x] 命中判定 + 爆裂特效
- [x] 僵尸死亡正确移除并统计
- [x] 屏幕震动、飘字等反馈

### 游戏流程
- [x] 120 秒生存胜利
- [x] 僵尸突破失败
- [x] 结束后冻结全部游戏逻辑
- [x] 重新开始完整重置状态
- [x] 暂停 / 继续

### 工程化
- [x] Vite + TypeScript 严格模式，`npm run build` 零错误
- [x] 固定步长游戏循环（逻辑与渲染解耦）
- [x] 事件总线解耦逻辑层与 UI 层
- [x] 全程序化 Canvas 绘制，零外部图片依赖
- [x] 响应式布局（桌面 / 窄屏自适应）
- [x] Playwright 真实浏览器 E2E 测试（42 项断言）

---

## 📁 项目结构

```
plants-vs-zombies-demo/
├── index.html                  # HTML 入口
├── package.json
├── tsconfig.json
├── vite.config.ts
├── docs/
│   └── screenshots/            # README 截图
├── public/                     # 静态资源（当前为空，图形均为程序绘制）
├── src/
│   ├── main.ts                 # 应用入口：组装 Game + UI
│   ├── game/
│   │   ├── Game.ts             # 游戏总控（生命周期、输入、胜负判定）
│   │   ├── GameState.ts        # 纯数据状态与棋盘
│   │   ├── GameLoop.ts         # 固定步长主循环
│   │   ├── GameEvents.ts       # 事件类型定义
│   │   └── EventBus.ts         # 类型安全发布订阅
│   ├── entities/
│   │   ├── Entity.ts           # 实体基类
│   │   ├── Plant.ts            # 植物基类
│   │   ├── PlantRegistry.ts    # 植物注册表（新增植物的唯一入口）
│   │   ├── Sunflower.ts
│   │   ├── Peashooter.ts
│   │   ├── Zombie.ts           # 僵尸基类（状态机）
│   │   ├── NormalZombie.ts
│   │   ├── Pea.ts
│   │   └── Sun.ts
│   ├── systems/
│   │   ├── PlantSystem.ts      # 种植校验与植物驱动
│   │   ├── ZombieSystem.ts     # 生成、移动、突破检测
│   │   ├── CombatSystem.ts     # 索敌、开火、命中、啃食
│   │   └── SunSystem.ts        # 阳光掉落与收集
│   ├── render/
│   │   ├── Renderer.ts         # 渲染编排与层级
│   │   ├── LawnRenderer.ts     # 草坪、网格、高亮
│   │   ├── PlantRenderer.ts    # 植物绘制
│   │   ├── ZombieRenderer.ts   # 僵尸绘制
│   │   ├── EffectRenderer.ts   # 阳光、豌豆、粒子、飘字
│   │   └── draw.ts             # 绘图基础工具
│   ├── ui/
│   │   └── GameUI.ts           # DOM HUD、卡片、弹窗、Toast
│   ├── styles/
│   │   └── main.css            # 全部样式
│   └── utils/
│       ├── constants.ts        # 全部数值配置
│       ├── grid.ts             # 格子/世界坐标换算
│       └── math.ts             # 数学与随机工具
└── tests/
    ├── e2e.mjs                 # 核心玩法 E2E
    └── e2e-endgame.mjs         # 胜负判定与暂停 E2E
```

### 架构要点

1. **单向依赖**：`entities` ← `systems` ← `game` ← `ui`，系统之间通过回调注入，避免循环引用。
2. **逻辑与渲染分离**：`system.update(dt)` 只改状态；`renderer.render()` 只读状态，不产生副作用。
3. **事件驱动 UI**：逻辑层 `bus.emit()`，UI 层订阅并更新 DOM，两边互不直接引用。
4. **注册表模式**：新增植物只需实现类 + 在 `PLANT_REGISTRY` 登记 + 加一个绘制函数。

---

## 🗺 后续计划

详见 [ROADMAP.md](./ROADMAP.md)。简要路线：

| 天数 | 目标 |
| --- | --- |
| Day 1 | ✅ 基础 Demo，核心玩法闭环 |
| Day 2 | 完善植物和僵尸动画，优化 UI |
| Day 3 | 增加更多植物类型 |
| Day 4 | 增加更多僵尸类型 |
| Day 5 | 植物卡片冷却系统 |
| Day 6 | 关卡与难度系统 |
| Day 7 | 音效、背景音乐与游戏设置 |

---

## 📈 项目开发进度

| 里程碑 | 状态 | 完成日期 |
| --- | --- | --- |
| Day 1：核心玩法闭环 | ✅ 已完成 | 2026-12-06 |
| Day 2：动画与 UI 优化 | ⬜ 计划中 | — |
| Day 3：更多植物 | ⬜ 计划中 | — |
| Day 4：更多僵尸 | ⬜ 计划中 | — |
| Day 5：卡片冷却 | ⬜ 计划中 | — |
| Day 6：关卡系统 | ⬜ 计划中 | — |
| Day 7：音效设置 | ⬜ 计划中 | — |

每天的完整开发记录、技术决策、踩坑经验与提交信息，见 **[DEVELOPMENT_LOG.md](./DEVELOPMENT_LOG.md)**。
详细变更记录见 [CHANGELOG.md](./CHANGELOG.md)，已知问题见 [KNOWN_ISSUES.md](./KNOWN_ISSUES.md)。

> 📌 **项目公约**：后续每一次修改都必须记录到 `DEVELOPMENT_LOG.md`，并同步提交、推送到 GitHub `main` 分支。

---

## 🧪 测试说明

项目包含两套 Playwright E2E 测试（Chromium 内核，真实渲染 + 真实输入）：

- **`tests/e2e.mjs`**（28 项）：加载、开始、种植向日葵/豌豆射手、阳光扣除、阳光收集、僵尸生成移动、豌豆命中、击杀、重开重置、零控制台错误。
- **`tests/e2e-endgame.mjs`**（14 项）：失败判定、结束后逻辑冻结、胜利判定、暂停/恢复、统计展示。

最近一次运行结果：**42 / 42 全部通过**。

```bash
# 终端 A
npm run dev

# 终端 B
npm run test
```

---

## 📄 许可

本项目为学习用途，代码可自由参考。
角色设计与玩法灵感来自 PopCap 的《Plants vs Zombies》，但本项目**不包含任何原作素材**，所有图形均由代码程序化生成。
