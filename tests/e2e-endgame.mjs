/**
 * 胜负判定 E2E 测试
 *
 * 目的：验证游戏结束条件与重开流程，这些在普通冒烟测试中耗时太久或需要确定性场景。
 * 运行：node tests/e2e-endgame.mjs
 */

import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const SHOT_DIR = resolve(__dirname, '..', 'screenshots');
mkdirSync(SHOT_DIR, { recursive: true });

const BASE_URL = process.env.PVZ_URL ?? 'http://localhost:5173/';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const results = [];
function record(name, pass, detail = '') {
  results.push({ name, pass, detail });
  console.log(`[${pass ? 'PASS' : 'FAIL'}] ${name}${detail ? ` — ${detail}` : ''}`);
}
function assert(cond, name, detail = '') {
  record(name, !!cond, detail);
  return !!cond;
}

async function main() {
  const browser = await chromium.launch({ channel: 'msedge', headless: true });
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });

  const pageErrors = [];
  page.on('pageerror', (e) => pageErrors.push(e.message));

  try {
    await page.goto(BASE_URL, { waitUntil: 'networkidle', timeout: 45000 });
    await page.waitForSelector('#game-canvas', { timeout: 15000 });

    // =====================================================================
    // A. 失败判定：僵尸突破最左侧
    // =====================================================================
    await page.locator('#btn-overlay').click();
    await sleep(400);

    // 直接生成多只僵尸并快进时间到接近结束，验证失败路径
    await page.evaluate(async () => {
      const pvz = window.__PVZ__;
      const game = pvz.game;
      // 把僵尸直接放到防线左侧
      for (const z of game.state.zombies) z.x = -10000;
      // 生成一只并立即推到最左侧
      pvz.debugSpawnZombie(2);
      const last = game.state.zombies[game.state.zombies.length - 1];
      if (last) last.x = -60;
    });

    const lost = await page
      .waitForFunction(() => window.__PVZ__.getPhase() === 'lost', { timeout: 15000 })
      .then(() => true)
      .catch(() => false);
    assert(lost, '僵尸突破防线时判定失败', `phase=${await page.evaluate(() => window.__PVZ__.getPhase())}`);

    const overlayShown = (await page.locator('#overlay').getAttribute('class'))?.includes('visible');
    assert(overlayShown, '失败后显示结束遮罩');
    const titleText = await page.locator('#overlay-title').textContent();
    assert(titleText?.includes('突破') || titleText?.includes('💀'), '结束遮罩显示失败文案', titleText);

    await page.screenshot({ path: resolve(SHOT_DIR, '06-lost.png') });

    // 失败后逻辑应冻结：阳光不再随时间变化，僵尸不再移动
    const frozen1 = await page.evaluate(() => {
      const s = window.__PVZ__.getSnapshot();
      return { elapsed: s.elapsed, zx: s.zombies[0]?.x ?? null };
    });
    await sleep(1200);
    const frozen2 = await page.evaluate(() => {
      const s = window.__PVZ__.getSnapshot();
      return { elapsed: s.elapsed, zx: s.zombies[0]?.x ?? null };
    });
    assert(frozen1.elapsed === frozen2.elapsed, '失败后游戏时间停止推进', `${frozen1.elapsed} → ${frozen2.elapsed}`);

    // =====================================================================
    // B. 重新开始
    // =====================================================================
    await page.locator('#btn-overlay').click();
    await sleep(500);
    const afterRestart = await page.evaluate(() => window.__PVZ__.getSnapshot());
    assert(afterRestart.phase === 'playing', '结束后可重新开始', `phase=${afterRestart.phase}`);
    assert(afterRestart.sun === 150, '重开后阳光恢复 150', `sun=${afterRestart.sun}`);

    // =====================================================================
    // C. 胜利判定：存活满 120 秒
    // =====================================================================
    // 移除所有僵尸并把时间快进到终点前
    await page.evaluate(() => {
      const game = window.__PVZ__.game;
      game.state.zombies.length = 0;
      game.state.elapsed = 119400; // 还剩 0.6 秒
    });

    const won = await page
      .waitForFunction(() => window.__PVZ__.getPhase() === 'won', { timeout: 15000 })
      .then(() => true)
      .catch(() => false);
    assert(won, '存活满 120 秒判定胜利', `phase=${await page.evaluate(() => window.__PVZ__.getPhase())}`);

    const winTitle = await page.locator('#overlay-title').textContent();
    assert(winTitle?.includes('胜利') || winTitle?.includes('🎉'), '胜利遮罩显示胜利文案', winTitle);

    const winStats = await page.locator('.overlay-stats').textContent();
    assert(winStats && winStats.includes('存活时间'), '胜利遮罩展示统计信息');

    await page.screenshot({ path: resolve(SHOT_DIR, '07-won.png') });

    // =====================================================================
    // D. 暂停功能
    // =====================================================================
    await page.locator('#btn-overlay').click();
    await sleep(400);
    await page.locator('#btn-pause').click();
    await sleep(200);
    const pausedPhase = await page.evaluate(() => window.__PVZ__.getPhase());
    assert(pausedPhase === 'paused', '点击暂停进入 paused 阶段', `phase=${pausedPhase}`);

    const e1 = await page.evaluate(() => window.__PVZ__.getSnapshot().elapsed);
    await sleep(800);
    const e2 = await page.evaluate(() => window.__PVZ__.getSnapshot().elapsed);
    assert(e1 === e2, '暂停期间时间不推进', `${e1} → ${e2}`);

    await page.locator('#btn-pause').click();
    await sleep(300);
    const resumed = await page.evaluate(() => window.__PVZ__.getPhase());
    assert(resumed === 'playing', '再次点击恢复游戏', `phase=${resumed}`);

    // 暂停后时间应重新推进
    const e3 = await page.evaluate(() => window.__PVZ__.getSnapshot().elapsed);
    await sleep(600);
    const e4 = await page.evaluate(() => window.__PVZ__.getSnapshot().elapsed);
    assert(e4 > e3, '恢复后时间继续推进', `${e3} → ${e4}`);

    assert(pageErrors.length === 0, '全程无未捕获页面错误', pageErrors.join('; '));
  } catch (err) {
    record('测试执行异常', false, err.message);
    console.error(err);
  } finally {
    await browser.close();
  }

  const passed = results.filter((r) => r.pass).length;
  const failed = results.length - passed;
  console.log('\n========================================');
  console.log(`胜负判定测试: ${passed} 通过 / ${failed} 失败 / 共 ${results.length}`);
  console.log('========================================');
  if (failed > 0) {
    for (const r of results.filter((x) => !x.pass)) {
      console.log(`  - ${r.name}${r.detail ? ` (${r.detail})` : ''}`);
    }
  }
  process.exit(failed === 0 ? 0 : 1);
}

main();
