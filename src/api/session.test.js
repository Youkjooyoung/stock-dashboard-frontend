import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('./axiosInstance', async (importOriginal) => ({ ...(await importOriginal()), tryRefresh: vi.fn() }));

describe('restoreSession (새로고침 때 로그인 복구)', () => {
  let tryRefresh, restoreSession;
  beforeEach(async () => {
    localStorage.clear();
    localStorage.setItem('userEmail', 'a@test.com');
    ({ tryRefresh } = await import('./axiosInstance'));
    ({ restoreSession } = await import('./session'));
    tryRefresh.mockReset();
  });

  it('[회귀] 서버 재시작 중(응답 없음)이면 로그인 표시를 지우지 않는다', async () => {
    tryRefresh.mockRejectedValue(new Error('Network Error'));
    await restoreSession();
    expect(localStorage.getItem('userEmail')).toBe('a@test.com');
  });

  it('5xx 도 로그인을 유지한다', async () => {
    tryRefresh.mockRejectedValue({ response: { status: 502 } });
    await restoreSession();
    expect(localStorage.getItem('userEmail')).toBe('a@test.com');
  });

  it('서버가 401 로 거절하면 로그아웃한다', async () => {
    tryRefresh.mockRejectedValue({ response: { status: 401 } });
    await restoreSession();
    expect(localStorage.getItem('userEmail')).toBeNull();
  });
});
