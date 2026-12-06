import { useStockPrices } from '../../hooks/useQueries';
import { serverMessage } from '../../api/axiosInstance';
import { useAdminQuery } from './adminQueries';
import { formatBasDt, latestBasDt } from '../../utils/marketStatus';
import styles from '../../styles/pages/AdminPage.module.css';

export default function AdminStats({ onGo }) {
  const { data: stats = null, error: statsError, refetch: refetchStats } = useAdminQuery('/admin/stats');
  const { data: top = [], error: topError, refetch: refetchTop } = useAdminQuery('/admin/watchlist/top');
  const { data: bulk = null, error: bulkError, refetch: refetchBulk } = useAdminQuery('/stock/collect/history/status');
  const loadError = statsError || topError || bulkError;
  const { data: prices = [] } = useStockPrices();
  const load = () => { refetchStats(); refetchTop(); refetchBulk(); };

  const total = stats?.totalUsers ?? 0;
  const verified = stats?.verifiedUsers ?? 0;
  const locked = stats?.lockedUsers ?? 0;
  const unverified = Math.max(0, total - verified);
  const basDt = formatBasDt(latestBasDt(prices));
  const bulkPct = bulk?.total ? Math.round((bulk.current / bulk.total) * 100) : 0;

  const kpis = [
    { label: '전체 회원', value: stats ? total : '-', sub: '탈퇴 보류 제외' },
    { label: '오늘 가입', value: stats?.todaySignups ?? '-', sub: '한국 시간 기준' },
    { label: '이메일 인증', value: stats ? `${verified} / ${total}` : '-', sub: `미인증 ${unverified}명` },
    { label: '잠긴 계정', value: stats ? locked : '-', sub: locked > 0 ? '확인 필요' : '없음', danger: locked > 0 },
  ];

  return (
    <div className={styles.stack}>
      <div className={styles.pageHead}>
        <div>
          <h1 className={styles.pageTitle}>대시보드 통계</h1>
          <p className={styles.pageSub}>{basDt ? `시세 기준일 ${basDt} · ` : ''}화면을 연 시각 기준</p>
        </div>
        <button type="button" className={styles.btn} onClick={load}>새로고침</button>
      </div>
      {loadError && <p className={styles.empty} role="alert">{serverMessage(loadError) || '통계 일부를 불러오지 못했습니다.'}</p>}

      <section className={styles.kpiGrid} aria-label="회원 지표">
        {kpis.map(k => (
          <div key={k.label} className={styles.card}>
            <p className={styles.kpiLabel}>{k.label}</p>
            <p className={styles.kpiValue}>{k.value}</p>
            <p className={`${styles.kpiSub} ${k.danger ? styles.danger : ''}`}>{k.sub}</p>
          </div>
        ))}
      </section>

      <div className={styles.twoCol}>
        <section className={styles.card}>
          <h2 className={styles.cardTitle}>시세 데이터 상태</h2>
          <dl className={styles.facts}>
            <dt>최근 기준일</dt><dd>{basDt || '-'}</dd>
            <dt>시세 종목</dt><dd>{prices.length.toLocaleString()}개</dd>
            <dt>매일 수집</dt><dd>평일 11:00 최근 5영업일 보완</dd>
          </dl>
          <div className={styles.progressBox}>
            <div className={styles.progressHead}>
              <span>과거 시세 일괄 수집</span>
              <span>{bulk?.status === 'running' ? `${bulk.current.toLocaleString()} / ${bulk.total.toLocaleString()} (${bulkPct}%)` : bulk?.status === 'done' ? '완료' : '대기'}</span>
            </div>
            <div className={styles.progressBar}><div style={{ width: `${bulk?.status === 'done' ? 100 : bulkPct}%` }} /></div>
            <button type="button" className={styles.linkBtn} onClick={() => onGo('stocks')}>종목 관리에서 보기 →</button>
          </div>
        </section>

        <section className={styles.card}>
          <h2 className={styles.cardTitle}>관심종목 TOP 5</h2>
          {top.length === 0 ? (
            <p className={styles.empty}>관심종목으로 담긴 종목이 아직 없습니다.</p>
          ) : (
            <ol className={styles.rankList}>
              {top.map((t, i) => (
                <li key={t.ticker}>
                  <span className={styles.rankNo}>{i + 1}</span>
                  <span className={styles.rankName}>{t.name} <span className={styles.muted}>{t.ticker}</span></span>
                  <span>{t.cnt}명</span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      <section className={styles.card}>
        <h2 className={styles.cardTitle}>확인이 필요한 항목</h2>
        <ul className={styles.todoList}>
          <li>
            <span>잠긴 계정 <b>{locked}</b>개</span>
            <button type="button" className={styles.linkBtn} onClick={() => onGo('users', 'LOCKED')}>회원 관리 →</button>
          </li>
          <li>
            <span>이메일 미인증 계정 <b>{unverified}</b>개</span>
            <button type="button" className={styles.linkBtn} onClick={() => onGo('users', 'UNVERIFIED')}>회원 관리 →</button>
          </li>
        </ul>
      </section>
    </div>
  );
}
