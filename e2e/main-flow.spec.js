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

test('비회원: 대시보드·종목 차트는 열리고, 회원 기능은 안내 후 로그인 화면으로 보낸다', async ({ page }) => {
  const { calls } = await mockApi(page);
  const alerts = [];
  page.on('dialog', d => { alerts.push(d.message()); d.accept(); });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: '주식 시장 한눈에 보기' })).toBeVisible();

  await page.getByRole('row', { name: '삼성전자 상세 보기' }).click();
  const dialog = page.getByRole('dialog', { name: '삼성전자' });
  await dialog.getByRole('tab', { name: '차트' }).click();
  await expect(dialog.getByText(/종가 추이/)).toBeVisible();
  await dialog.getByRole('tab', { name: 'AI 분석' }).click();
  // 로그인 화면은 지연 로딩이라, 그려질 때까지 기다린 뒤 뒤로 간다
  const onLogin = () => expect(page.getByLabel('이메일')).toBeVisible();
  await onLogin();
  expect(alerts).toEqual(['로그인 후 이용 가능합니다.']);

  await page.goBack();
  await page.getByRole('button', { name: 'SK하이닉스 관심종목 추가' }).click();
  await onLogin();
  await page.goBack();
  await page.getByRole('navigation', { name: '주요 메뉴' }).getByRole('link', { name: '포트폴리오' }).click();
  await onLogin();
  await expect(page).toHaveURL(/\/login$/);
  expect(alerts).toHaveLength(3);
  await page.goto('/compare'); // 종목 비교도 비회원에게 열린다
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page).toHaveURL(/\/compare$/);
  // 회원 API 는 한 번도 부르지 않는다(비회원이 부르면 401)
  expect(calls.filter(c => /^\/(user|alert|portfolio|ai|chat|inquiries)(\/|$)/.test(c.path))).toEqual([]);
});

test('네이버로 로그인: 이 탭에 state 를 저장하고 네이버 로그인 주소로 가며, 다른 탭의 state 로 돌아오면 다시 시도하게 한다', async ({ page }) => {
  await mockApi(page);
  await page.goto('/login');
  // 나중에 등록한 route 가 먼저 받는다. 네이버 대신 로그인 화면으로 돌려보내 같은 탭·출처에서 sessionStorage 를 읽는다.
  let loginUrl;
  const back = page.url();
  await page.route(url => url.pathname === '/api/auth/naver/login', route => {
    loginUrl = new URL(route.request().url());
    return route.fulfill({ status: 302, headers: { location: back } });
  });
  await page.getByRole('button', { name: '네이버로 로그인' }).click();
  await expect.poll(() => loginUrl).toBeTruthy();
  await expect(page.getByRole('button', { name: '네이버로 로그인' })).toBeVisible();
  expect(loginUrl.searchParams.get('state')).toBe(await page.evaluate(() => sessionStorage.getItem('oauthState')));

  await page.goto('/oauth/naver?code=c1&state=other-tab-state');
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByText('소셜 로그인을 다시 시도해 주십시오.')).toBeVisible();
});

test('스크롤해도 헤더는 위에 남고, "맨 위로" 버튼으로 돌아가면 포커스는 본문에 둔다', async ({ page }) => {
  await mockApi(page);
  await page.goto('/');
  await expect(page.getByRole('row', { name: '삼성전자 상세 보기' })).toBeVisible();
  const header = page.locator('header.header');
  const toTop = page.getByRole('button', { name: '맨 위로' });
  await expect(toTop).toBeHidden();

  await page.evaluate(() => window.scrollTo({ top: 1000, behavior: 'instant' }));
  await expect(header).toHaveClass(/scrolled/);
  expect((await header.boundingBox()).y).toBe(0);

  await toTop.click();
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);
  await expect(toTop).toBeHidden();
  await expect(header).not.toHaveClass(/scrolled/);
  await expect(page.locator('#main-content')).toBeFocused();
});
