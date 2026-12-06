import AlertSetter from './AlertSetter';
import AnimatedNumber, { formatters } from './AnimatedNumber';
import { openToClose, changeArrow, CHANGE_BASIS } from '../utils/stockChange';
import styles from '../styles/components/StockModal.module.css';
import type { StockPrice } from '../types';

// 종목 창 개요 탭: 시가·종가·고가·저가·거래량·등락률과 목표가 알림
export default function StockOverview({ stock }: { stock: StockPrice }) {
  const open = stock.mkp || 0;
  const close = stock.clpr || 0;
  const high = stock.hipr || 0;
  const low = stock.lopr || 0;
  const vol = stock.trqu || 0;
  const { diff, rate } = openToClose(stock);
  const cls = rate > 0 ? 'up' : rate < 0 ? 'down' : 'zero';
  const sign = changeArrow(rate);
  
  const stats = [
    { label: '시가', value: open, cls: '' },
    { label: '종가', value: close, cls },
    { label: '고가', value: high, cls: 'up' },
    { label: '저가', value: low, cls: 'down' },
    { label: '거래량', value: vol, cls: '', isVolume: true },
    { label: `등락률(${CHANGE_BASIS})`, value: rate, diff, cls, isRate: true },
  ];

  return (
    <>
      <div className={styles['modal-stats']}>
        {stats.map((s, i) => (
          <div key={i} className={styles['modal-stat-item']}>
            <div className={styles['modal-stat-label']}>{s.label}</div>
            <div className={`${styles['modal-stat-value']} ${s.cls || ''}`}>
              {s.isRate ? (
                <>
                  <span>{sign}</span>
                  <AnimatedNumber value={Math.abs(s.diff)} formatter={formatters.comma} duration={0.5} />
                  <span>원</span>
                  <span>(</span>
                  <AnimatedNumber value={Math.abs(s.value)} decimals={2} duration={0.5} />
                  <span>%)</span>
                </>
              ) : s.isVolume ? (
                <AnimatedNumber value={s.value} formatter={formatters.comma} duration={0.6} />
              ) : (
                <>
                  <AnimatedNumber value={s.value} formatter={formatters.comma} duration={0.6} />
                  <span>원</span>
                </>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className={styles['modal-section-wrap']}>
        <AlertSetter stock={stock} />
      </div>
    </>
  );
}
