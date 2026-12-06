import { test, expect } from '@playwright/test';
import { mockApi, login, API_HOST } from './mockApi.js';

// 조회가 실패하면 고정 문구 대신 서버가 알려 준 이유를 화면에 보여 준다.
test('시세 조회가 실패하면 서버가 보낸 이유를 보여 준다', async ({ page }) => {
  await mockApi(page);
  // 나중에 등록한 route 가 먼저 잡는다.
  await page.route(`${API_HOST}/api/stock/prices`, route =>
    route.fulfill({ status: 503, json: { message: '공공데이터 서버가 응답하지 않습니다. 잠시 후 다시 시도해 주십시오.' } }));
  await page.goto('/login');
  await login(page);

  const alert = page.getByRole('alert').filter({ hasText: '시세 정보를 불러오지 못했습니다' });
  await expect(alert).toContainText('공공데이터 서버가 응답하지 않습니다.');
});
