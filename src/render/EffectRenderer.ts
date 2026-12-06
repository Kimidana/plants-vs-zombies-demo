/**
 * 阳光 / 豌豆 / 粒子渲染
 */

import type { Sun } from '../entities/Sun';
import type { Pea } from '../entities/Pea';
import { circle, ellipse, starPath, withAlpha } from './draw';
import { clamp } from '../utils/math';

/** 阳光：金色发光球 + 旋转光芒 */
export function drawSun(ctx: CanvasRenderingContext2D, sun: Sun): void {
  const scale = sun.renderScale;
  const pulse = 1 + Math.sin(sun.age * 3 + sun.phase) * 0.05;

  ctx.save();
  ctx.translate(sun.x, sun.y);
  ctx.scale(scale, scale);

  // 即将消失时闪烁
  if (sun.landed && sun.lifeRatio < 0.3 && !sun.collected) {
    const blink = Math.sin(sun.age * 18) > 0 ? 0.55 : 1;
    ctx.globalAlpha = blink;
  }

  // 外发光
  const glow = ctx.createRadialGradient(0, 0, 4, 0, 0, 40);
  glow.addColorStop(0, 'rgba(255, 235, 120, 0.55)');
  glow.addColorStop(0.55, 'rgba(255, 210, 60, 0.22)');
  glow.addColorStop(1, 'rgba(255, 200, 40, 0)');
  circle(ctx, 0, 0, 40);
  ctx.fillStyle = glow;
  ctx.fill();

  // 旋转光芒
  ctx.save();
  ctx.rotate(sun.age * 0.9 + sun.phase);
  ctx.globalAlpha = 0.75;
  starPath(ctx, 0, 0, 8, 24 * pulse, 15 * pulse);
  ctx.fillStyle = '#ffe066';
  ctx.fill();
  ctx.restore();

  // 主体
  const body = ctx.createRadialGradient(-5, -6, 2, 0, 0, 18);
  body.addColorStop(0, '#fff6b0');
  body.addColorStop(0.55, '#ffd93d');
  body.addColorStop(1, '#f2a900');
  circle(ctx, 0, 0, 16 * pulse);
  ctx.fillStyle = body;
  ctx.fill();

  // 高光
  ctx.globalAlpha = 0.75;
  ellipse(ctx, -5, -6, 5.5, 3.6);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.globalAlpha = 1;

  // 内部小光芒
  ctx.globalAlpha = 0.5;
  starPath(ctx, 0, 0, 5, 8, 3.5, sun.age * 1.4);
  ctx.fillStyle = '#fffbe0';
  ctx.fill();
  ctx.globalAlpha = 1;

  ctx.restore();
}

/** 豌豆：绿色发光小球 */
export function drawPea(ctx: CanvasRenderingContext2D, pea: Pea): void {
  ctx.save();
  ctx.translate(pea.x, pea.y);

  if (pea.isSpent) {
    // 命中爆裂
    const t = pea.burstProgress;
    ctx.globalAlpha = 1 - t;
    circle(ctx, 0, 0, pea.radius + t * 12);
    ctx.strokeStyle = '#c5e1a5';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    for (let i = 0; i < 4; i += 1) {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      circle(ctx, Math.cos(a) * t * 13, Math.sin(a) * t * 13, 2.5 * (1 - t));
      ctx.fillStyle = '#aed581';
      ctx.fill();
    }
    ctx.restore();
    return;
  }

  // 拖尾光晕
  const glow = ctx.createRadialGradient(0, 0, 1, 0, 0, pea.radius * 2.4);
  glow.addColorStop(0, 'rgba(174, 213, 129, 0.55)');
  glow.addColorStop(1, 'rgba(139, 195, 74, 0)');
  circle(ctx, 0, 0, pea.radius * 2.4);
  ctx.fillStyle = glow;
  ctx.fill();

  const grd = ctx.createRadialGradient(-2.5, -2.5, 1, 0, 0, pea.radius + 2);
  grd.addColorStop(0, '#dcedc8');
  grd.addColorStop(0.5, '#8bc34a');
  grd.addColorStop(1, '#558b2f');
  circle(ctx, 0, 0, pea.radius);
  ctx.fillStyle = grd;
  ctx.fill();

  ctx.globalAlpha = 0.8;
  circle(ctx, -2.6, -2.6, 2.2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();

  ctx.restore();
}

/** 收集阳光时的飘字（+25） */
export interface FloatingText {
  x: number;
  y: number;
  text: string;
  age: number;
  life: number;
  color: string;
}

export function drawFloatingText(
  ctx: CanvasRenderingContext2D,
  item: FloatingText,
): void {
  const t = clamp(item.age / item.life, 0, 1);
  ctx.save();
  ctx.globalAlpha = 1 - t * t;
  ctx.translate(item.x, item.y - t * 38);
  ctx.font = 'bold 22px system-ui, "Segoe UI", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(60, 40, 0, 0.55)';
  ctx.strokeText(item.text, 0, 0);
  ctx.fillStyle = item.color;
  ctx.fillText(item.text, 0, 0);
  ctx.restore();
}

/** 植物被吃掉 / 僵尸叮咬的碎裂粒子 */
export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
  color: string;
}

export function drawParticle(ctx: CanvasRenderingContext2D, p: Particle): void {
  const t = clamp(p.age / p.life, 0, 1);
  ctx.save();
  ctx.globalAlpha = 1 - t;
  ctx.fillStyle = p.color;
  circle(ctx, p.x, p.y, p.size * (1 - t * 0.5));
  ctx.fill();
  ctx.restore();
  void withAlpha;
}
