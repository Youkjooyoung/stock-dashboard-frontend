// 화면의 등락은 '시가 대비'(그날 시가 → 종가)다. 서버가 전일 종가를 주지 않아 전일 대비는 계산할 수 없다.
import type { StockPrice } from '../types';

export const CHANGE_BASIS = '시가 대비';

export function openToClose(stock: Pick<StockPrice, 'mkp' | 'clpr'> | null | undefined): { diff: number; rate: number } {
  const open = stock?.mkp || 0;
  const close = stock?.clpr || 0;
  if (open <= 0) return { diff: 0, rate: 0 };
  const diff = close - open;
  return { diff, rate: (diff / open) * 100 };
}

// 상승 ▲ · 하락 ▼ · 보합 − (색만으로 구분하지 않도록 항상 기호를 붙인다)
export const changeArrow = (v: number) => (v > 0 ? '▲' : v < 0 ? '▼' : '−');
