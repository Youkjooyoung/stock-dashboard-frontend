import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import api from '../api/axiosInstance';
import { setAccessToken } from '../api/tokenStore';
import useAuthStore from '../store/authStore';
import HeaderAlertBell from './HeaderAlertBell';

vi.mock('../api/axiosInstance', () => ({ default: { get: vi.fn(), delete: vi.fn() }, serverMessage: () => undefined }));

const now = new Date().toISOString();
const RESPONSES = {
  '/notices': [{ noticeId: 1, title: '새 공지', createdAt: now }],
  '/inquiries': [],
  '/admin/inquiries': [{ inquiryId: 1, status: 'OPEN' }, { inquiryId: 2, status: 'OPEN' }],
};

function renderBell(role) {
  useAuthStore.setState({ role });
  setAccessToken('t'); // 로그인 상태여야 공지·문의를 불러온다
  api.get.mockImplementation(path => Promise.resolve({ data: RESPONSES[path] ?? [] }));
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <MemoryRouter><HeaderAlertBell /></MemoryRouter>
    </QueryClientProvider>
  );
}

afterEach(() => { setAccessToken(null); vi.clearAllMocks(); });

describe('HeaderAlertBell', () => {
  it('관리자: 새 공지 대신 답변 대기 문의 수를 센다', async () => {
    renderBell('ADMIN');
    const bell = await screen.findByRole('button', { name: '알림 2건 새로 옴' });
    expect(api.get).toHaveBeenCalledWith('/admin/inquiries', { params: { status: 'OPEN' } });
    await userEvent.click(bell);
    expect(screen.getByRole('button', { name: /답변 대기 문의 2건/ })).toBeInTheDocument();
    expect(screen.queryByText(/새 공지/)).toBeNull();
  });

  it('일반 사용자: 새 공지를 세고 관리자 문의 목록은 부르지 않는다', async () => {
    renderBell('USER');
    await screen.findByRole('button', { name: '알림 1건 새로 옴' });
    expect(api.get).not.toHaveBeenCalledWith('/admin/inquiries', expect.anything());
  });
});
