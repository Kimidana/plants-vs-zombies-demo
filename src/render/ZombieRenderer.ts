/**
 * 僵尸渲染
 *
 * 程序化绘制的卡通僵尸：绿色皮肤、破烂西装、摇摆行走。
 * 状态（行走/啃食/受击/死亡）在视觉上均有明确区分。
 */

import type { Zombie } from '../entities/Zombie';
import { circle, ellipse, groundShadow, withAlpha } from './draw';
import { drawHealthBar } from './PlantRenderer';
import { lerp } from '../utils/math';

/** 僵尸视觉缩放：碰撞体不变，仅放大绘制，让角色在格子里更饱满 */
const ZOMBIE_RENDER_SCALE = 1.18;

export function drawZombie(ctx: CanvasRenderingContext2D, zombie: Zombie): void {
  const dying = zombie.isDying;
  const deathT = zombie.deathProgress;

  ctx.save();

  // 死亡：旋转倒地 + 淡出
  if (dying) {
    ctx.globalAlpha = 1 - deathT;
    ctx.translate(zombie.x, zombie.y + deathT * 6);
    ctx.rotate(-deathT * 1.15);
    ctx.translate(-zombie.x, -zombie.y);
  }

  // 地面阴影
  groundShadow(ctx, zombie.x + 2, zombie.y + zombie.height / 2 - 6, 22, 7.5, 0.2);

  const walking = zombie.state === 'walking';
  const eating = zombie.state === 'eating';
  const phase = zombie.walkPhase;

  // 身体上下起伏
  const bob = walking ? Math.sin(phase * 2) * 2.2 : eating ? Math.sin(phase * 5) * 1.2 : 0;
  // 左右摇摆
  const tilt = walking ? Math.sin(phase) * 0.055 : eating ? Math.sin(phase * 5) * 0.03 : 0;

  ctx.save();
  ctx.translate(zombie.x, zombie.y + bob);
  ctx.rotate(tilt);
  ctx.scale(ZOMBIE_RENDER_SCALE, ZOMBIE_RENDER_SCALE);

  const skin = '#9ac16b';
  const skinDark = '#7aa24f';

  // 腿
  const legSwing = walking ? Math.sin(phase) * 7 : 0;
  drawLeg(ctx, -6, 20, legSwing, skinDark);
  drawLeg(ctx, 6, 20, -legSwing, skinDark);

  // 躯干（破西装）
  ctx.fillStyle = '#4a4f5c';
  ctx.beginPath();
  ctx.moveTo(-14, -8);
  ctx.lineTo(14, -8);
  ctx.lineTo(16, 22);
  ctx.lineTo(-16, 22);
  ctx.closePath();
  ctx.fill();

  // 衬衫（露出）
  ctx.fillStyle = '#c9cfd8';
  ctx.beginPath();
  ctx.moveTo(-5, -8);
  ctx.lineTo(5, -8);
  ctx.lineTo(4, 6);
  ctx.lineTo(-4, 6);
  ctx.closePath();
  ctx.fill();

  // 破烂下摆
  ctx.fillStyle = '#3c414d';
  ctx.beginPath();
  ctx.moveTo(-16, 18);
  ctx.lineTo(-10, 24);
  ctx.lineTo(-4, 17);
  ctx.lineTo(2, 25);
  ctx.lineTo(8, 17);
  ctx.lineTo(16, 23);
  ctx.lineTo(16, 22);
  ctx.lineTo(-16, 22);
  ctx.closePath();
  ctx.fill();

  // 手臂
  const armSwing = walking ? Math.sin(phase + Math.PI * 0.6) * 9 : eating ? Math.sin(phase * 5) * 5 : 0;
  drawArm(ctx, 13, -4, 13 + armSwing * 0.4, 12, skin);
  drawArm(ctx, -15, -4, -17 - armSwing * 0.25, 14, skin);

  // 头
  ctx.save();
  ctx.translate(2, -24);
  ctx.rotate(eating ? Math.sin(phase * 6) * 0.08 : Math.sin(phase * 0.5) * 0.03);

  // 头形
  circle(ctx, 0, 0, 15);
  const headGrd = ctx.createRadialGradient(-4, -5, 3, 0, 0, 16);
  headGrd.addColorStop(0, '#b0d47f');
  headGrd.addColorStop(1, skinDark);
  ctx.fillStyle = headGrd;
  ctx.fill();

  // 凹陷眼窝
  ctx.fillStyle = 'rgba(40, 55, 25, 0.45)';
  ellipse(ctx, -5.5, -2, 4.6, 5);
  ctx.fill();
  ellipse(ctx, 5.5, -2, 4.6, 5);
  ctx.fill();

  // 眼球
  ctx.fillStyle = '#f2f5ea';
  circle(ctx, -5.5, -2.2, 2.7);
  ctx.fill();
  circle(ctx, 5.5, -2.2, 2.7);
  ctx.fill();
  ctx.fillStyle = '#1b1b1b';
  circle(ctx, -5, -2.4, 1.25);
  ctx.fill();
  circle(ctx, 6, -2.4, 1.25);
  ctx.fill();

  // 嘴
  ctx.strokeStyle = '#3f2a2a';
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  if (eating) {
    ellipse(ctx, 1, 7, 5, 3.6);
    ctx.fillStyle = '#5b2b2b';
    ctx.fill();
    // 牙
    ctx.fillStyle = '#f5f0d8';
    ctx.fillRect(-2.5, 4, 2, 2.4);
    ctx.fillRect(1.5, 4, 2, 2.4);
  } else {
    ctx.moveTo(-3, 7);
    ctx.quadraticCurveTo(1, 9.5, 5, 6.5);
    ctx.stroke();
    ctx.fillStyle = '#f5f0d8';
    ctx.fillRect(-1.5, 6.4, 2, 2.2);
  }

  // 头顶稀疏的头发（几缕贴着头皮）
  ctx.strokeStyle = '#2b3520';
  ctx.lineWidth = 1.6;
  ctx.lineCap = 'round';
  for (let i = 0; i < 4; i += 1) {
    const bx = -6 + i * 4;
    const sway = Math.sin(phase * 1.6 + i * 0.9) * 0.9;
    ctx.beginPath();
    ctx.moveTo(bx, -13);
    ctx.quadraticCurveTo(bx + sway, -16, bx + sway * 1.5 - 0.8, -18.2);
    ctx.stroke();
  }

  ctx.restore();

  // 受击闪白
  if (zombie.hitFlash > 0) {
    ctx.globalAlpha = Math.min(0.55, zombie.hitFlash * 4.6);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(2, -6, 19, 30, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  ctx.restore();
  ctx.restore();

  // 生命条（不参与死亡旋转，单独绘制）
  if (!dying && zombie.hpRatio < 0.999) {
    drawHealthBar(
      ctx,
      zombie.x,
      zombie.y - zombie.height * 0.5 * ZOMBIE_RENDER_SCALE - 10,
      40,
      5,
      zombie.hpRatio,
      zombie.hpRatio > 0.5 ? '#9ccc65' : zombie.hpRatio > 0.25 ? '#ffb300' : '#ef5350',
    );
  }
}

function drawLeg(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  swing: number,
  color: string,
): void {
  ctx.strokeStyle = '#3a4150';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + swing * 0.5, y + 12);
  ctx.lineTo(x + swing, y + 20);
  ctx.stroke();

  // 鞋
  ctx.fillStyle = '#2b2f38';
  ellipse(ctx, x + swing, y + 22, 6, 3.4);
  ctx.fill();
  void color;
}

function drawArm(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  handX: number,
  handY: number,
  skin: string,
): void {
  ctx.strokeStyle = '#4a4f5c';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(handX, handY - 4);
  ctx.stroke();

  // 手（向前伸出）
  circle(ctx, handX, handY, 4.2);
  ctx.fillStyle = skin;
  ctx.fill();
}

/** 僵尸生成时的警示（右侧出现的红色描边） */
export function drawSpawnWarning(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  alpha: number,
): void {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.strokeStyle = '#e53935';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, 26 + (1 - alpha) * 10, 0, Math.PI * 2);
  ctx.stroke();
  ctx.globalAlpha = alpha * 0.25;
  ctx.fillStyle = '#e53935';
  ctx.fill();
  ctx.restore();
  void lerp;
  void withAlpha;
}
