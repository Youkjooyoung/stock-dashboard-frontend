import { test, expect } from '@playwright/test';
import { mockApi, login } from './mockApi.js';

test('로그인 실패면 서버가 보낸 이유를 보여 준다', async ({ page }) => {
  await mockApi(page);
  await page.goto('/login');
  await login(page, 'e2e@test.com', 'wrong');
  await expect(page.getByRole('alert')).toHaveText('이메일 또는 비밀번호가 틀렸습니다.');
});

test('로그인 전에 열려던 화면으로 로그인 후 돌아간다', async ({ page }) => {
  await mockApi(page, { watchlist: [1] });
  await page.goto('/watchlist');
  await expect(page).toHaveURL(/\/login$/);

  await login(page);
  await expect(page).toHaveURL(/\/watchlist$/);
  await expect(page).toHaveTitle('관심종목 · 개미레이더');
  await expect(page.getByRole('main').getByRole('button', { name: /삼성전자/ })).toBeVisible();
});

test('대시보드: 종목 상세 창은 키보드로 열고 Esc 로 닫으면 포커스가 돌아온다', async ({ page }) => {
  await mockApi(page);
  await page.goto('/login');
  await login(page);
  await expect(page.getByRole('heading', { name: '주식 시장 한눈에 보기' })).toBeVisible();
  await expect(page.getByRole('main').getByText('12/4 종가 기준').first()).toBeVisible();

  const row = page.getByRole('row', { name: '삼성전자 상세 보기' });
  await row.focus();
  await page.keyboard.press('Enter');

  const dialog = page.getByRole('dialog', { name: '삼성전자' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('button', { name: '닫기' })).toBeFocused();
  await expect(dialog.getByText('등락률(시가 대비)')).toBeVisible();

  await page.keyboard.press('Escape');
  await expect(dialog).toBeHidden();
  await expect(row).toBeFocused();
});

test('대시보드: 관심종목 별은 누르는 즉시 켜지고 서버에 저장된다', async ({ page }) => {
  const { calls } = await mockApi(page);
  await page.goto('/login');
  await login(page);

  const star = page.getByRole('button', { name: 'SK하이닉스 관심종목 추가' });
  await star.click();
  await expect(page.getByRole('button', { name: 'SK하이닉스 관심종목 해제' })).toHaveAttribute('aria-pressed', 'true');
  expect(calls.some(c => c.method === 'POST' && c.path === '/user/watchlist/2')).toBe(true);
});

test('헤더: 알림 목록과 계정 메뉴는 Esc·바깥 클릭으로 닫힌다', async ({ page }) => {
  await mockApi(page);
  await page.goto('/login');
  await login(page);
  const bell = page.getByRole('button', { name: '알림', exact: true });
  const list = page.getByRole('region', { name: '수신 알림' });
  const account = page.getByRole('button', { name: /e2e@test\.com/ });
  const menu = page.getByRole('button', { name: '로그아웃' }).first();

  await bell.click();
  await expect(list).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(list).toBeHidden();

  await account.click();
  await expect(menu).toBeVisible();
  await bell.click(); // 종을 누르면 계정 메뉴는 바깥 클릭이라 닫히고 알림 목록이 열린다
  await expect(list).toBeVisible();
  await expect(page.locator('#header-account-menu')).toBeHidden();
  await page.getByRole('main').click({ position: { x: 5, y: 5 } });
  await expect(list).toBeHidden();
});
