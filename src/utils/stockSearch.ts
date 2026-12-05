import type { StockPrice } from '../types';

// '삼성전자 (005930)'·'005930'·'삼성전자' 중 하나로 수집 종목을 찾는다. 포트폴리오에는 수집 종목만 담을 수 있다.
export function pickStock(query: string, stocks: StockPrice[]): StockPrice | null {
  const q = query.trim();
  if (!q) return null;
  const code = (/\(([0-9A-Za-z]+)\)$/.exec(q)?.[1] ?? q).toUpperCase();
  return stocks.find(s => s.srtnCd === code) || stocks.find(s => s.itmsNm === q) || null;
}
