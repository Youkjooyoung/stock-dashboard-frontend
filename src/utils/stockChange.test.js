import { describe, it, expect } from 'vitest';
import { openToClose, changeArrow } from './stockChange';

describe('openToClose', () => {
  it('시가 대비 등락과 등락률', () => {
    expect(openToClose({ mkp: 1000, clpr: 1100 })).toEqual({ diff: 100, rate: 10 });
    expect(openToClose({ mkp: 1000, clpr: 950 }).rate).toBe(-5);
  });
  it('시가가 없거나 0이면 0 (0으로 나누지 않음)', () => {
    expect(openToClose({ mkp: 0, clpr: 500 })).toEqual({ diff: 0, rate: 0 });
    expect(openToClose(null)).toEqual({ diff: 0, rate: 0 });
  });
  it('기호', () => {
    expect([changeArrow(1), changeArrow(-1), changeArrow(0)]).toEqual(['▲', '▼', '−']);
  });
});
