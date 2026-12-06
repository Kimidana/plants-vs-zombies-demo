# 项目开发记录（Development Log）

> **Plants-vs-Zombies-Demo** 的持续开发日志。
>
> 本文件是项目的**唯一开发编年史**：从 Day 1 起，每一次功能开发、问题修复、结构调整都必须记录在此，并与代码一同提交到 GitHub。
>
> 文档创建日期：**2026-12-06**（Day 1）
> 最后更新：**2026-12-06**

---

## 📌 一、文档用途

| 用途 | 说明 |
| --- | --- |
| **开发溯源** | 任何一天做了什么、为什么这么做、遇到什么问题，都能在这里查到 |
| **交付验收** | 每天结束时的功能清单、测试结果、提交记录即当日交付物 |
| **知识沉淀** | 技术决策、踩坑经验、命令速查集中存放，避免重复踩坑 |
| **迭代依据** | 作为下一天开发的输入，保证节奏连续、不跑偏 |

---

## 📜 二、项目开发公约（强制执行）

> 以下规则自 Day 1 起生效，适用于**后续每一天的所有修改**，无例外。

### 规则 1 · 每一次修改都必须记录

任何代码变更（新增功能、修复问题、重构、文档调整）完成后，必须在本文件的对应日期段落中记录：

- 本次修改的**目标**
- **具体改动内容**（改了什么文件、加了什么能力）
- **验证方式与结果**（构建是否通过、测试是否通过）
- **遗留问题**（如有）

### 规则 2 · 每一次修改都必须推送 GitHub

修改记录的**同一次操作**中，必须完成：

```powershell
cd D:\pvz_program
git add -A
git commit -m "<类型>: <简述>"
git push origin main
```

**禁止**只改本地不推送，或攒多天再一起推。

### 规则 3 · 提交信息规范

采用 Conventional Commits 风格：

| 类型 | 用途 | 示例 |
| --- | --- | --- |
| `feat` | 新增功能 | `feat(day2): add plant card cooldown` |
| `fix` | 修复问题 | `fix(render): correct zombie hair shape` |
| `style` | 样式/UI 调整 | `style(ui): polish card hover effect` |
| `refactor` | 重构（不改行为） | `refactor(systems): extract target query` |
| `docs` | 文档变更 | `docs: add development log` |
| `test` | 测试相关 | `test(e2e): cover pause resume` |
| `chore` | 构建/工具 | `chore: update vite to 5.4.21` |

### 规则 4 · 每次修改必须同步其他文档

| 文档 | 更新内容 |
| --- | --- |
| `DEVELOPMENT_LOG.md`（本文件） | 当日开发记录、变更明细、验证结果 |
| `CHANGELOG.md` | 面向版本的变更条目（新增 / 修复 / 已知问题） |
| `KNOWN_ISSUES.md` | 新增发现的问题；已修复的问题移除 |
| `README.md` | 功能清单、测试数量、目录结构发生变化时更新 |
| `ROADMAP.md` | 对应 Day 的状态标记（⬜ → 🚧 → ✅） |

### 规则 5 · 完成定义（Definition of Done）

一个任务只有**同时满足**以下全部条件才算完成：

1. `npx tsc --noEmit` 零错误
2. `npm run build` 构建成功
3. `npm test`（Playwright E2E）全部通过
4. 真实浏览器中功能可正常使用
5. 相关文档已更新
6. 代码已 commit 并 push 到 GitHub `main`

### 规则 6 · 安全红线

- 严禁将 GitHub Token、密码、私钥等任何凭据提交到仓库
- `.gitignore` 必须持续覆盖 `.env`、`*.pem`、`*.key` 等敏感文件
- 推送前执行 `git status` 检查，确认没有误加敏感文件

### 规则 7 · 架构约束

后续开发必须兼容 Day 1 建立的分层架构，不得把业务逻辑堆进 `Game.ts` 或 UI：

```
utils  ←  entities  ←  systems  ←  game  ←  ui
          └────────── render ──────────┘
```

新增内容必须通过既有扩展点接入：

| 扩展点 | 文件 | 用途 |
| --- | --- | --- |
| 植物注册表 | `src/entities/PlantRegistry.ts` | 新增植物类型 |
| 僵尸基类 | `src/entities/Zombie.ts` | 新增僵尸类型 |
| 系统层 | `src/systems/` | 新增玩法子系统 |
| 渲染分派 | `src/render/PlantRenderer.ts` 等 | 新增绘制 |
| 数值配置 | `src/utils/constants.ts` | 所有平衡性数值 |
| 事件总线 | `src/game/GameEvents.ts` | 逻辑与 UI 通信 |

---

## 🗓 三、开发日志

---

### Day 1 · 2026-12-06 · 从零搭建与核心玩法闭环 ✅

**当日目标**

从零创建一个可运行、可游玩的经典塔防 Demo，建立清晰可扩展的项目架构，并完整推送到 GitHub。

**环境搭建**

| 项目 | 处理结果 |
| --- | --- |
| Node.js | 本机原本没有可用 Node.js（仅有不带 npm 的内置运行时），已下载安装 **Node.js v26.14.0 + npm 11.21.3** 到 `C:\Users\OseasyVM\AppData\Local\Programs\nodejs`，并写入用户 PATH |
| Git | 本机未安装，使用已有的便携版 **Git 2.56.1** 并加入 PATH |
| GitHub CLI | 使用已有的便携版 **gh 2.103.3**，通过设备码流程完成 **Kimidana** 账号授权 |
| 网络代理 | 系统代理 `127.0.0.1:7897`，为 gh / git 显式设置 `HTTPS_PROXY` 后网络正常 |
| GitHub 仓库 | 已创建公开仓库 `Kimidana/plants-vs-zombies-demo`，默认分支 `main` |
| 浏览器测试 | 本机 Microsoft Edge，通过 Playwright `channel: 'msedge'` 驱动 |

> ⚠️ 说明：过程中修复了工作区 `D:\pvz_program` 的 Windows 文件权限问题（缺少 WRITE_OWNER，导致沙箱无法写入），修复脚本与备份保存在 `D:\pvz_program-acl-recovery`。

**完成的功能**

| 模块 | 内容 |
| --- | --- |
| 主界面 | 游戏标题、5×9 草坪网格、植物卡片栏、阳光数值、倒计时、暂停/重开、胜负弹窗 |
| 植物系统 | 向日葵（50 阳光，8 秒产 25 阳光）、豌豆射手（100 阳光，自动索敌射击） |
| 阳光系统 | 初始 150、向日葵产出、天空随机掉落、点击收集、超时消失 |
| 僵尸系统 | 普通僵尸（200 HP，随机行生成、左移、啃食植物、死亡移除） |
| 战斗系统 | 同排索敌、豌豆飞行、命中判定、伤害结算、击杀统计 |
| 难度曲线 | 生成间隔从 8.5 秒递减到 2.6 秒 |
| 胜负流程 | 存活 120 秒胜利 / 僵尸突破失败 / 结束后冻结逻辑 / 可重开 |

**技术架构决策**

| 决策 | 选择 | 理由 |
| --- | --- | --- |
| 构建工具 | Vite 5 | 启动快、HMR 开箱即用、配置简单 |
| 语言 | TypeScript 严格模式 | 类型安全，适合长期迭代 |
| 渲染方案 | Canvas 2D（场景）+ DOM（UI） | 场景高频重绘用 Canvas，信息展示用 DOM，兼顾性能与可维护性 |
| 主循环 | 固定步长 1/60s + 可变渲染 | 不同帧率下玩法一致，且为将来回放功能打基础 |
| 模块通信 | 类型安全事件总线 | 逻辑层与 UI 层彻底解耦 |
| 美术资源 | 全部 Canvas 程序化绘制 | 避免版权问题、零外部依赖、随时可调 |
| 测试方案 | Playwright + 本机 Edge | 真实浏览器渲染与真实鼠标事件，不额外下载内核 |

**遇到的问题与解决**

| 问题 | 原因 | 解决方式 |
| --- | --- | --- |
| 工作区完全无法写入 | 目录缺少 WRITE_OWNER 权限 | 用权限诊断脚本补齐当前用户完全控制并备份原权限 |
| npm install 后 vite 无法运行 | npm 11 默认拦截 esbuild 安装脚本 | `npm install-scripts approve esbuild` 后 rebuild |
| 开始按钮点不到 | 全屏遮罩拦截了指针事件 | 遮罩背景支持点击开始，测试改走真实用户路径 |
| Pea 命中后暂停仍会消失 | 使用 `setTimeout` 脱离游戏时钟 | 改为在 `update` 中按游戏时间推进爆裂动画 |
| 僵尸随机行导致测试不稳定 | 豌豆射手不在僵尸所在行 | 增加 `debugSpawnZombie(row)` 测试辅助接口 |
| 豌豆射手炮管朝向不清晰 / 僵尸头发异常 | 纯绘制参数问题 | 重绘炮管与头发，收窄线宽（仍有残留问题，见下） |

**验证结果**

| 验证项 | 结果 |
| --- | --- |
| `npm install` | ✅ 成功 |
| `npx tsc --noEmit` | ✅ 零错误 |
| `npm run build` | ✅ 成功（JS 48.22 kB / gzip 15.64 kB；CSS 11.16 kB / gzip 3.53 kB） |
| `npm run dev` | ✅ 正常启动于 `http://localhost:5173/` |
| 浏览器实机验证 | ✅ Canvas 正常渲染、无控制台错误 |
| 核心玩法 E2E（`tests/e2e.mjs`） | ✅ **28 / 28 通过** |
| 胜负判定 E2E（`tests/e2e-endgame.mjs`） | ✅ **14 / 14 通过** |
| 合计 | ✅ **42 / 42 通过** |

**Git 提交记录**

| 提交 | 时间 | 说明 |
| --- | --- | --- |
| `74f106f` | 2026-12-06 | `feat: initialize plants vs zombies demo`（45 个文件，7468 行） |
| 待提交 | 2026-12-06 | `docs: add development log and project conventions`（本文件） |

**当天遗留问题**

已全部登记到 [KNOWN_ISSUES.md](./KNOWN_ISSUES.md)，其中优先级较高的：

- 僵尸头顶头发仍呈绿色横条状，观感异常（V1）
- 植物在格子中略偏上，未完全视觉居中（V2）
- 暂无卡片冷却系统（G1，计划 Day 5）
- 暂停无遮罩提示，玩家可能误以为卡死（G4）
- 移动端触控种植未专门优化（E5）

**下一天（Day 2）计划**

1. 修复 V1 / V2 / V3 视觉问题，补全植物与僵尸动画
2. 加入击杀、命中、阳光收集的动效与反馈强化
3. 部署 GitHub Actions 自动化测试（对应 E4）
4. 打磨暂停遮罩与整体 UI 过渡

---

## 📝 四、每日记录模板

> 后续每天开发结束后，复制以下模板追加到「开发日志」章节末尾。

```markdown
### Day N · YYYY-MM-DD · <当日主题> 🚧 / ✅

**当日目标**

- 

**完成的功能**

| 模块 | 内容 |
| --- | --- |
|  |  |

**技术决策 / 结构调整**

| 决策 | 选择 | 理由 |
| --- | --- | --- |
|  |  |  |

**遇到的问题与解决**

| 问题 | 原因 | 解决方式 |
| --- | --- | --- |
|  |  |  |

**验证结果**

| 验证项 | 结果 |
| --- | --- |
| `npx tsc --noEmit` |  |
| `npm run build` |  |
| `npm test` |  |
| 浏览器实机验证 |  |

**Git 提交记录**

| 提交 | 说明 |
| --- | --- |
|  |  |

**当天遗留问题**

- 

**下一天计划**

1. 
2. 
3. 
```

---

## 📊 五、版本与提交历史总览

| 日期 | Day | 版本 | 主题 | 提交 | 测试 | 状态 |
| --- | --- | --- | --- | --- | --- | --- |
| 2026-12-06 | Day 1 | v0.1.0 | 核心玩法闭环 | `74f106f` | 42/42 ✅ | ✅ 已完成 |
| — | Day 2 | v0.2.0 | 动画与 UI 优化 | — | — | ⬜ 计划中 |
| — | Day 3 | v0.3.0 | 更多植物类型 | — | — | ⬜ 计划中 |
| — | Day 4 | v0.4.0 | 更多僵尸 + 波次 | — | — | ⬜ 计划中 |
| — | Day 5 | v0.5.0 | 卡片冷却系统 | — | — | ⬜ 计划中 |
| — | Day 6 | v0.6.0 | 关卡与难度 | — | — | ⬜ 计划中 |
| — | Day 7 | v0.7.0 | 音效与设置 | — | — | ⬜ 计划中 |

---

## ⚡ 六、开发环境与命令速查

**项目路径**：`D:\pvz_program`

**登录信息**

| 项 | 值 |
| --- | --- |
| GitHub 账号 | Kimidana |
| 仓库地址 | https://github.com/Kimidana/plants-vs-zombies-demo |
| 分支 | `main` |

**常用命令**

```powershell
# 进入项目
cd D:\pvz_program

# 安装依赖（首次或依赖变更后）
npm install

# 启动开发服务器
npm run dev

# 类型检查
npx tsc --noEmit

# 生产构建
npm run build

# 本地预览构建产物
npm run preview

# 运行全部 E2E 测试（需先启动 npm run dev）
npm test

# 仅核心玩法 / 仅胜负判定
npm run test:e2e
npm run test:endgame

# 重新生成 README 截图（需先启动 npm run dev）
node tests/screenshot.mjs

# 提交并推送（每次修改必做）
git add -A
git commit -m "feat(dayN): <简述>"
git push origin main

# 查看当前状态
git status
git log --oneline -10
```

**环境注意**

- Node.js 安装在 `C:\Users\OseasyVM\AppData\Local\Programs\nodejs`，已加入用户 PATH；**旧终端窗口需要新开才能识别 `node` / `npm`**
- `gh` / `git` 网络操作需要代理时：

```powershell
$env:HTTP_PROXY='http://127.0.0.1:7897'
$env:HTTPS_PROXY='http://127.0.0.1:7897'
```

---

## 🔗 七、相关文档索引

| 文档 | 职责 |
| --- | --- |
| [README.md](./README.md) | 项目介绍、安装启动、功能清单 |
| [ROADMAP.md](./ROADMAP.md) | Day 1–7 迭代路线图 |
| [CHANGELOG.md](./CHANGELOG.md) | 面向版本的变更记录 |
| [KNOWN_ISSUES.md](./KNOWN_ISSUES.md) | 已知问题清单 |
| **DEVELOPMENT_LOG.md**（本文件） | 每日开发全过程记录与开发公约 |

---

*本文档随项目持续更新，每一次提交都应在此留下记录。*
