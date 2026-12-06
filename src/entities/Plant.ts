/**
 * 植物基类
 *
 * 植物固定在网格上，拥有生命值、受击反馈与冷却计时。
 * 具体的产能 / 射击行为由子类覆写 onUpdate 实现。
 */

import { Entity } from './Entity';
import type { PlantKind } from './PlantRegistry';
import { gridToWorldCenter } from '../utils/grid';
import { clamp } from '../utils/math';

export abstract class Plant extends Entity {
  abstract readonly kind: PlantKind;

  /** 所在行 / 列 */
  readonly row: number;
  readonly col: number;

  /** 生命值 */
  maxHp: number;
  hp: number;

  /** 受伤闪白计时（秒），用于受击反馈 */
  hitFlash = 0;

  /** 刚种下时的弹出动画进度 0..1 */
  spawnPop = 0;

  /** 是否正在被僵尸啃食 */
  beingEaten = false;

  constructor(row: number, col: number, maxHp: number) {
    const { x, y } = gridToWorldCenter(row, col);
    super(x, y);
    this.row = row;
    this.col = col;
    this.maxHp = maxHp;
    this.hp = maxHp;
  }

  get hpRatio(): number {
    return clamp(this.hp / this.maxHp, 0, 1);
  }

  get isDead(): boolean {
    return this.hp <= 0 || !this.alive;
  }

  /** 受到伤害；返回是否被击杀 */
  takeDamage(amount: number): boolean {
    if (this.isDead) return false;
    this.hp = Math.max(0, this.hp - amount);
    this.hitFlash = 0.14;
    if (this.hp <= 0) {
      this.kill();
      return true;
    }
    return false;
  }

  /** 每帧通用更新；子类应调用 super.update(dt) */
  override update(dt: number): void {
    if (!this.alive) return;
    this.age += dt;
    if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt);
    if (this.spawnPop < 1) this.spawnPop = Math.min(1, this.spawnPop + dt * 5);
    this.onUpdate(dt);
  }

  /** 子类实现具体行为 */
  protected abstract onUpdate(_dt: number): void;

  /** 僵尸是否已经进入可啃食范围（由 CombatSystem 调用） */
  canBeEatenBy(zombieX: number, zombieHalfWidth: number, reach: number): boolean {
    return Math.abs(zombieX - this.x) < reach + zombieHalfWidth;
  }
}
