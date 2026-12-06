import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { mockApi, login, image } from './mockApi.js';

test.use({ reducedMotion: 'reduce' });

// 토큰이 메모리에만 있어 page.goto 대신 앱 안에서 주소를 바꾼다.
const go = (page, path) => page.evaluate(p => { history.pushState(null, '', p); dispatchEvent(new PopStateEvent('popstate')); }, path);
const expectNoViolations = async (page) => {
  await page.mouse.move(0, 0); // hover 색이 아닌 기본 상태로 검사
  const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();
  expect(violations.map(v => `${v.id}: ${v.nodes.map(n => n.target.join(' ')).join(' | ')}`)).toEqual([]);
};
const png = (name) => ({ name, mimeType: 'image/png', buffer: Buffer.from('89504e470d0a1a0a', 'hex') });

test('1:1 문의: 카테고리·이미지를 multipart 로 보내고 목록에서 펼쳐 본다', async ({ page }) => {
  const { calls } = await mockApi(page);
  await page.goto('/login');
  await login(page);
  await expect(page.getByRole('row', { name: '삼성전자 상세 보기' })).toBeVisible();
  await go(page, '/profile?section=inquiry');

  await page.getByLabel('문의 종류').selectOption('BUG');
  await page.getByLabel('제목').fill('차트가 안 보여요');
  await page.getByLabel('내용').fill('종목 창 차트가 비어 있어요.');
  await page.getByLabel(/이미지 첨부/).setInputFiles([png('a.png'), png('b.png')]);
  await expect(page.getByRole('img', { name: /새 이미지 2/ })).toBeVisible();
  await page.getByRole('button', { name: '새 이미지 1 빼기' }).click();
  await expect(page.getByLabel(/이미지 첨부/)).toBeEnabled();
  await page.getByRole('button', { name: '문의 보내기' }).click();

  const isSent = c => c.method === 'POST' && c.path === '/inquiries';
  await expect.poll(() => calls.some(isSent)).toBe(true);
  const sent = calls.find(isSent);
  expect(sent.contentType).toMatch(/^multipart\/form-data; boundary=/); // 브라우저가 boundary 를 넣었다
  expect(sent.body).toContain('name="category"\r\n\r\nBUG');
  expect(sent.body).toContain('filename="b.png"');
  expect(sent.body).not.toContain('filename="a.png"');

  const head = page.getByRole('button', { name: /새로 보낸 문의/ });
  await expect(head).toContainText('오류 신고');
  await head.click();
  await expect(head).toHaveAttribute('aria-expanded', 'true');
  await expect(page.getByRole('region', { name: '새로 보낸 문의 문의 상세' }).getByRole('img', { name: '문의 이미지 1' })).toBeVisible();
  await expectNoViolations(page);
});

test('관리자 1:1 문의: 행을 누르면 상세, 답변 수정에서 뺀 이미지는 keepImageIds 에서 빠진다', async ({ page }) => {
  const { calls } = await mockApi(page, {
    role: 'ADMIN',
    inquiries: [{
      inquiryId: 5, category: 'AI', title: '분석 결과 문의', content: 'AI 답이 이상해요', status: 'ANSWERED', userEmail: 'user@test.com',
      answer: '확인했습니다', answeredAt: '2026-12-05T09:00:00', createdAt: '2026-12-04T09:00:00',
      images: [image(1)], answerImages: [image(11), image(12)],
    }],
  });
  await page.goto('/login');
  await login(page);
  await expect(page).toHaveURL(/\/admin/);
  await go(page, '/admin?tab=inquiries');
  await page.getByRole('button', { name: '전체', exact: true }).click();

  await page.getByRole('row', { name: /분석 결과 문의/ }).getByRole('cell', { name: 'AI 분석' }).click();
  const panel = page.getByRole('region', { name: '문의 상세: 분석 결과 문의' });
  await expect(panel).toContainText('AI 답이 이상해요');
  await expect(panel).toContainText('확인했습니다');
  await expect(panel.getByRole('img', { name: '답변 이미지 2' })).toBeVisible();
  await expect(page.getByRole('button', { name: '분석 결과 문의' })).toHaveAttribute('aria-expanded', 'true');

  await expectNoViolations(page);

  await panel.getByRole('button', { name: '답변 수정' }).click();
  await expectNoViolations(page);
  await panel.getByRole('button', { name: '기존 이미지 1 빼기' }).click();
  await panel.getByRole('button', { name: '답변 저장' }).click();

  await expect.poll(() => calls.some(c => c.path === '/admin/inquiries/5/answer')).toBe(true);
  const body = calls.find(c => c.path === '/admin/inquiries/5/answer').body;
  expect(body).toContain('name="keepImageIds"\r\n\r\n12');
  expect(body).not.toContain('name="keepImageIds"\r\n\r\n11');
  expect(body).toContain('name="answer"\r\n\r\n확인했습니다');
});
