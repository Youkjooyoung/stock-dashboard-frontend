import { describe, it, expect } from 'vitest';
import { chartAriaLabel } from './chartLabel';

describe('chartAriaLabel', () => {
  it('항목이 적으면 값을 모두 읽는다', () => {
    expect(chartAriaLabel('거래량 TOP 10', { labels: ['삼성전자', '카카오'], datasets: [{ data: [1200000, 2.345] }] }))
      .toBe('거래량 TOP 10: 삼성전자 1,200,000, 카카오 2.35');
  });

  it('여러 데이터셋은 이름을 붙여 나눈다', () => {
    expect(chartAriaLabel('투자금 vs 평가금', { labels: ['A'], datasets: [{ label: '투자금', data: [10] }, { label: '평가금', data: [12] }] }))
      .toBe('투자금 vs 평가금: 투자금 A 10 / 평가금 A 12');
  });

  it('긴 시계열은 처음 → 마지막과 최고·최저로 줄인다(빈 값은 건너뜀)', () => {
    const labels = Array.from({ length: 20 }, (_, i) => `12/${i + 1}`);
    const data = [null, ...Array.from({ length: 18 }, (_, i) => 100 + i), null];
    expect(chartAriaLabel('종가', { labels, datasets: [{ data }] }))
      .toBe('종가: 12/2 100 → 12/19 117, 최고 117, 최저 100');
  });
});
