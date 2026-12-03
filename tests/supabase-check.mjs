import { chromium, expect } from '@playwright/test';
import { mkdir } from 'node:fs/promises';
import { ready } from './museum-helpers.mjs';
import { artworks } from '../src/data/artworks.ts';
import { defaultAppearance } from '../src/config/museum-appearance.ts';

// All Supabase traffic is intercepted: this never creates real accounts or data.
const baseURL = process.env.MUSEUM_BASE_URL || 'http://localhost:3117';
const ownerId = '11111111-1111-4111-8111-111111111111';
const galleryId = '22222222-2222-4222-8222-222222222222';
const guestId = '33333333-3333-4333-8333-333333333333';
const room = { id: galleryId, owner_id: ownerId, owner_name: '테스트 소유자', name: '테스트 전시관', floor: 1, slot: 1, number: '101', guest_policy: 'all' };
const user = anonymous => ({ id: anonymous ? guestId : ownerId, aud: 'authenticated', role: 'authenticated', email: anonymous ? '' : 'museum@example.test', is_anonymous: anonymous, app_metadata: { provider: 'email', providers: ['email'] }, user_metadata: {}, created_at: new Date().toISOString() });
function session(anonymous) {
  const payload = Buffer.from(JSON.stringify({ sub: anonymous ? guestId : ownerId, role: 'authenticated', exp: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url');
  return { access_token: `eyJhbGciOiJIUzI1NiJ9.${payload}.mock`, token_type: 'bearer', expires_in: 3600, refresh_token: 'mock-refresh', user: user(anonymous) };
}
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const errors = [];
let page;
async function setup(state) {
  const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const result = await context.newPage();
  result.on('pageerror', error => errors.push(error.message));
  await result.addInitScript(() => localStorage.setItem('gugyeongonna:isometric-guide:v1', 'true'));
  await result.route('**/*.supabase.co/**', async route => {
    const url = new URL(route.request().url());
    const body = route.request().postDataJSON() ?? {};
    let data; let status = 200;
    if (url.pathname.endsWith('/galleries')) { data = state.rooms; if (state.failDirectory) { status = 400; data = { message: 'mock schema unavailable' }; } }
    else if (url.pathname.endsWith('/gallery_contents')) data = { title: '테스트 전시', description: '함께 보는 전시', appearance: defaultAppearance, artworks };
    else if (url.pathname.endsWith('/signup')) { state.signups++; data = body.email ? { user: user(false), session: null } : session(true); }
    else if (url.pathname.endsWith('/token')) { state.logins++; data = session(false); }
    else if (url.pathname.endsWith('/user')) data = user(false);
    else if (url.pathname.endsWith('/logout')) { data = {}; }
    else if (url.pathname.endsWith('/rpc/create_gallery')) { state.rooms = [{ ...room }]; state.creates++; data = galleryId; }
    else if (url.pathname.endsWith('/rpc/enter_gallery')) {
      state.entries.push(body.p_password);
      data = state.password && body.p_password !== 'museum-pass' ? { allowed: false, reason: body.p_password ? 'incorrect_password' : 'password_required' } : { allowed: true };
    } else if (url.pathname.endsWith('/rpc/update_gallery')) { state.updates.push(body); if (body.p_name) state.rooms[0].name = body.p_name; data = null; }
    else if (url.pathname.endsWith('/rpc/set_gallery_access')) { state.access.push(body); state.rooms[0].guest_policy = body.p_policy; data = null; }
    else { throw new Error(`Unmocked Supabase request: ${url.pathname}`); }
    await route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(data) });
  });
  await result.goto(baseURL, { waitUntil: 'networkidle' });
  await ready(result);
  return result;
}
const state = () => ({ rooms: [], failDirectory: false, signups: 0, logins: 0, creates: 0, entries: [], updates: [], access: [] });
async function approachRoom() {
  await page.getByRole('button', { name: /^101관.*앞으로 이동$/ }).click();
  await page.getByRole('button', { name: '입장', exact: true }).click({ timeout: 30000 });
}
try {
  await mkdir('test-results', { recursive: true });
  const owner = state(); page = await setup(owner);
  await expect(page.getByText('아직 전시관이 없어요.', { exact: false })).toBeVisible();
  await expect(page.locator('.lobby-sign.is-vacant')).toHaveCount(3);
  await page.getByRole('button', { name: '로그인', exact: true }).click();
  let dialog = page.getByRole('dialog', { name: '로그인 · 회원가입' });
  await dialog.getByRole('button', { name: '회원가입', exact: true }).click();
  await dialog.getByLabel('이메일', { exact: true }).fill('museum@example.test');
  await dialog.getByLabel('비밀번호', { exact: true }).fill('museum-pass');
  await dialog.getByRole('button', { name: '가입하기', exact: true }).click();
  await expect(dialog.getByRole('status')).toContainText('인증 안내');
  expect(owner.signups).toBe(1);
  await expect(page.getByRole('button', { name: '내 전시관 만들기', exact: true })).toHaveCount(0);
  await dialog.getByRole('button', { name: '로그인', exact: true }).click();
  await dialog.getByLabel('비밀번호', { exact: true }).fill('museum-pass');
  await dialog.getByRole('button', { name: '로그인', exact: true }).last().click();
  await expect(dialog).toHaveCount(0);
  await page.getByRole('button', { name: '내 전시관 만들기', exact: true }).click();
  await expect(page.getByRole('button', { name: '내 전시관 층으로', exact: true })).toBeVisible();
  expect(owner.creates).toBe(1);
  await approachRoom();
  await expect(page.locator('main')).toHaveAttribute('data-gallery', galleryId);
  await ready(page);
  await expect(page.locator('.npc-name')).toHaveCount(2);
  const npc = page.locator('[data-npc="npc-1"]');
  const npcPosition = () => npc.evaluate(node => `${node.dataset.x}:${node.dataset.z}`);
  const initialNpcPosition = await npcPosition();
  await expect.poll(npcPosition, { timeout: 15000 }).not.toBe(initialNpcPosition);
  await page.getByRole('button', { name: '설정', exact: true }).click();
  await page.getByLabel('박물관 이름', { exact: true }).fill('새 전시관 이름');
  await page.getByRole('button', { name: '저장', exact: true }).click();
  await expect(page.getByRole('dialog', { name: '설정', exact: true })).toHaveCount(0);
  expect(owner.updates.at(-1).p_name).toBe('새 전시관 이름');
  expect(owner.updates.at(-1).p_appearance).toBeNull();
  await page.getByRole('button', { name: '공간 수정', exact: true }).click();
  const editor = page.getByRole('dialog', { name: '공간 수정', exact: true });
  await editor.getByRole('button', { name: '아이보리', exact: true }).click();
  await editor.getByRole('button', { name: '저장', exact: true }).click();
  await expect(editor).toHaveCount(0);
  expect(owner.updates.at(-1).p_appearance.wall).toBe('ivory');
  expect(owner.updates.at(-1).p_name).toBeNull();
  await page.getByRole('button', { name: '게스트 입장 설정', exact: true }).click();
  const access = page.getByRole('dialog', { name: '게스트 입장 설정', exact: true });
  await access.locator('input[value="password"]').check();
  await access.getByLabel('전시관 암호', { exact: true }).fill('museum-pass');
  await access.getByRole('button', { name: '입장 설정 저장', exact: true }).click();
  await expect(access).toHaveCount(0);
  expect(owner.access.at(-1)).toMatchObject({ p_gallery_id: galleryId, p_policy: 'password', p_password: 'museum-pass' });
  await page.getByRole('button', { name: '게스트 입장 설정', exact: true }).click();
  await expect(access.getByLabel('새 전시관 암호', { exact: true })).toHaveValue('');
  await access.getByRole('button', { name: '입장 설정 저장', exact: true }).click();
  await expect(access).toHaveCount(0);
  expect(owner.access.at(-1).p_password).toBeNull();
  await page.getByRole('button', { name: '계정', exact: true }).click();
  await page.getByRole('button', { name: '로그아웃', exact: true }).click();
  await expect(page.locator('main')).toHaveAttribute('data-space', 'lobby');
  await expect(page.locator('.npc-name')).toHaveCount(0);
  await expect(page.locator('main')).toHaveAttribute('data-gallery', '');
  await page.context().close();

  const guest = state(); guest.rooms = [{ ...room, guest_policy: 'password' }]; guest.password = true;
  page = await setup(guest); await approachRoom();
  dialog = page.getByRole('dialog', { name: '전시관 입장', exact: true });
  await expect(dialog).toBeVisible();
  await dialog.getByLabel('전시관 암호', { exact: true }).fill('wrong-pass');
  await dialog.getByRole('button', { name: '입장 확인', exact: true }).click();
  await expect(dialog.getByRole('alert')).toContainText('암호가 맞지');
  await dialog.getByLabel('전시관 암호', { exact: true }).fill('museum-pass');
  await dialog.getByRole('button', { name: '입장 확인', exact: true }).click();
  await expect(page.locator('main')).toHaveAttribute('data-gallery', galleryId);
  await expect(page.getByRole('button', { name: '공간 수정', exact: true })).toHaveCount(0);
  expect(guest.entries).toEqual([null, 'wrong-pass', 'museum-pass']);
  await ready(page);
  await page.getByRole('button', { name: '로그인', exact: true }).click();
  const login = page.getByRole('dialog', { name: '로그인 · 회원가입' });
  await login.getByLabel('이메일', { exact: true }).fill('museum@example.test');
  await login.getByLabel('비밀번호', { exact: true }).fill('museum-pass');
  await login.getByRole('button', { name: '로그인', exact: true }).last().click();
  await expect(page.locator('main')).toHaveAttribute('data-space', 'lobby');
  await expect(page.locator('main')).toHaveAttribute('data-gallery', '');
  await page.context().close();

  const unavailable = state(); unavailable.failDirectory = true;
  page = await setup(unavailable);
  await expect(page.getByText('전시관 목록에 연결하지 못했어요.', { exact: false })).toBeVisible();
  await expect(page.locator('.lobby-sign.is-vacant')).toHaveCount(3);
  unavailable.failDirectory = false;
  await page.getByRole('button', { name: '다시 불러오기', exact: true }).click();
  await expect(page.getByText('아직 전시관이 없어요.', { exact: false })).toBeVisible();
  expect(errors).toEqual([]);
  console.log('Passed: mocked signup confirmation, login, gallery creation, owner rename/appearance/access saves, preserved password, auth-to-lobby resets, guest password denial/entry, empty/error cloud states without demo fallback.');
} catch (error) {
  if (page && !page.isClosed()) await page.screenshot({ path: 'test-results/supabase-failure.png' });
  throw error;
} finally { await browser.close(); }
