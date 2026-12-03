import { expect } from '@playwright/test';
export const museumUrl = process.env.MUSEUM_BASE_URL || 'http://localhost:3000';
export async function ready(page) {
  await expect(page.locator('main')).toHaveAttribute('aria-busy', 'false', { timeout: 60000 });
}
export async function enterGallery(page, number = 101) {
  await ready(page);
  const guide = page.getByRole('button', { name: '알겠어요', exact: true });
  if (await guide.isVisible()) await guide.click();
  if (await page.locator('main').getAttribute('data-space') === 'gallery') {
    await expect(page.locator('main')).toHaveAttribute('data-gallery', String(number));
    return;
  }
  await page.getByRole('button', { name: new RegExp(`^${number}관.*앞으로 이동$`) }).click();
  await expect(page.getByRole("region", { name: "가까운 출입구" }).getByRole("heading", { name: new RegExp(`^${number}관`) })).toBeVisible({ timeout: 30000 });

  await page.getByRole('button', { name: '입장', exact: true }).click();
  await expect(page.locator('main')).toHaveAttribute('data-space', 'gallery');
  await expect(page.locator('main')).toHaveAttribute('data-gallery', String(number));
  await ready(page);
}
export async function openElevator(page) {
  await page.getByRole('button', { name: '엘리베이터 앞으로 이동', exact: true }).click();
  await expect(page.getByRole('button', { name: '층 이동', exact: true })).toBeVisible({ timeout: 20000 });

  await page.getByRole('button', { name: '층 이동', exact: true }).click();
  await expect(page.getByRole('dialog', { name: '어느 층으로 갈까요?' })).toBeVisible();
}
