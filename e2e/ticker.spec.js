import { test, expect } from '@playwright/test';
import { mockApi, login } from './mockApi.js';

// 종목 창을 마우스로 닫으면 포커스가 띠의 종목 버튼으로 돌아온다. 그래도 띠는 다시 흘러야 한다.
test('시세 띠에서 연 종목 창을 닫으면 띠가 다시 흐른다', async ({ page }) => {
  await mockApi(page);
  await page.goto('/login');
  await login(page);
  const track = page.locator('.ticker-track');

  await page.locator('.ticker-item').first().click({ force: true }); // 흐르는 중이라 위치 안정 대기를 건너뛴다
  const dialog = page.getByRole('dialog');
  await dialog.getByRole('button', { name: '닫기' }).click();
  await expect(dialog).toBeHidden();
  await page.mouse.move(5, 600); // 마우스는 띠 밖

  await expect(page.locator('.ticker-item').first()).toBeFocused(); // 포커스 복귀는 그대로
  await expect(track).toHaveCSS('animation-play-state', 'running');
});

test('키보드로 띠의 종목에 들어가면 띠가 멈춘다', async ({ page }) => {
  await mockApi(page);
  await page.goto('/login');
  await login(page);
  await page.locator('.ticker-item').first().focus();
  await page.keyboard.press('Tab'); // 키보드 이동이라 :focus-visible
  await expect(page.locator('.ticker-track')).toHaveCSS('animation-play-state', 'paused');
});
