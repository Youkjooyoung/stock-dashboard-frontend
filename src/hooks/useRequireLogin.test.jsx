import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import useAuthStore from '../store/authStore';
import useRequireLogin from './useRequireLogin';

vi.mock('../api/axiosInstance', () => ({ default: { post: vi.fn() } }));

function setup() {
  const wrapper = ({ children }) => <MemoryRouter initialEntries={['/compare']}>{children}</MemoryRouter>;
  return renderHook(() => ({ requireLogin: useRequireLogin(), location: useLocation() }), { wrapper }).result;
}

describe('useRequireLogin', () => {
  beforeEach(() => { window.alert = vi.fn(); });

  it('비회원이면 안내 후 지금 경로를 from 에 담아 로그인 화면으로 보내고 false', () => {
    useAuthStore.setState({ token: null });
    const result = setup();
    let ok;
    act(() => { ok = result.current.requireLogin(); });
    expect(ok).toBe(false);
    expect(window.alert).toHaveBeenCalledWith('로그인 후 이용 가능합니다.');
    expect(result.current.location.pathname).toBe('/login');
    expect(result.current.location.state).toEqual({ from: '/compare' });
  });

  it('로그인 상태면 안내 없이 true', () => {
    useAuthStore.setState({ token: 'tok' });
    const result = setup();
    expect(result.current.requireLogin()).toBe(true);
    expect(window.alert).not.toHaveBeenCalled();
    expect(result.current.location.pathname).toBe('/compare');
  });
});
