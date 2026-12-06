/**
 * 网格与坐标换算工具
 *
 * 游戏逻辑统一使用「格坐标」(row, col)，渲染/碰撞使用「世界坐标」(x, y)，
 * 全部换算集中在这里，避免各处重复计算。
 */

import { CELL_HEIGHT, CELL_WIDTH, LAWN_OFFSET_X, LAWN_OFFSET_Y } from './constants';

/** 格子中心的世界坐标 */
export interface GridPoint {
  x: number;
  y: number;
}

/** 世界坐标 → 格坐标；返回 null 表示不在草坪范围内 */
export function worldToGrid(worldX: number, worldY: number): { row: number; col: number } | null {
  const col = Math.floor((worldX - LAWN_OFFSET_X) / CELL_WIDTH);
  const row = Math.floor((worldY - LAWN_OFFSET_Y) / CELL_HEIGHT);
  return { row, col };
}

/** 格坐标 → 格子中心世界坐标 */
export function gridToWorldCenter(row: number, col: number): GridPoint {
  return {
    x: LAWN_OFFSET_X + col * CELL_WIDTH + CELL_WIDTH / 2,
    y: LAWN_OFFSET_Y + row * CELL_HEIGHT + CELL_HEIGHT / 2,
  };
}

/** 行 → 该行的中心 Y 坐标（僵尸沿行移动时使用） */
export function rowToY(row: number): number {
  return LAWN_OFFSET_Y + row * CELL_HEIGHT + CELL_HEIGHT / 2;
}

/** 列 → 该列的中心 X 坐标 */
export function colToX(col: number): number {
  return LAWN_OFFSET_X + col * CELL_WIDTH + CELL_WIDTH / 2;
}

/** 世界坐标 Y → 所在行（可能越界，调用方需自行校验） */
export function worldYToRow(worldY: number): number {
  return Math.floor((worldY - LAWN_OFFSET_Y) / CELL_HEIGHT);
}

/** 世界坐标 X → 所在列（可能越界，调用方需自行校验） */
export function worldXToCol(worldX: number): number {
  return Math.floor((worldX - LAWN_OFFSET_X) / CELL_WIDTH);
}
