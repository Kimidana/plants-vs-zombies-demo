/**
 * 主渲染器
 *
 * 负责把 GameState 中的一切画到 Canvas 上，按正确层级组织：
 * 背景 → 格子高亮 → 植物 → 僵尸 → 豌豆 → 阳光 → 预览 → 特效 → 覆盖层
 *
 * 渲染器不修改任何游戏状态，只读取（纯函数式绘制），因此不会引入逻辑副作用。
 */

import type { GameState } from '../game/GameState';
import { CANVAS_HEIGHT, CANVAS_WIDTH, CELL_HEIGHT, CELL_WIDTH, DEBUG_DEFAULT, DEFEAT_LINE_X } from '../utils/constants';
import { PLANT_REGISTRY } from '../entities/PlantRegistry';
import { drawBackground, drawBoardTint, drawDefenseZone, drawHoverCell, drawPlacementGhost, drawSpawnZone } from './LawnRenderer';
import { drawPlant, drawGhostPlant } from './PlantRenderer';
import { drawZombie } from './ZombieRenderer';
import { drawFloatingText, drawParticle, drawPea, drawSun, type FloatingText, type Particle } from './EffectRenderer';
import { clamp } from '../utils/math';

export class Renderer {
  private ctx: CanvasRenderingContext2D;
  private state: GameState;
  private debug: boolean;

  /** 视觉特效（不属于游戏逻辑，故放在渲染层维护） */
  private floatingTexts: FloatingText[] = [];
  private particles: Particle[] = [];

  /** 屏幕震动强度（像素） */
  private shake = 0;

  /** 时间累积，用于背景脉动等 */
  private clock = 0;

  constructor(ctx: CanvasRenderingContext2D, state: GameState, debug = DEBUG_DEFAULT) {
    this.ctx = ctx;
    this.state = state;
    this.debug = debug;
  }

  /** 添加飘字 */
  addFloatingText(item: FloatingText): void {
    this.floatingTexts.push(item);
  }

  /** 添加粒子 */
  addParticles(particles: Particle[]): void {
    this.particles.push(...particles);
    if (this.particles.length > 240) {
      this.particles.splice(0, this.particles.length - 240);
    }
  }

  /** 屏幕震动（用于僵尸突破等） */
  addShake(amount: number): void {
    this.shake = Math.max(this.shake, amount);
  }

  /** 重置视觉状态 */
  reset(): void {
    this.floatingTexts = [];
    this.particles = [];
    this.shake = 0;
  }

  /**
   * 渲染一帧。
   * @param dt 真实帧间隔（秒），用于驱动纯视觉动画
   */
  render(dt: number): void {
    const ctx = this.ctx;
    this.clock += dt;

    ctx.save();
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // 屏幕震动
    if (this.shake > 0.2) {
      const sx = (Math.random() - 0.5) * this.shake;
      const sy = (Math.random() - 0.5) * this.shake;
      ctx.translate(sx, sy);
      this.shake *= Math.pow(0.001, dt);
    }

    // 1. 背景
    drawBackground(ctx);
    drawDefenseZone(ctx);
    drawSpawnZone(ctx, Math.sin(this.clock * 2) * 0.5 + 0.5);

    // 2. 交互高亮（仅在运行中）
    this.drawInteraction(ctx);

    // 3. 植物
    for (const plant of this.state.plants) {
      if (plant.alive) drawPlant(ctx, plant);
    }

    // 4. 僵尸（按行排序，下方行后绘制形成遮挡）
    const zombies = [...this.state.zombies].sort((a, b) => a.row - b.row);
    for (const zombie of zombies) {
      if (zombie.alive) drawZombie(ctx, zombie);
    }

    // 5. 豌豆
    for (const pea of this.state.peas) {
      if (pea.alive) drawPea(ctx, pea);
    }

    // 6. 阳光
    for (const sun of this.state.suns) {
      if (sun.alive) drawSun(ctx, sun);
    }

    // 7. 粒子
    this.updateParticles(dt);
    for (const p of this.particles) drawParticle(ctx, p);

    // 8. 飘字
    this.updateFloatingTexts(dt);
    for (const item of this.floatingTexts) drawFloatingText(ctx, item);

    // 9. 结束色罩
    if (this.state.phase === 'won') {
      drawBoardTint(ctx, '#ffd54f', 0.14);
    } else if (this.state.phase === 'lost') {
      drawBoardTint(ctx, '#b71c1c', 0.2);
    } else if (this.state.phase === 'ready') {
      drawBoardTint(ctx, '#000000', 0.18);
    }

    if (this.debug) this.drawDebug(ctx);

    ctx.restore();
  }

  // -------------------------------------------------------------------------
  // 交互层
  // -------------------------------------------------------------------------

  private drawInteraction(ctx: CanvasRenderingContext2D): void {
    const state = this.state;
    if (!state.isRunning) return;

    const kind = state.selection.kind;
    if (!kind) return;

    const pointer = state.pointer;
    if (!pointer.insideLawn) return;

    const row = Math.floor(pointer.y / CELL_HEIGHT);
    const col = Math.floor(pointer.x / CELL_WIDTH);
    if (!state.isInsideBoard(row, col)) return;

    const occupied = state.plantAt(row, col) !== null;
    const cost = PLANT_REGISTRY[kind].cost;
    const valid = !occupied && state.sun >= cost;

    drawHoverCell(ctx, row, col, valid);
    drawPlacementGhost(ctx, row, col, valid);
    drawGhostPlant(ctx, kind, pointer.x, pointer.y + 6, valid);
  }

  // -------------------------------------------------------------------------
  // 特效更新
  // -------------------------------------------------------------------------

  private updateParticles(dt: number): void {
    let write = 0;
    for (let read = 0; read < this.particles.length; read += 1) {
      const p = this.particles[read]!;
      p.age += dt;
      if (p.age < p.life) {
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        p.vy += 320 * dt; // 重力
        this.particles[write] = p;
        write += 1;
      }
    }
    this.particles.length = write;
  }

  private updateFloatingTexts(dt: number): void {
    let write = 0;
    for (let read = 0; read < this.floatingTexts.length; read += 1) {
      const item = this.floatingTexts[read]!;
      item.age += dt;
      if (item.age < item.life) {
        this.floatingTexts[write] = item;
        write += 1;
      }
    }
    this.floatingTexts.length = write;
  }

  // -------------------------------------------------------------------------
  // 调试
  // -------------------------------------------------------------------------

  private drawDebug(ctx: CanvasRenderingContext2D): void {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 0, 0, 0.6)';
    ctx.lineWidth = 1;

    for (const z of this.state.zombies) {
      if (!z.alive) continue;
      const b = z.getBounds();
      ctx.strokeRect(b.x, b.y, b.width, b.height);
    }

    ctx.strokeStyle = 'rgba(0, 200, 255, 0.7)';
    for (const p of this.state.peas) {
      if (!p.alive) continue;
      ctx.strokeRect(p.x - p.radius, p.y - p.radius, p.radius * 2, p.radius * 2);
    }

    // 防线
    ctx.strokeStyle = 'rgba(255, 0, 0, 0.8)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(DEFEAT_LINE_X, 0);
    ctx.lineTo(DEFEAT_LINE_X, CANVAS_HEIGHT);
    ctx.stroke();

    ctx.fillStyle = 'rgba(0, 0, 0, 0.6)';
    ctx.fillRect(6, 6, 210, 52);
    ctx.fillStyle = '#9effa0';
    ctx.font = '12px monospace';
    ctx.textAlign = 'left';
    ctx.fillText(`plants:${this.state.plants.length} zombies:${this.state.zombies.length}`, 12, 22);
    ctx.fillText(`peas:${this.state.peas.length} suns:${this.state.suns.length}`, 12, 38);
    ctx.fillText(`sun:${this.state.sun} elapsed:${(this.state.elapsed / 1000).toFixed(1)}s`, 12, 52);
    ctx.restore();
    void clamp;
  }
}
