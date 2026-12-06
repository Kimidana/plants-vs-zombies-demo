/**
 * 植物渲染
 *
 * 每种植物一个独立绘制函数，统一签名，便于新增植物时只改这里。
 * 造型全部由 Canvas 基础图形组合而成，卡通风格、辨识度高。
 */

import type { Plant } from '../entities/Plant';
import type { Sunflower } from '../entities/Sunflower';
import type { Peashooter } from '../entities/Peashooter';
import { circle, ellipse, groundShadow, withAlpha } from './draw';
import { lerp } from '../utils/math';

/** 绘制入口：根据植物类型分派 */
export function drawPlant(ctx: CanvasRenderingContext2D, plant: Plant): void {
  ctx.save();
  // 刚种下时的弹出缩放
  const pop = plant.spawnPop;
  const scale = pop < 1 ? lerp(0.55, 1, easeOutBack(pop)) : 1;

  groundShadow(ctx, plant.x, plant.y + 30, 26 * scale, 9 * scale, 0.18);

  ctx.translate(plant.x, plant.y);
  ctx.scale(scale, scale);

  if (plant.kind === 'sunflower') {
    drawSunflower(ctx, plant as Sunflower);
  } else if (plant.kind === 'peashooter') {
    drawPeashooter(ctx, plant as Peashooter);
  }

  // 受击闪白
  if (plant.hitFlash > 0) {
    ctx.globalAlpha = Math.min(0.65, plant.hitFlash * 4.5);
    circle(ctx, 0, -4, 30);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  ctx.restore();

  // 生命条：受伤后才显示
  if (plant.hpRatio < 0.999) {
    drawHealthBar(ctx, plant.x, plant.y - 46, 44, 5, plant.hpRatio);
  }
}

function easeOutBack(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

/** 生命条通用绘制 */
export function drawHealthBar(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  width: number,
  height: number,
  ratio: number,
  color?: string,
): void {
  const x = cx - width / 2;
  ctx.save();
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ctx.fillRect(x - 1, cy - 1, width + 2, height + 2);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.25)';
  ctx.fillRect(x, cy, width, height);

  const fillColor = color ?? (ratio > 0.5 ? '#66bb6a' : ratio > 0.25 ? '#ffb300' : '#ef5350');
  ctx.fillStyle = fillColor;
  ctx.fillRect(x, cy, width * Math.max(0, Math.min(1, ratio)), height);
  ctx.restore();
}

// ---------------------------------------------------------------------------
// 向日葵
// ---------------------------------------------------------------------------

function drawSunflower(ctx: CanvasRenderingContext2D, plant: Sunflower): void {
  const t = plant.age;
  const sway = Math.sin(t * 1.6) * 0.05;
  const produce = plant.produceAnim;
  const bob = Math.sin(t * 2.2) * 1.5 - produce * 3;

  // 茎
  ctx.save();
  ctx.strokeStyle = '#4e8c3a';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(0, 30);
  ctx.quadraticCurveTo(3 + sway * 20, 10, 2 + sway * 30, -6 + bob);
  ctx.stroke();
  ctx.restore();

  // 叶子
  drawLeaf(ctx, -13, 20, -0.55, 1);
  drawLeaf(ctx, 13, 22, 0.5, 0.9);

  ctx.save();
  ctx.translate(2 + sway * 26, -12 + bob);
  ctx.rotate(sway * 0.5);

  // 花瓣（两层）
  const petalScale = 1 + produce * 0.12;
  ctx.scale(petalScale, petalScale);
  for (let layer = 0; layer < 2; layer += 1) {
    const count = layer === 0 ? 11 : 8;
    const radius = layer === 0 ? 25 : 19;
    const offset = layer === 0 ? 0 : 0.28;
    ctx.fillStyle = layer === 0 ? '#f7c948' : '#ffd95e';
    for (let i = 0; i < count; i += 1) {
      const a = (i / count) * Math.PI * 2 + offset + t * 0.12;
      ellipse(ctx, Math.cos(a) * radius, Math.sin(a) * radius, 9.5, 6.2, a);
      ctx.fill();
    }
  }

  // 花心
  const grd = ctx.createRadialGradient(-3, -3, 2, 0, 0, 15);
  grd.addColorStop(0, '#8d5b2d');
  grd.addColorStop(1, '#5d3a18');
  circle(ctx, 0, 0, 14.5);
  ctx.fillStyle = grd;
  ctx.fill();

  // 花心上的小点
  ctx.fillStyle = 'rgba(0,0,0,0.28)';
  for (let i = 0; i < 6; i += 1) {
    const a = (i / 6) * Math.PI * 2 + t * 0.25;
    circle(ctx, Math.cos(a) * 6.5, Math.sin(a) * 6.5, 1.5);
    ctx.fill();
  }

  // 眼睛（可爱表情）
  drawEyes(ctx, 0, -1, 4.6, 1);

  // 生产阳光时的光晕
  if (produce > 0.01) {
    ctx.globalAlpha = produce * 0.55;
    ctx.strokeStyle = '#fff8c4';
    ctx.lineWidth = 2.5;
    circle(ctx, 0, 0, 20 + (1 - produce) * 18);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  ctx.restore();
}

function drawLeaf(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  angle: number,
  scale: number,
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(scale, scale);
  const grd = ctx.createLinearGradient(-14, 0, 14, 0);
  grd.addColorStop(0, '#4a9e35');
  grd.addColorStop(1, '#6cc24a');
  ctx.fillStyle = grd;
  ellipse(ctx, 0, 0, 14, 7);
  ctx.fill();
  ctx.strokeStyle = 'rgba(30, 80, 20, 0.35)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(-11, 0);
  ctx.lineTo(11, 0);
  ctx.stroke();
  ctx.restore();
}

/** 卡通眼睛 */
function drawEyes(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  lookX: number,
): void {
  for (const dx of [-r * 1.7, r * 1.7]) {
    circle(ctx, cx + dx, cy, r);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    circle(ctx, cx + dx + lookX * 0.9, cy + 0.6, r * 0.52);
    ctx.fillStyle = '#22201d';
    ctx.fill();
  }
}

// ---------------------------------------------------------------------------
// 豌豆射手
// ---------------------------------------------------------------------------

function drawPeashooter(ctx: CanvasRenderingContext2D, plant: Peashooter): void {
  const t = plant.age;
  const recoil = plant.recoil;
  const bob = Math.sin(t * 2.4) * 1.4 - recoil * 2.5;

  // 茎
  ctx.strokeStyle = '#3e7d2e';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-2, 30);
  ctx.quadraticCurveTo(-5, 8, -3, -6 + bob);
  ctx.stroke();

  // 叶子
  drawLeaf(ctx, -13, 21, -0.5, 1.05);
  drawLeaf(ctx, 11, 24, 0.62, 0.85);

  // 头部
  ctx.save();
  ctx.translate(-3 - recoil * 3, -14 + bob);

  // 炮管（向右伸出，先画在头部下层）
  const barrelGrd = ctx.createLinearGradient(4, -12, 30, 4);
  barrelGrd.addColorStop(0, '#3f8a2f');
  barrelGrd.addColorStop(1, '#6fc650');
  ctx.fillStyle = barrelGrd;
  ctx.beginPath();
  ctx.moveTo(2, -11);
  ctx.lineTo(24, -9);
  ctx.lineTo(26, 3);
  ctx.lineTo(2, 4);
  ctx.closePath();
  ctx.fill();

  // 头部主体（覆盖炮管根部，形成从嘴里伸出的效果）
  const headGrd = ctx.createRadialGradient(-4, -10, 3, 0, -4, 22);
  headGrd.addColorStop(0, '#7ed957');
  headGrd.addColorStop(1, '#4c9c39');
  circle(ctx, 0, -4, 17);
  ctx.fillStyle = headGrd;
  ctx.fill();

  // 炮口（朝右的开口）
  ctx.fillStyle = '#2f6b23';
  ellipse(ctx, 25, -3, 5.5, 7.5);
  ctx.fill();
  ctx.fillStyle = '#173d10';
  ellipse(ctx, 26.5, -3, 3.2, 4.8);
  ctx.fill();

  // 高光
  ctx.globalAlpha = 0.35;
  ellipse(ctx, -6, -13, 6.5, 4.2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.globalAlpha = 1;

  // 眼睛
  drawEyes(ctx, -3, -7, 4.4, 1.2);

  // 开火闪光
  if (recoil > 0.15) {
    ctx.globalAlpha = recoil * 0.85;
    circle(ctx, 31, -3, 4 + recoil * 6);
    ctx.fillStyle = '#fff9a8';
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  ctx.restore();
}

// ---------------------------------------------------------------------------
// 种植预览
// ---------------------------------------------------------------------------

/** 绘制悬浮的幽灵植物（鼠标持有卡片时跟随） */
export function drawGhostPlant(
  ctx: CanvasRenderingContext2D,
  kind: 'sunflower' | 'peashooter',
  x: number,
  y: number,
  affordable: boolean,
): void {
  ctx.save();
  ctx.globalAlpha = affordable ? 0.62 : 0.3;
  ctx.translate(x, y);
  ctx.scale(0.92, 0.92);

  if (kind === 'sunflower') {
    ctx.fillStyle = '#f7c948';
    for (let i = 0; i < 11; i += 1) {
      const a = (i / 11) * Math.PI * 2;
      ellipse(ctx, Math.cos(a) * 25 - 0, Math.sin(a) * 25 - 12, 9.5, 6.2, a);
      ctx.fill();
    }
    circle(ctx, 0, -12, 14.5);
    ctx.fillStyle = '#8d5b2d';
    ctx.fill();
  } else {
    circle(ctx, 0, -16, 17);
    ctx.fillStyle = withAlpha('#4c9c39', 0.9);
    ctx.fill();
    ellipse(ctx, 11, -19, 16, 12, -0.06);
    ctx.fill();
  }

  ctx.restore();
}
