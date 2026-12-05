import { defineConfig, devices } from '@playwright/test';
import { API_HOST } from './e2e/mockApi.js';

// E2E: 실제 백엔드 없이 가짜 API(e2e/mockApi.js)로 화면 흐름만 검증한다.
// 테스트용 개발 서버는 별도 포트로 띄우고 API 주소를 가짜 호스트로 고정한다(.env 의 실제 주소로 나가지 않게).
const PORT = 5174;

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 1 : 0,
  reporter: process.env.CI ? 'github' : 'list',
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: 'retain-on-failure',
  },
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
  webServer: {
    command: `npx vite --port ${PORT} --strictPort`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    env: { VITE_API_BASE_URL: API_HOST },
    timeout: 120_000,
  },
});
