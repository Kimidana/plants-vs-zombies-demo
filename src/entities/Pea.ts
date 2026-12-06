/**
 * 豌豆
 *
 * 由豌豆射手向右发射，水平飞行，命中同一行僵尸造成伤害。
 * 命中后播放极短的爆裂动画再回收，回收由 update 自身完成（不依赖 setTimeout），
 * 保证逻辑与游戏时钟一致、暂停后不会残留副作用。
 */

import { Entity } from './Entity';
import { PEA_STATS } from '../utils/constants';

/** 爆裂动画时长（秒） */
const BURST_DURATION = 0.09;

export class Pea extends Entity {
  /** 所在行 */
  readonly row: number;
  /** 伤害值 */
  readonly damage: number;
  /** 飞行速度（像素/秒） */
  readonly speed: number;
  /** 半径，用于碰撞检测 */
  readonly radius: number;

  /** 爆裂动画剩余时间（秒），> 0 表示已命中 */
  private burstRemaining = 0;
  /** 是否已命中过，防止一颗豌豆结算多次 */
  private hasHit = false;

  constructor(row: number, x: number, y: number, damage = PEA_STATS.damage) {
    super(x, y);
    this.row = row;
    this.damage = damage;
    this.speed = PEA_STATS.speed;
    this.radius = PEA_STATS.radius;
  }

  override update(dt: number): void {
    if (!this.alive) return;
    this.age += dt;

    // 命中后播放爆裂动画，结束后自行回收
    if (this.hasHit) {
      this.burstRemaining -= dt;
      if (this.burstRemaining <= 0) {
        this.kill();
      }
      return;
    }

    this.x += this.speed * dt;
  }

  /**
   * 标记命中。返回 false 表示该豌豆已经命中过目标（调用方不应重复结算伤害）。
   */
  hit(): boolean {
    if (this.hasHit || !this.alive) return false;
    this.hasHit = true;
    this.burstRemaining = BURST_DURATION;
    return true;
  }

  /** 是否已经命中过目标 */
  get isSpent(): boolean {
    return this.hasHit;
  }

  /** 爆裂动画进度 0..1，渲染层用于扩散圆环 */
  get burstProgress(): number {
    if (!this.hasHit) return 0;
    return 1 - Math.max(0, this.burstRemaining) / BURST_DURATION;
  }
}
