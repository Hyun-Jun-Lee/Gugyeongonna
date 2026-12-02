import { openEntrance } from "./entrance-helper.mjs";
import { chromium, expect } from "@playwright/test";
import { mkdir } from "node:fs/promises";
const browser = await chromium.launch({ channel: "chrome", headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errors = [],
  originals = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("request", (r) => {
  if (/artworks\/\d+\.svg/.test(r.url())) originals.push(r.url());
});
await mkdir("test-results", { recursive: true });
async function moveUntil(key, check) {
  await page.keyboard.down(key);
  try {
    await expect.poll(check, { timeout: 10000, intervals: [50] }).toBe(true);
  } finally {
    await page.keyboard.up(key);
  }
}
const marker = page.locator(".map-player");
const position = () => marker.getAttribute("style");
try {
  await page.goto("http://localhost:3000");
  await page.getByRole("button", { name: "알겠어요" }).click();
  await openEntrance(page);
  await page.keyboard.press("e");
  await expect(page.getByRole("dialog")).not.toBeVisible();
  if (originals.length)
    throw Error("Original artwork was loaded before opening details");
  await moveUntil(
    "w",
    async () => parseFloat(await marker.evaluate((e) => e.style.top)) < 64,
  );
  await expect(
    page.getByRole("button", { name: "자세히 보기" }),
  ).not.toBeVisible();
  await moveUntil("a", () =>
    page.getByRole("button", { name: "자세히 보기" }).isVisible(),
  );
  await expect(
    page.getByRole("heading", { name: "고요한 능선", exact: true }),
  ).toBeVisible();
  await page.screenshot({ path: "test-results/phase2-approach.png" });
  await page
    .getByRole("button", { name: "작품 바라보기", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "산책 시점으로" }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".map-card")).not.toBeVisible();
  await expect(page.locator(".player-name")).not.toBeVisible();
  const stopped = await position();
  await page.keyboard.down("d");
  await page.waitForTimeout(300);
  await page.keyboard.up("d");
  expect(await position()).toBe(stopped);
  await page.screenshot({ path: "test-results/phase2-wall-view.png" });
  await page.keyboard.press("e");
  await expect(page.getByRole("dialog", { name: "고요한 능선" })).toBeVisible();
  await expect(page.locator(".detail-image")).toHaveCSS("opacity", "1");
  await expect(
    page.getByRole("button", { name: "작품 상세 닫기" }),
  ).toBeFocused();
  await page.keyboard.down("w");
  await page.waitForTimeout(300);
  await page.keyboard.up("w");
  expect(await position()).toBe(stopped);
  await page.keyboard.press("Tab");
  expect(
    await page
      .getByRole("dialog")
      .evaluate((el) => el.contains(document.activeElement)),
  ).toBe(true);
  await page.screenshot({ path: "test-results/phase2-detail.png" });
  await page.keyboard.press("Escape");
  await expect(page.locator(".artwork-dialog")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "자세히 보기" })).toBeFocused();
  await expect(
    page.getByRole("button", { name: "산책 시점으로" }),
  ).toBeVisible();
  expect(await position()).toBe(stopped);
  await page.keyboard.press("Escape");
  await expect(
    page.getByRole("button", { name: "작품 바라보기", exact: true }),
  ).toBeVisible();
  // Approach the matching right-wall artwork from the same longitudinal position.
  await moveUntil("d", () =>
    page.getByRole("heading", { name: "작은 수집", exact: true }).isVisible(),
  );
  await page
    .getByRole("button", { name: "작품 바라보기", exact: true })
    .click();
  await page.screenshot({ path: "test-results/phase2-right-wall.png" });
  await page.getByRole("button", { name: "자세히 보기" }).click();
  await expect(page.getByRole("dialog", { name: "작은 수집" })).toBeVisible();
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  // Next left-wall slot is a portrait artwork.
  await moveUntil(
    "w",
    async () => parseFloat(await marker.evaluate((e) => e.style.top)) < 52,
  );
  await moveUntil("a", () =>
    page
      .getByRole("heading", { name: "고사리의 기록", exact: true })
      .isVisible(),
  );
  await page.setViewportSize({ width: 390, height: 844 });
  await page.getByRole("button", { name: "자세히 보기" }).click();
  await expect(page.locator(".detail-image")).toHaveCSS("opacity", "1");
  const dimensions = await page
    .locator(".detail-image")
    .evaluate((img) => ({
      w: img.naturalWidth,
      h: img.naturalHeight,
      fit: getComputedStyle(img).objectFit,
    }));
  expect(dimensions).toEqual({ w: 1000, h: 1400, fit: "contain" });
  await page.screenshot({ path: "test-results/phase2-mobile-detail.png" });
  await page.getByRole("button", { name: "작품 상세 닫기" }).click();
  // Broken original must keep text and close controls usable.
  await page.route("**/artworks/02.svg", (route) => route.abort());
  await page.getByRole("button", { name: "자세히 보기" }).click();
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText(
    "이미지를 불러오지 못했어요",
  );
  await page.getByRole("button", { name: "작품 상세 닫기" }).click();
  await page.reload();
  await expect(page.locator(".museum-shell")).toHaveAttribute("aria-busy", "false");
  await openEntrance(page);
  await expect(
    page.getByRole("button", { name: "자세히 보기" }),
  ).not.toBeVisible();
  // A missing preview leaves the museum and original detail usable.
  await page.route("**/artworks/01-preview.svg", (route) => route.abort());
  await page.reload();
  await expect(page.locator(".museum-shell")).toHaveAttribute("aria-busy", "false");
  await openEntrance(page);
  await moveUntil(
    "w",
    async () => parseFloat(await marker.evaluate((e) => e.style.top)) < 64,
  );
  await moveUntil("a", () =>
    page.getByRole("heading", { name: "고요한 능선", exact: true }).isVisible(),
  );
  await page
    .getByRole("button", { name: "작품 바라보기", exact: true })
    .click();
  await page.screenshot({ path: "test-results/phase2-missing-preview.png" });
  await page.getByRole("button", { name: "자세히 보기" }).click();
  await expect(page.locator(".detail-image")).toHaveCSS("opacity", "1");
  await page.getByRole("button", { name: "작품 상세 닫기" }).click();
  console.log(
    JSON.stringify({
      errors,
      checks:
        "distance gate, left/right slots, E/click, view pause, dialog pause, Esc, focus return, portrait mobile, missing original, reload",
      originals: originals.length,
    }),
  );
  expect(errors).toEqual([]);
} finally {
  await browser.close();
}
