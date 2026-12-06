import { test, expect, devices } from '@playwright/test';
import { mockApi, login } from './mockApi.js';

test('웹앱 매니페스트: 설치 조건을 채우고 아이콘이 모두 있다', async ({ page, request }) => {
  await page.goto('/login');
  const manifest = await (await request.get('/manifest.webmanifest')).json();
  expect(manifest).toMatchObject({ display: 'standalone', start_url: '/', short_name: '개미레이더' });
  for (const href of [...manifest.icons.map(i => i.src), '/icons/apple-touch-icon.png']) {
    expect((await request.get(href)).status(), href).toBe(200);
  }
  const cdp = await page.context().newCDPSession(page);
  const { installabilityErrors } = await cdp.send('Page.getInstallabilityErrors');
  expect(installabilityErrors).toEqual([]);
});

// 화면마다 입력칸 크기가 달라 14px 짜리 입력칸을 직접 넣어 전역 규칙만 본다.
const smallInputSize = (page) => page.evaluate(() => {
  const input = document.createElement('input');
  input.style.fontSize = '14px';
  document.body.append(input);
  return getComputedStyle(input).fontSize;
});

test('PC 에서는 입력칸 글자 크기를 바꾸지 않는다', async ({ page }) => {
  await page.goto('/login');
  expect(await smallInputSize(page)).toBe('14px');
});

test.describe('터치 휴대폰', () => {
  const { defaultBrowserType: _ignored, ...pixel } = devices['Pixel 7'];
  test.use(pixel);

  test('입력칸을 16px 로 올려 아이폰이 눌렀을 때 화면을 확대하지 않는다', async ({ page }) => {
    await page.goto('/login');
    expect(await smallInputSize(page)).toBe('16px');
  });
});

test.describe('360px 휴대폰', () => {
  test.use({ viewport: { width: 360, height: 740 } });

  test('알림 창이 화면 왼쪽 밖으로 나가지 않는다', async ({ page }) => {
    await mockApi(page);
    await page.goto('/login');
    await login(page);
    await page.getByRole('button', { name: /알림/ }).first().click();
    const list = page.getByRole('region', { name: '수신 알림' });
    await expect(list).toBeVisible();
    const box = await list.boundingBox();
    expect(box.x).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width).toBeLessThanOrEqual(360);
  });
});

test.describe("OS '애니메이션 줄이기'", () => {
  test.use({ reducedMotion: 'reduce' });

  test('시세 띠는 그래도 왼쪽으로 흐르고 스크롤바가 생기지 않는다', async ({ page }) => {
    await mockApi(page);
    await page.goto('/login');
    await login(page);
    const track = page.locator('.ticker-track');
    await expect(track).toHaveCSS('animation-name', 'ticker-scroll');
    await expect(track).toHaveCSS('animation-iteration-count', 'infinite');
    await expect(page.locator('.ticker-track-wrap')).toHaveCSS('overflow-x', 'hidden');
  });
});
