import { useMemo, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import api, { serverMessage } from '../../api/axiosInstance';
import { useToast } from '../../hooks/useToast';
import { adminKey, useAdminQuery, useAdminRun } from './adminQueries';
import { toYYYYMMDD } from '../../utils/dateUtils';
import { FilterChips, Pager, SearchBox, TableState } from './AdminUi';
import { PER_PAGE, pageCount, paginate } from './adminList';
import styles from '../../styles/pages/AdminPage.module.css';

const YEARS = [1, 3, 5, 10];
function rangeParams(years) {
  const end = new Date();
  const start = new Date();
  start.setFullYear(start.getFullYear() - years);
  return { startDate: toYYYYMMDD(start), endDate: toYYYYMMDD(end) };
}

// 전 종목 과거 시세 수집. 진행 상태는 서버 메모리에 있어 서버가 다시 시작되면 0으로 돌아간다.
function BulkCollect() {
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const [years, setYears] = useState(1);
  // 수집 중에만 2초마다 진행 상황을 다시 받는다(통계 화면과 같은 쿼리).
  const STATUS_PATH = '/stock/collect/history/status';
  const { data: status = null, error: statusError } = useAdminQuery(STATUS_PATH, undefined, {
    refetchInterval: q => (q.state.data?.status === 'running' ? 2000 : false),
  });

  const start = async (fromIndex = 0) => {
    try {
      await api.post('/stock/collect/history/all', null, { params: { ...rangeParams(years), fromIndex, skipExisting: false } });
      // 서버가 상태를 바꾸기 전에 다시 받아도 폴링이 멈추지 않게 먼저 '수집 중'으로 둔다.
      queryClient.setQueryData(adminKey(STATUS_PATH), s => ({ status: 'running', current: fromIndex, total: s?.total || 0 }));
    } catch (err) {
      showToast(serverMessage(err) || '수집을 시작하지 못했습니다.', 'error');
    }
  };

  const running = status?.status === 'running';
  const pct = status?.total ? Math.round((status.current / status.total) * 100) : 0;
  const canResume = !running && status && status.current > 0 && status.current < status.total;

  return (
    <section className={`${styles.card} ${styles.stack}`} aria-label="과거 시세 수집">
      <div className={styles.pageHead}>
        <div>
          <h2 className={styles.cardTitle}>과거 시세 수집</h2>
          <p className={styles.pageSub}>전 종목의 일별 시세를 공공데이터에서 받아 차트에 씁니다. 이미 있는 날짜는 다시 저장하지 않습니다.</p>
        </div>
        <span className={`${styles.state} ${running ? styles.stateOk : ''}`}>
          {running ? '수집 중' : status?.status === 'done' ? '완료' : '대기'}
        </span>
      </div>

      <div className={styles.progressBox}>
        <div className={styles.progressHead}>
          <span>{running ? '진행 상황' : '마지막 진행'}</span>
          <span>{status?.total ? `${status.current.toLocaleString()} / ${status.total.toLocaleString()} (${pct}%)` : '-'}</span>
        </div>
        <div className={styles.progressBar}><div style={{ width: `${status?.status === 'done' ? 100 : pct}%` }} /></div>
      </div>
      {statusError && <p className={styles.empty} role="alert">{serverMessage(statusError) || '수집 진행 상황을 불러오지 못했습니다.'}</p>}

      <div className={styles.collectControls}>
        <FilterChips
          label="수집 기간"
          options={YEARS.map(y => ({ value: y, label: `${y}년` }))}
          value={years}
          onChange={setYears} />
        {canResume && (
          <button type="button" className={styles.btn} onClick={() => start(status.current)}>
            {status.current.toLocaleString()}번째부터 이어서
          </button>
        )}
        <button type="button" className={styles.btnPrimary} disabled={running} onClick={() => start(0)}>
          {running ? '수집 중에는 시작할 수 없음' : `${years}년치 수집 시작`}
        </button>
      </div>
      <p className={styles.note}>공공데이터 하루 호출 한도를 씁니다. 한도에 걸려 멈추면 다음 날 이어서 수집하십시오.</p>
    </section>
  );
}

const mmdd = basDt => `${basDt.slice(0, 4)}-${basDt.slice(4, 6)}-${basDt.slice(6, 8)}`;

// 수집 누락 점검: 최근 30일 평일별 저장 건수. 나중에 자동화(RPA)가 같은 API로 매일 점검·재수집한다.
function CollectGaps() {
  const { data: rows = [], isLoading: loading, error, refetch } = useAdminQuery('/admin/collect/gaps', { days: 30 });
  const run = useAdminRun();
  const [busy, setBusy] = useState(null);

  const recollect = async (basDt) => {
    setBusy(basDt);
    await run(() => api.post('/stock/collect', null, { params: { basDt } }),
      `${mmdd(basDt)} 시세를 다시 수집했습니다.`, '다시 수집하지 못했습니다.');
    setBusy(null);
  };

  const missing = rows.filter(r => r.missing).length;
  return (
    <section className={`${styles.card} ${styles.stack}`} aria-label="수집 누락 점검">
      <div className={styles.pageHead}>
        <div>
          <h2 className={styles.cardTitle}>수집 누락 점검</h2>
          <p className={styles.pageSub}>최근 30일 평일별 저장 건수입니다. 0건이거나 가장 많은 날의 90% 미만이면 누락으로 표시합니다. 공휴일도 누락으로 보일 수 있습니다.</p>
        </div>
        <span className={`${styles.state} ${missing ? styles.stateWarn : styles.stateOk}`}>{loading ? '확인 중' : missing ? `누락 ${missing}일` : '누락 없음'}</span>
      </div>
      <TableState loading={loading} error={error} onRetry={refetch} empty={rows.length === 0 && '데이터가 없습니다.'}>
        <div className={styles.tableScroll}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th scope="col">날짜</th>
                <th scope="col" className={styles.right}>저장 건수</th>
                <th scope="col" className={styles.right}>비율</th>
                <th scope="col">상태</th>
                <th scope="col" className={styles.right}>관리</th>
              </tr>
            </thead>
            <tbody>
              {rows.map(r => (
                <tr key={r.basDt}>
                  <td className={styles.mono}>{mmdd(r.basDt)}</td>
                  <td className={`${styles.right} ${styles.mono}`}>{Number(r.count).toLocaleString()}</td>
                  <td className={`${styles.right} ${styles.mono}`}>{Math.round(r.ratio * 100)}%</td>
                  <td><span className={`${styles.state} ${r.missing ? styles.stateWarn : styles.stateOk}`}>{r.missing ? '누락' : '정상'}</span></td>
                  <td className={styles.right}>
                    {r.missing && (
                      <button type="button" className={styles.btnSm} disabled={busy !== null} onClick={() => recollect(r.basDt)}>
                        {busy === r.basDt ? '수집 중…' : '이 날짜 다시 수집'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </TableState>
    </section>
  );
}

export default function AdminStocks() {
  const { showToast } = useToast();
  const { data: stocks = [], isLoading: loading, error, refetch } = useAdminQuery('/admin/stocks');
  const [market, setMarket] = useState('ALL');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [collecting, setCollecting] = useState(null);

  const list = useMemo(() => {
    const k = q.trim().toLowerCase();
    return stocks
      .filter(s => market === 'ALL' || s.market === market)
      .filter(s => !k || s.ticker.toLowerCase().includes(k) || s.name.toLowerCase().includes(k))
      .sort((a, b) => a.ticker.localeCompare(b.ticker));
  }, [stocks, market, q]);

  const collectOne = async (s) => {
    setCollecting(s.ticker);
    try {
      const { data } = await api.post(`/stock/prices/${s.ticker}/collect`, null, { params: rangeParams(1) });
      showToast(`${s.name}: ${data}`, 'success');
    } catch (err) {
      showToast(serverMessage(err) || `${s.name} 수집에 실패했습니다.`, 'error');
    } finally {
      setCollecting(null);
    }
  };

  const options = [
    { value: 'ALL', label: '전체', count: stocks.length },
    ...['KOSPI', 'KOSDAQ'].map(m => ({ value: m, label: m, count: stocks.filter(s => s.market === m).length })),
  ];

  return (
    <div className={styles.stack}>
      <div className={styles.pageHead}>
        <div>
          <h1 className={styles.pageTitle}>주식 종목 관리</h1>
          <p className={styles.pageSub}>등록 종목 {stocks.length.toLocaleString()}개</p>
        </div>
        <button type="button" className={styles.btn} onClick={() => refetch()}>새로고침</button>
      </div>

      <BulkCollect />
      <CollectGaps />

      <section className={styles.tableCard}>
        <div className={styles.toolbarInCard}>
          <FilterChips label="시장" options={options} value={market} onChange={v => { setMarket(v); setPage(1); }} />
          <SearchBox label="종목 검색" placeholder="종목명 · 코드" value={q} onChange={v => { setQ(v); setPage(1); }} />
        </div>
        <TableState loading={loading} error={error} onRetry={refetch} empty={list.length === 0 && '조건에 맞는 종목이 없습니다.'}>
          <div className={styles.tableScroll}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">코드</th>
                  <th scope="col">종목명</th>
                  <th scope="col">시장</th>
                  <th scope="col" className={styles.right}>관리</th>
                </tr>
              </thead>
              <tbody>
                {paginate(list, page).map(s => (
                  <tr key={s.ticker}>
                    <td className={styles.mono}>{s.ticker}</td>
                    <td className={styles.strong}>{s.name}</td>
                    <td><span className={styles.badge}>{s.market || '-'}</span></td>
                    <td className={styles.right}>
                      <button type="button" className={styles.btnSm} disabled={collecting !== null} onClick={() => collectOne(s)}>
                        {collecting === s.ticker ? '수집 중…' : '1년치 수집'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pager page={page} total={pageCount(list)} count={list.length} perPage={PER_PAGE} onChange={setPage} />
        </TableState>
      </section>
    </div>
  );
}
