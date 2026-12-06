// 캔버스 차트는 스크린리더가 못 읽으니 값을 글로 붙인다(aria-label).
// 점이 많은 시계열은 다 읽으면 너무 길어서 처음 → 마지막과 최고·최저만 말한다.
const LONG = 12;

interface ChartData {
  labels?: unknown[];
  datasets: { label?: string; data: unknown[] }[];
}

const num = (v: unknown) => Number(v).toLocaleString('ko-KR', { maximumFractionDigits: 2 });

export function chartAriaLabel(title: string, { labels = [], datasets }: ChartData): string {
  const parts = datasets.map(ds => {
    const name = datasets.length > 1 && ds.label ? `${ds.label} ` : '';
    if (labels.length <= LONG) return name + labels.map((l, i) => `${l} ${num(ds.data[i])}`).join(', ');
    const points = labels.map((l, i) => [l, ds.data[i]] as const).filter(([, v]) => v != null);
    if (!points.length) return name.trim();
    const values = points.map(([, v]) => Number(v));
    const [[l0, v0], [l1, v1]] = [points[0], points[points.length - 1]];
    return `${name}${l0} ${num(v0)} → ${l1} ${num(v1)}, 최고 ${num(Math.max(...values))}, 최저 ${num(Math.min(...values))}`;
  });
  return `${title}: ${parts.join(' / ')}`;
}
