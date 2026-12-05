// n개 종가의 단순 이동평균. 앞쪽 n-1개는 값이 없다.
export function sma(bars: { time: string; close: number }[], n: number): { time: string; value: number }[] {
  const out: { time: string; value: number }[] = [];
  let sum = 0;
  bars.forEach((b, i) => {
    sum += b.close;
    if (i >= n) sum -= bars[i - n].close;
    if (i >= n - 1) out.push({ time: b.time, value: Math.round(sum / n) });
  });
  return out;
}
