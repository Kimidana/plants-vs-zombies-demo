/**
 * 固定步长游戏主循环
 *
 * 采用「固定逻辑步长 + 可变渲染」模式：
 * - update(dt) 始终以 FIXED_TIMESTEP 推进，保证物理与玩法在不同帧率下一致；
 * - render() 每个动画帧调用一次。
 *
 * 使用 requestAnimationFrame，页面隐藏时自动暂停累积，避免切回后瞬移。
 */

import { FIXED_TIMESTEP, MAX_STEPS_PER_FRAME } from '../utils/constants';

export interface LoopCallbacks {
  /** 固定步长的逻辑更新，dt 单位为秒 */
  update: (dt: number, elapsedMs: number) => void;
  /** 渲染，每帧一次 */
  render: (alpha: number) => void;
}

export class GameLoop {
  private rafId: number | null = null;
  private running = false;
  private lastTime = 0;
  private accumulator = 0;
  private callbacks: LoopCallbacks;

  /** 累计真实运行时长（毫秒），不含暂停 */
  private elapsedMs = 0;

  /** 是否因页面隐藏而暂停 */
  private hidden = false;

  /** 实测 FPS，用于调试显示 */
  private fps = 60;
  private fpsAccumulator = 0;
  private fpsFrames = 0;

  constructor(callbacks: LoopCallbacks) {
    this.callbacks = callbacks;
    this.onVisibilityChange = this.onVisibilityChange.bind(this);
    this.tick = this.tick.bind(this);
  }

  get isRunning(): boolean {
    return this.running;
  }

  getElapsedMs(): number {
    return this.elapsedMs;
  }

  getFps(): number {
    return Math.round(this.fps);
  }

  /** 启动循环 */
  start(): void {
    if (this.running) return;
    this.running = true;
    this.lastTime = performance.now();
    this.accumulator = 0;
    document.addEventListener('visibilitychange', this.onVisibilityChange);
    this.rafId = requestAnimationFrame(this.tick);
  }

  /** 停止循环并释放资源 */
  stop(): void {
    this.running = false;
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    document.removeEventListener('visibilitychange', this.onVisibilityChange);
  }

  /** 重置计时（重新开始时调用） */
  reset(): void {
    this.elapsedMs = 0;
    this.accumulator = 0;
    this.lastTime = performance.now();
  }

  private onVisibilityChange(): void {
    this.hidden = document.hidden;
    if (!this.hidden) {
      // 回到前台时丢弃积压时间，防止一帧内追赶大量逻辑
      this.lastTime = performance.now();
      this.accumulator = 0;
    }
  }

  private tick(now: number): void {
    if (!this.running) return;

    this.rafId = requestAnimationFrame(this.tick);

    // 页面隐藏时不推进逻辑
    if (this.hidden) {
      this.lastTime = now;
      return;
    }

    let frameSeconds = (now - this.lastTime) / 1000;
    this.lastTime = now;

    // 防御：标签页卡顿后产生巨大 delta
    if (!Number.isFinite(frameSeconds) || frameSeconds < 0) frameSeconds = 0;
    if (frameSeconds > 0.25) frameSeconds = 0.25;

    this.elapsedMs += frameSeconds * 1000;

    // FPS 统计（每 0.5 秒刷新一次）
    this.fpsAccumulator += frameSeconds;
    this.fpsFrames += 1;
    if (this.fpsAccumulator >= 0.5) {
      this.fps = this.fpsFrames / this.fpsAccumulator;
      this.fpsAccumulator = 0;
      this.fpsFrames = 0;
    }

    this.accumulator += frameSeconds;

    let steps = 0;
    while (this.accumulator >= FIXED_TIMESTEP && steps < MAX_STEPS_PER_FRAME) {
      this.callbacks.update(FIXED_TIMESTEP, this.elapsedMs);
      this.accumulator -= FIXED_TIMESTEP;
      steps += 1;
    }

    // 积压过多说明本机跟不上，直接丢弃，保持响应性
    if (steps >= MAX_STEPS_PER_FRAME) {
      this.accumulator = 0;
    }

    const alpha = this.accumulator / FIXED_TIMESTEP;
    this.callbacks.render(alpha);
  }
}
