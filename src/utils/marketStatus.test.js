import { describe, expect, it } from 'vitest';
import { formatBasDt, isMarketOpen, latestBasDt } from './marketStatus';

// 한국 시간을 UTC 로 바꿔 만든다(KST = UTC+9).
const kst = (iso) => new Date(new Date(`${iso}Z`).getTime() - 9 * 3600000);

describe('isMarketOpen', () => {
  it('평일 장중이면 true', () => {
    expect(isMarketOpen(kst('2026-12-01T09:00:00'))).toBe(true);
    expect(isMarketOpen(kst('2026-12-01T15:29:00'))).toBe(true);
  });
  it('장 시작 전·마감 후·주말이면 false', () => {
    expect(isMarketOpen(kst('2026-12-01T08:59:00'))).toBe(false);
    expect(isMarketOpen(kst('2026-12-01T15:30:00'))).toBe(false);
    expect(isMarketOpen(kst('2026-12-05T10:00:00'))).toBe(false);
  });
});

describe('formatBasDt / latestBasDt', () => {
  it('기준일을 월/일로 바꾸고 가장 최근 날짜를 고른다', () => {
    expect(formatBasDt('20261127')).toBe('11/27');
    expect(formatBasDt(undefined)).toBe('');
    expect(latestBasDt([{ basDt: '20261126' }, { basDt: '20261127' }])).toBe('20261127');
    expect(latestBasDt([])).toBe('');
  });
});
