import React from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import SignalSection from './SignalSection';

const signals = [
  { type: 'NEW_HIGH_52W', itemId: 1, srtnCd: '005930', itmsNm: '삼성전자', mrktCtg: 'KOSPI', clpr: 71400, changeRate: 2.15, value: 71000, basDt: '20261211' },
  { type: 'VOLUME_SURGE', itemId: 2, srtnCd: '000660', itmsNm: 'SK하이닉스', mrktCtg: 'KOSPI', clpr: 196000, changeRate: -1.5, value: 4.2, basDt: '20261211' },
];
let result = { data: signals, isLoading: false, isError: false, error: null };
vi.mock('../hooks/useQueries', () => ({ useSignals: () => result }));

describe('SignalSection', () => {
  it('탭마다 그 종류의 종목과 값 문구를 보여 주고, 종목을 누르면 넘긴다', async () => {
    const user = userEvent.setup();
    const onSelect = vi.fn();
    render(<SignalSection onSelect={onSelect} />);

    expect(screen.getByText(/등락은 전일 대비 · 투자 권유가 아닙니다/)).toBeInTheDocument();
    expect(screen.getByText('직전 최고 71,000원')).toBeInTheDocument();
    expect(screen.queryByText('SK하이닉스')).not.toBeInTheDocument();

    await user.click(screen.getByRole('tab', { name: '거래량 급증 1' }));
    expect(screen.getByText('평소의 4.2배')).toBeInTheDocument();
    expect(screen.getByText('▼ 1.50%')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: /SK하이닉스/ }));
    expect(onSelect).toHaveBeenCalledWith(signals[1]);

    await user.click(screen.getByRole('tab', { name: '데드크로스 0' }));
    expect(screen.getByText('오늘 해당 종목이 없습니다.')).toBeInTheDocument();
  });

  it('불러오지 못하면 빈 목록이 아니라 실패 이유를 알린다', () => {
    result = { data: undefined, isLoading: false, isError: true, error: new Error('x') };
    render(<SignalSection onSelect={() => {}} />);
    expect(screen.getByRole('alert')).toHaveTextContent('시그널을 불러오지 못했습니다.');
  });
});
