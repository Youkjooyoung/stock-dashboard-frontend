import { useMemo } from 'react';
import { openToClose, changeArrow, CHANGE_BASIS } from '../utils/stockChange';
import { formatBasDt, latestBasDt } from '../utils/marketStatus';
import styles from '../styles/components/SummaryCards.module.css';

export default function SummaryCards({ stocks }) {
  const stats = useMemo(() => {
    if (stocks.length === 0) return null;

    let upCount = 0, downCount = 0, rateSum = 0;
    let topVol = stocks[0], topGainer = null, topGainerRate = 0;

    for (const s of stocks) {
      const { diff, rate } = openToClose(s);
      if (diff > 0) upCount++;
      else if (diff < 0) downCount++;
      rateSum += rate;

      if ((s.trqu || 0) > (topVol?.trqu || 0)) topVol = s;
      // 오른 종목만 1위 후보 (모두 내린 날 내린 종목이 '상승 1위'로 나오지 않게)
      if (rate > topGainerRate) { topGainer = s; topGainerRate = rate; }
    }

    return {
      latestDate:   formatBasDt(latestBasDt(stocks)) || '-',
      upCount,
      downCount,
      flatCount:    stocks.length - upCount - downCount,
      avgRate:      rateSum / stocks.length,
      topVol,
      topGainer,
      topGainerRate,
    };
  }, [stocks]);

  if (!stats) return null;

  const { latestDate, upCount, downCount, flatCount, avgRate, topVol, topGainer, topGainerRate } = stats;

  return (
    <div className={styles['summary-cards']}>

      {/* 총 종목 수 */}
      <div className={`${styles['summary-card']} ${styles['color-green']}`}>
        <div className={styles['summary-card-header']}>
          <span className={styles['summary-label']}>전체 종목</span>
          <span className={styles['summary-icon']} aria-hidden="true" />
        </div>
        <div className={styles['summary-value']}>
          {stocks.length.toLocaleString()}
        </div>
        <div className={styles['summary-sub']}>{latestDate} 종가 기준</div>
      </div>

      {/* 등락 현황 */}
      <div className={`${styles['summary-card']} ${styles['color-up']}`}>
        <div className={styles['summary-card-header']}>
          <span className={styles['summary-label']}>상승 · 보합 · 하락</span>
          <span className={styles['summary-icon']} aria-hidden="true" />
        </div>
        <div className={styles['summary-stat-row']}>
          <span className={styles['summary-stat-up']}><span aria-hidden="true">▲</span>{upCount}<span className="sr-only">개 상승</span></span>
          <span className={styles['summary-stat-sep']}>/</span>
          <span className={styles['summary-stat-flat']}><span aria-hidden="true">−</span>{flatCount}<span className="sr-only">개 보합</span></span>
          <span className={styles['summary-stat-sep']}>/</span>
          <span className={styles['summary-stat-down']}><span aria-hidden="true">▼</span>{downCount}<span className="sr-only">개 하락</span></span>
        </div>
        <div className={`${styles['summary-sub']} ${avgRate > 0 ? styles['color-up'] : avgRate < 0 ? styles['color-down'] : ''}`}>
          평균 {changeArrow(avgRate)} {Math.abs(avgRate).toFixed(2)}% <span className={styles.nowrap}>({CHANGE_BASIS})</span>
        </div>
      </div>

      {/* 최고 거래량 */}
      <div className={`${styles['summary-card']} ${styles['color-warning']}`}>
        <div className={styles['summary-card-header']}>
          <span className={styles['summary-label']}>거래량 1위</span>
          <span className={styles['summary-icon']} aria-hidden="true" />
        </div>
        <div className={`${styles['summary-value-name']} ${styles['color-warning']}`}>
          {topVol?.itmsNm || '-'}
        </div>
        <div className={styles['summary-sub']}>{(topVol?.trqu || 0).toLocaleString()}주</div>
      </div>

      {/* 최고 상승 */}
      <div className={`${styles['summary-card']} ${styles['color-up']}`}>
        <div className={styles['summary-card-header']}>
          <span className={styles['summary-label']}>상승률 1위</span>
          <span className={styles['summary-icon']} aria-hidden="true" />
        </div>
        <div className={`${styles['summary-value-name']} ${styles['color-up']}`}>
          {topGainer?.itmsNm || '오른 종목 없음'}
        </div>
        <div className={`${styles['summary-sub']} ${styles['color-up']}`}>
          {topGainer ? `▲ ${topGainerRate.toFixed(2)}% (${CHANGE_BASIS})` : '-'}
        </div>
      </div>

    </div>
  );
}
