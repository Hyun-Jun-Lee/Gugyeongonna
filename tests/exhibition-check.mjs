import { chromium, expect } from "@playwright/test";
import { exhibitSlots } from "../src/config/exhibits.ts";
import { mkdir } from "node:fs/promises";
const browser=await chromium.launch({channel:"chrome",headless:true});
const page=await browser.newPage({viewport:{width:1440,height:900}});
const errors=[],originals=[];
page.on("pageerror",e=>errors.push(e.message));
page.on("request",r=>{if(/artworks\/\d+\.svg/.test(r.url())) originals.push(r.url());});
async function visit(title, slot) {
  await page.locator(".artwork-index summary").click();
  await page.getByRole("button",{name:new RegExp(title)}).click();
  await expect.poll(async()=>page.locator(".player-name").evaluate((el,goal)=>Math.hypot(Number(el.dataset.x)-goal.x,Number(el.dataset.z)-goal.z),slot.approach),{timeout:20000}).toBeLessThan(.04);
}
try {
  await mkdir("test-results",{recursive:true});
  await page.addInitScript(()=>localStorage.setItem("gugyeongonna:isometric-guide:v1","true"));
  await page.goto("http://localhost:3000",{waitUntil:"networkidle"});
  await expect(page.locator("main")).toHaveAttribute("aria-busy","false");
  await page.keyboard.press("e");
  await expect(page.getByRole("dialog")).not.toBeVisible();
  expect(originals).toHaveLength(0);
  await visit("고사리의 기록",exhibitSlots[1]);
  await page.getByRole("button",{name:/자세히 보기/}).click();
  const dialog=page.getByRole("dialog",{name:"고사리의 기록"});
  await expect(dialog).toBeVisible();
  await expect(page.locator(".detail-image")).toHaveCSS("opacity","1");
  expect(originals).toHaveLength(1);
  expect(await page.locator(".detail-image").evaluate(el=>el.naturalHeight>el.naturalWidth)).toBe(true);
  for(let i=0;i<4;i++) await page.keyboard.press("Tab");
  expect(await dialog.evaluate(el=>el.contains(document.activeElement))).toBe(true);
  await page.keyboard.press("Escape");
  await expect(page.getByRole("button",{name:/자세히 보기/})).toBeFocused();
  await page.route("**/artworks/08.svg",route=>route.abort());
  await visit("시월의 잎",exhibitSlots[7]);
  await page.getByRole("button",{name:/자세히 보기/}).click();
  await expect(page.getByRole("dialog").getByRole("alert")).toContainText("이미지를 불러오지 못했어요");
  await page.keyboard.press("Escape");
  await page.route("**/artworks/01-preview.svg",route=>route.abort());
  await page.reload({waitUntil:"networkidle"});
  await expect(page.locator("main")).toHaveAttribute("aria-busy","false");
  await visit("고요한 능선",exhibitSlots[0]);
  await page.getByRole("button",{name:/자세히 보기/}).click();
  await expect(page.locator(".detail-image")).toHaveCSS("opacity","1");
  await page.screenshot({path:"test-results/isometric-image-fallback.png"});
  await page.keyboard.press("Escape");
  expect(errors).toEqual([]);
  console.log("Passed: original lazy loading, portrait aspect ratio, keyboard/focus, partition navigation, missing original/preview recovery.");
} finally { await browser.close(); }
