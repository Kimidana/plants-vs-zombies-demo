/**
 * 应用入口
 *
 * 职责：创建 Canvas、实例化 Game 与 GameUI、把两者连接起来，
 * 并驱动 UI 的每帧刷新。业务逻辑一律不写在这里。
 */

import './styles/main.css';
import { Game } from './game/Game';
import { GameUI } from './ui/GameUI';
import { CANVAS_HEIGHT, CANVAS_WIDTH } from './utils/constants';

function bootstrap(): void {
  const root = document.querySelector<HTMLDivElement>('#app');
  if (!root) {
    throw new Error('找不到 #app 容器');
  }

  const debug = new URLSearchParams(window.location.search).get('debug') === '1';

  // 先建 UI（提供舞台插槽），再建 Canvas 与 Game
  const canvas = document.createElement('canvas');
  canvas.id = 'game-canvas';
  canvas.className = 'game-canvas';
  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;
  canvas.setAttribute('aria-label', '植物大战僵尸游戏区域');
  canvas.tabIndex = 0;

  const game = new Game({ canvas, debug });
  const ui = new GameUI(root, game);

  ui.mount();

  const stage = ui.getStageSlot();
  if (stage) {
    stage.append(canvas);
  } else {
    root.append(canvas);
  }

  // UI 每帧刷新（倒计时/阳光校正），与游戏循环解耦
  let rafId = 0;
  const tickUi = () => {
    ui.tick();
    rafId = requestAnimationFrame(tickUi);
  };
  rafId = requestAnimationFrame(tickUi);

  // 页面卸载时清理，避免内存泄漏
  window.addEventListener('beforeunload', () => {
    cancelAnimationFrame(rafId);
    game.destroy();
    ui.destroy();
  });

  // 暴露给自动化测试 / 调试使用（只读诊断接口）
  (window as unknown as { __PVZ__: unknown }).__PVZ__ = {
    game,
    ui,
    getPhase: () => game.getPhase(),
    getSun: () => game.getSun(),
    getRemainingMs: () => game.getRemainingMs(),
    start: () => {
      game.start();
      ui.hideOverlay();
    },
    restart: () => {
      game.restart();
      ui.hideOverlay();
    },
    getStats: () => ({ ...game.state.stats }),
    getSnapshot: () => ({
      phase: game.state.phase,
      sun: game.state.sun,
      elapsed: game.state.elapsed,
      plants: game.state.plants.map((p) => ({
        kind: p.kind,
        row: p.row,
        col: p.col,
        hp: p.hp,
      })),
      zombies: game.state.zombies.map((z) => ({
        row: z.row,
        x: z.x,
        hp: z.hp,
        state: z.state,
      })),
      peas: game.state.peas.length,
      suns: game.state.suns.map((s) => ({ x: s.x, y: s.y, landed: s.landed })),
      selection: game.state.selection.kind,
      stats: { ...game.state.stats },
    }),
    /**
     * 测试辅助：在指定行末尾生成一只僵尸。
     * 仅供自动化测试与调试使用，不影响正常游戏流程。
     */
    debugSpawnZombie: (row: number) => {
      const zbs = (game as unknown as { zombieSystem: { spawnZombieAt?: (r: number) => void } })
        .zombieSystem;
      if (zbs && typeof zbs.spawnZombieAt === 'function') {
        zbs.spawnZombieAt(row);
        return true;
      }
      return false;
    },
  };
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', bootstrap, { once: true });
} else {
  bootstrap();
}
