import { openEntrance } from "./entrance-helper.mjs";
import { chromium, expect } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [];
page.on('pageerror', e => errors.push(e.message));
const ready = () => expect(page.locator('.museum-shell')).toHaveAttribute('aria-busy', 'false');
const marker = page.locator('.map-player');
const position = () => marker.getAttribute('style');
try {
  await mkdir('test-results', { recursive: true });
  await page.goto('http://localhost:3000');
  const guide = page.getByRole('dialog', { name: '편안하게 둘러보세요' });
  await expect(guide).toBeVisible();
  await ready();
  await page.screenshot({ path: 'test-results/first-visit-guide.png' });
  const before = await position();
  await page.keyboard.down('w');
  await page.waitForTimeout(300);
  await page.keyboard.up('w');
  expect(await position()).toBe(before);
  await expect(page.getByRole('button', { name: '알겠어요' })).toBeFocused();
  await page.getByRole('button', { name: '알겠어요' }).click();
  await expect(guide).not.toBeVisible();
  await expect(page.locator('.museum-shell')).toBeFocused();
  await expect(page.getByRole('heading', { name: '숲길 박물관' })).toBeVisible();
  await expect(page.getByRole('button', { name: /산책 시작하기|픽셀|입구로 돌아가기/ })).toHaveCount(0);
  await expect(page.locator('.walk-hint, .welcome, .location-card, .bottom-bar')).toHaveCount(0);
  await page.screenshot({ path: 'test-results/entrance.png' });
  await openEntrance(page);
  await page.keyboard.down('w');
  try {
    await expect.poll(async () => parseFloat(await marker.evaluate(e => e.style.top))).toBeLessThan(70);
  } finally { await page.keyboard.up('w'); }
  await page.screenshot({ path: 'test-results/interior.png' });
  // The guide is remembered across a reload; no start action is required.
  await page.reload();
  await ready();
  await openEntrance(page);
  await expect(guide).not.toBeVisible();
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: 'test-results/mobile.png' });
  const touch = await page.context().newCDPSession(page);
  await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 195, y: 420 }] });
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await expect.poll(async () => parseFloat(await marker.evaluate(e => e.style.top))).toBeLessThan(70);
  await touch.detach();
  await page.screenshot({ path: 'test-results/mobile-interior.png' });
  // Private/restricted storage must not prevent dismissing the guide or moving.
  const restricted = await browser.newPage();
  restricted.on('pageerror', e => errors.push(e.message));
  await restricted.addInitScript(() => {
    Storage.prototype.getItem = () => { throw new Error('Storage blocked'); };
    Storage.prototype.setItem = () => { throw new Error('Storage blocked'); };
  });
  await restricted.goto('http://localhost:3000');
  await expect(restricted.getByRole('dialog')).toBeVisible();
  await restricted.keyboard.press('Escape');
  await expect(restricted.getByRole('dialog')).not.toBeVisible();
  const initial = await restricted.locator('.map-player').getAttribute('style');
  await restricted.keyboard.down('w');
  try {
    await expect.poll(() => restricted.locator('.map-player').getAttribute('style')).not.toBe(initial);
  } finally { await restricted.keyboard.up('w'); }
  await restricted.close();
  expect(errors).toEqual([]);
  console.log('Passed: first-visit guide, modal pause/focus, remembered dismissal, automatic movement, minimal UI, mobile tap movement, blocked storage.');
} finally { await browser.close(); }
