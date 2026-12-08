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
// 1x1 PNG. 깨진 이미지는 브라우저가 끌기를 시작하지 않는다.
const png = (name) => ({ name, mimeType: 'image/png', buffer: Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=', 'base64') });

for (const theme of ['light', 'dark']) test(`1:1 문의(${theme}): 본문 중간에 이미지를 넣어 multipart 로 보내고, 펼치면 그 자리에 보인다`, async ({ page }) => {
  await page.addInitScript(t => localStorage.setItem('theme', t), theme);
  const { calls } = await mockApi(page);
  await page.goto('/login');
  await login(page);
  await expect(page.getByRole('row', { name: '삼성전자 상세 보기' })).toBeVisible();
  await go(page, '/profile?section=inquiry');
  await expect(page.getByRole('tab', { name: '문의하기' })).toHaveAttribute('aria-selected', 'true'); // 문의가 없으면 작성부터

  await page.getByLabel('문의 종류').selectOption('BUG');
  await page.getByLabel('제목').fill('차트가 안 보입니다');
  const content = page.getByLabel('내용');
  await content.fill('앞 문장');
  await page.getByLabel(/이미지 첨부/).setInputFiles([png('a.png'), png('b.png')]);
  await expect(content).toHaveValue('앞 문장[이미지1][이미지2]'); // 커서 자리에 표시가 들어간다
  await expect(page.getByRole('button', { name: '이미지 2 본문에 넣기' })).toBeVisible();
  await expectNoViolations(page);
  await page.getByRole('button', { name: '첨부 이미지 1 빼기' }).click();
  await expect(content).toHaveValue('앞 문장[이미지1]'); // 뺀 표시는 지우고 번호를 당긴다
  await content.press('End');
  await content.pressSequentially(' 뒤 문장');
  await page.getByRole('button', { name: '문의 보내기' }).click();

  const isSent = c => c.method === 'POST' && c.path === '/inquiries';
  await expect.poll(() => calls.some(isSent)).toBe(true);
  const sent = calls.find(isSent);
  expect(sent.contentType).toMatch(/^multipart\/form-data; boundary=/); // 브라우저가 boundary 를 넣었다
  expect(sent.body).toContain('name="category"\r\n\r\nBUG');
  expect(sent.body).toContain('name="content"\r\n\r\n앞 문장[이미지1] 뒤 문장');
  expect(sent.body).toContain('filename="b.png"');
  expect(sent.body).not.toContain('filename="a.png"');

  // 보내면 내 문의 탭으로 돌아가 방금 보낸 문의를 펼쳐 둔다
  await expect(page.getByRole('tab', { name: '내 문의 (1)' })).toHaveAttribute('aria-selected', 'true');
  const head = page.getByRole('button', { name: /새로 보낸 문의/ });
  await expect(head).toContainText('오류 신고');
  await expect(head).toHaveAttribute('aria-expanded', 'true');
  const detail = page.getByRole('region', { name: '새로 보낸 문의 문의 상세' });
  await expect(detail.getByRole('img', { name: '첨부 이미지 1' })).toBeVisible();
  // 글 → 이미지 → 글 순서로 그려진다
  const order = await detail.locator('img').evaluate(img => [...img.closest('button').parentElement.childNodes].map(n => (n.tagName === 'BUTTON' ? 'IMG' : n.textContent)));
  expect(order).toEqual(['앞 문장', 'IMG', ' 뒤 문장']);
  // 누르면 새 탭이 아니라 같은 화면에서 크게 본다
  await detail.getByRole('button', { name: '첨부 이미지 1 크게 보기' }).click();
  await expect(page.getByRole('dialog', { name: '첨부 이미지 1' })).toBeVisible();
  await expectNoViolations(page);
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expectNoViolations(page);
});

test('문의가 있으면 내 문의 탭부터 열고, 썸네일을 내용 칸으로 끌면 주소 대신 [이미지N] 이 들어간다', async ({ page }) => {
  await mockApi(page, { inquiries: [{ inquiryId: 7, category: 'ETC', title: '예전 문의', content: '내용', status: 'ANSWERED', answer: '답', answeredAt: '2026-12-05T09:00:00', createdAt: '2026-12-04T09:00:00', images: [], answerImages: [] }] });
  await page.goto('/login');
  await login(page);
  await expect(page.getByRole('row', { name: '삼성전자 상세 보기' })).toBeVisible();
  await go(page, '/profile?section=inquiry');
  await expect(page.getByRole('tab', { name: '내 문의 (1)' })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('button', { name: /예전 문의/ })).toBeVisible();
  await expectNoViolations(page);

  await page.getByRole('tab', { name: '문의하기' }).click();
  const content = page.getByLabel('내용');
  await page.getByLabel(/이미지 첨부/).setInputFiles([png('a.png'), png('b.png')]);
  await content.fill('설명 ');
  // 브라우저 기본 끌어 놓기를 그대로 쓴다(마우스로 직접 끈다)
  const thumb = page.getByRole('button', { name: '이미지 2 본문에 넣기' });
  await thumb.scrollIntoViewIfNeeded();
  const from = await thumb.boundingBox(), to = await content.boundingBox();
  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(to.x + 60, to.y + 20, { steps: 10 });
  await page.mouse.up();
  await expect(content).toHaveValue(/\[이미지2\]/);
  expect(await content.inputValue()).not.toContain('blob:');
});

test('관리자 1:1 문의: 행을 누르면 상세, 답변 수정에서 뺀 이미지는 keepImageIds 에서 빠진다', async ({ page }) => {
  const { calls } = await mockApi(page, {
    role: 'ADMIN',
    inquiries: [{
      inquiryId: 5, category: 'AI', title: '분석 결과 문의', content: 'AI 답이 이상합니다', status: 'ANSWERED', userEmail: 'user@test.com',
      answer: '확인했습니다', answeredAt: '2026-12-05T09:00:00', createdAt: '2026-12-04T09:00:00',
      images: [image(1)], answerImages: [image(11), image(12)],
    }],
  });
  await page.goto('/login');
  await login(page);
  await expect(page).toHaveURL(/\/admin/);
  await go(page, '/admin?tab=inquiries');
  await page.getByRole('button', { name: '전체', exact: true }).click();
  // 종류는 드롭다운으로 거른다
  await page.getByLabel('문의 종류').selectOption('BUG');
  await expect(page.getByText('해당하는 문의가 없습니다.')).toBeVisible();
  await page.getByLabel('문의 종류').selectOption('AI');

  await page.getByRole('row', { name: /분석 결과 문의/ }).getByRole('cell', { name: 'AI 분석' }).click();
  const panel = page.getByRole('region', { name: '문의 상세: 분석 결과 문의' });
  await expect(panel).toContainText('AI 답이 이상합니다');
  await expect(panel).toContainText('확인했습니다');
  await expect(panel.getByRole('img', { name: '첨부 이미지 2' })).toBeVisible();
  await expect(page.getByRole('button', { name: '분석 결과 문의' })).toHaveAttribute('aria-expanded', 'true');

  await expectNoViolations(page);

  await panel.getByRole('button', { name: '답변 수정' }).click();
  await expectNoViolations(page);
  await panel.getByRole('button', { name: '첨부 이미지 1 빼기' }).click();
  await panel.getByRole('button', { name: '답변 저장' }).scrollIntoViewIfNeeded();
  await expect(page.getByRole('button', { name: '로그아웃' })).toBeInViewport(); // 긴 화면 아래에서도 메뉴의 로그아웃이 보인다
  await panel.getByRole('button', { name: '답변 저장' }).click();

  await expect.poll(() => calls.some(c => c.path === '/admin/inquiries/5/answer')).toBe(true);
  const body = calls.find(c => c.path === '/admin/inquiries/5/answer').body;
  expect(body).toContain('name="keepImageIds"\r\n\r\n12');
  expect(body).not.toContain('name="keepImageIds"\r\n\r\n11');
  expect(body).toContain('name="answer"\r\n\r\n확인했습니다');
});

for (const theme of ['light', 'dark']) test(`관리자 공지(${theme}): 목록 탭이 기본, 새 공지에서 썸네일을 누르면 편집기 커서 자리에 들어가고, 저장하면 목록으로 돌아온다`, async ({ page }) => {
  await page.addInitScript(t => localStorage.setItem('theme', t), theme);
  const { calls } = await mockApi(page, {
    role: 'ADMIN',
    notices: [{ noticeId: 1, title: '기존 공지', content: '안내 [이미지1]', pinned: 'N', source: 'ADMIN', createdAt: '2026-12-05T10:00:00', images: [image(11)] }],
  });
  await page.goto('/login');
  await login(page);
  await expect(page).toHaveURL(/\/admin/);
  await go(page, '/admin?tab=notices');
  await expect(page.getByRole('tab', { name: '공지 목록 (1)' })).toHaveAttribute('aria-selected', 'true');

  await page.getByRole('tab', { name: '새 공지' }).click();
  await page.getByLabel('제목', { exact: true }).fill('점검 안내');
  const content = page.getByRole('textbox', { name: '내용' });
  await content.fill('오늘 점검합니다.');
  await page.getByLabel(/이미지 첨부/).setInputFiles([png('a.png')]);
  await expect(content).toHaveText('오늘 점검합니다.[이미지1]'); // 커서(끝) 자리
  await page.getByRole('button', { name: '이미지 1 본문에 넣기' }).click(); // 한 번 더
  await expect(content).toHaveText('오늘 점검합니다.[이미지1][이미지1]');
  await expect(page.getByRole('group', { name: '본문 미리보기' })).toHaveCount(0); // 공지는 편집기에서 보여 미리보기가 없다
  await expectNoViolations(page);

  await page.getByRole('button', { name: '공지 올리기' }).click();
  const isSent = c => c.method === 'POST' && c.path === '/admin/notices';
  await expect.poll(() => calls.some(isSent)).toBe(true);
  expect(calls.find(isSent).body).toContain('name="content"\r\n\r\n<p>오늘 점검합니다.[이미지1][이미지1]</p>');
  await expect(page.getByRole('tab', { name: '공지 목록 (2)' })).toHaveAttribute('aria-selected', 'true');

  // 수정은 작성 탭에서 기존 이미지와 함께 연다
  await page.getByRole('row', { name: /기존 공지/ }).getByRole('button', { name: '수정' }).click();
  await expect(page.getByRole('tab', { name: '공지 수정' })).toHaveAttribute('aria-selected', 'true');
  await expect(content).toHaveText('안내 [이미지1]'); // 일반 텍스트 공지도 편집기에 문단으로 열린다
  await expect(page.getByRole('button', { name: '이미지 1 본문에 넣기' })).toBeVisible();
  await expectNoViolations(page);
});

test('계정 설정에서 탭을 바꿔도 푸터는 같은 자리에 있다', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 1000 });
  await mockApi(page);
  await page.goto('/login');
  await login(page);
  await expect(page.getByRole('row', { name: '삼성전자 상세 보기' })).toBeVisible();
  await go(page, '/profile');
  // 기본 정보 탭에 로그인·보안(비밀번호 변경)과 회원 탈퇴가 함께 있다
  await expect(page.getByRole('button', { name: '비밀번호 변경' })).toBeVisible();
  await expect(page.getByRole('button', { name: '회원 탈퇴', exact: true })).toBeVisible();
  const tops = [];
  for (const name of ['기본 정보', '소셜 계정 연동', 'AI 사용', '1:1 문의']) {
    await page.getByRole('navigation', { name: '설정 항목' }).getByRole('button', { name, exact: true }).click();
    tops.push(Math.round((await page.getByRole('contentinfo').boundingBox()).y));
  }
  expect(new Set(tops).size).toBe(1);
});
