/**
 * 实体基类
 *
 * 所有游戏实体（植物 / 僵尸 / 豌豆 / 阳光）共享：世界坐标、存活状态与更新接口。
 * 统一基类让系统层可以泛型化处理「遍历 + 清理」，也让将来新增实体成本很低。
 */

/** 实体通用标识与计时字段 */
export abstract class Entity {
  /** 全局自增 id，便于调试与去重 */
  readonly id: number;
  /** 世界坐标（像素，逻辑坐标，不含摄像机偏移） */
  x: number;
  y: number;
  /** 是否仍然有效；为 false 时会在下一帧被系统清理 */
  alive = true;
  /** 已存活时间（秒） */
  age = 0;

  private static nextId = 1;

  constructor(x: number, y: number) {
    this.id = Entity.nextId++;
    this.x = x;
    this.y = y;
  }

  /** 逻辑更新，dt 为固定步长（秒） */
  update(_dt: number): void {
    // 子类按需实现
  }

  /** 标记为死亡，等待系统统一清理 */
  kill(): void {
    this.alive = false;
  }

  /** 计算与另一实体的水平距离 */
  distanceXTo(other: Entity): number {
    return Math.abs(this.x - other.x);
  }
}
