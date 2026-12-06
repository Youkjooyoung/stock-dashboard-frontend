import type { KeyboardEvent } from 'react';
import { openToClose, changeArrow } from '../utils/stockChange';
import styles from '../styles/components/StockTable.module.css';
import utils from '../styles/inline-utils.module.css';
import type { StockPrice } from '../types';

export type StockRow = StockPrice & { rate: number };
type SortDir = 'asc' | 'desc';

const COLUMNS = [
  { key: 'srtnCd',  label: '종목코드', sortable: true  },
  { key: 'itmsNm',  label: '종목명',   sortable: true  },
  { key: 'mrktCtg', label: '시장',     sortable: true  },
  { key: 'mkp',     label: '시가',     sortable: true  },
  { key: 'clpr',    label: '종가',     sortable: true  },
  { key: 'hipr',    label: '고가',     sortable: true  },
  { key: 'lopr',    label: '저가',     sortable: true  },
  { key: 'trqu',    label: '거래량',   sortable: true  },
  { key: 'rate',    label: '등락',     sortable: true  },
  { key: 'watch',   label: '★',       sortable: false },
];

function SortIcon({ colKey, sortKey, sortDir }: { colKey: string; sortKey: string; sortDir: SortDir }) {
  if (!COLUMNS.find(c => c.key === colKey)?.sortable) return null;
  if (sortKey !== colKey) return <span className={styles['sort-icon']} aria-hidden="true">⇅</span>;
  return <span className={`${styles['sort-icon']} ${styles.active}`} aria-hidden="true">{sortDir === 'asc' ? '↑' : '↓'}</span>;
}

interface Props {
  rows: StockRow[];
  tab: 'all' | 'watch';
  watchlist: number[];
  flashMap: Map<number | undefined, 'up' | 'down'>;
  sortKey: string;
  sortDir: SortDir;
  onSort: (key: string) => void;
  onRowClick: (stock: StockRow) => void;
  onToggleWatch: (itemId: number | undefined) => void;
}

// 종목 목록 본문: 넓은 화면은 표, 좁은 화면은 카드(CSS 로 하나만 보인다).
export default function StockTableRows({ rows, tab, watchlist, flashMap, sortKey, sortDir, onSort, onRowClick, onToggleWatch }: Props) {
  const handleRowKeyDown = (event: KeyboardEvent, stock: StockRow) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      onRowClick(stock);
    }
  };

  return (
    <>
      <table className={styles['stock-table']}>
        <caption className="sr-only">종목별 시가, 종가, 고가, 저가, 거래량과 등락률</caption>
        <thead>
          <tr>
            {COLUMNS.map(col => (
              <th
                key={col.key}
                className={col.sortable ? styles.sortable : ''}
                aria-sort={col.sortable && sortKey === col.key ? (sortDir === 'asc' ? 'ascending' : 'descending') : undefined}>
                {col.sortable ? (
                  <button type="button" className={styles['sort-button']} onClick={() => onSort(col.key)}>
                    {col.label}
                    <SortIcon colKey={col.key} sortKey={sortKey} sortDir={sortDir} />
                  </button>
                ) : (
                  <span aria-label="관심종목">{col.label}</span>
                )}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.length === 0 ? (
            <tr>
              <td colSpan={10} className={styles['table-empty']}>
                {tab === 'watch' ? '관심종목이 없습니다.' : '검색 결과가 없습니다.'}
              </td>
            </tr>
          ) : rows.map((d) => {
            const open      = d.mkp  || 0;
            const close     = d.clpr || 0;
            const rate      = d.rate;
            const { diff }  = openToClose(d);
            const cls       = rate > 0 ? 'up' : rate < 0 ? 'down' : 'zero';
            const sign      = changeArrow(rate);
            const isWatched = d.itemId != null && watchlist.includes(d.itemId);
            const flash     = flashMap.get(d.itemId);
            const flashCls  = flash === 'up' ? styles['flash-up'] : flash === 'down' ? styles['flash-down'] : '';
            return (
              <tr
                key={d.itemId || d.srtnCd}
                onClick={() => onRowClick(d)}
                onKeyDown={(event) => handleRowKeyDown(event, d)}
                className={flashCls}
                tabIndex={0}
                aria-label={`${d.itmsNm} 상세 보기`}
              >
                <td><span className={styles['stock-code']}>{d.srtnCd}</span></td>
                <td><span className={styles['stock-name']}>{d.itmsNm}</span></td>
                <td>
                  <span className="market-badge">{d.mrktCtg || 'KOSPI'}</span>
                </td>
                <td>{open.toLocaleString()}</td>
                <td className={`${cls} ${utils['fw-bold']}`}>{close.toLocaleString()}</td>
                <td>{(d.hipr || 0).toLocaleString()}</td>
                <td>{(d.lopr || 0).toLocaleString()}</td>
                <td className={utils['text-tertiary']}>{(d.trqu || 0).toLocaleString()}</td>
                <td className={cls}>
                  <div className={styles['change-cell']}>
                    <span className={styles['change-diff']}>{sign} {Math.abs(diff).toLocaleString()}</span>
                    <span className={styles['change-rate']}>({rate.toFixed(2)}%)</span>
                  </div>
                </td>
                <td>
                  <button
                    type="button"
                    className={`${styles['watch-star']} ${isWatched ? styles.active : styles.inactive}`}
                    onClick={e => { e.stopPropagation(); onToggleWatch(d.itemId); }}
                    onKeyDown={e => e.stopPropagation()}
                    aria-label={`${d.itmsNm} ${isWatched ? '관심종목 해제' : '관심종목 추가'}`}
                    aria-pressed={isWatched}
                  >
                    {isWatched ? '★' : '☆'}
                  </button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>

      <div className={styles['stock-cards']}>
        {rows.length === 0 ? (
          <div className={styles['stock-cards-empty']}>
            {tab === 'watch' ? '관심종목이 없습니다.' : '검색 결과가 없습니다.'}
          </div>
        ) : rows.map((d) => {
          const close     = d.clpr || 0;
          const rate      = d.rate;
          const { diff }  = openToClose(d);
          const cls       = rate > 0 ? 'up' : rate < 0 ? 'down' : 'zero';
          const sign      = changeArrow(rate);
          const isWatched = d.itemId != null && watchlist.includes(d.itemId);
          const flash     = flashMap.get(d.itemId);
          const flashCls  = flash === 'up' ? styles['flash-up'] : flash === 'down' ? styles['flash-down'] : '';
          return (
            <article
              key={d.itemId || d.srtnCd}
              className={`${styles['stock-card']} ${flashCls}`}
              onClick={() => onRowClick(d)}
            >
              <div className={styles['stock-card-top']}>
                <div className={styles['stock-card-info']}>
                  <span className={styles['stock-name']}>{d.itmsNm}</span>
                  <span className={styles['stock-code']}>{d.srtnCd}</span>
                  <span className="market-badge">{d.mrktCtg || 'KOSPI'}</span>
                </div>
                <button
                  type="button"
                  className={`${styles['watch-star']} ${isWatched ? styles.active : styles.inactive}`}
                  onClick={e => { e.stopPropagation(); onToggleWatch(d.itemId); }}
                  onKeyDown={e => e.stopPropagation()}
                  aria-label={`${d.itmsNm} ${isWatched ? '관심종목 해제' : '관심종목 추가'}`}
                  aria-pressed={isWatched}>
                  {isWatched ? '★' : '☆'}
                </button>
              </div>
              <div className={styles['stock-card-bottom']}>
                <div className={styles['stock-card-price']}>
                  <span className={`${styles['stock-card-close']} ${cls}`}>{close.toLocaleString()}원</span>
                  <span className={`${styles['stock-card-rate']} ${cls}`}>
                    {sign} {Math.abs(diff).toLocaleString()} ({rate.toFixed(2)}%)
                  </span>
                </div>
                <div className={styles['stock-card-actions']}>
                  <div className={styles['stock-card-vol']}>거래량 {(d.trqu || 0).toLocaleString()}</div>
                  <button
                    type="button"
                    className={styles['stock-card-detail']}
                    onClick={(event) => { event.stopPropagation(); onRowClick(d); }}
                  >
                    상세 보기
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
