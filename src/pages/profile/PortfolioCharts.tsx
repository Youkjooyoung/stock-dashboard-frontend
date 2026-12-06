import { Bar, Doughnut } from 'react-chartjs-2';
import styles from '../../styles/pages/ProfilePage.module.css';
import utils from '../../styles/inline-utils.module.css';
import { upDownColors } from '../../utils/upDownColors';
import { chartAriaLabel } from '../../utils/chartLabel';
import type { PortfolioItem } from '../../types';

// 현재가를 붙여 계산한 보유 종목 한 줄
export type Holding = PortfolioItem & { curPrice: number; hasPrice: boolean; invested: number; evaluated: number; pnl: number; rate: number };

export default function PortfolioCharts({ items, totalBuy }: { items: Holding[]; totalBuy: number }) {
  const chartOrdered = [...items].sort((a, b) => b.pnl - a.pnl);
  const { up, down } = upDownColors();
  const pnlColor  = (pnl: number) => pnl > 0 ? `${up}BF` : pnl < 0 ? `${down}BF` : 'rgba(142,142,147,0.5)';
  const pnlBorder = (pnl: number) => pnl > 0 ? up : pnl < 0 ? down : '#8E8E93';

  return (
    <>
            <div className={styles['pf-chart-wrap']}>
        <div className={`section-title ${utils['section-mb-12']}`}>종목별 손익 (손익 큰 순)</div>
        <Bar
          aria-label={chartAriaLabel('종목별 손익 (원)', { labels: chartOrdered.map(p => p.stockName), datasets: [{ data: chartOrdered.map(p => p.pnl) }] })}
          data={{
            labels: chartOrdered.map(p => p.stockName),
            datasets: [{
              label: '손익 (원)',
              data: chartOrdered.map(p => p.pnl),
              backgroundColor: chartOrdered.map(p => pnlColor(p.pnl)),
              borderColor:     chartOrdered.map(p => pnlBorder(p.pnl)),
              borderWidth: 1.5,
              borderRadius: 4,
            }]
          }}
          options={{
            responsive: true,
            plugins: {
              legend: { display: false },
              tooltip: {
                callbacks: {
                  label: ctx => {
                    const v = ctx.raw as number;
                    const item = chartOrdered[ctx.dataIndex];
                    return [
                      `${v >= 0 ? '+' : ''}${Math.round(v).toLocaleString()}원`,
                      `수익률 ${item.rate >= 0 ? '+' : ''}${item.rate.toFixed(2)}%`,
                    ];
                  }
                }
              }
            },
            scales: {
              y: { ticks: { callback: v => `${Number(v) >= 0 ? '+' : ''}${Number(v).toLocaleString()}` }, grid: { color: 'rgba(128,128,128,0.08)' } },
              x: { grid: { display: false } }
            }
          }}
        />
      </div>

            <div className={styles['pf-chart-wrap']}>
        <div className={`section-title ${utils['section-mb-12']}`}>투자금 vs 평가금 비교</div>
        <Bar
          aria-label={chartAriaLabel('투자금 vs 평가금 비교 (원)', { labels: chartOrdered.map(p => p.stockName), datasets: [{ label: '투자금', data: chartOrdered.map(p => p.invested) }, { label: '평가금', data: chartOrdered.map(p => p.evaluated) }] })}
          data={{
            labels: chartOrdered.map(p => p.stockName),
            datasets: [
              {
                label: '투자금',
                data: chartOrdered.map(p => p.invested),
                backgroundColor: 'rgba(142,142,147,0.45)',
                borderColor: '#8E8E93',
                borderWidth: 1,
                borderRadius: 4,
              },
              {
                label: '평가금',
                data: chartOrdered.map(p => p.evaluated),
                backgroundColor: chartOrdered.map(p => pnlColor(p.pnl)),
                borderColor:     chartOrdered.map(p => pnlBorder(p.pnl)),
                borderWidth: 1.5,
                borderRadius: 4,
              },
            ]
          }}
          options={{
            responsive: true,
            plugins: {
              legend: { position: 'bottom', labels: { boxWidth: 12, font: { size: 12 } } },
              tooltip: { callbacks: { label: ctx => `${ctx.dataset.label}: ${Math.round(ctx.raw as number).toLocaleString()}원` } }
            },
            scales: {
              y: { ticks: { callback: v => `${Number(v).toLocaleString()}` }, grid: { color: 'rgba(128,128,128,0.08)' } },
              x: { grid: { display: false } }
            }
          }}
        />
      </div>

            <div className={styles['pf-charts-row']}>
        <div className={styles['pf-chart-wrap']}>
          <div className={`section-title ${utils['section-mb-12']}`}>종목별 수익률</div>
          <Bar
            aria-label={chartAriaLabel('종목별 수익률 (%)', { labels: chartOrdered.map(p => p.stockName), datasets: [{ data: chartOrdered.map(p => p.rate) }] })}
            data={{
              labels: chartOrdered.map(p => p.stockName),
              datasets: [{
                label: '수익률 (%)',
                data: chartOrdered.map(p => p.rate),
                backgroundColor: chartOrdered.map(p => pnlColor(p.pnl)),
                borderColor:     chartOrdered.map(p => pnlBorder(p.pnl)),
                borderWidth: 1.5,
                borderRadius: 4,
              }]
            }}
            options={{
              responsive: true,
              plugins: {
                legend: { display: false },
                tooltip: { callbacks: { label: ctx => `${(ctx.raw as number) >= 0 ? '+' : ''}${(ctx.raw as number).toFixed(2)}%` } }
              },
              scales: {
                y: { ticks: { callback: v => `${Number(v) >= 0 ? '+' : ''}${Number(v).toFixed(1)}%` }, grid: { color: 'rgba(128,128,128,0.08)' } },
                x: { grid: { display: false } }
              }
            }}
          />
        </div>
        <div className={styles['pf-chart-wrap']}>
          <div className={`section-title ${utils['section-mb-12']}`}>포트폴리오 구성 (투자금 기준)</div>
          <Doughnut
            aria-label={chartAriaLabel('포트폴리오 구성 (투자금 기준, 원)', { labels: items.map(p => p.stockName), datasets: [{ data: items.map(p => p.invested) }] })}
            data={{
              labels: items.map(p => p.stockName),
              datasets: [{
                data: items.map(p => p.invested),
                backgroundColor: ['#4f8ef7','#f76e6e','#4ec980','#f7c94f','#9b59b6','#1abc9c','#e67e22','#3498db','#e74c3c','#2ecc71'].slice(0, items.length),
                borderWidth: 1,
                borderColor: 'var(--surface-2)',
              }]
            }}
            options={{
              responsive: true,
              plugins: {
                legend: { position: 'bottom', labels: { boxWidth: 12, font: { size: 12 } } },
                tooltip: { callbacks: { label: ctx => `${ctx.label}: ${Number(ctx.raw).toLocaleString()}원 (${totalBuy > 0 ? ((ctx.raw as number) / totalBuy * 100).toFixed(1) : 0}%)` } }
              }
            }}
          />
        </div>
      </div>
    </>
  );
}
