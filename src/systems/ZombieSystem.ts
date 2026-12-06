/**
 * 僵尸系统
 *
 * 职责：
 * 1. 按难度曲线定时生成僵尸（间隔随时间递减）；
 * 2. 驱动僵尸移动与状态机；
 * 3. 检测突破防线（玩家失败条件）；
 * 4. 清理死亡僵尸。
 */

import type { GameState } from '../game/GameState';
import type { EventBus } from '../game/EventBus';
import type { GameEvents } from '../game/GameEvents';
import { NormalZombie } from '../entities/NormalZombie';
import {
  CANVAS_WIDTH,
  ZOMBIE_SPAWN_OFFSET_X,
  ROWS,
  ZOMBIE_FIRST_SPAWN_DELAY,
  ZOMBIE_SPAWN_INTERVAL_MAX,
  ZOMBIE_SPAWN_INTERVAL_MIN,
  GAME_DURATION,
} from '../utils/constants';
import { clamp, lerp, randInt } from '../utils/math';

export class ZombieSystem {
  private state: GameState;
  private bus: EventBus<GameEvents>;

  /** 距离下次生成僵尸的剩余时间（秒） */
  private spawnTimer: number;

  /** 已生成的僵尸总数，用于控制难度曲线 */
  private spawnedCount = 0;

  /** 上一次生成的行，尽量避免连续同一行 */
  private lastRow = -1;

  constructor(state: GameState, bus: EventBus<GameEvents>) {
    this.state = state;
    this.bus = bus;
    this.spawnTimer = ZOMBIE_FIRST_SPAWN_DELAY / 1000;
  }

  /** 重新开始时重置 */
  reset(): void {
    this.spawnTimer = ZOMBIE_FIRST_SPAWN_DELAY / 1000;
    this.spawnedCount = 0;
    this.lastRow = -1;
  }

  /** 每帧更新 */
  update(dt: number): void {
    if (!this.state.isRunning) return;

    this.updateSpawning(dt);

    // 驱动僵尸
    for (const zombie of this.state.zombies) {
      zombie.update(dt);
    }

    this.checkBreach();
    this.prune();
  }

  /** 当前难度下的生成间隔（秒） */
  private currentInterval(): number {
    // 用全局进度（0..1）在 [MAX, MIN] 之间平滑插值
    const t = clamp(this.state.elapsed / GAME_DURATION, 0, 1);
    const ms = lerp(ZOMBIE_SPAWN_INTERVAL_MAX, ZOMBIE_SPAWN_INTERVAL_MIN, t);
    // 加入 ±15% 抖动，避免节奏过于机械
    const jitter = 1 + (Math.random() - 0.5) * 0.3;
    return (ms / 1000) * jitter;
  }

  private updateSpawning(dt: number): void {
    this.spawnTimer -= dt;
    if (this.spawnTimer > 0) return;

    this.spawnZombie();
    this.spawnTimer = this.currentInterval();
  }

  /** 生成一个僵尸 */
  private spawnZombie(): void {
    // 随机行，但避免连续两次同一行
    let row = randInt(0, ROWS - 1);
    if (ROWS > 1 && row === this.lastRow) {
      row = (row + randInt(1, ROWS - 1)) % ROWS;
    }
    this.spawnZombieAt(row);
  }

  /**
   * 在指定行生成僵尸。
   * 正常流程由 spawnZombie 调用；测试与调试也可直接调用。
   */
  spawnZombieAt(row: number): void {
    const safeRow = clamp(Math.floor(row), 0, ROWS - 1);
    this.lastRow = safeRow;

    const x = CANVAS_WIDTH + ZOMBIE_SPAWN_OFFSET_X;
    const zombie = new NormalZombie(safeRow, x);

    this.state.zombies.push(zombie);
    this.state.stats.zombiesSpawned += 1;
    this.spawnedCount += 1;

    this.bus.emit('zombieIncoming', { row: safeRow });
  }

  /** 检测是否有僵尸突破左边界 */
  private checkBreach(): void {
    if (!this.state.isRunning) return;

    for (const zombie of this.state.zombies) {
      if (zombie.isDying || !zombie.alive) continue;
      if (zombie.x <= -zombie.width) {
        this.bus.emit('zombieBreached', { row: zombie.row });
        return;
      }
    }
  }

  /** 清理已死亡僵尸 */
  private prune(): void {
    const zombies = this.state.zombies;
    let write = 0;
    for (let read = 0; read < zombies.length; read += 1) {
      const z = zombies[read]!;
      if (z.alive) {
        zombies[write] = z;
        write += 1;
      }
    }
    zombies.length = write;
  }

  /** 场上存活的僵尸数量（调试用） */
  get activeCount(): number {
    return this.state.zombies.filter((z) => z.alive && !z.isDying).length;
  }
}
