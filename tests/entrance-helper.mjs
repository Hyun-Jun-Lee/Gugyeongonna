import { expect } from '@playwright/test';

// Existing gallery scenarios start with the door open and the visitor back at the entrance.
export async function openEntrance(page) {
  const shell = page.locator('.museum-shell');
  await expect(shell).toHaveAttribute('aria-busy', 'false');
  if (await shell.getAttribute('data-door-state') === 'open') return;
  const top = () => page.locator('.map-player').evaluate(e => parseFloat(e.style.top));
  const start = await top();
  await page.keyboard.down('w');
  try { await expect(page.getByRole('button', { name: '문 열기', exact: true })).toBeVisible(); }
  finally { await page.keyboard.up('w'); }
  await page.getByRole('button', { name: '문 열기', exact: true }).click();
  await expect(shell).toHaveAttribute('data-door-state', 'open');
  await page.keyboard.down('s');
  try { await expect.poll(top, { intervals: [16] }).toBeGreaterThanOrEqual(start); }
  finally { await page.keyboard.up('s'); }
  await shell.focus();
}
