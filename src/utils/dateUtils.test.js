import { describe, it, expect } from 'vitest';
import { toYYYYMMDD } from './dateUtils';

describe('toYYYYMMDD', () => {
  it('로컬 자정 직후도 그날 날짜를 낸다(UTC로 바꾸면 하루 전이 됨)', () => {
    expect(toYYYYMMDD(new Date(2026, 0, 1, 0, 30))).toBe('20260101');
    expect(toYYYYMMDD(new Date(2026, 11, 31, 23, 59))).toBe('20261231');
  });
});
