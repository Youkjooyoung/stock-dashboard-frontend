import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mockApi, login, image } from './mockApi.js';

test.use({ reducedMotion: 'reduce' });

// 토큰이 메모리에만 있어 page.goto 대신 앱 안에서 주소를 바꾼다.
const go = (page, path) => page.evaluate(p => { history.pushState(null, '', p); dispatchEvent(new PopStateEvent('popstate')); }, path);
const expectNoViolations = async (page) => {
  await page.mouse.move(0, 0);
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(violations.map(v => `${v.id}: ${v.nodes.map(n => n.target.join(' ')).join(' | ')}`)).toEqual([]);
};

const NOTICES = [
  { noticeId: 1, title: '서비스 점검 안내', content: '점검 시간입니다.[이미지1]감사합니다.', pinned: 'Y', source: 'ADMIN', createdAt: '2026-12-04T22:31:00', images: [image(11)] },
  { noticeId: 2, title: '시세 갱신 완료', content: '오늘 시세를 갱신했습니다.', pinned: 'N', source: 'SYSTEM', createdAt: '2026-12-05T18:00:00', images: [] },
];

for (const theme of ['light', 'dark']) test(`공지(${theme}): 목록에서 상세로 가서 제목·본문이 나뉘어 보이고, 공유하면 주소가 복사된다`, async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.addInitScript(t => { localStorage.setItem('theme', t); delete navigator.share; }, theme); // 데스크톱처럼 복사로
  await mockApi(page, { notices: NOTICES });
  await page.goto('/login');
  await login(page);
  await expect(page.getByRole('row', { name: '삼성전자 상세 보기' })).toBeVisible();

  // 바닥글은 로그인 후 모든 화면에 있다
  const footer = page.getByRole('navigation', { name: '바닥글 메뉴' });
  await expect(footer.getByRole('link', { name: '개인정보처리방침' })).toHaveAttribute('href', '/privacy');
  await expect(footer.getByRole('link', { name: '1:1 문의' })).toHaveAttribute('href', '/profile?section=inquiry');
  await expect(page.getByRole('button', { name: '새 알림 2' })).toBeVisible(); // 안 읽은 공지 2건: 보이는 숫자가 버튼 이름에 들어간다
  await expectNoViolations(page);

  await go(page, '/notices');
  const rows = page.getByRole('link', { name: /서비스 점검 안내|시세 갱신 완료/ });
  await expect(rows).toHaveCount(2);
  await expect(rows.first()).toContainText('고정');
  await expectNoViolations(page);

  await rows.first().click();
  await expect(page).toHaveURL(/\/notices\/1$/);
  await expect(page.getByRole('heading', { level: 2, name: '서비스 점검 안내' })).toBeVisible();
  await expect(page.getByText(/^등록 /)).toBeVisible();
  await expect(page.getByRole('link', { name: '공지사항', exact: true }).first()).toHaveAttribute('aria-current', 'page'); // 상세에서도 메뉴 선택
  await expect(page.getByRole('img', { name: '첨부 이미지 1' })).toBeVisible();
  const share = page.getByRole('button', { name: '공유' });
  await expect(share).toHaveCount(1); // 제목 옆 하나만
  await expectNoViolations(page);

  await share.click();
  await expect(page.getByText('링크를 복사했습니다.')).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toMatch(/\/notices\/1$/);

  await page.getByRole('link', { name: '목록으로' }).click();
  await expect(page).toHaveURL(/\/notices$/);

  await go(page, '/notices/999');
  await expect(page.getByText('공지를 찾을 수 없습니다. 삭제됐거나 주소가 바뀌었을 수 있습니다.')).toBeVisible();
  await expect(page.getByRole('link', { name: '목록으로' })).toBeVisible();
});

test('로그인하지 않아도 공유받은 공지를 볼 수 있고, 로그인 버튼은 그 공지로 돌아온다', async ({ page }) => {
  await mockApi(page, { notices: NOTICES });
  await page.goto('/notices/1');
  await expect(page.getByRole('heading', { level: 2, name: '서비스 점검 안내' })).toBeVisible();
  await expect(page.getByRole('button', { name: /알림/ })).toHaveCount(0); // 로그인이 필요한 헤더·알림은 없다
  await expect(page.getByRole('navigation', { name: '바닥글 메뉴' })).toBeVisible();
  await expectNoViolations(page);

  await page.getByRole('link', { name: '목록으로' }).click();
  await expect(page.getByRole('link', { name: /시세 갱신 완료/ })).toBeVisible();
  await page.getByRole('link', { name: '로그인', exact: true }).click();
  await expect(page).toHaveURL(/\/login$/);
  await login(page);
  await expect(page).toHaveURL(/\/notices$/); // 보던 화면으로 돌아온다
});

test('공지 말고 다른 화면은 로그인하지 않으면 로그인으로 보낸다', async ({ page }) => {
  await mockApi(page);
  await page.goto('/watchlist');
  await expect(page).toHaveURL(/\/login$/);
});

test('내용이 짧은 화면에서도 푸터는 화면 맨 아래에 붙는다', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 1100 }); // 공지 0건 + 푸터가 화면보다 짧은 높이
  await mockApi(page);
  await page.goto('/notices');
  await expect(page.getByText('등록된 공지사항이 없습니다.')).toBeVisible();
  const box = await page.getByRole('contentinfo').boundingBox();
  const { height } = page.viewportSize();
  expect(Math.abs(box.y + box.height - height)).toBeLessThanOrEqual(1);
});

test('넓은 화면에서 푸터는 대시보드 본문과 시작선·폭이 같다', async ({ page }) => {
  await page.setViewportSize({ width: 1920, height: 1000 });
  await mockApi(page);
  await page.goto('/login');
  await login(page);
  const main = await page.locator('[class*="dashboard-main"]').boundingBox();
  const inner = await page.getByRole('contentinfo').locator('> div').first().boundingBox();
  expect(inner.x).toBe(main.x);
  expect(inner.width).toBe(main.width);
});
