import { chromium, expect } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { enterGallery, openElevator, museumUrl, ready } from './museum-helpers.mjs';
import { lobbyDoors } from '../src/config/lobby-layout.ts';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on('pageerror', error => errors.push(error.message));
const position = () => page.locator('.player-name').evaluate(el => ({ x: +el.dataset.x, z: +el.dataset.z }));
async function leaveGallery(slot) {
  await page.getByRole('button', { name: '로비 출구 앞으로', exact: true }).click();
  await expect(page.locator('main')).toHaveAttribute('data-space', 'lobby', { timeout: 20000 });
  await ready(page);
  await expect.poll(async () => {
    const p = await position(), goal = lobbyDoors.find(door => door.slot === slot).approach;
    return Math.hypot(p.x - goal.x, p.z - goal.z);
  }).toBeLessThan(.05);
}
try {
  await mkdir('test-results', { recursive: true });
  await page.addInitScript(() => localStorage.setItem('gugyeongonna:isometric-guide:v1', 'true'));
  await page.goto(museumUrl, { waitUntil: 'networkidle' });
  await ready(page);
  await expect(page.locator('main')).toHaveAttribute('data-space', 'lobby');
  await expect(page.locator('main')).toHaveAttribute('data-floor', '1');
  await expect(page.locator('.lobby-sign img')).toHaveCount(0);
  await expect(page.getByRole('button', { name: '공간 수정', exact: true })).toHaveCount(0);
  await page.screenshot({ path: 'test-results/lobby-desktop.png' });
  const initial = await position();
  await page.getByRole('button', { name: /^101관.*앞으로 이동$/ }).click();
  await expect(page.locator('main')).toHaveAttribute('data-space', 'lobby');
  await expect.poll(async () => {
    const next = await position(); return Math.hypot(next.x - initial.x, next.z - initial.z);
  }).toBeGreaterThan(.1);
  await page.getByRole('button', { name: '입장', exact: true }).click({ timeout: 20000 });
  await expect(page.locator('main')).toHaveAttribute('data-gallery', '101');
  await ready(page);
  await page.waitForTimeout(500);
  await expect(page.locator('main')).toHaveAttribute('data-space', 'gallery');
  await expect(page.getByRole('button', { name: '공간 수정', exact: true })).toBeVisible();
  await leaveGallery(1);
  await enterGallery(page, 102);
  await expect(page.locator('main')).toHaveAttribute('data-gallery', '102');
  await expect(page.getByRole('button', { name: '공간 수정', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: '설정', exact: true }).click();
  await expect(page.getByLabel('박물관 이름', { exact: true })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await leaveGallery(2);
  await openElevator(page);
  await page.locator('[data-floor="2"].lift-floor').click();
  await page.getByRole('button', { name: '2층으로 이동', exact: true }).click();
  await expect(page.locator('main')).toHaveAttribute('data-floor', '2');
  await ready(page);
  await page.getByRole('button', { name: /^203관.*앞으로 이동$/ }).click();
  await expect(page.locator('main')).toHaveAttribute('data-space', 'lobby');
  await expect(page.getByRole('button', { name: '입장', exact: true })).toHaveCount(0);
  await enterGallery(page, 201);
  await leaveGallery(1);
  await expect(page.locator('main')).toHaveAttribute('data-floor', '2');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: 'test-results/lobby-mobile.png' });
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await enterGallery(page, 202);
  await leaveGallery(2);
  await page.reload({ waitUntil: 'networkidle' });
  await ready(page);
  await expect(page.locator('main')).toHaveAttribute('data-floor', '1');
  expect(errors).toEqual([]);
  console.log('Passed: walk-to-enter, lobby/gallery return positions, ownership, vacant gallery, two floors, mobile and reload.');
} catch (error) {
  await page.screenshot({ path: 'test-results/lobby-failure.png' }); throw error;
} finally { await browser.close(); }
