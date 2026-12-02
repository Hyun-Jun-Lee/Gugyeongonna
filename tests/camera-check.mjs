import { openEntrance } from "./entrance-helper.mjs";
import { chromium, expect } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on('pageerror', e => errors.push(e.message));
const canvas = page.locator('canvas');
const marker = page.locator('.map-player');
const coords = () => marker.evaluate(e => ({ x: parseFloat(e.style.left), z: parseFloat(e.style.top) }));
async function drag(dx, dy) {
  await page.mouse.move(650, 400);
  await page.mouse.down();
  await expect(canvas).toHaveCSS('cursor', 'grabbing');
  await page.mouse.move(650 + dx, 400 + dy, { steps: 12 });
  await page.mouse.up();
  await expect(canvas).toHaveCSS('cursor', 'grab');
}
try {
  await mkdir('test-results', { recursive: true });
  await page.goto('http://localhost:3000');
  await page.getByRole('button', { name: '알겠어요' }).click();
  await openEntrance(page);
  const before = await coords();
  await drag(-Math.PI / 2 / .005, 30);
  expect(await coords()).toEqual(before);
  await page.screenshot({ path: 'test-results/free-camera.png' });
  // At 90 degrees, screen-forward moves along world X instead of world Z.
  await page.keyboard.down('w');
  try { await expect.poll(async () => (await coords()).x).toBeLessThan(before.x - 5); }
  finally { await page.keyboard.up('w'); }
  expect(Math.abs((await coords()).z - before.z)).toBeLessThan(.1);
  // Losing focus during a drag must release capture instead of leaving rotation stuck.
  await page.mouse.move(650, 400);
  await page.mouse.down();
  await expect(canvas).toHaveCSS('cursor', 'grabbing');
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await expect(canvas).toHaveCSS('cursor', 'grab');
  await page.mouse.up();
  await page.reload();
  await expect(page.locator('.museum-shell')).toHaveAttribute('aria-busy', 'false');
  await openEntrance(page);
  await page.keyboard.down('w');
  try { await expect.poll(async () => (await coords()).z, { timeout: 10000 }).toBeLessThan(64); }
  finally { await page.keyboard.up('w'); }
  await page.keyboard.down('a');
  try { await expect(page.getByRole('button', { name: '작품 바라보기', exact: true })).toBeVisible(); }
  finally { await page.keyboard.up('a'); }
  await drag(80, -20);
  await page.screenshot({ path: 'test-results/free-camera-near-wall.png' });
  await page.getByRole('button', { name: '작품 바라보기', exact: true }).click();
  await expect(canvas).not.toHaveCSS('cursor', 'grab');
  await page.keyboard.press('e');
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await expect(canvas).toHaveCSS('cursor', 'grab');
  await drag(-80, 20);
  expect(errors).toEqual([]);
  console.log('Passed: mouse orbit, camera-relative movement, blur cancellation, wall proximity, viewing lock and restoration.');
} finally { await browser.close(); }
