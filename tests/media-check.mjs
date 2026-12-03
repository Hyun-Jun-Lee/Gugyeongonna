import { chromium, expect } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { ready } from './museum-helpers.mjs';
import { artworks } from '../src/data/artworks.ts';
import { defaultAppearance } from '../src/config/museum-appearance.ts';

// Storage, Auth and database requests are mocked; no remote files or users are created.
const baseURL = process.env.MUSEUM_BASE_URL || 'http://localhost:3117';
const ownerId = '11111111-1111-4111-8111-111111111111';
const galleryId = '22222222-2222-4222-8222-222222222222';
const guestId = '33333333-3333-4333-8333-333333333333';
const room = { id: galleryId, owner_id: ownerId, owner_name: '작품 소유자', name: '작품 테스트', floor: 1, slot: 1, number: '101', guest_policy: 'all' };
const user = anonymous => ({ id: anonymous ? guestId : ownerId, aud: 'authenticated', role: 'authenticated', email: anonymous ? '' : 'museum@example.test', is_anonymous: anonymous, app_metadata: { provider: 'email', providers: ['email'] }, user_metadata: {}, created_at: new Date().toISOString() });
function session(anonymous) {
  const payload = Buffer.from(JSON.stringify({ sub: anonymous ? guestId : ownerId, role: 'authenticated', exp: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url');
  return { access_token: `eyJhbGciOiJIUzI1NiJ9.${payload}.mock`, token_type: 'bearer', expires_in: 3600, refresh_token: 'mock-refresh', user: user(anonymous) };
}
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const errors = [];
const state = { artworks: structuredClone(artworks), uploads: [], saves: [], deletes: [], failUpload: false, files: new Map() };
let page;
let fixtures;
async function setup() {
  const context = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  const result = await context.newPage();
  result.on('pageerror', error => errors.push(error.message));
  await result.addInitScript(() => localStorage.setItem('gugyeongonna:isometric-guide:v1', 'true'));
  await result.route('**/*.supabase.co/**', async route => {
    const request = route.request(), url = new URL(request.url());
    const isUpload = url.pathname.startsWith('/storage/v1/object/museum-media/');
    const body = isUpload ? {} : request.postDataJSON() ?? {};
    let data; let status = 200;
    if (url.pathname.startsWith('/storage/v1/object/sign/museum-media/')) {
      const path = decodeURIComponent(url.pathname.slice('/storage/v1/object/sign/museum-media/'.length));
      const file = state.files.get(path);
      if (!file) return route.fulfill({ status: 404, body: 'missing fixture' });
      if (request.method() === 'POST') return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ signedURL: `/object/sign/museum-media/${path}?token=mock` }) });
      return route.fulfill({ status: 200, contentType: file.type, body: file.buffer });
    }
    if (isUpload) {
      const path = decodeURIComponent(url.pathname.slice('/storage/v1/object/museum-media/'.length));
      state.uploads.push(path);
      if (state.failUpload) { status = 400; data = { statusCode: '400', error: 'mock upload failure', message: 'mock upload failure' }; }
      else {
        state.files.set(path, path.endsWith('.webm') ? { type: 'video/webm', buffer: fixtures.video } : { type: 'image/png', buffer: fixtures.image });
        data = { Key: `museum-media/${path}`, Id: 'file' };
      }
    } else if (url.pathname === '/storage/v1/object/sign/museum-media') {
      data = body.paths.map(path => ({ path, signedURL: `/object/sign/museum-media/${path}?token=mock`, error: null }));
    } else if (url.pathname === '/storage/v1/object/museum-media' && request.method() === 'DELETE') {
      state.deletes.push(...body.prefixes); body.prefixes.forEach(path => state.files.delete(path)); data = body.prefixes.map(name => ({ name }));
    } else if (url.pathname.endsWith('/galleries')) data = [room];
    else if (url.pathname.endsWith('/gallery_contents')) data = { title: '미디어 전시', description: '이미지와 영상', appearance: defaultAppearance, artworks: state.artworks };
    else if (url.pathname.endsWith('/signup')) data = session(true);
    else if (url.pathname.endsWith('/token')) data = session(false);
    else if (url.pathname.endsWith('/user')) data = user(false);
    else if (url.pathname.endsWith('/rpc/enter_gallery')) data = { allowed: true };
    else if (url.pathname.endsWith('/rpc/save_gallery_artwork')) {
      state.saves.push(body);
      const old = state.artworks.find(artwork => artwork.slotId === body.p_slot_id);
      const removedPaths = [old?.storagePath, old?.previewPath].filter(Boolean);
      state.artworks = state.artworks.filter(artwork => artwork.slotId !== body.p_slot_id);
      if (body.p_artwork) state.artworks.push(body.p_artwork);
      data = { artworks: state.artworks, removedPaths };
    } else throw new Error(`Unmocked media test request: ${request.method()} ${url.pathname}`);
    await route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(data) });
  });
  await result.goto(baseURL, { waitUntil: 'networkidle' }); await ready(result);
  return result;
}
async function enterRoom() {
  await page.getByRole('button', { name: /^101관.*앞으로 이동$/ }).click();
  await page.getByRole('button', { name: '입장', exact: true }).click({ timeout: 30000 });
  await expect(page.locator('main')).toHaveAttribute('data-gallery', galleryId); await ready(page);
}
async function makeFixtures() {
  const encoded = await page.evaluate(async () => {
    const canvas = document.createElement('canvas'); canvas.width = 320; canvas.height = 180;
    const ctx = canvas.getContext('2d'); ctx.fillStyle = '#a6be7d'; ctx.fillRect(0, 0, 320, 180);
    ctx.fillStyle = '#eee5bb'; ctx.fillRect(40, 30, 240, 120);
    const image = canvas.toDataURL('image/png').split(',')[1];
    const stream = canvas.captureStream(12);
    const recorder = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp8' });
    const chunks = [];
    const finished = new Promise(resolve => { recorder.ondataavailable = event => chunks.push(event.data); recorder.onstop = resolve; });
    recorder.start();
    for (let frame = 0; frame < 6; frame++) {
      ctx.fillStyle = frame % 2 ? '#a6be7d' : '#b6aa82'; ctx.fillRect(0, 0, 320, 180);
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    recorder.stop(); await finished; stream.getTracks().forEach(track => track.stop());
    const bytes = new Uint8Array(await new Blob(chunks).arrayBuffer());
    const video = btoa(Array.from(bytes, byte => String.fromCharCode(byte)).join(''));
    return { image, video };
  });
  fixtures = { image: Buffer.from(encoded.image, 'base64'), video: Buffer.from(encoded.video, 'base64') };
}
try {
  await mkdir('test-results', { recursive: true });
  page = await setup(); await makeFixtures();
  await page.getByRole('button', { name: '로그인', exact: true }).click();
  const account = page.getByRole('dialog', { name: '로그인 · 회원가입' });
  await account.getByLabel('이메일', { exact: true }).fill('museum@example.test');
  await account.getByLabel('비밀번호', { exact: true }).fill('museum-pass');
  await account.getByRole('button', { name: '로그인', exact: true }).last().click();
  await expect(account).toHaveCount(0); await enterRoom();
  await page.getByRole('button', { name: '작품 관리', exact: true }).click();
  const editor = page.getByRole('dialog', { name: '작품 관리', exact: true });
  await expect(editor.getByRole('navigation', { name: '전시 자리' }).getByRole('button')).toHaveCount(10);
  await editor.locator('#artwork-media-file').setInputFiles({ name: 'painting.png', mimeType: 'image/png', buffer: fixtures.image });
  await editor.getByLabel('작품 제목', { exact: true }).fill('업로드 사진');
  state.failUpload = true;
  await editor.getByRole('button', { name: '작품 교체 저장', exact: true }).click();
  await expect(editor.getByRole('alert')).toContainText(/실패|못했/);
  await expect(editor.getByLabel('작품 제목', { exact: true })).toHaveValue('업로드 사진');
  expect(await editor.locator('#artwork-media-file').evaluate(input => input.files.length)).toBe(1);
  expect(state.saves).toHaveLength(0);
  state.failUpload = false;
  await editor.getByRole('button', { name: '작품 교체 저장', exact: true }).click();
  await expect(editor.getByRole('status')).toContainText('저장했어요', { timeout: 40000 });
  const savedImage = state.artworks.find(artwork => artwork.slotId === 'left_01');
  expect(savedImage.kind).toBe('image'); expect(savedImage.storagePath).toContain(`${ownerId}/${galleryId}/`);
  expect(savedImage.originalSrc).toBe('/assets/artworks/media-placeholder.svg');
  await expect(editor.locator('.artwork-editor-preview img')).toHaveJSProperty('naturalWidth', 320);
  await editor.getByRole('button', { name: /^2번 전시 자리/ }).click();
  await editor.locator('#artwork-media-file').setInputFiles({ name: 'motion.webm', mimeType: 'video/webm', buffer: fixtures.video });
  await editor.getByLabel('작품 제목', { exact: true }).fill('업로드 영상');
  await editor.getByRole('button', { name: '작품 교체 저장', exact: true }).click();
  await expect(editor.getByRole('status')).toContainText('저장했어요', { timeout: 40000 });
  const savedVideo = state.artworks.find(artwork => artwork.slotId === 'left_02');
  expect(savedVideo.kind).toBe('video'); expect(savedVideo.previewPath).toMatch(/\/preview\.jpg$/);
  await page.screenshot({ path: 'test-results/media-editor-desktop.png' });
  await page.setViewportSize({ width: 390, height: 844 });
  await expect.poll(() => editor.evaluate(node => node.scrollWidth <= node.clientWidth + 1)).toBe(true);
  await page.screenshot({ path: 'test-results/media-editor-mobile.png' });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await editor.getByRole('button', { name: '작품 관리 닫기', exact: true }).click();
  await page.locator('.artwork-index summary').click();
  await page.getByRole('button', { name: /업로드 영상/ }).click();
  await page.getByRole('button', { name: /자세히 보기/ }).click({ timeout: 30000 });
  const detail = page.getByRole('dialog', { name: '업로드 영상', exact: true });
  await expect(detail.locator('video')).toHaveAttribute('controls', '');
  await expect(detail.locator('video')).toHaveJSProperty('autoplay', false);
  await expect(detail.locator('video')).toHaveJSProperty('paused', true);
  await detail.locator('video').evaluate(video => video.play());
  await expect(detail.locator('video')).toHaveJSProperty('paused', false);
  await detail.getByRole('button', { name: '작품 상세 닫기', exact: true }).click();
  await expect(page.locator('video')).toHaveCount(0);
  await page.getByRole('button', { name: '작품 관리', exact: true }).click();
  await editor.getByRole('button', { name: /^2번 전시 자리/ }).click();
  await editor.getByRole('button', { name: '작품 삭제', exact: true }).click();
  await editor.getByRole('button', { name: '작품 삭제 확정', exact: true }).click();
  await expect(editor.getByRole('button', { name: '2번 전시 자리 · 비어 있음', exact: true })).toBeVisible();
  expect(state.artworks).toHaveLength(9);
  expect(state.deletes).toContain(savedVideo.storagePath); expect(state.deletes).toContain(savedVideo.previewPath);
  await page.context().close();
  page = await setup(); await enterRoom();
  await expect(page.getByRole('button', { name: '작품 관리', exact: true })).toHaveCount(0);
  expect(errors).toEqual([]);
  console.log('Passed: 10 media slots, failed upload keeps draft, image/video replace + private URL resolution, mobile layout, manual video playback, deletion cleanup, visitor read-only UI.');
} catch (error) {
  if (page && !page.isClosed()) await page.screenshot({ path: 'test-results/media-failure.png' });
  throw error;
} finally { await browser.close(); }
