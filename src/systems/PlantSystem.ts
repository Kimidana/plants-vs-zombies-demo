/**
 * 植物系统
 *
 * 职责：
 * 1. 校验并执行种植（阳光、格子占用、选中状态）；
 * 2. 驱动所有植物更新；
 * 3. 清理死亡植物并同步棋盘。
 *
 * 向日葵产出与豌豆射手开火通过依赖注入的回调转交其他系统，
 * 保持各系统之间单向前向依赖，避免循环引用。
 */

import type { GameState } from '../game/GameState';
import type { EventBus } from '../game/EventBus';
import type { GameEvents } from '../game/GameEvents';
import type { Plant } from '../entities/Plant';
import { Sunflower } from '../entities/Sunflower';
import { Peashooter } from '../entities/Peashooter';
import { PLANT_REGISTRY, type PlantKind } from '../entities/PlantRegistry';
import type { SunSystem } from './SunSystem';
import type { CombatSystem } from './CombatSystem';

/** 种植失败原因 */
export type PlaceFailureReason =
  | 'no-selection'
  | 'not-enough-sun'
  | 'occupied'
  | 'out-of-bounds';

export interface PlaceResult {
  ok: boolean;
  reason?: PlaceFailureReason;
}

export class PlantSystem {
  private state: GameState;
  private bus: EventBus<GameEvents>;
  private sunSystem: SunSystem;
  private combatSystem: CombatSystem;

  constructor(
    state: GameState,
    bus: EventBus<GameEvents>,
    sunSystem: SunSystem,
    combatSystem: CombatSystem,
  ) {
    this.state = state;
    this.bus = bus;
    this.sunSystem = sunSystem;
    this.combatSystem = combatSystem;
  }

  /** 每帧驱动植物更新 */
  update(dt: number): void {
    if (!this.state.isRunning) return;
    for (const plant of this.state.plants) {
      plant.update(dt);
    }
  }

  /**
   * 尝试在 (row, col) 种植指定植物。
   * 成功时扣阳光、写入棋盘并广播事件。
   */
  place(kind: PlantKind | null, row: number, col: number): PlaceResult {
    if (!kind) {
      this.bus.emit('plantRejected', { reason: 'no-selection', row, col });
      return { ok: false, reason: 'no-selection' };
    }

    if (!this.state.isInsideBoard(row, col)) {
      this.bus.emit('plantRejected', { reason: 'out-of-bounds', row, col });
      return { ok: false, reason: 'out-of-bounds' };
    }

    if (this.state.plantAt(row, col)) {
      this.bus.emit('plantRejected', { reason: 'occupied', row, col });
      return { ok: false, reason: 'occupied' };
    }

    const def = PLANT_REGISTRY[kind];
    if (this.state.sun < def.cost) {
      this.bus.emit('plantRejected', { reason: 'not-enough-sun', row, col });
      return { ok: false, reason: 'not-enough-sun' };
    }

    // 实例化并注入依赖
    let plant: Plant;
    if (kind === 'sunflower') {
      plant = new Sunflower(row, col, (sf) => this.sunSystem.spawnFromSunflower(sf));
    } else {
      plant = new Peashooter(
        row,
        col,
        (shooter) =>
          this.combatSystem.hasTargetInRow(shooter.row, shooter.x + 20),
        (shooter) => this.combatSystem.firePea(shooter),
      );
    }

    this.state.board[row]![col] = plant;
    this.state.plants.push(plant);

    // 扣除阳光
    this.state.sun -= def.cost;
    this.state.stats.plantsPlaced += 1;

    this.bus.emit('sunChanged', { sun: this.state.sun, delta: -def.cost });
    this.bus.emit('plantPlaced', { kind, row, col });

    // 种植后清空选中（经典手感：一次选择种一棵）
    this.clearSelection();

    return { ok: true };
  }

  /** 设置当前选中的植物卡片 */
  select(kind: PlantKind | null): void {
    if (this.state.selection.kind === kind) return;
    this.state.selection.kind = kind;
    this.bus.emit('selectionChanged', { kind });
  }

  /** 清空选中 */
  clearSelection(): void {
    this.select(null);
  }

  /** 切换选中状态（点击同一张卡片则取消） */
  toggleSelect(kind: PlantKind): void {
    if (this.state.selection.kind === kind) {
      this.clearSelection();
    } else {
      this.select(kind);
    }
  }

  /** 当前选中植物是否买得起 */
  canAfford(kind: PlantKind): boolean {
    return this.state.sun >= PLANT_REGISTRY[kind].cost;
  }

  /** 当前选中卡片的造价 */
  get selectedCost(): number {
    const kind = this.state.selection.kind;
    return kind ? PLANT_REGISTRY[kind].cost : 0;
  }
}
