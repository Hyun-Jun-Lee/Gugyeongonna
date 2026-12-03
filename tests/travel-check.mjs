import { chromium, expect } from '@playwright/test';
import { museumUrl, ready, enterGallery } from './museum-helpers.mjs';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
try {
  await page.addInitScript(() => {
    localStorage.setItem('gugyeongonna:isometric-guide:v1', 'true');
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function(type, ...args) {
      if (window.failNextMuseumCanvas && (type === 'webgl' || type === 'webgl2')) {
        window.failNextMuseumCanvas = false;
        throw new Error('Injected destination renderer failure');
      }
      return original.call(this, type, ...args);
    };
  });
  await page.goto(museumUrl, { waitUntil: 'networkidle' }); await ready(page);
  await page.getByRole('button', { name: /^101관.*앞으로 이동$/ }).click();
  const card = page.getByRole('region', { name: '가까운 출입구' });
  await expect(card.getByRole('heading')).toContainText('101관', { timeout: 20000 });
  await expect(page.locator('.player-name')).toHaveAttribute('data-moving', 'false', { timeout: 20000 });
  const before = await page.locator('.player-name').evaluate(el => ({ x: Number(el.dataset.x), z: Number(el.dataset.z) }));
  await page.evaluate(() => { window.failNextMuseumCanvas = true; });
  await card.getByRole('button', { name: '입장', exact: true }).click();
  await expect(page.locator('main').getByRole('alert')).toContainText('공간을 준비하지 못했어요', { timeout: 30000 });
  await page.locator('main').getByRole('alert').getByRole('button', { name: '이전 공간으로 돌아가기' }).click();
  await ready(page);
  await expect(page.locator('main')).toHaveAttribute('data-space', 'lobby');
  await expect(page.locator('main')).toHaveAttribute('data-floor', '1');
  const after = await page.locator('.player-name').evaluate(el => ({ x: Number(el.dataset.x), z: Number(el.dataset.z) }));
  expect(Math.hypot(after.x - before.x, after.z - before.z)).toBeLessThan(.2);
  await enterGallery(page);
  await expect(page.locator('main')).toHaveAttribute('data-gallery', '101');
  console.log('Passed: destination renderer failure restores source floor/position, unlocks input and permits successful retry.');
} catch (error) { console.log(await page.locator("main").innerText()); await page.screenshot({path:"test-results/travel-failure.png"}); throw error; } finally { await browser.close(); }
