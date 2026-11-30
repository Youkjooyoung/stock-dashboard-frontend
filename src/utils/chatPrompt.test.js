import { describe, expect, it } from 'vitest';
import { buildChatPrompt, findMentionedStocks } from './chatPrompt';

const stocks = [
  { itmsNm: '삼성전자', srtnCd: '005930', mrktCtg: 'KOSPI', basDt: '20261127', clpr: 179100, mkp: 171200, hipr: 179900, lopr: 169000, trqu: 14441255 },
  { itmsNm: '삼성전자우', srtnCd: '005935', mrktCtg: 'KOSPI', basDt: '20261127', clpr: 140000 },
  { itmsNm: 'SK하이닉스', srtnCd: '000660', mrktCtg: 'KOSPI', basDt: '20261127', clpr: 500000 },
];

describe('findMentionedStocks', () => {
  it('긴 이름을 먼저 맞추고 코드로도 찾는다', () => {
    expect(findMentionedStocks('삼성전자우 어때?', stocks).map(s => s.srtnCd)).toEqual(['005935']);
    expect(findMentionedStocks('000660 과 삼성전자 비교', stocks).map(s => s.srtnCd).sort()).toEqual(['000660', '005930']);
    expect(findMentionedStocks('요즘 시장 어때?', stocks)).toEqual([]);
  });
});

describe('buildChatPrompt', () => {
  it('종목이 없으면 질문만, 있으면 시세와 최근 종가를 붙인다', () => {
    expect(buildChatPrompt('안녕', [])).toBe('안녕');
    const prompt = buildChatPrompt('삼성전자 어때?', [{
      stock: stocks[0],
      history: [{ basDt: '20261126', clpr: 171200 }, { basDt: '20261127', clpr: 179100 }],
    }]);
    expect(prompt).toContain('삼성전자(005930, KOSPI) · 기준일 11/27');
    expect(prompt).toContain('종가 179,100원');
    expect(prompt).toContain('최근 2영업일 종가: 11/26 171,200, 11/27 179,100');
    expect(prompt.endsWith('질문: 삼성전자 어때?')).toBe(true);
  });
});
