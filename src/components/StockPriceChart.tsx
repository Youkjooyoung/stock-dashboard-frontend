import { Line } from 'react-chartjs-2';
import type { ChartOptions } from 'chart.js';
import CandlestickChart from './CandlestickChart';
import { serverMessage } from '../api/axiosInstance';
import { SkeletonChart } from './StockModalSkeleton';
import { formatBasDt } from '../utils/marketStatus';
import { chartAriaLabel } from '../utils/chartLabel';
import styles from '../styles/components/StockModal.module.css';
import type { StockPrice } from '../types';

// canvas 는 CSS 변수를 못 읽으므로 그릴 때 실제 색 값을 꺼낸다.
const lineColor = () => getComputedStyle(document.documentElement).getPropertyValue('--text').trim() || '#121212';

const chartOptions: ChartOptions<'line'> = {
  responsive: true,
  maintainAspectRatio: false,
  interaction: { mode: 'index', intersect: false },
  plugins: {
    legend: { display: false },
    tooltip: {
      backgroundColor: 'rgba(11, 13, 16, 0.9)',
      padding: 10,
      titleFont: { size: 12, weight: 600 },
      bodyFont: { size: 11 },
      borderColor: 'rgba(255, 255, 255, 0.1)',
      borderWidth: 1,
      callbacks: { label: ctx => `종가: ${(ctx.raw as number | undefined)?.toLocaleString()}원` }
    }
  },
  scales: {
    y: {
      ticks: { callback: v => v.toLocaleString(), font: { size: 11 } },
      grid: { color: 'rgba(0,0,0,0.05)' }
    },
    x: {
      grid: { display: false },
      ticks: { font: { size: 11 } }
    }
  }
};

interface Props {
  name: string;
  data: StockPrice[];
  loading: boolean;
  error?: unknown;
  chartType: 'candle' | 'line';
  period: string;
}

// 종목 창 차트 탭의 그림. 기간·종류 선택 상태는 탭을 오가도 남게 StockModal 이 들고 있다.
export default function StockPriceChart({ name, data, loading, error, chartType, period }: Props) {
  return (
    <>
      {loading ? (
        <SkeletonChart />
      ) : error && data.length === 0 ? (
        <div className={styles['modal-chart-loading']} role="alert">{serverMessage(error) || '시세를 불러오지 못했습니다.'}</div>
      ) : data.length > 0 ? (
        chartType === 'candle' ? (
          <CandlestickChart data={data} period={period} height={420} />
        ) : (
          <Line
            aria-label={chartAriaLabel(`${name} 종가 (원)`, { labels: data.map(d => formatBasDt(d.basDt)), datasets: [{ data: data.map(d => d.clpr) }] })}
            data={{
              labels: data.map(d => {
                const dt = d.basDt;
                return `${dt.slice(4,6)}/${dt.slice(6,8)}`;
              }),
              datasets: [{
                label: '종가',
                data: data.map(d => d.clpr ?? null),
                borderColor: lineColor(),
                backgroundColor: 'rgba(11,13,16,0.05)',
                tension: 0.3,
                fill: true,
                pointRadius: 2,
                pointHoverRadius: 4,
                pointBackgroundColor: lineColor(),
              }]
            }}
            options={chartOptions}
          />
        )
      ) : (
        <div className={styles['modal-chart-loading']}>데이터가 없습니다.</div>
      )}
    </>
  );
}
