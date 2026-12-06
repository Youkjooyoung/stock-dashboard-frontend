import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mockApi, login } from './mockApi.js';

// WCAG 2.1 A·AA 자동 검사. 실패하면 규칙 id 와 대상 요소를 보여 준다.
async function expectNoViolations(page) {
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  const summary = violations.map(v => `${v.id} (${v.impact}): ${v.nodes.map(n => n.target.join(' ')).slice(0, 5).join(' | ')}`);
  expect(summary).toEqual([]);
}

test.use({ reducedMotion: 'reduce' });

for (const theme of ['light', 'dark']) {
  test.describe(`${theme} 테마`, () => {
    test.beforeEach(async ({ page }) => {
      await page.addInitScript(t => localStorage.setItem('theme', t), theme);
      await mockApi(page);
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
  });
}
