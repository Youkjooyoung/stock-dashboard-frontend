import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('axios', () => {
  const instance = { interceptors: { request: { use: vi.fn() }, response: { use: vi.fn() } } };
  return { default: { create: vi.fn(() => instance), post: vi.fn() } };
});

describe('tryRefresh (토큰 갱신 요청)', () => {
  let axios;
  beforeEach(async () => {
    vi.resetModules();
    axios = (await import('axios')).default;
    axios.post.mockReset();
  });

  it('[회귀] 빈 JSON 본문으로 보낸다(null 이면 폼 형식이 돼 서버가 415 로 거부한다)', async () => {
    axios.post.mockResolvedValue({ data: { accessToken: 'new-a' } });
    const { tryRefresh } = await import('./axiosInstance');
    const { getAccessToken } = await import('./tokenStore');

    await expect(tryRefresh()).resolves.toBe('new-a');

    const [url, body, config] = axios.post.mock.calls[0];
    expect(url).toMatch(/\/api\/auth\/refresh$/);
    expect(body).toEqual({});
    expect(config).toEqual({ withCredentials: true, timeout: 10000 }); // 서버가 멈춰도 첫 화면이 무한 대기하지 않게
    expect(getAccessToken()).toBe('new-a');
  });
});
