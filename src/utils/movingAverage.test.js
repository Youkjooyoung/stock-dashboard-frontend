import { describe, expect, it } from 'vitest';
import { sma } from './movingAverage';

describe('sma', () => {
  it('n개 종가의 평균을 n번째 봉부터 낸다', () => {
    const bars = [10, 20, 30, 40].map((close, i) => ({ time: `d${i}`, close }));
    expect(sma(bars, 2)).toEqual([
      { time: 'd1', value: 15 },
      { time: 'd2', value: 25 },
      { time: 'd3', value: 35 },
    ]);
    expect(sma(bars, 5)).toEqual([]);
  });
});
