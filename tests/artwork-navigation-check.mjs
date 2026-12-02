import { openEntrance } from "./entrance-helper.mjs";
import { chromium, expect } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on('pageerror', error => errors.push(error.message));
const marker = page.locator('.map-player');
try {
  await mkdir('test-results', { recursive: true });
  await page.goto('http://localhost:3000');
  await page.getByRole('button', { name: '알겠어요' }).click();
  await openEntrance(page);
  await page.screenshot({ path: 'test-results/museum-foyer.png' });
  // The representative artwork in the foyer leads to its actual gallery position.
  await page.mouse.click(866, 294);
  await expect(page.getByRole('button', { name: '산책 시점으로' })).toBeVisible({ timeout: 15000 });
  await expect(page.getByRole('heading', { name: '고요한 능선', exact: true })).toBeVisible();
  const position = await marker.evaluate(el => ({ x: parseFloat(el.style.left), z: parseFloat(el.style.top) }));
  expect(position.x).toBeCloseTo(23.4, 1);
  expect(position.z).toBeCloseTo(63.125, 1);
  await page.screenshot({ path: 'test-results/museum-artwork-focus.png' });
  await page.getByRole('button', { name: '자세히 보기' }).click();
  await expect(page.getByRole('dialog', { name: '고요한 능선' })).toBeVisible();
  await page.keyboard.press('Escape');
  await page.keyboard.press('Escape');
  await expect(page.locator('canvas')).toHaveCSS('cursor', 'grab');
  // Cancelling a newly selected artwork must not trigger a delayed automatic view.
  await page.reload();
  await expect(page.locator('.museum-shell')).toHaveAttribute('aria-busy', 'false');
  await openEntrance(page);
  await page.mouse.click(866, 294);
  await page.waitForTimeout(250);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(100);
  const stopped = await marker.getAttribute('style');
  await page.waitForTimeout(500);
  expect(await marker.getAttribute('style')).toBe(stopped);
  await expect(page.getByRole('button', { name: '산책 시점으로' })).not.toBeVisible();
  expect(errors).toEqual([]);
  console.log('Passed: artwork click, route through doorway, arrival focus, original detail, view exit, pending focus cancellation.');
} finally { await browser.close(); }
