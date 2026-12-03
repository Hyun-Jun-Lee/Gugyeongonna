import { enterGallery, museumUrl } from "./museum-helpers.mjs";
import { chromium, expect } from "@playwright/test";
import { mkdir } from "node:fs/promises";

const browser = await chromium.launch({ channel: "chrome", headless: true });
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, hasTouch: true });
page.setDefaultTimeout(15000);
const errors = [], models = [];
page.on("pageerror", error => errors.push(error.message));
page.on("request", request => { if (request.url().endsWith(".glb")) models.push(request.url()); });
const storageKey = "gugyeongonna:gallery:101:appearance:v1";
const dialog = page.getByRole("dialog", { name: "공간 수정", exact: true });
const open = () => page.getByRole("button", { name: "공간 수정", exact: true }).click();
const theme = name => dialog.getByRole("button", { name: new RegExp(`^${name}`) });
const choice = (group, name) => dialog.getByRole("group", { name: group, exact: true }).getByRole("button", { name, exact: true });
const save = () => dialog.getByRole("button", { name: "저장", exact: true }).click();
const position = () => page.locator(".player-name").evaluate(el => `${el.dataset.x}:${el.dataset.z}`);
const stored = () => page.evaluate(key => JSON.parse(localStorage.getItem(key)), storageKey);
// Read R3F's existing canvas ref, rather than adding a debug API to production.
const scene = () => page.locator("canvas").evaluate(canvas => {
  let fiber = canvas[Object.keys(canvas).find(key => key.startsWith("__reactFiber"))];
  let state;
  for (; fiber && !state; fiber = fiber.return) {
    for (let hook = fiber.memoizedState; hook; hook = hook.next) {
      if (hook.memoizedState?.current?.scene?.isScene) { state = hook.memoizedState.current.get(); break; }
    }
  }
  if (!state) throw new Error("Canvas scene ref missing");
  const floor = state.scene.getObjectByName("gallery-floor");
  const sculptures = ["plinth", "bird-plinth", "vase-plinth"].map(id => {
    const object = state.scene.getObjectByName(`sculpture-${id}`);
    return { id, type: object.userData.sculptureType, position: object.position.toArray(),
      label: object.children.at(-1).material.map?.image?.toDataURL(), scale: object.children[1].scale.x };
  });
  const partition = state.scene.children.flatMap(object => object.children).find(object => object.userData.wallId === "partition-a");
  return {
    uuid: state.scene.uuid, floor: floor.material.color.getHexString(), texture: floor.material.map?.image?.src ?? null,
    frame: state.scene.getObjectByName("frame-left_01").material.color.getHexString(),
    light: state.scene.getObjectByName("gallery-light").intensity,
    wall: partition.children[0].material.color.getHexString(), opacity: partition.children[0].material.opacity,
    camera: { position: state.camera.position.toArray(), zoom: state.camera.zoom }, sculptures,
  };
});
const ready = async () => {
  await expect(page.locator("main")).toHaveAttribute("aria-busy", "false", { timeout: 60000 });
  await expect.poll(async () => (await scene()).texture).not.toBeNull();
};
async function layoutCheck(name) {
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("button", { name: "저장", exact: true })).toBeInViewport();
  const panel = await dialog.boundingBox(), canvas = await page.locator("canvas").boundingBox();
  expect(canvas.width).toBeGreaterThan(250); expect(canvas.height).toBeGreaterThan(200);
  expect(panel.y >= canvas.y + canvas.height - 1 || panel.x >= canvas.x + canvas.width - 1).toBe(true);
  expect(panel.x + panel.width).toBeLessThanOrEqual(page.viewportSize().width + 1);
  expect(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: `test-results/space-editor-${name}.png` });
}

try {
  await mkdir("test-results", { recursive: true });
  await page.addInitScript(() => localStorage.setItem("gugyeongonna:isometric-guide:v1", "true"));
  await page.goto(museumUrl, { waitUntil: "networkidle" }); await enterGallery(page); await ready();
  console.log("Appearance check: ready");
  const initial = await scene(), modelCount = models.length;
  await page.getByRole("button", { name: "확대", exact: true }).click();
  await page.getByRole("button", { name: "확대", exact: true }).click();
  await expect.poll(async () => (await scene()).camera.zoom).toBeGreaterThan(initial.camera.zoom);
  const previousView = (await scene()).camera;
  // Opening the editor cancels a route and clears live movement input.
  await page.locator(".artwork-index summary").click();
  await page.getByRole("button", { name: /고요한 능선/ }).click();
  await expect(page.locator(".player-name")).toHaveAttribute("data-moving", "true");
  await open();
  await expect(page.locator(".player-name")).toHaveAttribute("data-moving", "false");
  const stopped = await position();
  await layoutCheck("desktop");
  console.log("Appearance check: desktop editor");
  await page.keyboard.down("w"); await page.waitForTimeout(150); await page.keyboard.up("w");
  await page.keyboard.press("e");
  const preview = await page.locator("canvas").boundingBox(), previewCamera = (await scene()).camera;
  await page.mouse.click(preview.x + preview.width / 2, preview.y + preview.height / 2);
  await page.mouse.wheel(0, -200); await page.waitForTimeout(100);
  expect(await position()).toBe(stopped); expect((await scene()).camera).toEqual(previewCamera);
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "공간 수정 닫기", exact: true }).focus();
  await page.keyboard.press("Shift+Tab");
  expect(await dialog.evaluate(el => el.contains(document.activeElement))).toBe(true);
  await page.keyboard.press("Tab");
  expect(await dialog.evaluate(el => el.contains(document.activeElement))).toBe(true);
  await theme("클래식 박물관").click();
  console.log("Appearance check: classic preview");
  await expect.poll(async () => (await scene()).wall).toBe("56615a");
  expect((await scene()).frame).toBe("b69a5c"); expect((await scene()).light).toBe(2.5);
  expect(await stored()).toBeNull();
  await page.screenshot({ path: "test-results/space-editor-classic.png" });
  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
  await expect(page.getByRole("button", { name: "공간 수정", exact: true })).toBeFocused();
  await expect.poll(async () => (await scene()).camera.zoom).toBeCloseTo(previousView.zoom);
  expect((await scene()).camera.position).toEqual(previousView.position);
  expect((await scene()).wall).toBe(initial.wall); expect((await scene()).uuid).toBe(initial.uuid);
  expect(await position()).toBe(stopped); expect(models.length).toBe(modelCount);
  console.log("Appearance check: cancel and camera restoration");

  await open(); await theme("화이트 갤러리").click();
  await expect.poll(async () => (await scene()).texture).toContain("floor_stone_pattern.png");
  await page.screenshot({ path: "test-results/space-editor-white.png" });
  for (const [group, id] of [["왼쪽 받침대 낮고 넓은 받침대", "plinth"], ["가운데 받침대 높은 받침대", "bird-plinth"], ["오른쪽 받침대 작은 받침대", "vase-plinth"]]) {
    for (const [name, type] of [["화병", "vase"], ["새", "bird"], ["고리", "ring"]]) {
      await choice(group, name).click();
      await expect.poll(async () => (await scene()).sculptures.find(item => item.id === id).type).toBe(type);
    }
  }
  const allRings = await scene();
  console.log("Appearance check: all sculptures");
  expect(allRings.sculptures.map(item => item.position)).toEqual(initial.sculptures.map(item => item.position));
  expect(allRings.sculptures[1].label).not.toEqual(initial.sculptures[1].label);
  expect(allRings.sculptures[1].scale).toBeLessThan(1);
  await theme("클래식 박물관").click();
  expect((await scene()).sculptures.every(item => item.type === "ring")).toBe(true);
  await choice("벽색", "아이보리").click();
  await expect(dialog.locator(".space-custom")).toHaveText("사용자 지정");
  await save(); await expect(dialog).not.toBeVisible();
  expect((await stored()).wall).toBe("ivory");
  await page.reload({ waitUntil: "networkidle" }); await enterGallery(page); await ready();
  console.log("Appearance check: persistence");
  expect((await scene()).wall).toBe("e8e7df");
  expect((await scene()).sculptures.every(item => item.type === "ring")).toBe(true);
  await open(); await dialog.getByRole("button", { name: "기본값 복원", exact: true }).click();
  await expect.poll(async () => (await scene()).wall).toBe(initial.wall);
  await dialog.getByRole("button", { name: "취소", exact: true }).click();
  expect((await scene()).wall).toBe("e8e7df");
  await open(); await dialog.getByRole("button", { name: "기본값 복원", exact: true }).click(); await save();
  expect((await stored()).sculptures["bird-plinth"]).toBe("bird");

  // A failed write applies to this visit; closing and reloading have different outcomes.
  await page.evaluate(() => {
    window.originalSetItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function(key, value) { if (key === "gugyeongonna:gallery:101:appearance:v1") throw new Error("quota"); return window.originalSetItem.call(this, key, value); };
  });
  await open(); await theme("클래식 박물관").click(); await save();
  await expect(dialog.getByRole("alert")).toContainText("현재 관람에는 적용했지만");
  await dialog.getByRole("button", { name: "닫기", exact: true }).click();
  expect((await scene()).wall).toBe("56615a"); expect((await stored()).wall).toBe("sage");
  await page.reload({ waitUntil: "networkidle" }); await enterGallery(page); await ready();
  expect((await scene()).wall).toBe(initial.wall);
  await page.evaluate(() => {
    window.originalSetItem = Storage.prototype.setItem;
    Storage.prototype.setItem = function(key, value) { if (key === "gugyeongonna:gallery:101:appearance:v1") throw new Error("quota"); return window.originalSetItem.call(this, key, value); };
  });
  await open(); await theme("클래식 박물관").click(); await save();
  await expect(dialog.getByRole("button", { name: "다시 저장", exact: true })).toBeVisible();
  await page.evaluate(() => { Storage.prototype.setItem = window.originalSetItem; });
  await dialog.getByRole("button", { name: "다시 저장", exact: true }).click();
  await expect(dialog).not.toBeVisible(); expect((await stored()).wall).toBe("charcoal");
  // Recoverable loading failure stays inside the floor instead of taking down the scene.
  await page.route("**/floor_stone_pattern.png", route => route.abort());
  await open(); await theme("화이트 갤러리").click();
  await expect(dialog.getByRole("alert")).toContainText("바닥 질감을 불러오지 못해");
  expect((await scene()).texture).toBeNull(); expect((await scene()).uuid).toBeTruthy();
  await page.unroute("**/floor_stone_pattern.png");
  await dialog.getByRole("button", { name: "다시 불러오기", exact: true }).click();
  await expect.poll(async () => (await scene()).texture).toContain("floor_stone_pattern.png");
  await expect(dialog.getByRole("alert")).toHaveCount(0);
  await dialog.getByRole("button", { name: "취소", exact: true }).click();

  await page.setViewportSize({ width: 390, height: 844 }); await open();
  await theme("자연사 전시관").click(); await layoutCheck("mobile");
  console.log("Appearance check: mobile editor");
  const mobileCamera = (await scene()).camera;
  const viewportScale = await page.evaluate(() => visualViewport.scale);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ id: 0, x: 160, y: 190 }, { id: 1, x: 210, y: 190 }] });
  await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ id: 0, x: 120, y: 190 }, { id: 1, x: 250, y: 190 }] });
  await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
  expect((await scene()).camera).toEqual(mobileCamera); await cdp.detach();
  expect(await page.evaluate(() => visualViewport.scale)).toBe(viewportScale);
  await page.keyboard.press("Escape");
  await page.setViewportSize({ width: 667, height: 375 }); await open(); await layoutCheck("landscape");
  await theme("클래식 박물관").click();
  await page.screenshot({ path: "test-results/space-editor-landscape-classic.png" });
  await save();
  await expect(page.getByRole("button", { name: "공간 수정", exact: true })).toBeInViewport();
  await expect(page.getByRole("button", { name: "설정", exact: true })).toBeInViewport();
  expect(errors).toEqual([]);
  console.log("Passed: scene theme/material updates, all sculptures, labels, preview/cancel/save/reset/reload, storage failure, texture retry, route/input lock, focus, camera/model preservation, mobile/landscape and touch lock.");
} catch (error) {
  await page.screenshot({ path: "test-results/space-editor-failure.png" }); throw error;
} finally { await browser.close(); }
