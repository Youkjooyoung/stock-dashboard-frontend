import { Bar } from 'react-chartjs-2';
import styles from '../../styles/pages/ProfilePage.module.css';
import utils from '../../styles/inline-utils.module.css';
import { upDownColors } from '../../utils/upDownColors';

export default function RateChartTab({ watchlist }) {
  const { up, down } = upDownColors();
  const rateList = watchlist.map(s => {
    const open  = s.mkp  || 0;
    const close = s.clpr || 0;
    const rate  = open > 0 ? ((close - open) / open * 100) : 0;
    return { ...s, rate };
  });

  return (
    <>
      <div className="section-title">즐겨찾기 종목 수익률</div>
      {rateList.length === 0 ? (
        <div className={styles['profile-empty']}>즐겨찾기한 종목이 없습니다.</div>
      ) : (
        <>
          <Bar
            data={{
              labels: rateList.map(s => s.itmsNm),
              datasets: [{
                label: '등락률 (%)',
                data: rateList.map(s => s.rate),
                backgroundColor: rateList.map(s =>
                  s.rate > 0 ? `${up}BF` : s.rate < 0 ? `${down}BF` : 'rgba(142,142,147,0.5)'
                ),
                borderColor: rateList.map(s =>
                  s.rate > 0 ? up : s.rate < 0 ? down : '#8E8E93'
                ),
                borderWidth: 1.5,
                borderRadius: 4,
              }]
            }}
            options={{
              responsive: true,
              plugins: {
                legend: { display: false },
                tooltip: { callbacks: { label: ctx => `${ctx.raw >= 0 ? '+' : ''}${ctx.raw.toFixed(2)}%` } }
              },
              scales: {
                y: { ticks: { callback: v => `${v}%` }, grid: { color: 'rgba(128,128,128,0.08)' } },
                x: { grid: { display: false } }
              }
            }}
          />
          <div className={utils['section-mt-20']}>
            {[...rateList].sort((a, b) => b.rate - a.rate).map((s, i) => {
              const cls  = s.rate > 0 ? 'up' : s.rate < 0 ? 'down' : 'zero';
              const sign = s.rate > 0 ? '▲' : s.rate < 0 ? '▼' : '-';
              const medalClass = i === 0 ? 'gold' : i === 1 ? 'silver' : i === 2 ? 'bronze' : 'other';
              return (
                <div key={i} className={styles['rank-item']}>
                  <div className={styles['rank-item-left']}>
                    <span className={`${styles['rank-medal']} ${styles[medalClass]}`}>{i + 1}</span>
                    <div>
                      <p className={styles['rank-name']}>{s.itmsNm}</p>
                      <p className={styles['rank-code']}>{s.srtnCd}</p>
                    </div>
                  </div>
                  <div>
                    <p className={`${styles['rank-rate']} ${cls}`}>{sign} {Math.abs(s.rate).toFixed(2)}%</p>
                    <p className={styles['rank-price']}>{(s.clpr || 0).toLocaleString()}원</p>
                  </div>
                </div>
              );
            })}
          </div>
        </>
      )}
    </>
  );
}
