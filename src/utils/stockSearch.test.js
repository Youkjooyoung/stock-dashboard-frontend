import { describe, expect, it } from 'vitest';
import { pickStock } from './stockSearch';

const stocks = [
  { itmsNm: '삼성전자', srtnCd: '005930' },
  { itmsNm: '삼성전자우', srtnCd: '005935' },
];

describe('pickStock (포트폴리오 종목 선택)', () => {
  it('목록 값·코드·정확한 이름으로 찾는다', () => {
    expect(pickStock('삼성전자우 (005935)', stocks)?.srtnCd).toBe('005935');
    expect(pickStock('005930', stocks)?.itmsNm).toBe('삼성전자');
    expect(pickStock(' 삼성전자 ', stocks)?.srtnCd).toBe('005930');
  });

  it('수집하지 않는 종목이나 일부만 친 이름은 null', () => {
    expect(pickStock('AAPL', stocks)).toBeNull();
    expect(pickStock('삼성', stocks)).toBeNull();
    expect(pickStock('', stocks)).toBeNull();
  });
});
