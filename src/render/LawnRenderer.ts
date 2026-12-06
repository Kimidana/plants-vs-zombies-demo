/**
 * 草坪 / 背景渲染
 *
 * 绘制棋盘格草地、左侧房屋边界、右侧僵尸来路、网格高亮与种植预览。
 * 所有元素程序化生成，无外部图片资源。
 */

import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  CELL_HEIGHT,
  CELL_WIDTH,
  COLS,
  DEFEAT_LINE_X,
  LAWN_COLOR_DARK,
  LAWN_COLOR_LIGHT,
  LAWN_OFFSET_X,
  LAWN_OFFSET_Y,
  ROWS,
} from '../utils/constants';
import type { GameState } from '../game/GameState';
import { fillRoundRect, roundRectPath, withAlpha } from './draw';
import { gridToWorldCenter } from '../utils/grid';

/**
 * 当前版本仅使用无状态绘制函数，GameState 类型用于未来「按状态切换背景」的扩展，
 * 这里保留引用以固定接口签名。
 */
export type LawnRenderContext = GameState;

/** 缓存背景，避免每帧重绘棋盘格 */
let backgroundCanvas: HTMLCanvasElement | null = null;

/** 生成（或复用）静态背景层 */
function getBackground(): HTMLCanvasElement {
  if (backgroundCanvas) return backgroundCanvas;

  const canvas = document.createElement('canvas');
  canvas.width = CANVAS_WIDTH;
  canvas.height = CANVAS_HEIGHT;
  const ctx = canvas.getContext('2d')!;

  // 草地底色
  const grassGrd = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
  grassGrd.addColorStop(0, '#8bc34a');
  grassGrd.addColorStop(1, '#689f38');
  ctx.fillStyle = grassGrd;
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

  // 棋盘格
  for (let row = 0; row < ROWS; row += 1) {
    for (let col = 0; col < COLS; col += 1) {
      const x = LAWN_OFFSET_X + col * CELL_WIDTH;
      const y = LAWN_OFFSET_Y + row * CELL_HEIGHT;
      ctx.fillStyle = (row + col) % 2 === 0 ? LAWN_COLOR_LIGHT : LAWN_COLOR_DARK;
      ctx.fillRect(x, y, CELL_WIDTH, CELL_HEIGHT);

      // 细微草叶纹理
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.045)';
      ctx.lineWidth = 1;
      for (let i = 0; i < 4; i += 1) {
        const gx = x + ((i * 37 + row * 13 + col * 29) % CELL_WIDTH);
        const gy = y + ((i * 53 + row * 31 + col * 17) % CELL_HEIGHT);
        ctx.beginPath();
        ctx.moveTo(gx, gy);
        ctx.lineTo(gx + 3, gy - 6);
        ctx.stroke();
      }
    }
  }

  // 行分隔线（很淡）
  ctx.strokeStyle = 'rgba(0, 0, 0, 0.05)';
  ctx.lineWidth = 1;
  for (let row = 0; row <= ROWS; row += 1) {
    const y = LAWN_OFFSET_Y + row * CELL_HEIGHT;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(CANVAS_WIDTH, y);
    ctx.stroke();
  }

  // 顶部与底部暗角
  const topShade = ctx.createLinearGradient(0, 0, 0, 60);
  topShade.addColorStop(0, 'rgba(0, 0, 0, 0.18)');
  topShade.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = topShade;
  ctx.fillRect(0, 0, CANVAS_WIDTH, 60);

  backgroundCanvas = canvas;
  return canvas;
}

/** 绘制静态背景 */
export function drawBackground(ctx: CanvasRenderingContext2D): void {
  ctx.drawImage(getBackground(), 0, 0);
}

/** 绘制左侧房屋边界（僵尸突破的警示区） */
export function drawDefenseZone(ctx: CanvasRenderingContext2D): void {
  ctx.save();

  // 左侧栅栏阴影带
  const grd = ctx.createLinearGradient(DEFEAT_LINE_X, 0, LAWN_OFFSET_X + 20, 0);
  grd.addColorStop(0, 'rgba(60, 35, 15, 0.42)');
  grd.addColorStop(1, 'rgba(60, 35, 15, 0)');
  ctx.fillStyle = grd;
  ctx.fillRect(DEFEAT_LINE_X - 10, 0, Math.max(0, LAWN_OFFSET_X + 20 - DEFEAT_LINE_X + 10), CANVAS_HEIGHT);

  ctx.restore();
}

/** 绘制僵尸来路（右侧渐暗） */
export function drawSpawnZone(ctx: CanvasRenderingContext2D, pulse: number): void {
  ctx.save();
  const grd = ctx.createLinearGradient(CANVAS_WIDTH, 0, CANVAS_WIDTH - 90, 0);
  grd.addColorStop(0, `rgba(40, 20, 20, ${0.3 + pulse * 0.08})`);
  grd.addColorStop(1, 'rgba(40, 20, 20, 0)');
  ctx.fillStyle = grd;
  ctx.fillRect(CANVAS_WIDTH - 90, 0, 90, CANVAS_HEIGHT);
  ctx.restore();
}

/** 绘制悬停格高亮 */
export function drawHoverCell(
  ctx: CanvasRenderingContext2D,
  row: number,
  col: number,
  valid: boolean,
): void {
  const x = LAWN_OFFSET_X + col * CELL_WIDTH;
  const y = LAWN_OFFSET_Y + row * CELL_HEIGHT;

  ctx.save();
  const alpha = 0.16 + Math.sin(performance.now() / 240) * 0.04;
  ctx.fillStyle = valid ? `rgba(255, 255, 255, ${alpha})` : `rgba(244, 67, 54, ${alpha})`;
  ctx.fillRect(x, y, CELL_WIDTH, CELL_HEIGHT);

  ctx.strokeStyle = valid ? 'rgba(255, 255, 255, 0.85)' : 'rgba(244, 67, 54, 0.9)';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(x + 2, y + 2, CELL_WIDTH - 4, CELL_HEIGHT - 4);
  ctx.restore();
}

/** 绘制处于选中状态时的整行提示 */
export function drawRowGuide(ctx: CanvasRenderingContext2D, row: number): void {
  const y = LAWN_OFFSET_Y + row * CELL_HEIGHT;
  ctx.save();
  ctx.fillStyle = 'rgba(255, 255, 255, 0.06)';
  ctx.fillRect(0, y, CANVAS_WIDTH, CELL_HEIGHT);
  ctx.restore();
}

/** 绘制鼠标持有卡片时跟随的格子幽灵框 */
export function drawPlacementGhost(
  ctx: CanvasRenderingContext2D,
  row: number,
  col: number,
  affordable: boolean,
): void {
  const { x, y } = gridToWorldCenter(row, col);
  const w = CELL_WIDTH - 18;
  const h = CELL_HEIGHT - 18;

  ctx.save();
  ctx.setLineDash([7, 5]);
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = affordable ? 'rgba(255, 255, 255, 0.75)' : 'rgba(239, 83, 80, 0.85)';
  roundRectPath(ctx, x - w / 2, y - h / 2, w, h, 12);
  ctx.stroke();
  ctx.setLineDash([]);

  fillRoundRect(
    ctx,
    x - w / 2,
    y - h / 2,
    w,
    h,
    12,
    affordable ? 'rgba(255, 255, 255, 0.07)' : 'rgba(239, 83, 80, 0.08)',
  );
  ctx.restore();
}

/** 胜利/失败时的草坪色罩 */
export function drawBoardTint(
  ctx: CanvasRenderingContext2D,
  color: string,
  alpha: number,
): void {
  ctx.save();
  ctx.fillStyle = withAlpha(color, alpha);
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
  ctx.restore();
}
