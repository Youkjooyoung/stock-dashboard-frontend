import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import PageState, { RouteLoading } from './PageState';

describe('PageState', () => {
  it('오류 상태와 다시 시도 동작을 접근 가능한 형태로 제공한다', async () => {
    const user = userEvent.setup();
    const onAction = vi.fn();

    render(
      <PageState
        tone="error"
        title="시세 정보를 불러오지 못했습니다"
        description="잠시 후 다시 시도해 주십시오."
        actionLabel="다시 시도"
        onAction={onAction}
      />
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '다시 시도' }));
    expect(onAction).toHaveBeenCalledOnce();
  });

  it('서버가 보낸 이유가 있으면 기본 설명 대신 보여 준다', () => {
    const error = { isAxiosError: true, response: { status: 503, data: { message: '공공데이터 서버가 응답하지 않습니다.' } } };
    render(<PageState tone="error" title="실패" description="기본 설명" error={error} />);
    expect(screen.getByRole('alert')).toHaveTextContent('공공데이터 서버가 응답하지 않습니다.');
    expect(screen.queryByText('기본 설명')).not.toBeInTheDocument();
  });

  it('라우트 로딩 상태를 스크린 리더에 알린다', () => {
    render(<RouteLoading />);
    expect(screen.getByRole('status')).toHaveTextContent('화면을 불러오는 중입니다.');
  });
});
