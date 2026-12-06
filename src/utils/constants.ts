/**
 * 全局常量配置
 *
 * 所有与玩法相关的数值集中在此处，方便后续调参与平衡性调整。
 * 后续迭代（更多植物/僵尸/关卡）都应在此基础上扩展，而不是散落魔法数字。
 */

// ---------------------------------------------------------------------------
// 棋盘
// ---------------------------------------------------------------------------

/** 草坪行数 */
export const ROWS = 5;

/** 草坪列数 */
export const COLS = 9;

/** 单元格宽度（CSS 像素） */
export const CELL_WIDTH = 96;

/** 单元格高度（CSS 像素） */
export const CELL_HEIGHT = 110;

/** 草坪左侧留白（用于绘制房子/边界） */
export const LAWN_OFFSET_X = 0;

/** 草坪顶部留白 */
export const LAWN_OFFSET_Y = 0;

/** 画布逻辑宽度 */
export const CANVAS_WIDTH = COLS * CELL_WIDTH + LAWN_OFFSET_X;

/** 画布逻辑高度 */
export const CANVAS_HEIGHT = ROWS * CELL_HEIGHT + LAWN_OFFSET_Y;

/** 僵尸越过该 X 坐标（草坪左边缘）即判定玩家失败 */
export const DEFEAT_LINE_X = -CELL_WIDTH * 0.55;

// ---------------------------------------------------------------------------
// 经济系统
// ---------------------------------------------------------------------------

/** 游戏开始时的阳光数量 */
export const STARTING_SUN = 150;

/** 自然掉落阳光的间隔（毫秒） */
export const SUN_DROP_INTERVAL_MIN = 9000;
export const SUN_DROP_INTERVAL_MAX = 14000;

/** 阳光在场上停留的时间（毫秒），超时未收集则消失 */
export const SUN_LIFETIME = 12000;

/** 阳光从掉落点到落点的下落时长（毫秒） */
export const SUN_FALL_DURATION = 1400;

/** 阳光可点击半径（像素） */
export const SUN_CLICK_RADIUS = 34;

/** 阳光价值 */
export const SUN_VALUE = 25;

/** 向日葵产出的阳光价值 */
export const SUNFLOWER_SUN_VALUE = 25;

// ---------------------------------------------------------------------------
// 植物数值
// ---------------------------------------------------------------------------

export const PLANT_STATS = {
  sunflower: {
    /** 造价 */
    cost: 50,
    /** 生命值 */
    maxHp: 300,
    /** 生产阳光间隔（毫秒） */
    produceInterval: 8000,
    /** 首次生产延迟（毫秒） */
    firstProduceDelay: 4500,
  },
  peashooter: {
    cost: 100,
    maxHp: 300,
    /** 射击间隔（毫秒） */
    fireInterval: 1400,
    /** 首次射击延迟（毫秒） */
    firstFireDelay: 700,
  },
} as const;

/** 植物种植后的短暂冷却，防止误触重复种植同一格 */
export const PLANT_PLACE_COOLDOWN = 120;

// ---------------------------------------------------------------------------
// 僵尸数值
// ---------------------------------------------------------------------------

export const ZOMBIE_STATS = {
  normal: {
    maxHp: 200,
    /** 移动速度（像素/秒） */
    speed: 22,
    /** 啃食植物的伤害（每秒） */
    eatDamagePerSecond: 60,
    /** 被豌豆击中后的短暂减速/硬直（毫秒） */
    hitStun: 120,
    /** 碰撞体积宽度 */
    width: 46,
    /** 碰撞体积高度 */
    height: 76,
  },
} as const;

/** 僵尸首次出现延迟（毫秒） */
export const ZOMBIE_FIRST_SPAWN_DELAY = 7000;

/** 僵尸生成间隔：随时间从 MAX 渐进到 MIN，形成难度曲线 */
export const ZOMBIE_SPAWN_INTERVAL_MAX = 8500;
export const ZOMBIE_SPAWN_INTERVAL_MIN = 2600;

/** 游戏总时长（毫秒）：存活即胜利 */
export const GAME_DURATION = 120_000;

/** 僵尸从右边缘外多少像素生成 */
export const ZOMBIE_SPAWN_OFFSET_X = 60;

// ---------------------------------------------------------------------------
// 豌豆数值
// ---------------------------------------------------------------------------

export const PEA_STATS = {
  /** 伤害 */
  damage: 20,
  /** 飞行速度（像素/秒） */
  speed: 420,
  /** 半径 */
  radius: 9,
} as const;

// ---------------------------------------------------------------------------
// 渲染与视觉
// ---------------------------------------------------------------------------

/** 逻辑固定步长（秒），与渲染帧率解耦 */
export const FIXED_TIMESTEP = 1 / 60;

/** 单帧最多累积的逻辑步数，避免卡顿后追帧雪崩 */
export const MAX_STEPS_PER_FRAME = 5;

/** 草坪颜色（棋盘格交替） */
export const LAWN_COLOR_LIGHT = '#86c440';
export const LAWN_COLOR_DARK = '#6aa832';

/** 僵尸死亡后尸体淡出时长（毫秒） */
export const ZOMBIE_DEATH_FADE = 420;

// ---------------------------------------------------------------------------
// 调试
// ---------------------------------------------------------------------------

/** 是否显示碰撞体与网格调试信息（可通过 URL ?debug=1 开启） */
export const DEBUG_DEFAULT = false;

/** 存档 / 本地存储键名前缀 */
export const STORAGE_PREFIX = 'pvz-demo';
