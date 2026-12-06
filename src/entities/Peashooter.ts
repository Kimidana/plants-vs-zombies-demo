/**
 * 豌豆射手
 *
 * 检测同一行是否存在僵尸，若存在则按固定间隔发射豌豆。
 * 发射行为通过回调交给 CombatSystem，实体本身不直接创建 Pea 实例。
 */

import { Plant } from './Plant';
import type { PlantKind } from './PlantRegistry';
import { PLANT_STATS } from '../utils/constants';

/** 开火判定回调：返回 true 表示该行有可攻击目标 */
export type FireCheck = (shooter: Peashooter) => boolean;

/** 开火动作回调：由系统创建豌豆 */
export type FireAction = (shooter: Peashooter) => void;

export class Peashooter extends Plant {
  override readonly kind: PlantKind = 'peashooter';

  private timer: number;
  private readonly canFire: FireCheck;
  private readonly fire: FireAction;

  /** 开火后坐力动画 0..1 */
  recoil = 0;

  constructor(
    row: number,
    col: number,
    canFire?: FireCheck,
    fire?: FireAction,
  ) {
    super(row, col, PLANT_STATS.peashooter.maxHp);
    this.timer = PLANT_STATS.peashooter.firstFireDelay / 1000;
    this.canFire = canFire ?? (() => false);
    this.fire = fire ?? (() => {});
  }

  protected override onUpdate(dt: number): void {
    if (this.recoil > 0) {
      this.recoil = Math.max(0, this.recoil - dt * 6);
    }

    this.timer -= dt;
    if (this.timer > 0) return;

    if (this.canFire(this)) {
      this.timer = PLANT_STATS.peashooter.fireInterval / 1000;
      this.recoil = 1;
      this.fire(this);
    } else {
      // 没有目标时保持待命，避免长时间累积后瞬间连发
      this.timer = 0;
    }
  }
}
