/**
 * 植物注册表
 *
 * 卡片 UI、种植逻辑、渲染分派都依赖此表。新增植物类型时只需：
 * 1. 在 entities/ 下实现新的 Plant 子类；
 * 2. 在 PLANT_REGISTRY 中登记；
 * 3. 注册渲染函数（renderers/PlantRenderer.ts）。
 */

import type { Plant } from './Plant';
import { Sunflower } from './Sunflower';
import { Peashooter } from './Peashooter';

/** 当前支持的植物种类 */
export type PlantKind = 'sunflower' | 'peashooter';

export interface PlantDefinition {
  kind: PlantKind;
  /** 展示名称 */
  name: string;
  /** 副标题 / 一句话说明 */
  description: string;
  /** 阳光造价 */
  cost: number;
  /** 卡片主题色 */
  color: string;
  /** 卡片上使用的图形标识（emoji 兜底，Canvas 绘制为主） */
  icon: string;
  /** 工厂函数 */
  create: (row: number, col: number) => Plant;
}

export const PLANT_REGISTRY: Record<PlantKind, PlantDefinition> = {
  sunflower: {
    kind: 'sunflower',
    name: '向日葵',
    description: '定期生产阳光',
    cost: 50,
    color: '#f6c945',
    icon: '🌻',
    create: (row, col) => new Sunflower(row, col),
  },
  peashooter: {
    kind: 'peashooter',
    name: '豌豆射手',
    description: '向本行僵尸射击',
    cost: 100,
    color: '#63b04c',
    icon: '🌱',
    create: (row, col) => new Peashooter(row, col),
  },
};

/** 卡片栏展示顺序（未来可改为关卡配置） */
export const PLANT_ORDER: readonly PlantKind[] = ['sunflower', 'peashooter'];

/** 取植物定义 */
export function getPlantDef(kind: PlantKind): PlantDefinition {
  return PLANT_REGISTRY[kind];
}
