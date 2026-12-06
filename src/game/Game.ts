/**
 * Game —— 游戏总控
 *
 * 职责：
 * 1. 持有 GameState 与各系统实例，负责它们的生命周期；
 * 2. 驱动固定步长更新与渲染；
 * 3. 处理输入事件（鼠标 / 键盘）；
 * 4. 判定胜负并在结束时冻结逻辑。
 *
 * 该类是唯一对外暴露的入口，UI 层只与它交互，不直接触碰内部系统。
 */

import { GameState } from './GameState';
import { GameLoop } from './GameLoop';
import { EventBus } from './EventBus';
import type { GameEvents } from './GameEvents';
import { SunSystem } from '../systems/SunSystem';
import { ZombieSystem } from '../systems/ZombieSystem';
import { CombatSystem } from '../systems/CombatSystem';
import { PlantSystem } from '../systems/PlantSystem';
import { Renderer } from '../render/Renderer';
import type { PlantKind } from '../entities/PlantRegistry';
import { PLANT_REGISTRY } from '../entities/PlantRegistry';
import {
  CANVAS_HEIGHT,
  CANVAS_WIDTH,
  CELL_HEIGHT,
  CELL_WIDTH,
  GAME_DURATION,
} from '../utils/constants';

export interface GameOptions {
  canvas: HTMLCanvasElement;
  debug?: boolean;
}

export class Game {
  readonly state: GameState;
  readonly bus: EventBus<GameEvents>;
  private loop: GameLoop;
  private renderer: Renderer;
  private canvas: HTMLCanvasElement;

  private sunSystem: SunSystem;
  private zombieSystem: ZombieSystem;
  private combatSystem: CombatSystem;
  private plantSystem: PlantSystem;

  /** 当前鼠标是否在画布上 */
  private pointerActive = false;

  /** 解绑函数集合，便于销毁时统一移除 */
  private disposers: (() => void)[] = [];

  /** 调试模式 */
  private debug: boolean;

  constructor(options: GameOptions) {
    this.canvas = options.canvas;
    this.debug = options.debug ?? false;

    this.state = new GameState();
    this.bus = new EventBus<GameEvents>();

    // 系统实例化：注意构造顺序（PlantSystem 依赖 sun/combat）
    this.sunSystem = new SunSystem(this.state, this.bus);
    this.combatSystem = new CombatSystem(this.state, this.bus);
    this.zombieSystem = new ZombieSystem(this.state, this.bus);
    this.plantSystem = new PlantSystem(
      this.state,
      this.bus,
      this.sunSystem,
      this.combatSystem,
    );

    this.setupCanvas();
    const ctx = this.canvas.getContext('2d')!;
    this.renderer = new Renderer(ctx, this.state, this.debug);

    this.loop = new GameLoop({
      update: (dt) => this.update(dt),
      render: (alpha) => this.render(alpha),
    });

    this.bindInput();
    this.bindGameEvents();

    // 初始渲染一帧，保证 ready 状态也有画面
    this.renderer.render(0);
  }

  // -------------------------------------------------------------------------
  // 初始化
  // -------------------------------------------------------------------------

  /** 配置画布尺寸（含 devicePixelRatio 适配，保证高分屏清晰） */
  private setupCanvas(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = CANVAS_WIDTH * dpr;
    this.canvas.height = CANVAS_HEIGHT * dpr;
    this.canvas.style.width = '100%';
    this.canvas.style.aspectRatio = `${CANVAS_WIDTH} / ${CANVAS_HEIGHT}`;

    const ctx = this.canvas.getContext('2d')!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.imageSmoothingEnabled = true;
  }

  /** 绑定鼠标与键盘输入 */
  private bindInput(): void {
    const onPointerMove = (e: PointerEvent) => {
      const { x, y } = this.toWorld(e);
      this.state.pointer.x = x;
      this.state.pointer.y = y;
      this.state.pointer.insideLawn =
        x >= 0 && x < CANVAS_WIDTH && y >= 0 && y < CANVAS_HEIGHT;
      this.pointerActive = true;
      this.updateCursor();
    };

    const onPointerLeave = () => {
      this.state.pointer.insideLawn = false;
      this.pointerActive = false;
      this.canvas.style.cursor = 'default';
    };

    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0) return;
      e.preventDefault();
      const { x, y } = this.toWorld(e);
      this.handleClick(x, y);
    };

    const onContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      // 右键取消选择
      if (this.state.selection.kind) {
        this.plantSystem.clearSelection();
      }
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (!this.state.isRunning) return;

      // 1/2 选择卡片，Esc 取消
      if (e.key === '1') this.selectCard('sunflower');
      else if (e.key === '2') this.selectCard('peashooter');
      else if (e.key === 'Escape') this.plantSystem.clearSelection();
      else if (e.key.toLowerCase() === 'c') this.sunSystem.collectAllLanded();
    };

    this.canvas.addEventListener('pointermove', onPointerMove);
    this.canvas.addEventListener('pointerleave', onPointerLeave);
    this.canvas.addEventListener('pointerdown', onPointerDown);
    this.canvas.addEventListener('contextmenu', onContextMenu);
    window.addEventListener('keydown', onKeyDown);

    this.disposers.push(
      () => this.canvas.removeEventListener('pointermove', onPointerMove),
      () => this.canvas.removeEventListener('pointerleave', onPointerLeave),
      () => this.canvas.removeEventListener('pointerdown', onPointerDown),
      () => this.canvas.removeEventListener('contextmenu', onContextMenu),
      () => window.removeEventListener('keydown', onKeyDown),
    );
  }

  /** 订阅游戏事件，驱动视觉特效 */
  private bindGameEvents(): void {
    const offCollected = this.bus.on('sunCollectedAt', ({ x, y, amount }) => {
      this.renderer.addFloatingText({
        x,
        y: y - 10,
        text: `+${amount}`,
        age: 0,
        life: 0.9,
        color: '#ffe066',
      });
    });

    const offKilled = this.bus.on('zombieKilled', () => {
      this.renderer.addFloatingText({
        x: CANVAS_WIDTH * 0.5,
        y: CANVAS_HEIGHT * 0.5,
        text: '',
        age: 0,
        life: 0.01,
        color: '#fff',
      });
    });

    const offBreached = this.bus.on('zombieBreached', () => {
      this.renderer.addShake(10);
    });

    this.disposers.push(offCollected, offKilled, offBreached);
  }

  /** 屏幕坐标 → 世界坐标 */
  private toWorld(e: PointerEvent | MouseEvent): { x: number; y: number } {
    const rect = this.canvas.getBoundingClientRect();
    const scaleX = CANVAS_WIDTH / rect.width;
    const scaleY = CANVAS_HEIGHT / rect.height;
    return {
      x: (e.clientX - rect.left) * scaleX,
      y: (e.clientY - rect.top) * scaleY,
    };
  }

  /** 根据当前选择更新鼠标指针样式 */
  private updateCursor(): void {
    if (!this.pointerActive) return;
    const kind = this.state.selection.kind;
    if (!kind) {
      this.canvas.style.cursor = 'default';
      return;
    }
    const affordable = this.state.sun >= PLANT_REGISTRY[kind].cost;
    this.canvas.style.cursor = affordable ? 'crosshair' : 'not-allowed';
  }

  // -------------------------------------------------------------------------
  // 输入处理
  // -------------------------------------------------------------------------

  /** 处理画布点击 */
  private handleClick(worldX: number, worldY: number): void {
    // 优先收集阳光（即使未选中植物也能收集）
    if (this.sunSystem.tryCollectAt(worldX, worldY)) {
      this.updateCursor();
      return;
    }

    if (!this.state.isRunning) return;

    const row = Math.floor(worldY / CELL_HEIGHT);
    const col = Math.floor(worldX / CELL_WIDTH);
    if (!this.state.isInsideBoard(row, col)) return;

    const kind = this.state.selection.kind;
    if (!kind) return;

    const result = this.plantSystem.place(kind, row, col);
    if (result.ok) {
      this.updateCursor();
    }
  }

  /** 选择卡片（供 UI 调用） */
  selectCard(kind: PlantKind): void {
    if (!this.state.isRunning) return;
    if (!this.plantSystem.canAfford(kind)) {
      // 买不起也允许选中（便于查看），但给出拒绝反馈
      this.bus.emit('plantRejected', {
        reason: 'not-enough-sun',
        row: -1,
        col: -1,
      });
    }
    this.plantSystem.toggleSelect(kind);
    this.updateCursor();
  }

  /** 清空选择 */
  clearSelection(): void {
    this.plantSystem.clearSelection();
    this.updateCursor();
  }

  // -------------------------------------------------------------------------
  // 生命周期
  // -------------------------------------------------------------------------

  /** 开始游戏 */
  start(): void {
    if (this.state.phase === 'playing') return;
    if (this.state.phase === 'ready') {
      this.state.phase = 'playing';
      this.loop.start();
      this.bus.emit('phaseChanged', { phase: 'playing', endReason: null });
      return;
    }
    // 已结束状态调用 start 视为重开
    this.restart();
  }

  /** 重新开始 */
  restart(): void {
    this.state.reset();
    this.sunSystem.reset();
    this.zombieSystem.reset();
    this.renderer.reset();
    this.loop.reset();

    this.state.phase = 'playing';
    this.loop.start();
    this.bus.emit('restarted', {});
    this.bus.emit('phaseChanged', { phase: 'playing', endReason: null });
    this.bus.emit('sunChanged', { sun: this.state.sun, delta: 0 });
    this.bus.emit('selectionChanged', { kind: null });
  }

  /** 暂停 / 继续 */
  togglePause(): void {
    if (this.state.phase === 'playing') {
      this.state.phase = 'paused';
      this.bus.emit('phaseChanged', { phase: 'paused', endReason: null });
    } else if (this.state.phase === 'paused') {
      this.state.phase = 'playing';
      this.bus.emit('phaseChanged', { phase: 'playing', endReason: null });
    }
  }

  /** 销毁游戏，释放所有资源 */
  destroy(): void {
    this.loop.stop();
    for (const dispose of this.disposers) dispose();
    this.disposers = [];
    this.bus.clear();
  }

  // -------------------------------------------------------------------------
  // 每帧更新
  // -------------------------------------------------------------------------

  private update(dt: number): void {
    const state = this.state;

    if (state.phase !== 'playing') return;

    // 推进时间
    state.elapsed += dt * 1000;

    // 系统更新顺序：产出 → 生成 → 战斗 → 植物行为
    this.sunSystem.update(dt);
    this.zombieSystem.update(dt);
    this.plantSystem.update(dt);
    this.combatSystem.update(dt);

    this.checkWinLose();
  }

  /** 胜负判定 */
  private checkWinLose(): void {
    const state = this.state;

    // 失败：有僵尸突破左侧防线
    const breached = state.zombies.some(
      (z) => z.alive && !z.isDying && z.x <= -z.width * 0.5,
    );
    if (breached) {
      this.endGame('lost', 'zombie-broke-through');
      return;
    }

    // 胜利：存活满规定时间
    if (state.elapsed >= GAME_DURATION) {
      this.endGame('won', 'timeout-survived');
    }
  }

  /** 结束游戏，冻结所有逻辑 */
  private endGame(phase: 'won' | 'lost', reason: 'timeout-survived' | 'zombie-broke-through'): void {
    if (this.state.isOver) return;
    this.state.phase = phase;
    this.state.endReason = reason;
    this.state.selection.kind = null;
    this.bus.emit('selectionChanged', { kind: null });
    this.bus.emit('phaseChanged', { phase, endReason: reason });
  }

  private render(alpha: number): void {
    void alpha;
    // 使用固定步长近似帧间隔，保证视觉动画与逻辑解耦
    this.renderer.render(1 / 60);
  }

  // -------------------------------------------------------------------------
  // 查询接口（供 UI 使用）
  // -------------------------------------------------------------------------

  getSun(): number {
    return this.state.sun;
  }

  getRemainingMs(): number {
    return this.state.remaining;
  }

  getPhase() {
    return this.state.phase;
  }

  canAfford(kind: PlantKind): boolean {
    return this.plantSystem.canAfford(kind);
  }

  isRunning(): boolean {
    return this.state.isRunning;
  }
}
