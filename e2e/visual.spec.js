import { test, expect } from '@playwright/test';
import { mockApi, login } from './mockApi.js';

// 글꼴 렌더링이 OS마다 달라 기준 이미지는 리눅스(CI·Playwright Docker 이미지)에서만 만들고 비교한다.
test.skip(process.platform !== 'linux', '화면 비교는 리눅스에서만 (AGENTS.md 참고)');
test.use({ reducedMotion: 'reduce' }); // 숫자 카운트·모달 애니메이션 없이 최종 화면만

async function openDashboard(page, { theme = 'light', up = 'red' } = {}) {
  await page.addInitScript(([t, u]) => {
    localStorage.setItem('theme', t);
    localStorage.setItem('tweaks.up', u);
  }, [theme, up]);
  // 헤더의 '장 운영 중/장 마감'이 실행 시각을 따라 바뀌지 않게 장 마감 시각(일요일)으로 고정한다
  // setFixedTime 은 시간을 멈춰 Chart.js 애니메이션(Date.now 기준)이 끝나지 않는다. install 은 이 시각부터 흐른다.
  await page.clock.install({ time: new Date('2026-12-06T12:00:00+09:00') });
  await mockApi(page);
  await page.goto('/login');
  await login(page);
  await expect(page.getByRole('main').getByText('삼성전자').first()).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
}

test('대시보드 · 라이트', async ({ page }) => {
  await openDashboard(page);
  await expect(page).toHaveScreenshot('dashboard-light.png', { fullPage: true });
});

test('대시보드 · 다크 + 상승 녹색', async ({ page }) => {
  await openDashboard(page, { theme: 'dark', up: 'green' });
  await expect(page).toHaveScreenshot('dashboard-dark-green.png', { fullPage: true });
});

test.describe('360px 휴대폰', () => {
  test.use({ viewport: { width: 360, height: 740 } });

  test('대시보드', async ({ page }) => {
    await openDashboard(page);
    await expect(page).toHaveScreenshot('dashboard-360.png', { fullPage: true });
  });

  test('로그인', async ({ page }) => {
    await mockApi(page);
    await page.goto('/login');
    // 글꼴은 쓰인 글자 조각만 받으므로 화면이 그려진 뒤에 로딩 완료를 기다린다
    await expect(page.getByRole('button', { name: '로그인', exact: true })).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    await expect(page).toHaveScreenshot('login-360.png');
  });
});
