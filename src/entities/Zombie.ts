/**
 * 僵尸基类
 *
 * 设计目标：移动、生命值、状态机（行走 / 啃食 / 受击 / 死亡）都做成可扩展的，
 * 后续增加「路障僵尸 / 铁桶僵尸 / 撑杆跳僵尸」时只需继承并覆写数值与绘制。
 */

import { Entity } from './Entity';
import { ZOMBIE_STATS, ZOMBIE_DEATH_FADE } from '../utils/constants';
import { rowToY } from '../utils/grid';

/** 僵尸行为状态 */
export type ZombieState = 'walking' | 'eating' | 'dying';

export abstract class Zombie extends Entity {
  /** 僵尸种类标识（子类覆写） */
  abstract readonly type: 'normal';

  /** 所在行 */
  readonly row: number;

  /** 生命值 */
  maxHp: number;
  hp: number;

  /** 移动速度（像素/秒） */
  speed: number;

  /** 啃食伤害（每秒） */
  eatDamagePerSecond: number;

  /** 碰撞体尺寸 */
  readonly width: number;
  readonly height: number;

  /** 当前状态 */
  state: ZombieState = 'walking';

  /** 受击闪白计时（秒） */
  hitFlash = 0;

  /** 受击硬直计时（秒），期间不移动 */
  stun = 0;

  /** 行走动画相位（秒），渲染层使用 */
  walkPhase = 0;

  /** 死亡淡出进度 0..1，1 表示可以移除 */
  deathProgress = 0;

  /** 是否有植物正在被本僵尸啃食 */
  eatingTarget: unknown = null;

  constructor(row: number, x: number) {
    super(x, rowToY(row));
    this.row = row;
    const stat = ZOMBIE_STATS.normal;
    this.maxHp = stat.maxHp;
    this.hp = stat.maxHp;
    this.speed = stat.speed;
    this.eatDamagePerSecond = stat.eatDamagePerSecond;
    this.width = stat.width;
    this.height = stat.height;
  }

  get hpRatio(): number {
    return Math.max(0, Math.min(1, this.hp / this.maxHp));
  }

  get isDying(): boolean {
    return this.state === 'dying';
  }

  /** 受到伤害；返回是否致死 */
  takeDamage(amount: number): boolean {
    if (this.state === 'dying') return false;
    this.hp -= amount;
    this.hitFlash = 0.12;
    this.stun = ZOMBIE_STATS.normal.hitStun / 1000;

    if (this.hp <= 0) {
      this.hp = 0;
      this.state = 'dying';
      this.deathProgress = 0;
      return true;
    }
    return false;
  }

  /** 碰撞盒（世界坐标，左上角） */
  getBounds(): { x: number; y: number; width: number; height: number } {
    return {
      x: this.x - this.width / 2,
      y: this.y - this.height / 2,
      width: this.width,
      height: this.height,
    };
  }

  override update(dt: number): void {
    if (!this.alive) return;
    this.age += dt;

    if (this.state === 'dying') {
      this.deathProgress += dt * (1000 / ZOMBIE_DEATH_FADE);
      if (this.deathProgress >= 1) {
        this.deathProgress = 1;
        this.kill();
      }
      return;
    }

    if (this.hitFlash > 0) this.hitFlash = Math.max(0, this.hitFlash - dt);
    if (this.stun > 0) {
      this.stun = Math.max(0, this.stun - dt);
      this.walkPhase += dt * 2;
      return;
    }

    if (this.state === 'walking') {
      this.x -= this.speed * dt;
      this.walkPhase += dt * (this.speed / 12);
    } else if (this.state === 'eating') {
      // 啃食时播放咀嚼动画，位置不变
      this.walkPhase += dt * 6;
    }
  }
}
