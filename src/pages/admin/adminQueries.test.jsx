import { describe, it, expect, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const showToast = vi.fn();
vi.mock('../../hooks/useToast', () => ({ useToast: () => ({ showToast }) }));
vi.mock('../../api/axiosInstance', () => ({ default: { get: vi.fn() }, serverMessage: err => err?.response?.data?.message }));

import { useAdminRun, adminKey } from './adminQueries';

function setup(extraKey) {
  const client = new QueryClient();
  const spy = vi.spyOn(client, 'invalidateQueries');
  const wrapper = ({ children }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  const { result } = renderHook(() => useAdminRun(extraKey), { wrapper });
  return { run: result.current, spy };
}

describe('useAdminRun', () => {
  it('성공하면 안내하고 관리자 데이터와 추가 키를 다시 받는다', async () => {
    const { run, spy } = setup(['notices']);
    let ok;
    await act(async () => { ok = await run(() => Promise.resolve(), '저장했습니다.'); });
    expect(ok).toBe(true);
    expect(showToast).toHaveBeenCalledWith('저장했습니다.', 'success');
    expect(spy).toHaveBeenCalledWith({ queryKey: ['admin'] });
    expect(spy).toHaveBeenCalledWith({ queryKey: ['notices'] });
  });

  it('실패하면 서버 사유를 보여 주고 다시 받지 않는다', async () => {
    const { run, spy } = setup();
    let ok;
    const err = { response: { data: { message: '마지막 관리자는 바꿀 수 없습니다.' } } };
    await act(async () => { ok = await run(() => Promise.reject(err), '바꿨습니다.'); });
    expect(ok).toBe(false);
    expect(showToast).toHaveBeenCalledWith('마지막 관리자는 바꿀 수 없습니다.', 'error');
    expect(spy).not.toHaveBeenCalled();
  });

  it('쿼리 키는 경로와 파라미터를 담는다', () => {
    expect(adminKey('/admin/inquiries', { status: 'OPEN' })).toEqual(['admin', '/admin/inquiries', { status: 'OPEN' }]);
    expect(adminKey('/admin/users')).toEqual(['admin', '/admin/users', null]);
  });
});
