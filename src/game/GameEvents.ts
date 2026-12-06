/**
 * 游戏事件定义
 *
 * 逻辑层 emit，UI 层订阅。集中声明便于查看游戏可被外部感知的所有状态变化。
 */

import type { PlantKind } from '../entities/PlantRegistry';
import type { EndReason, GamePhase } from './GameState';

export interface GameEvents {
  /** 游戏阶段变化 */
  phaseChanged: { phase: GamePhase; endReason: EndReason };
  /** 阳光数量变化 */
  sunChanged: { sun: number; delta: number };
  /** 种植成功 */
  plantPlaced: { kind: PlantKind; row: number; col: number };
  /** 种植失败（阳光不足 / 已占用 / 未选中） */
  plantRejected: {
    reason: 'no-selection' | 'not-enough-sun' | 'occupied' | 'out-of-bounds';
    row: number;
    col: number;
  };
  /** 卡片选中状态变化 */
  selectionChanged: { kind: PlantKind | null };
  /** 僵尸被击杀 */
  zombieKilled: { row: number };
  /** 僵尸突破防线 */
  zombieBreached: { row: number };
  /** 阳光被收集 */
  sunCollected: { amount: number };
  /** 收集到阳光时的世界坐标（用于播放飘字动画） */
  sunCollectedAt: { x: number; y: number; amount: number };
  /** 有僵尸即将出现（用于播报） */
  zombieIncoming: { row: number };
  /** 游戏重新开始 */
  restarted: Record<string, never>;
}
