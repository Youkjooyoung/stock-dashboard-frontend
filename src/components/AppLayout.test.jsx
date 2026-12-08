import { StrictMode } from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import useAuthStore from '../store/authStore';
import AppLayout from './AppLayout';

const get = vi.fn().mockResolvedValue({ data: [] });
vi.mock('../api/axiosInstance', () => ({ default: { get: (...a) => get(...a), post: vi.fn() } }));

function LoginProbe() {
  const { state } = useLocation();
  return <p>로그인 화면 from={state?.from}</p>;
}

function renderAt(path) {
  render(
    <StrictMode>
      <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter initialEntries={[path]}>
          <Routes>
            <Route element={<AppLayout />}>
              <Route path="/" element={<p>대시보드 본문</p>} />
              <Route path="/watchlist" element={<p>관심종목 본문</p>} />
            </Route>
            <Route path="/login" element={<LoginProbe />} />
          </Routes>
        </MemoryRouter>
      </QueryClientProvider>
    </StrictMode>
  );
}

describe('AppLayout 비회원', () => {
  beforeEach(() => {
    window.alert = vi.fn();
    get.mockClear();
    useAuthStore.setState({ token: null });
  });

  it('대시보드는 안내 없이 열리고 로그인 버튼이 있으며 회원 API 를 부르지 않는다', async () => {
    renderAt('/');
    expect(screen.getByText('대시보드 본문')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '로그인' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /알림/ })).not.toBeInTheDocument();
    expect(window.alert).not.toHaveBeenCalled();
    expect(get.mock.calls.map(c => c[0]).filter(u => !u.startsWith('/stock/'))).toEqual([]);
  });

  it('회원 전용 주소는 안내를 한 번만 띄우고 그 주소를 from 에 담아 로그인 화면으로 보낸다', async () => {
    renderAt('/watchlist');
    expect(await screen.findByText('로그인 화면 from=/watchlist')).toBeInTheDocument();
    expect(window.alert).toHaveBeenCalledTimes(1);
    expect(window.alert).toHaveBeenCalledWith('로그인 후 이용 가능합니다.');
  });
});
