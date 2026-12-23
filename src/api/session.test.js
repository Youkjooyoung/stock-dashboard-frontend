import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

vi.mock('./axiosInstance', async (importOriginal) => ({ ...(await importOriginal()), tryRefresh: vi.fn() }));

describe('restoreSession (새로고침 때 로그인 복구)', () => {
  let tryRefresh, restoreSession, setAccessToken, useAuthStore;
  beforeEach(async () => {
    vi.useFakeTimers();
    localStorage.clear();
    localStorage.setItem('userEmail', 'a@test.com');
    ({ tryRefresh } = await import('./axiosInstance'));
    ({ restoreSession } = await import('./session'));
    ({ setAccessToken } = await import('./tokenStore'));
    ({ default: useAuthStore } = await import('../store/authStore'));
    setAccessToken(null);
    tryRefresh.mockReset();
  });
  afterEach(() => vi.useRealTimers());

  // 재시도 대기(3초)를 가짜 타이머로 넘긴다
  const run = async () => {
    const p = restoreSession();
    await vi.runAllTimersAsync();
    await p;
  };

  it('[회귀] 서버 재시작 중(응답 없음)이면 로그인 표시를 지우지 않는다', async () => {
    tryRefresh.mockRejectedValue(new Error('Network Error'));
    await run();
    expect(localStorage.getItem('userEmail')).toBe('a@test.com');
    expect(tryRefresh).toHaveBeenCalledTimes(2);
  });

  it('5xx 도 로그인을 유지한다', async () => {
    tryRefresh.mockRejectedValue({ response: { status: 502 } });
    await run();
    expect(localStorage.getItem('userEmail')).toBe('a@test.com');
  });

  it('서버가 401 로 거절하면 다시 시도하지 않고 로그아웃한다', async () => {
    tryRefresh.mockRejectedValue({ response: { status: 401 } });
    await run();
    expect(localStorage.getItem('userEmail')).toBeNull();
    expect(tryRefresh).toHaveBeenCalledTimes(1);
  });

  it('[회귀] 첫 시도에 응답이 없어도 3초 뒤 재시도가 성공하면 로그인 상태로 시작한다', async () => {
    tryRefresh.mockRejectedValueOnce(new Error('Network Error')).mockResolvedValueOnce('new-token');
    await run();
    expect(useAuthStore.getState().token).toBe('new-token');
    expect(localStorage.getItem('userEmail')).toBe('a@test.com');
  });
});
