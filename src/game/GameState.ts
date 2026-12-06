/**
 * 游戏状态定义
 *
 * 这里只放「数据」与状态枚举，不放游戏规则逻辑。
 * 规则逻辑位于 systems/ 与 Game.ts 中。
 */

import type { Plant } from '../entities/Plant';
import type { Zombie } from '../entities/Zombie';
import type { Pea } from '../entities/Pea';
import type { Sun } from '../entities/Sun';
import type { PlantKind } from '../entities/PlantRegistry';
import { COLS, ROWS, STARTING_SUN, GAME_DURATION } from '../utils/constants';

/** 顶层游戏阶段 */
export type GamePhase = 'ready' | 'playing' | 'paused' | 'won' | 'lost';

/** 结束原因，便于 UI 展示与统计 */
export type EndReason = 'timeout-survived' | 'zombie-broke-through' | null;

/** 玩家选择状态：当前选中的卡片 */
export type SelectionState = {
  kind: PlantKind | null;
};

/** 一行一列的坐标 */
export interface GridPos {
  row: number;
  col: number;
}

/**
 * 游戏运行期状态快照。
 *
 * Game 持有它的唯一实例；系统（systems）通过参数访问，
 * 不直接持有全局单例，便于将来做关卡/重开。
 */
export class GameState {
  phase: GamePhase = 'ready';
  endReason: EndReason = null;

  /** 当前阳光数量 */
  sun = STARTING_SUN;

  /** 已存活时间（毫秒） */
  elapsed = 0;

  /** 剩余时间（毫秒） */
  get remaining(): number {
    return Math.max(0, GAME_DURATION - this.elapsed);
  }

  /** 剩余时间进度 0..1（1 表示满时间） */
  get progress(): number {
    return Math.min(1, this.elapsed / GAME_DURATION);
  }

  /** 玩家当前选中的植物卡片 */
  selection: SelectionState = { kind: null };

  /** 关卡棋盘（row, col -> Plant），null 表示空格 */
  board: (Plant | null)[][] = [];

  plants: Plant[] = [];
  zombies: Zombie[] = [];
  peas: Pea[] = [];
  suns: Sun[] = [];

  /** 鼠标在世界坐标中的位置，用于绘制种植预览 */
  pointer: { x: number; y: number; insideLawn: boolean } = {
    x: 0,
    y: 0,
    insideLawn: false,
  };

  /** 统计信息 */
  stats = {
    zombiesKilled: 0,
    zombiesSpawned: 0,
    sunCollected: 0,
    plantsPlaced: 0,
  };

  constructor() {
    this.reset();
  }

  /** 重置到初始状态（重新开始时调用） */
  reset(): void {
    this.phase = 'ready';
    this.endReason = null;
    this.sun = STARTING_SUN;
    this.elapsed = 0;
    this.selection = { kind: null };
    this.board = Array.from({ length: ROWS }, () =>
      Array.from({ length: COLS }, () => null as Plant | null),
    );
    this.plants = [];
    this.zombies = [];
    this.peas = [];
    this.suns = [];
    this.pointer = { x: 0, y: 0, insideLawn: false };
    this.stats = {
      zombiesKilled: 0,
      zombiesSpawned: 0,
      sunCollected: 0,
      plantsPlaced: 0,
    };
  }

  /** 是否处于可交互的游戏进行中 */
  get isRunning(): boolean {
    return this.phase === 'playing';
  }

  /** 游戏是否已结束（胜或负） */
  get isOver(): boolean {
    return this.phase === 'won' || this.phase === 'lost';
  }

  /** 取某格的植物 */
  plantAt(row: number, col: number): Plant | null {
    if (row < 0 || row >= ROWS || col < 0 || col >= COLS) return null;
    return this.board[row]?.[col] ?? null;
  }

  /** 坐标是否在棋盘内 */
  isInsideBoard(row: number, col: number): boolean {
    return row >= 0 && row < ROWS && col >= 0 && col < COLS;
  }
}
