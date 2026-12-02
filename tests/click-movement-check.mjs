import { openEntrance } from "./entrance-helper.mjs";
import { chromium, expect } from '@playwright/test';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
const errors = [];
page.on('pageerror', e => errors.push(e.message));
const marker = page.locator('.map-player');
const position = () => marker.getAttribute('style');
const top = () => marker.evaluate(e => parseFloat(e.style.top));
try {
  await page.goto('http://localhost:3000');
  await page.getByRole('button', { name: '알겠어요' }).click();
  await openEntrance(page);
  const initial = await position();
  // Drag rotates only: no destination must be created on release.
  await page.mouse.move(640, 400); await page.mouse.down();
  await page.mouse.move(740, 400, { steps: 8 }); await page.mouse.up();
  await page.waitForTimeout(300);
  expect(await position()).toBe(initial);
  await page.mouse.move(740, 400); await page.mouse.down();
  await page.mouse.move(640, 400, { steps: 8 }); await page.mouse.up();
  // Click visible floor through the open doorway.
  await page.mouse.click(640, 390);
  await expect.poll(top).toBeLessThan(70);
  await page.waitForTimeout(2000);
  const arrived = await position();
  await page.waitForTimeout(300);
  expect(await position()).toBe(arrived);
  await page.screenshot({ path: 'test-results/click-arrival.png' });
  // Minimap clicks are UI interactions, not navigation.
  await page.locator('.map-card').click();
  await page.waitForTimeout(250);
  expect(await position()).toBe(arrived);
  // A new click replaces the destination; Escape stops the new route.
  await page.mouse.click(640, 390);
  await expect.poll(position).not.toBe(arrived);
  await page.mouse.click(840, 600);
  await page.waitForTimeout(250);
  await page.keyboard.press('Escape');
  await page.waitForTimeout(100);
  const stopped = await position();
  await page.waitForTimeout(300);
  expect(await position()).toBe(stopped);
  // Keyboard movement remains available and cancels automatic movement.
  await page.keyboard.down('w');
  await expect.poll(position).not.toBe(stopped);
  await page.keyboard.up('w');
  await page.waitForTimeout(100);
  const manual = await position();
  await page.waitForTimeout(300);
  expect(await position()).toBe(manual);
  expect(errors).toEqual([]);
  console.log('Passed: drag versus click, entrance traversal, arrival stop, UI isolation, retargeting, Escape and keyboard fallback.');
} finally { await browser.close(); }
