/**
 * 阳光
 *
 * 玩家可点击收集。来源有两种：
 * 1. 向日葵产出（从植物位置弹出）
 * 2. 天空自然掉落（从画布顶部落到随机位置）
 *
 * 拥有「下落 → 停留 → 超时消失」的生命周期。
 */

import { Entity } from './Entity';
import { SUN_FALL_DURATION, SUN_LIFETIME } from '../utils/constants';
import { easeOutCubic } from '../utils/math';

/** 阳光来源 */
export type SunSource = 'sky' | 'sunflower';

export class Sun extends Entity {
  readonly value: number;
  readonly source: SunSource;

  /** 下落起点（世界坐标） */
  private readonly startY: number;
  /** 下落终点（世界坐标） */
  private readonly targetY: number;

  /** 下落进度 0..1 */
  private fallProgress: number;

  /** 是否已经落地 */
  landed = false;

  /** 落地后剩余存在时间（秒） */
  private lifeRemaining: number;

  /** 收集时的缩小动画 0..1 */
  private collectProgress = 0;

  /** 是否正在被收集（播放动画中） */
  collected = false;

  /** 脉动相位，渲染用 */
  readonly phase: number;

  constructor(
    x: number,
    targetY: number,
    value: number,
    source: SunSource,
    options?: { startY?: number; instant?: boolean },
  ) {
    super(x, options?.startY ?? targetY);
    this.startY = options?.startY ?? targetY;
    this.targetY = targetY;
    this.value = value;
    this.source = source;
    this.fallProgress = options?.instant ? 1 : 0;
    this.landed = !!options?.instant || this.startY === this.targetY;
    this.lifeRemaining = SUN_LIFETIME / 1000;
    this.phase = Math.random() * Math.PI * 2;
  }

  /** 可点击半径随下落略缩放，落地后固定 */
  get clickable(): boolean {
    return this.alive && !this.collected;
  }

  /** 收集：立即标记，播放收缩动画后移除 */
  collect(): boolean {
    if (!this.clickable) return false;
    this.collected = true;
    this.collectProgress = 0;
    return true;
  }

  override update(dt: number): void {
    if (!this.alive) return;
    this.age += dt;

    if (this.collected) {
      this.collectProgress += dt * 6;
      if (this.collectProgress >= 1) {
        this.kill();
      }
      return;
    }

    // 下落阶段
    if (!this.landed) {
      this.fallProgress += dt * (1000 / SUN_FALL_DURATION);
      if (this.fallProgress >= 1) {
        this.fallProgress = 1;
        this.landed = true;
        this.y = this.targetY;
      } else {
        this.y = this.startY + (this.targetY - this.startY) * easeOutCubic(this.fallProgress);
      }
      return;
    }

    // 停留阶段：超时消失
    this.lifeRemaining -= dt;
    if (this.lifeRemaining <= 0) {
      this.kill();
    }
  }

  /** 渲染用的缩放（下落时略小，收集时缩小） */
  get renderScale(): number {
    if (this.collected) {
      return 1 - this.collectProgress * 0.8;
    }
    if (!this.landed) {
      return 0.75 + this.fallProgress * 0.25;
    }
    return 1;
  }

  /** 剩余生命比例 0..1，剩余不足 30% 时渲染层会闪烁提示 */
  get lifeRatio(): number {
    return Math.max(0, this.lifeRemaining / (SUN_LIFETIME / 1000));
  }

  /** 收集动画进度，供渲染使用 */
  get collectAnim(): number {
    return this.collectProgress;
  }
}
