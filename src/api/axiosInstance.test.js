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

describe('응답 인터셉터', () => {
  it('[회귀] /auth/* 요청의 401·403 은 갱신을 시도하지 않고 그대로 돌려준다(로그인 실패 안내가 사라지지 않게)', async () => {
    vi.resetModules();
    const axios = (await import('axios')).default;
    axios.post.mockReset();
    localStorage.setItem('userEmail', 'a@b.c'); // 예전 로그인 흔적이 남아 있어도
    await import('./axiosInstance');
    const onRejected = axios.create.mock.results.at(-1).value.interceptors.response.use.mock.calls.at(-1)[1];

    const err = { config: { url: '/auth/login' }, response: { status: 403, data: { message: '계정이 잠겼습니다.' } } };
    await expect(onRejected(err)).rejects.toBe(err);
    expect(axios.post).not.toHaveBeenCalled(); // /auth/refresh 를 부르지 않음
    localStorage.removeItem('userEmail');
  });
});
