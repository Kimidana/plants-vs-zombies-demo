/**
 * 向日葵
 *
 * 每隔固定时间生产一个阳光，阳光从植物位置弹出后落到附近地面，等待玩家点击收集。
 * 通过事件回调把「产出阳光」交给 SunSystem，避免实体直接依赖系统。
 */

import { Plant } from './Plant';
import type { PlantKind } from './PlantRegistry';
import { PLANT_STATS, SUNFLOWER_SUN_VALUE } from '../utils/constants';

export class Sunflower extends Plant {
  override readonly kind: PlantKind = 'sunflower';

  /** 距离下次产出剩余时间（秒） */
  private timer: number;

  /** 产出阳光的回调，由 Game 注入 */
  private readonly onProduce: (sunflower: Sunflower) => void;

  /** 本次产出动画进度，用于让花冠轻微弹动 */
  produceAnim = 0;

  constructor(row: number, col: number, onProduce?: (sunflower: Sunflower) => void) {
    super(row, col, PLANT_STATS.sunflower.maxHp);
    this.timer = PLANT_STATS.sunflower.firstProduceDelay / 1000;
    this.onProduce = onProduce ?? (() => {});
  }

  /** 生产阳光的价值（供系统读取） */
  get sunValue(): number {
    return SUNFLOWER_SUN_VALUE;
  }

  protected override onUpdate(dt: number): void {
    if (this.produceAnim > 0) {
      this.produceAnim = Math.max(0, this.produceAnim - dt * 2.5);
    }

    this.timer -= dt;
    if (this.timer <= 0) {
      this.timer = PLANT_STATS.sunflower.produceInterval / 1000;
      this.produceAnim = 1;
      this.onProduce(this);
    }
  }

  /** 剩余产出倒计时（秒），用于 UI/调试 */
  get timeToProduce(): number {
    return this.timer;
  }
}
