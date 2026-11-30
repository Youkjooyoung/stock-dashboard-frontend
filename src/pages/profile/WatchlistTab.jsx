import styles from '../../styles/pages/ProfilePage.module.css';

export default function WatchlistTab({ watchlist }) {
  return (
    <>
      <div className="section-title">즐겨찾기 종목 ({watchlist.length})</div>
      {watchlist.length === 0 ? (
        <div className={styles['profile-empty']}>즐겨찾기한 종목이 없습니다.</div>
      ) : (
        watchlist.map((s, i) => {
          const open  = s.mkp  || 0;
          const close = s.clpr || 0;
          const rate  = open > 0 ? ((close - open) / open * 100) : 0;
          const diff  = close - open;
          const cls   = rate > 0 ? 'up' : rate < 0 ? 'down' : 'zero';
          const sign  = rate > 0 ? '▲' : rate < 0 ? '▼' : '-';
          return (
            <div key={i} className={styles['watchlist-item']}>
              <div className={styles['watchlist-item-info']}>
                <p className={styles['item-name']}>{s.itmsNm}</p>
                <p className={styles['item-code']}>{s.srtnCd} · {s.mrktCtg}</p>
              </div>
              <div className={styles['watchlist-item-price']}>
                <p className={styles['price-val']}>{close.toLocaleString()}원</p>
                <p className={`${styles['price-diff']} ${cls}`}>
                  {sign} {Math.abs(diff).toLocaleString()} ({rate.toFixed(2)}%)
                </p>
              </div>
            </div>
          );
        })
      )}
    </>
  );
}
