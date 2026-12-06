/**
 * 战斗系统
 *
 * 职责：
 * 1. 豌豆射手的目标检测与开火；
 * 2. 豌豆飞行与命中判定；
 * 3. 僵尸啃食植物；
 * 4. 死亡实体清理与击杀统计。
 *
 * 该系统不直接修改 UI，所有可见结果通过事件总线广播。
 */

import type { GameState } from '../game/GameState';
import type { EventBus } from '../game/EventBus';
import type { GameEvents } from '../game/GameEvents';
import { Pea } from '../entities/Pea';
import type { Peashooter } from '../entities/Peashooter';
import type { Zombie } from '../entities/Zombie';
import { CANVAS_WIDTH, PEA_STATS } from '../utils/constants';

/** 豌豆射手枪口相对植物中心的偏移 */
const MUZZLE_OFFSET_X = 26;
const MUZZLE_OFFSET_Y = -16;

/** 僵尸啃食植物的水平触发距离 */
const EAT_REACH = 26;

export class CombatSystem {
  private state: GameState;
  private bus: EventBus<GameEvents>;

  constructor(state: GameState, bus: EventBus<GameEvents>) {
    this.state = state;
    this.bus = bus;
  }

  /** 每帧更新 */
  update(dt: number): void {
    if (!this.state.isRunning) return;

    this.updatePeas(dt);
    this.updateEating(dt);
    this.pruneDead();
  }

  // -------------------------------------------------------------------------
  // 豌豆
  // -------------------------------------------------------------------------

  /** 供 Peashooter 判断本行是否有目标 */
  hasTargetInRow(row: number, fromX: number): boolean {
    for (const zombie of this.state.zombies) {
      if (!zombie.alive || zombie.isDying) continue;
      if (zombie.row !== row) continue;
      // 只攻击自己前方的（右侧）僵尸
      if (zombie.x + zombie.width / 2 > fromX) return true;
    }
    return false;
  }

  /** 供 Peashooter 回调：发射一颗豌豆 */
  firePea(shooter: Peashooter): void {
    const pea = new Pea(
      shooter.row,
      shooter.x + MUZZLE_OFFSET_X,
      shooter.y + MUZZLE_OFFSET_Y,
      PEA_STATS.damage,
    );
    this.state.peas.push(pea);
  }

  /** 更新豌豆并做命中判定 */
  private updatePeas(dt: number): void {
    const peas = this.state.peas;
    const zombies = this.state.zombies;

    for (const pea of peas) {
      pea.update(dt);
      if (!pea.alive || pea.isSpent) continue;

      for (const zombie of zombies) {
        if (!zombie.alive || zombie.isDying) continue;
        if (zombie.row !== pea.row) continue;

        const bounds = zombie.getBounds();
        // 豌豆中心是否落入僵尸碰撞盒（略微放宽 X，避免高速穿透）
        const withinX =
          pea.x + pea.radius >= bounds.x &&
          pea.x - pea.radius <= bounds.x + bounds.width;
        const withinY =
          pea.y + pea.radius >= bounds.y &&
          pea.y - pea.radius <= bounds.y + bounds.height;

        if (withinX && withinY) {
          if (!pea.hit()) break;
          const killed = zombie.takeDamage(pea.damage);
          if (killed) {
            this.state.stats.zombiesKilled += 1;
            this.bus.emit('zombieKilled', { row: zombie.row });
          }
          break;
        }
      }

      // 飞出右边界则回收
      if (pea.alive && !pea.isSpent && pea.x > CANVAS_WIDTH + 40) {
        pea.kill();
      }
    }
  }

  // -------------------------------------------------------------------------
  // 啃食
  // -------------------------------------------------------------------------

  /** 僵尸啃食植物：到达植物位置时停止移动并持续造成伤害 */
  private updateEating(dt: number): void {
    // 先重置所有植物的啃食标记
    const eatenPlants = new Set<number>();

    for (const zombie of this.state.zombies) {
      if (!zombie.alive || zombie.isDying) continue;

      const target = this.findEdiblePlant(zombie);
      if (!target) {
        if (zombie.state === 'eating') zombie.state = 'walking';
        continue;
      }

      zombie.state = 'eating';
      zombie.eatingTarget = target;
      eatenPlants.add(target.id);

      const killed = target.takeDamage(zombie.eatDamagePerSecond * dt);
      if (killed) {
        // 植物被吃掉：从棋盘移除，僵尸恢复行走
        this.removePlantAt(target.row, target.col);
        zombie.state = 'walking';
        zombie.eatingTarget = null;
      }
    }

    for (const plant of this.state.plants) {
      plant.beingEaten = eatenPlants.has(plant.id);
    }
  }

  /** 找到僵尸当前可啃食的植物 */
  private findEdiblePlant(zombie: Zombie) {
    // 僵尸嘴部位置略偏左
    const mouthX = zombie.x - zombie.width * 0.28;

    let best: (typeof this.state.plants)[number] | null = null;
    let bestDist = Infinity;

    for (const plant of this.state.plants) {
      if (!plant.alive) continue;
      if (plant.row !== zombie.row) continue;

      const dist = Math.abs(mouthX - plant.x);
      if (dist <= EAT_REACH + 24 && dist < bestDist) {
        best = plant;
        bestDist = dist;
      }
    }
    return best;
  }

  /** 从棋盘与植物列表移除指定格的植物 */
  private removePlantAt(row: number, col: number): void {
    const plant = this.state.plantAt(row, col);
    if (!plant) return;
    this.state.board[row]![col] = null;
    plant.kill();
  }

  // -------------------------------------------------------------------------
  // 清理
  // -------------------------------------------------------------------------

  /** 清理死亡实体（原地压缩数组，避免频繁 splice） */
  private pruneDead(): void {
    const { peas, plants } = this.state;

    let w = 0;
    for (let r = 0; r < peas.length; r += 1) {
      const pea = peas[r]!;
      if (pea.alive) {
        peas[w] = pea;
        w += 1;
      }
    }
    peas.length = w;

    w = 0;
    for (let r = 0; r < plants.length; r += 1) {
      const p = plants[r]!;
      if (p.alive) {
        plants[w] = p;
        w += 1;
      } else {
        // 确保棋盘引用同步清空
        if (this.state.board[p.row]?.[p.col] === p) {
          this.state.board[p.row]![p.col] = null;
        }
      }
    }
    plants.length = w;
  }
}
