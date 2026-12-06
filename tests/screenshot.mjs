/**
 * 截图脚本：用于生成 README 展示图
 * 运行：node tests/screenshot.mjs
 */

import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUT_DIR = resolve(__dirname, '..', 'docs', 'screenshots');
mkdirSync(OUT_DIR, { recursive: true });

const BASE_URL = process.env.PVZ_URL ?? 'http://localhost:5173/';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function cellToClient(page, row, col) {
  const box = await page.locator('#game-canvas').boundingBox();
  const scaleX = box.width / (96 * 9);
  const scaleY = box.height / (110 * 5);
  return {
    x: box.x + (col * 96 + 48) * scaleX,
    y: box.y + (row * 110 + 55) * scaleY,
  };
}

async function clickCell(page, row, col) {
  const p = await cellToClient(page, row, col);
  await page.mouse.click(p.x, p.y);
}

const browser = await chromium.launch({ channel: 'msedge', headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 1 });

await page.goto(BASE_URL, { waitUntil: 'networkidle' });
await page.waitForSelector('#game-canvas');
await page.locator('#btn-overlay').click();
await sleep(500);

// 给足阳光，便于布置完整阵容（仅截图用途）
await page.evaluate(() => {
  const game = window.__PVZ__.game;
  game.state.sun = 400;
});

// 布置一些植物，让画面有战斗感
await page.locator('#card-peashooter').click();
await clickCell(page, 0, 2);
await sleep(200);
await page.locator('#card-peashooter').click();
await clickCell(page, 2, 2);
await sleep(200);
await page.locator('#card-peashooter').click();
await clickCell(page, 4, 3);
await sleep(200);
await page.locator('#card-sunflower').click();
await clickCell(page, 0, 0);
await sleep(200);
await page.locator('#card-sunflower').click();
await clickCell(page, 2, 0);
await sleep(300);

// 生成僵尸并等它们靠近
await page.evaluate(() => {
  window.__PVZ__.debugSpawnZombie(0);
  window.__PVZ__.debugSpawnZombie(2);
  window.__PVZ__.debugSpawnZombie(4);
});
await sleep(9000);

// 选中卡片，展示种植预览效果
await page.evaluate(() => {
  window.__PVZ__.game.state.sun = 250;
});
await page.locator('#card-sunflower').click();

const box = await page.locator('#game-canvas').boundingBox();
const target = await cellToClient(page, 4, 3);
await page.mouse.move(target.x, target.y);
await sleep(600);

await page.screenshot({ path: resolve(OUT_DIR, 'gameplay.png') });
console.log('saved docs/screenshots/gameplay.png');

// 重新加载，截取干净的标题/开始界面
await page.reload({ waitUntil: 'networkidle' });
await page.waitForSelector('#overlay.visible');
await sleep(700);
await page.screenshot({ path: resolve(OUT_DIR, 'title.png') });
console.log('saved docs/screenshots/title.png');

await browser.close();
