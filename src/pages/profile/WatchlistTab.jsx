import styles from '../../styles/pages/ProfilePage.module.css';
import { openToClose, changeArrow } from '../../utils/stockChange';

export default function WatchlistTab({ watchlist, onSelect }) {
  return (
    <>
      <div className="section-title">관심종목 ({watchlist.length})</div>
      {watchlist.length === 0 ? (
        <div className={styles['profile-empty']}>관심종목이 없습니다. 대시보드 표에서 ☆를 눌러 추가해 보십시오.</div>
      ) : (
        watchlist.map((s) => {
          const close = s.clpr || 0;
          const { diff, rate } = openToClose(s);
          const cls   = rate > 0 ? 'up' : rate < 0 ? 'down' : 'zero';
          const sign  = changeArrow(rate);
          return (
            <button type="button" key={s.srtnCd} className={styles['watchlist-item']} onClick={() => onSelect(s)}>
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
            </button>
          );
        })
      )}
    </>
  );
}
