/**
 * E2E 冒烟测试（Playwright + 本机 Edge）
 *
 * 目的：真实打开浏览器验证核心玩法闭环，而不是仅做静态代码检查。
 * 运行：node tests/e2e.mjs
 *
 * 覆盖：
 *  1. 页面加载、无 JS 运行时错误
 *  2. 开始游戏
 *  3. 种植向日葵（阳光从 150 → 100）
 *  4. 种植豌豆射手（阳光 → 0）
 *  5. 阳光不足时无法种植
 *  6. 僵尸生成并移动
 *  7. 豌豆发射与命中
 *  8. 重新开始重置状态
 *  9. 截图留档
 */

import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const SHOT_DIR = resolve(__dirname, '..', 'screenshots');
mkdirSync(SHOT_DIR, { recursive: true });

const BASE_URL = process.env.PVZ_URL ?? 'http://localhost:5173/';

const results = [];
function record(name, pass, detail = '') {
  results.push({ name, pass, detail });
  const tag = pass ? 'PASS' : 'FAIL';
  console.log(`[${tag}] ${name}${detail ? ` — ${detail}` : ''}`);
}

function assert(cond, name, detail = '') {
  record(name, !!cond, detail);
  return !!cond;
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** 画布逻辑坐标 → 页面坐标 */
async function cellToClient(page, row, col) {
  const box = await page.locator('#game-canvas').boundingBox();
  if (!box) throw new Error('canvas not found');
  const CELL_W = 96;
  const CELL_H = 110;
  const LOGICAL_W = CELL_W * 9;
  const LOGICAL_H = CELL_H * 5;
  const scaleX = box.width / LOGICAL_W;
  const scaleY = box.height / LOGICAL_H;
  return {
    x: box.x + (col * CELL_W + CELL_W / 2) * scaleX,
    y: box.y + (row * CELL_H + CELL_H / 2) * scaleY,
  };
}

async function clickCell(page, row, col) {
  const p = await cellToClient(page, row, col);
  await page.mouse.click(p.x, p.y);
}

async function main() {
  const browser = await chromium.launch({
    channel: 'msedge',
    headless: true,
  });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });

  const consoleErrors = [];
  const pageErrors = [];
  page.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push(msg.text());
  });
  page.on('pageerror', (err) => pageErrors.push(err.message));

  try {
    // ---------------------------------------------------------------------
    // 1. 加载
    // ---------------------------------------------------------------------
    await page.goto(BASE_URL, { waitUntil: 'networkidle', timeout: 45000 });
    await page.waitForSelector('#game-canvas', { timeout: 15000 });

    const canvasBox = await page.locator('#game-canvas').boundingBox();
    assert(canvasBox && canvasBox.width > 400, '画布已渲染', `尺寸 ${Math.round(canvasBox?.width ?? 0)}x${Math.round(canvasBox?.height ?? 0)}`);

    assert((await page.locator('.plant-card').count()) === 2, '卡片栏有 2 张植物卡');
    assert((await page.locator('#sun-value').textContent()) === '150', '初始阳光为 150');
    assert((await page.locator('#overlay').getAttribute('class'))?.includes('visible'), '开始遮罩显示');
    assert(pageErrors.length === 0, '无未捕获的页面错误', pageErrors.join('; '));
    assert(consoleErrors.length === 0, '无 console 错误', consoleErrors.join('; '));

    await page.screenshot({ path: resolve(SHOT_DIR, '01-start.png') });

    // ---------------------------------------------------------------------
    // 2. 开始游戏（点击遮罩内的开始按钮，符合真实用户路径）
    // ---------------------------------------------------------------------
    await page.locator('#btn-overlay').click();
    await sleep(400);
    const phase = await page.evaluate(() => window.__PVZ__.getPhase());
    assert(phase === 'playing', '点击开始后进入 playing 阶段', `phase=${phase}`);
    assert(!(await page.locator('#overlay').getAttribute('class'))?.includes('visible'), '开始遮罩已隐藏');

    // ---------------------------------------------------------------------
    // 3. 种植向日葵
    // ---------------------------------------------------------------------
    await page.locator('#card-sunflower').click();
    await sleep(150);
    assert(
      (await page.locator('#card-sunflower').getAttribute('class'))?.includes('selected'),
      '向日葵卡片进入选中态',
    );

    await clickCell(page, 0, 0);
    await sleep(350);

    let snap = await page.evaluate(() => window.__PVZ__.getSnapshot());
    assert(snap.plants.length === 1 && snap.plants[0].kind === 'sunflower',
      '成功种植向日葵', `plants=${JSON.stringify(snap.plants)}`);
    assert(snap.sun === 100, '种植后阳光扣至 100', `sun=${snap.sun}`);

    await page.screenshot({ path: resolve(SHOT_DIR, '02-sunflower.png') });

    // ---------------------------------------------------------------------
    // 4. 种植豌豆射手
    // ---------------------------------------------------------------------
    await page.locator('#card-peashooter').click();
    await sleep(150);
    await clickCell(page, 0, 3);
    await sleep(350);

    snap = await page.evaluate(() => window.__PVZ__.getSnapshot());
    const hasShooter = snap.plants.some((p) => p.kind === 'peashooter' && p.row === 0 && p.col === 3);
    assert(hasShooter, '成功种植豌豆射手');
    assert(snap.sun === 0, '阳光扣至 0', `sun=${snap.sun}`);

    // ---------------------------------------------------------------------
    // 5. 阳光不足不能种植
    // ---------------------------------------------------------------------
    await page.locator('#card-sunflower').click();
    await sleep(100);
    await clickCell(page, 0, 1);
    await sleep(250);
    snap = await page.evaluate(() => window.__PVZ__.getSnapshot());
    assert(snap.plants.length === 2, '阳光不足时无法种植', `plants=${snap.plants.length}`);

    // 卡片应有 unaffordable 样式
    assert(
      (await page.locator('#card-sunflower').getAttribute('class'))?.includes('unaffordable'),
      '买不起的卡片显示为不可用',
    );

    // ---------------------------------------------------------------------
    // 6. 僵尸生成并移动
    // ---------------------------------------------------------------------
    console.log('  等待僵尸生成（最长 25s）…');
    const zAppear = await page
      .waitForFunction(() => window.__PVZ__.getSnapshot().zombies.length > 0, { timeout: 25000 })
      .then(() => true)
      .catch(() => false);
    assert(zAppear, '僵尸成功生成');

    if (zAppear) {
      const z1 = await page.evaluate(() => window.__PVZ__.getSnapshot().zombies[0]);
      await sleep(1200);
      const after = await page.evaluate(() => window.__PVZ__.getSnapshot().zombies[0]);
      assert(after && z1 && after.x < z1.x, '僵尸持续向左移动', `x: ${z1?.x?.toFixed(1)} → ${after?.x?.toFixed(1)}`);
      await page.screenshot({ path: resolve(SHOT_DIR, '03-zombie.png') });
    }

    // ---------------------------------------------------------------------
    // 7. 豌豆攻击（在豌豆射手所在行放一只僵尸，确保确定性地触发开火）
    // ---------------------------------------------------------------------
    await page.evaluate(() => window.__PVZ__.debugSpawnZombie(0));
    const peaFired = await page
      .waitForFunction(() => window.__PVZ__.getSnapshot().peas > 0, { timeout: 20000 })
      .then(() => true)
      .catch(() => false);
    assert(peaFired, '豌豆射手向本行僵尸发射豌豆');

    // 豌豆应造成伤害（僵尸血量下降或直接被消灭）
    const damaged = await page
      .waitForFunction(
        () => {
          const s = window.__PVZ__.getSnapshot();
          const z = s.zombies.find((x) => x.row === 0);
          return !z || z.hp < 200;
        },
        { timeout: 20000 },
      )
      .then(() => true)
      .catch(() => false);
    assert(damaged, '豌豆命中僵尸造成伤害');

    // 僵尸最终会被豌豆射手击杀
    const killed = await page
      .waitForFunction(() => window.__PVZ__.getSnapshot().stats.zombiesKilled > 0, {
        timeout: 40000,
      })
      .then(() => true)
      .catch(() => false);
    assert(killed, '僵尸被豌豆射手击杀并正确移除', `kills=${(await page.evaluate(() => window.__PVZ__.getSnapshot().stats.zombiesKilled))}`);

    // ---------------------------------------------------------------------
    // 8. 阳光收集
    // ---------------------------------------------------------------------
    await sleep(6500); // 等向日葵产出
    const sunInfo = await page.evaluate(() => {
      const s = window.__PVZ__.getSnapshot();
      return { suns: s.suns, sun: s.sun };
    });
    if (sunInfo.suns.length > 0) {
      const target = sunInfo.suns[0];
      const box = await page.locator('#game-canvas').boundingBox();
      const scaleX = box.width / (96 * 9);
      const scaleY = box.height / (110 * 5);
      await page.mouse.click(box.x + target.x * scaleX, box.y + target.y * scaleY);
      await sleep(350);
      const after = await page.evaluate(() => window.__PVZ__.getSun());
      assert(after > sunInfo.sun, '点击阳光可以收集', `${sunInfo.sun} → ${after}`);
    } else {
      record('点击阳光可以收集', false, '场上暂无阳光');
    }

    await page.screenshot({ path: resolve(SHOT_DIR, '04-combat.png') });

    // ---------------------------------------------------------------------
    // 9. 重新开始
    // ---------------------------------------------------------------------
    await page.locator('#btn-restart').click();
    await sleep(500);
    snap = await page.evaluate(() => window.__PVZ__.getSnapshot());
    assert(snap.sun === 150, '重新开始后阳光重置为 150', `sun=${snap.sun}`);
    assert(snap.plants.length === 0, '重新开始后植物清空', `plants=${snap.plants.length}`);
    assert(snap.zombies.length === 0, '重新开始后僵尸清空', `zombies=${snap.zombies.length}`);
    assert(snap.phase === 'playing', '重新开始后直接进入 playing', `phase=${snap.phase}`);
    assert((await page.locator('#kill-value').textContent()) === '0', '重新开始后击杀数归零');

    await page.screenshot({ path: resolve(SHOT_DIR, '05-restart.png') });

    // ---------------------------------------------------------------------
    // 10. 最终错误检查
    // ---------------------------------------------------------------------
    assert(pageErrors.length === 0, '全程无未捕获页面错误', pageErrors.join('; '));
    const realConsoleErrors = consoleErrors.filter((e) => !e.includes('favicon'));
    assert(realConsoleErrors.length === 0, '全程无 console 错误', realConsoleErrors.join('; '));
  } catch (err) {
    record('测试执行异常', false, err.message);
    console.error(err);
    try {
      await page.screenshot({ path: resolve(SHOT_DIR, 'error.png') });
    } catch {
      /* ignore */
    }
  } finally {
    await browser.close();
  }

  // -------------------------------------------------------------------------
  // 汇总
  // -------------------------------------------------------------------------
  const passed = results.filter((r) => r.pass).length;
  const failed = results.length - passed;
  console.log('\n========================================');
  console.log(`测试结果: ${passed} 通过 / ${failed} 失败 / 共 ${results.length}`);
  console.log('========================================');
  if (failed > 0) {
    console.log('失败项:');
    for (const r of results.filter((x) => !x.pass)) {
      console.log(`  - ${r.name}${r.detail ? ` (${r.detail})` : ''}`);
    }
  }
  process.exit(failed === 0 ? 0 : 1);
}

main();
