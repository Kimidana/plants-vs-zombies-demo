/**
 * 阳光系统
 *
 * 职责：
 * 1. 定期在草坪随机位置掉落阳光；
 * 2. 处理向日葵产出的阳光；
 * 3. 处理玩家点击收集；
 * 4. 清理过期阳光。
 */

import type { GameState } from '../game/GameState';
import type { EventBus } from '../game/EventBus';
import type { GameEvents } from '../game/GameEvents';
import { Sun } from '../entities/Sun';
import type { Sunflower } from '../entities/Sunflower';
import {
  CANVAS_WIDTH,
  LAWN_OFFSET_Y,
  ROWS,
  CELL_HEIGHT,
  SUN_CLICK_RADIUS,
  SUN_DROP_INTERVAL_MAX,
  SUN_DROP_INTERVAL_MIN,
  SUN_VALUE,
} from '../utils/constants';
import { distanceSq, randRange, randInt } from '../utils/math';
import { rowToY } from '../utils/grid';

export class SunSystem {
  private state: GameState;
  private bus: EventBus<GameEvents>;

  /** 距离下次天空落阳光的剩余时间（秒） */
  private skyTimer: number;
  /** 下落位置缓存的下一行 */
  private nextSkyRow: number;

  constructor(state: GameState, bus: EventBus<GameEvents>) {
    this.state = state;
    this.bus = bus;
    this.skyTimer = randRange(
      SUN_DROP_INTERVAL_MIN / 1000,
      SUN_DROP_INTERVAL_MAX / 1000,
    );
    this.nextSkyRow = randInt(0, ROWS - 1);
  }

  /** 重新开始时重置计时器 */
  reset(): void {
    this.skyTimer = randRange(
      SUN_DROP_INTERVAL_MIN / 1000,
      SUN_DROP_INTERVAL_MAX / 1000,
    );
    this.nextSkyRow = randInt(0, ROWS - 1);
  }

  /** 每帧更新 */
  update(dt: number): void {
    if (!this.state.isRunning) return;

    // 天空自然掉落
    this.skyTimer -= dt;
    if (this.skyTimer <= 0) {
      this.spawnSkySun();
      this.skyTimer = randRange(
        SUN_DROP_INTERVAL_MIN / 1000,
        SUN_DROP_INTERVAL_MAX / 1000,
      );
    }

    // 更新所有阳光
    for (const sun of this.state.suns) {
      sun.update(dt);
    }

    // 清理已消失的阳光
    this.prune();
  }

  /** 在随机列 + 随机行掉落一个阳光 */
  private spawnSkySun(): void {
    const row = this.nextSkyRow;
    this.nextSkyRow = randInt(0, ROWS - 1);

    // 落在行的范围内随机偏移，避免总在同一高度
    const pad = 14;
    const targetY =
      rowToY(row) + randRange(-CELL_HEIGHT / 2 + pad, CELL_HEIGHT / 2 - pad);

    const x = randRange(60, CANVAS_WIDTH - 60);
    const sun = new Sun(x, targetY, SUN_VALUE, 'sky', {
      startY: LAWN_OFFSET_Y - 40,
    });
    this.state.suns.push(sun);
  }

  /** 由向日葵触发：在花附近生成一个阳光 */
  spawnFromSunflower(sunflower: Sunflower): void {
    const x = sunflower.x + randRange(-16, 16);
    const targetY = Math.min(
      sunflower.y + 34,
      rowToY(ROWS - 1) + CELL_HEIGHT / 2 - 18,
    );
    const sun = new Sun(x, targetY, sunflower.sunValue, 'sunflower', {
      startY: sunflower.y - 6,
    });
    this.state.suns.push(sun);
  }

  /**
   * 尝试在给定世界坐标处收集阳光。
   * @returns 是否成功收集
   */
  tryCollectAt(worldX: number, worldY: number): boolean {
    if (this.state.isOver) return false;

    // 从后往前找，优先收集视觉上更靠前的阳光
    for (let i = this.state.suns.length - 1; i >= 0; i -= 1) {
      const sun = this.state.suns[i]!;
      if (!sun.clickable) continue;

      const radius = SUN_CLICK_RADIUS * (sun.landed ? 1 : 0.8);
      if (distanceSq(worldX, worldY, sun.x, sun.y) <= radius * radius) {
        if (!sun.collect()) continue;

        const amount = sun.value;
        this.state.sun += amount;
        this.state.stats.sunCollected += amount;

        this.bus.emit('sunChanged', { sun: this.state.sun, delta: amount });
        this.bus.emit('sunCollected', { amount });
        this.bus.emit('sunCollectedAt', { x: sun.x, y: sun.y, amount });
        return true;
      }
    }
    return false;
  }

  /** 收集所有已落地阳光（调试/无障碍辅助，暂未绑定快捷键） */
  collectAllLanded(): number {
    let total = 0;
    for (const sun of this.state.suns) {
      if (!sun.landed || !sun.clickable) continue;
      if (sun.collect()) {
        total += sun.value;
      }
    }
    if (total > 0) {
      this.state.sun += total;
      this.state.stats.sunCollected += total;
      this.bus.emit('sunChanged', { sun: this.state.sun, delta: total });
      this.bus.emit('sunCollected', { amount: total });
    }
    return total;
  }

  /** 移除已死亡的阳光 */
  private prune(): void {
    const suns = this.state.suns;
    let write = 0;
    for (let read = 0; read < suns.length; read += 1) {
      const sun = suns[read]!;
      if (sun.alive) {
        suns[write] = sun;
        write += 1;
      }
    }
    suns.length = write;
  }

  /** 当前场上阳光数量（调试用） */
  get activeSunCount(): number {
    return this.state.suns.filter((s) => s.alive && !s.collected).length;
  }
}
