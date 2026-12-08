import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mockApi, login } from './mockApi.js';

// WCAG 2.1 A·AA 자동 검사. 실패하면 규칙 id 와 대상 요소를 보여 준다.
async function expectNoViolations(page) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  // 네이버 로그인 버튼·배지는 브랜드 가이드(초록 바탕 흰 글자, 대비 약 2.2:1)를 따른다(사용자 결정, 2026-12-08). 색 대비만 뺀다.
  for (const v of violations) if (v.id === 'color-contrast') v.nodes = v.nodes.filter(n => !n.target.join(' ').includes('naver'));
  const summary = violations.filter(v => v.nodes.length).map(v => `${v.id} (${v.impact}): ${v.nodes.map(n => n.target.join(' ')).slice(0, 5).join(' | ')}`);
  expect(summary).toEqual([]);
}

test.use({ reducedMotion: 'reduce' });

for (const theme of ['light', 'dark']) {
  test.describe(`${theme} 테마`, () => {
    test.beforeEach(async ({ page }) => {
      await page.addInitScript(t => localStorage.setItem('theme', t), theme);
      await mockApi(page, { watchlist: [1, 2, 3] });
    });

    test('로그인', async ({ page }) => {
      await page.goto('/login');
      await expect(page.getByRole('button', { name: '로그인', exact: true })).toBeVisible();
      await expectNoViolations(page);
    });

    test('회원가입', async ({ page }) => {
      await page.goto('/signup');
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      await expectNoViolations(page);
    });

    test('대시보드와 종목 상세 창', async ({ page }) => {
      await page.goto('/login');
      await login(page);
      const row = page.getByRole('row', { name: '삼성전자 상세 보기' });
      await expect(row).toBeVisible();
      await expectNoViolations(page);

      await row.click();
      const dialog = page.getByRole('dialog', { name: '삼성전자' });
      await expect(dialog).toHaveCSS('opacity', '1'); // 나타나는 중이면 색이 흐리게 잡힌다
      await expectNoViolations(page);
    });

    // 로그인 뒤 화면들. 토큰이 메모리에만 있어 page.goto 대신 앱 안에서 주소를 바꾼다.
    // 차트는 캔버스가 그려진 뒤(aria-label 이 붙은 뒤) 검사한다.
    const go = (page, path) => page.evaluate(p => { history.pushState(null, '', p); dispatchEvent(new PopStateEvent('popstate')); }, path);
    for (const [path, ready] of [
      ['/watchlist', page => page.locator('canvas[aria-label^="관심종목 등락률"]')],
      ['/portfolio', page => page.locator('canvas[aria-label^="포트폴리오 구성"]')],
      ['/profile', page => page.getByRole('button', { name: '닉네임 변경' })],
    ]) {
      test(`${path}`, async ({ page }) => {
        await page.goto('/login');
        await login(page);
        await expect(page.getByRole('row', { name: '삼성전자 상세 보기' })).toBeVisible();
        await go(page, path);
        await expect(ready(page)).toBeVisible();
        await expectNoViolations(page);
      });
    }

    test('/compare 결과 차트', async ({ page }) => {
      await page.goto('/login');
      await login(page);
      await expect(page.getByRole('row', { name: '삼성전자 상세 보기' })).toBeVisible();
      await go(page, '/compare');
      for (const name of ['삼성전자', '카카오']) {
        await page.getByLabel('종목 (최대 5개)').fill(name);
        await page.getByRole('button', { name: '추가' }).click();
      }
      await page.getByRole('button', { name: /조회/ }).click();
      await expect(page.locator('canvas[aria-label^="종가 추이 비교"]')).toBeVisible();
      await expectNoViolations(page);
    });
  });
}
