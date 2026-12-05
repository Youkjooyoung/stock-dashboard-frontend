import type { StockPrice } from '../types';

// 한국 정규장(평일 09:00~15:30, 한국 시간) 안이면 true.
// shortcut: 공휴일·임시휴장은 모른다. 휴장일 목록이 생기면 여기서 함께 거른다.
export function isMarketOpen(now = new Date()): boolean {
  const kst = new Date(now.getTime() + (now.getTimezoneOffset() + 540) * 60000);
  const day = kst.getDay();
  const minutes = kst.getHours() * 60 + kst.getMinutes();
  return day >= 1 && day <= 5 && minutes >= 540 && minutes < 930;
}

// '20261127' → '11/27'
export function formatBasDt(basDt: string | null | undefined): string {
  const s = String(basDt ?? '');
  return s.length === 8 ? `${Number(s.slice(4, 6))}/${Number(s.slice(6, 8))}` : '';
}

// 시세 목록에서 가장 최근 기준일
export function latestBasDt(stocks: Pick<StockPrice, 'basDt'>[]): string {
  return stocks.reduce((max, s) => (String(s.basDt) > max ? String(s.basDt) : max), '');
}
