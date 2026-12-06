import { useState, useEffect, useMemo, type ChangeEvent } from 'react';
import AutocompleteSearch, { matchesInitial } from './AutocompleteSearch';
import usePriceFlash from '../hooks/usePriceFlash';
import { openToClose } from '../utils/stockChange';
import styles from '../styles/components/StockTable.module.css';
import StockTableRows, { type StockRow } from './StockTableRows';
import type { StockPrice } from '../types';

const SS_KEY = 'stockTableState';

interface SavedState {
  sortKey: string; sortDir: 'asc' | 'desc'; pageSize: number;
  filterMarket: string; filterRateMin: string; filterRateMax: string; filterVolMin: string;
}

function loadState(): Partial<SavedState> {
  try { return JSON.parse(sessionStorage.getItem(SS_KEY) || '{}'); } catch { return {}; }
}

function saveState(state: SavedState) {
  try { sessionStorage.setItem(SS_KEY, JSON.stringify(state)); } catch { return; }
}

const PAGE_SIZE_OPTIONS = [10, 20, 30, 50];

function exportCSV(data: StockRow[]) {
  const headers = ['종목코드', '종목명', '시장', '시가', '종가', '고가', '저가', '거래량', '등락률(%)'];
  const rows = data.map(d => [
    d.srtnCd, d.itmsNm, d.mrktCtg || 'KOSPI',
    d.mkp || 0, d.clpr || 0, d.hipr || 0, d.lopr || 0, d.trqu || 0,
    d.rate?.toFixed(2) || '0.00'
  ]);
  const csv = [headers, ...rows].map(row => row.map(v => `"${v}"`).join(',')).join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `stock_data_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}

interface Props {
  stocks: StockPrice[];
  watchlist: number[];
  tab: 'all' | 'watch';
  search: string;
  onTabChange: (tab: 'all' | 'watch') => void;
  onSearchChange: (value: string) => void;
  onRowClick: (stock: StockRow) => void;
  onToggleWatch: (itemId: number | undefined) => void;
}

export default function StockTable({
  stocks, watchlist, tab, search,
  onTabChange, onSearchChange, onRowClick, onToggleWatch
}: Props) {
  const _s = loadState();
  const [sortKey, setSortKey]           = useState(_s.sortKey    ?? 'trqu');
  const [sortDir, setSortDir]           = useState<'asc' | 'desc'>(_s.sortDir ?? 'desc');
  const [rawPage, setPage]              = useState(1);
  const [pageSize, setPageSize]         = useState(_s.pageSize   ?? 10);
  const [filterOpen, setFilterOpen]     = useState(false);
  const [filterMarket, setFilterMarket] = useState(_s.filterMarket   ?? 'all');
  const [filterRateMin, setFilterRateMin] = useState(_s.filterRateMin ?? '');
  const [filterRateMax, setFilterRateMax] = useState(_s.filterRateMax ?? '');
  const [filterVolMin, setFilterVolMin]   = useState(_s.filterVolMin  ?? '');

  useEffect(() => {
    saveState({ sortKey, sortDir, pageSize, filterMarket, filterRateMin, filterRateMax, filterVolMin });
  }, [sortKey, sortDir, pageSize, filterMarket, filterRateMin, filterRateMax, filterVolMin]);

  const handleSort = (key: string) => {
    if (!key || key === 'watch') return;
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortKey(key); setSortDir('desc'); }
    setPage(1);
  };

  const handleSearch    = (val: string) => { onSearchChange(val); setPage(1); };
  const handleTabChange = (t: 'all' | 'watch') => { onTabChange(t);      setPage(1); };
  const handlePageSize  = (e: ChangeEvent<HTMLSelectElement>) => { setPageSize(Number(e.target.value)); setPage(1); };

  const resetFilters = () => {
    setFilterMarket('all');
    setFilterRateMin('');
    setFilterRateMax('');
    setFilterVolMin('');
    setPage(1);
  };

  const hasActiveFilter = filterMarket !== 'all' || filterRateMin !== '' || filterRateMax !== '' || filterVolMin !== '';

  const filtered = useMemo(() => {
    return stocks
      .filter(d => {
        const matchSearch =
          (d.itmsNm || '').includes(search) ||
          (d.srtnCd || '').includes(search) ||
          matchesInitial(d.itmsNm || '', search);
        return tab === 'watch' ? matchSearch && d.itemId != null && watchlist.includes(d.itemId) : matchSearch;
      })
      .map(d => ({ ...d, rate: openToClose(d).rate }))
      .filter(d => {
        const market = d.mrktCtg || 'KOSPI';
        if (filterMarket !== 'all' && market !== filterMarket) return false;
        if (filterRateMin !== '' && d.rate < Number(filterRateMin)) return false;
        if (filterRateMax !== '' && d.rate > Number(filterRateMax)) return false;
        if (filterVolMin  !== '' && (d.trqu || 0) < Number(filterVolMin)) return false;
        return true;
      })
      .sort((a, b) => {
        let av = a[sortKey as keyof StockRow], bv = b[sortKey as keyof StockRow];
        if (typeof av === 'string') av = av.toLowerCase();
        if (typeof bv === 'string') bv = bv.toLowerCase();
        if (av === undefined || bv === undefined) return 0; // JS 비교와 같은 결과(undefined 는 항상 false)
        if (av < bv) return sortDir === 'asc' ? -1 : 1;
        if (av > bv) return sortDir === 'asc' ?  1 : -1;
        return 0;
      });
  }, [stocks, watchlist, tab, search, filterMarket, filterRateMin, filterRateMax, filterVolMin, sortKey, sortDir]);

  const totalPages = Math.ceil(filtered.length / pageSize);
  // 관심종목 해제 등으로 목록이 줄면 현재 페이지가 끝을 넘을 수 있다.
  const page = Math.min(rawPage, Math.max(1, totalPages));

  const paginated = useMemo(() => {
    return filtered.slice((page - 1) * pageSize, page * pageSize);
  }, [filtered, page, pageSize]);

  const flashMap = usePriceFlash(paginated);

  const getPageNumbers = () => {
    const delta = 2;
    const left  = Math.max(1, page - delta);
    const right = Math.min(totalPages, page + delta);
    const pages: number[] = [];
    for (let i = left; i <= right; i++) pages.push(i);
    return pages;
  };

  return (
    <div className={styles['table-box']}>

      <div className={styles['table-toolbar']}>
        <div className={styles['table-toolbar-left']}>
          <div className={styles['stock-tab-group']} role="tablist" aria-label="종목 목록">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'all'}
              className={`${styles['stock-tab-btn']} ${tab === 'all' ? styles.active : ''}`}
              onClick={() => handleTabChange('all')}>
              전체
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'watch'}
              className={`${styles['stock-tab-btn']} ${tab === 'watch' ? styles.active : ''}`}
              onClick={() => handleTabChange('watch')}>
              관심종목 ★
            </button>
          </div>
          <button
            type="button"
            className={`${styles['filter-toggle-btn']} ${filterOpen ? styles.active : ''} ${hasActiveFilter ? styles['has-filter'] : ''}`}
            aria-expanded={filterOpen}
            aria-controls="stock-filter-panel"
            onClick={() => setFilterOpen(p => !p)}>
            필터{hasActiveFilter ? ' ●' : ''}
          </button>
        </div>
        <div className={styles['table-toolbar-right']}>
          <button
            type="button"
            className={styles['csv-export-btn']}
            onClick={() => exportCSV(filtered)}
            title="현재 목록 CSV 다운로드">
            <svg viewBox="0 0 16 16" width="11" height="11" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M8 2v9"/>
              <path d="M4.5 7.5 8 11l3.5-3.5"/>
              <path d="M2.5 13.5h11"/>
            </svg>
            CSV
          </button>
          <div className={styles['page-size-wrap']}>
            <span className={styles['page-size-label']}>페이지당</span>
            <select
              aria-label="페이지당 표시 개수"
              className={styles['page-size-select']}
              value={pageSize}
              onChange={handlePageSize}>
              {PAGE_SIZE_OPTIONS.map(n => (
                <option key={n} value={n}>{n}개</option>
              ))}
            </select>
          </div>
          <AutocompleteSearch
            stocks={stocks}
            value={search}
            onChange={handleSearch}
          />
        </div>
      </div>

      {filterOpen && (
        <div id="stock-filter-panel" className={styles['filter-panel']}>
          <div className={styles['filter-panel-inner']}>
            <div className={styles['filter-group']}>
              <label className={styles['filter-label']}>시장</label>
              <div className={styles['filter-btn-group']}>
                {['all', 'KOSPI', 'KOSDAQ'].map(m => (
                  <button
                    type="button"
                    key={m}
                    className={`${styles['filter-chip']} ${filterMarket === m ? styles.active : ''}`}
                    onClick={() => { setFilterMarket(m); setPage(1); }}>
                    {m === 'all' ? '전체' : m}
                  </button>
                ))}
              </div>
            </div>
            <div className={styles['filter-group']}>
              <label className={styles['filter-label']}>등락률 (%)</label>
              <div className={styles['filter-range']}>
                <input
                  type="number"
                  aria-label="최소 등락률"
                  className={styles['filter-input']}
                  placeholder="최소"
                  value={filterRateMin}
                  onChange={e => { setFilterRateMin(e.target.value); setPage(1); }}
                />
                <span className={styles['filter-range-sep']}>~</span>
                <input
                  type="number"
                  aria-label="최대 등락률"
                  className={styles['filter-input']}
                  placeholder="최대"
                  value={filterRateMax}
                  onChange={e => { setFilterRateMax(e.target.value); setPage(1); }}
                />
              </div>
            </div>
            <div className={styles['filter-group']}>
              <label className={styles['filter-label']}>거래량 최소</label>
              <input
                type="number"
                aria-label="최소 거래량"
                className={`${styles['filter-input']} ${styles.wide}`}
                placeholder="예: 100000"
                value={filterVolMin}
                onChange={e => { setFilterVolMin(e.target.value); setPage(1); }}
              />
            </div>
            {hasActiveFilter && (
              <button type="button" className={styles['filter-reset-btn']} onClick={resetFilters}>초기화</button>
            )}
          </div>
        </div>
      )}

      <StockTableRows
        rows={paginated}
        tab={tab}
        watchlist={watchlist}
        flashMap={flashMap}
        sortKey={sortKey}
        sortDir={sortDir}
        onSort={handleSort}
        onRowClick={onRowClick}
        onToggleWatch={onToggleWatch}
      />

      {filtered.length > 0 && (
        <div className={styles['table-footer']}>
          <span className={styles['table-count']}>
            총 {filtered.length}개 ·&nbsp;
            {(page - 1) * pageSize + 1}–{Math.min(page * pageSize, filtered.length)} 표시
          </span>
          <nav className={styles.pagination} aria-label="종목 목록 페이지">
            <button type="button" aria-label="첫 페이지" className={styles['page-btn']} onClick={() => setPage(1)} disabled={page === 1}>«</button>
            <button type="button" aria-label="이전 페이지" className={styles['page-btn']} onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>‹</button>
            {getPageNumbers().map(n => (
              <button type="button" key={n} aria-label={`${n} 페이지`} aria-current={n === page ? 'page' : undefined} className={`${styles['page-btn']} ${n === page ? styles.active : ''}`} onClick={() => setPage(n)}>{n}</button>
            ))}
            <button type="button" aria-label="다음 페이지" className={styles['page-btn']} onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}>›</button>
            <button type="button" aria-label="마지막 페이지" className={styles['page-btn']} onClick={() => setPage(totalPages)} disabled={page === totalPages}>»</button>
          </nav>
        </div>
      )}
    </div>
  );
}
