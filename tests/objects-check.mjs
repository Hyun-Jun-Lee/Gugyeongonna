import { enterGallery, museumUrl } from "./museum-helpers.mjs";
import { chromium, expect } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import { OrthographicCamera, Vector3 } from "three";
import { defaultView, fitGalleryCamera } from "../src/config/camera.ts";
import { obstacles } from "../src/config/museum-layout.ts";

const browser = await chromium.launch({ channel: "chrome", headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const errors = [];
page.on("pageerror", error => errors.push(error.message));
const player = page.locator(".player-name");
const position = () => player.evaluate(el => ({ x: Number(el.dataset.x), z: Number(el.dataset.z) }));
const point = async (x, y, z) => {
  const bounds = await page.locator("canvas").boundingBox();
  const camera = new OrthographicCamera(-1, 1, 1, -1, .1, 150);
  fitGalleryCamera(camera, bounds.width, bounds.height, defaultView());
  const p = new Vector3(x, y, z).project(camera);
  return { x: bounds.x + (p.x + 1) * bounds.width / 2, y: bounds.y + (1 - p.y) * bounds.height / 2 };
};
try {
  await mkdir("test-results", { recursive: true });
  await page.addInitScript(() => localStorage.setItem("gugyeongonna:isometric-guide:v1", "true"));
  await page.goto(museumUrl, { waitUntil: "networkidle" });
  await enterGallery(page);
  await expect(page.locator("main")).toHaveAttribute("aria-busy", "false", { timeout: 30000 });
  await page.screenshot({ path: "test-results/museum-objects-desktop.png" });

  // The transparent case must block clicks to the floor under its footprint.
  const vitrine = obstacles.find(o => o.kind === "display-case");
  const casePoint = await point(vitrine.x, .95, vitrine.z);
  const initial = await position();
  await page.mouse.click(casePoint.x, casePoint.y);
  await page.waitForTimeout(250);
  expect(await position()).toEqual(initial);

  // Clicking the actual 3D lectern opens the story and stops an active route.
  await page.locator(".artwork-index summary").click();
  await page.getByRole("button", { name: /고요한 능선/ }).click();
  await expect(player).toHaveAttribute("data-moving", "true");
  const lectern = obstacles.find(o => o.kind === "lectern");
  const lecternPoint = await point(lectern.x, .99, lectern.z);
  await page.mouse.click(lecternPoint.x, lecternPoint.y);
  const dialog = page.getByRole("dialog", { name: /숲에서 가져온/ });
  await expect(dialog).toBeVisible();
  const stopped = await position();
  await page.keyboard.press("ArrowUp");
  await page.waitForTimeout(200);
  expect(await position()).toEqual(stopped);
  for (let i = 0; i < 3; i++) await page.keyboard.press("Tab");
  expect(await dialog.evaluate(el => el.contains(document.activeElement))).toBe(true);
  await page.screenshot({ path: "test-results/museum-exhibition-intro.png" });
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  await expect(page.getByRole("button", { name: "전시 소개", exact: true })).toBeFocused();
  await page.waitForTimeout(200);
  expect(await position()).toEqual(stopped);

  const ground = await point(0, .008, -2);
  await page.mouse.click(ground.x, ground.y);
  await expect.poll(async () => { const p = await position(); return Math.hypot(p.x, p.z + 2); }, { timeout: 10000 }).toBeLessThan(.04);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({ path: "test-results/museum-objects-mobile.png" });
  await page.getByRole("button", { name: "전시 소개", exact: true }).click();
  await expect(dialog).toBeVisible();
  expect(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  await page.screenshot({ path: "test-results/museum-exhibition-intro-mobile.png" });
  await page.getByRole("button", { name: /전시실로 돌아가기/ }).click();
  await expect(dialog).not.toBeVisible();
  expect(errors).toEqual([]);
  console.log("Passed: display-case picking, 3D introduction stand, route pause, focus restoration, subsequent walking, mobile introduction and layout.");
} catch (error) {
  await page.screenshot({ path: "test-results/museum-objects-failure.png" });
  throw error;
} finally { await browser.close(); }
