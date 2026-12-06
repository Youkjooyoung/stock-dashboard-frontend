import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { describe, expect, it, vi } from 'vitest';
import FloatingAiChat from './FloatingAiChat';

vi.mock('../api/axiosInstance', () => ({ default: { get: vi.fn().mockResolvedValue({ data: [] }), post: vi.fn() } }));

describe('FloatingAiChat FAQ', () => {
  it('[회귀] "?"처럼 정규화하면 빈 질문이어도 앱이 죽지 않고 안내 문구를 보인다', async () => {
    Element.prototype.scrollIntoView = vi.fn(); // jsdom 에 없음
    const user = userEvent.setup();
    render(
      <QueryClientProvider client={new QueryClient()}>
        <FloatingAiChat />
      </QueryClientProvider>
    );

    await user.click(screen.getByRole('button', { name: '도움말 · AI 분석 열기' }));
    await user.type(screen.getByPlaceholderText('직접 질문을 입력하십시오...'), '?');
    await user.click(screen.getByRole('button', { name: '전송' }));

    expect(screen.getByText(/답변을 준비 중입니다/)).toBeInTheDocument();
  });
});
