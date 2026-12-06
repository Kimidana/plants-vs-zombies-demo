/**
 * 普通僵尸
 *
 * 第一版唯一的僵尸类型。数值来自 ZOMBIE_STATS.normal，
 * 后续新僵尸类型通过继承 Zombie 并覆写构造函数即可。
 */

import { Zombie } from './Zombie';

export class NormalZombie extends Zombie {
  override readonly type = 'normal' as const;

  constructor(row: number, x: number) {
    super(row, x);
  }
}
