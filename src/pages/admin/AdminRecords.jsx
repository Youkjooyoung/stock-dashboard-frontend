import { useEffect, useMemo, useState } from 'react';
import api from '../../api/axiosInstance';
import { useToast } from '../../hooks/useToast';
import { maskEmail } from '../../utils/maskEmail';
import { FilterChips, Pager, SearchBox, TableState } from './AdminUi';
import { PER_PAGE, formatDate, pageCount, paginate } from './adminList';
import styles from '../../styles/pages/AdminPage.module.css';

const field = (o, ...keys) => keys.map(k => o[k]).find(v => v != null) ?? '';

// 목표가 알림·AI 채팅 이력: 같은 모양(필터 + 검색 + 표)의 읽기 전용 목록.
function useAdminList(url, map) {
  const { showToast } = useToast();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const load = () => {
    setLoading(true);
    api.get(url)
      .then(r => setRows(r.data.map(map)))
      .catch(() => showToast('목록을 불러오지 못했습니다.', 'error'))
      .finally(() => setLoading(false));
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(load, []);
  return { rows, loading, load };
}

function Head({ title, sub, onRefresh }) {
  return (
    <div className={styles.pageHead}>
      <div>
        <h1 className={styles.pageTitle}>{title}</h1>
        <p className={styles.pageSub}>{sub}</p>
      </div>
      <button type="button" className={styles.btn} onClick={onRefresh}>새로고침</button>
    </div>
  );
}

export function AdminAlerts() {
  const { rows, loading, load } = useAdminList('/admin/alerts', a => ({
    id: field(a, 'alertId', 'ALERT_ID'),
    userId: field(a, 'userId', 'USER_ID'),
    stock: field(a, 'stockName', 'STOCK_NAME'),
    ticker: field(a, 'ticker', 'TICKER'),
    price: Number(field(a, 'targetPrice', 'TARGET_PRICE')) || 0,
    above: field(a, 'alertType', 'ALERT_TYPE') === 'ABOVE',
    sent: field(a, 'isTriggered', 'IS_TRIGGERED') === 'Y',
    createdAt: field(a, 'createdAt', 'CREATED_AT'),
  }));
  const [filter, setFilter] = useState('ALL');
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);

  const list = useMemo(() => {
    const k = q.trim().toLowerCase();
    return rows
      .filter(r => filter === 'ALL' || (filter === 'SENT') === r.sent)
      .filter(r => !k || `${r.stock} ${r.ticker} ${r.userId}`.toLowerCase().includes(k));
  }, [rows, filter, q]);

  return (
    <div className={styles.stack}>
      <Head title="목표가 알림" sub={`등록된 알림 ${rows.length.toLocaleString()}개`} onRefresh={load} />
      <div className={styles.toolbar}>
        <FilterChips
          label="알림 상태"
          options={[
            { value: 'ALL', label: '전체', count: rows.length },
            { value: 'WAIT', label: '대기 중', count: rows.filter(r => !r.sent).length },
            { value: 'SENT', label: '도달(발송됨)', count: rows.filter(r => r.sent).length },
          ]}
          value={filter}
          onChange={v => { setFilter(v); setPage(1); }} />
        <SearchBox label="알림 검색" placeholder="종목명 · 코드 · 사용자 ID" value={q} onChange={v => { setQ(v); setPage(1); }} />
      </div>
      <section className={styles.tableCard}>
        <TableState loading={loading} empty={list.length === 0 && '조건에 맞는 알림이 없습니다.'}>
          <div className={styles.tableScroll}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">ID</th>
                  <th scope="col">사용자 ID</th>
                  <th scope="col">종목</th>
                  <th scope="col" className={styles.right}>목표가</th>
                  <th scope="col">조건</th>
                  <th scope="col">상태</th>
                  <th scope="col">등록일</th>
                </tr>
              </thead>
              <tbody>
                {paginate(list, page).map(r => (
                  <tr key={r.id}>
                    <td className={styles.muted}>{r.id}</td>
                    <td>{r.userId}</td>
                    <td><span className={styles.strong}>{r.stock}</span> <span className={styles.muted}>{r.ticker}</span></td>
                    <td className={`${styles.right} ${styles.mono}`}>{r.price.toLocaleString()}원</td>
                    <td className={r.above ? styles.up : styles.down}>{r.above ? '이상 ▲' : '이하 ▼'}</td>
                    <td><span className={`${styles.state} ${r.sent ? styles.stateOk : ''}`}>{r.sent ? '도달' : '대기 중'}</span></td>
                    <td>{formatDate(r.createdAt)}</td>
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

export function AdminChats() {
  const { rows, loading, load } = useAdminList('/admin/chats', c => ({
    id: field(c, 'msgId', 'MSG_ID'),
    email: field(c, 'userEmail', 'USER_EMAIL'),
    ticker: field(c, 'ticker', 'TICKER'),
    content: field(c, 'content', 'CONTENT'),
    createdAt: field(c, 'createdAt', 'CREATED_AT'),
  }));
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);

  const list = useMemo(() => {
    const k = q.trim().toLowerCase();
    return rows.filter(r => !k || `${r.content} ${r.ticker}`.toLowerCase().includes(k));
  }, [rows, q]);

  return (
    <div className={styles.stack}>
      <Head title="AI 채팅 이력" sub={`기록 ${rows.length.toLocaleString()}건 · 이메일은 가려서 보여 줍니다`} onRefresh={load} />
      <div className={styles.toolbar}>
        <SearchBox label="채팅 검색" placeholder="내용 · 종목코드" value={q} onChange={v => { setQ(v); setPage(1); }} />
      </div>
      <section className={styles.tableCard}>
        <TableState loading={loading} empty={list.length === 0 && '조건에 맞는 기록이 없습니다.'}>
          <div className={styles.tableScroll}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">ID</th>
                  <th scope="col">사용자</th>
                  <th scope="col">종목</th>
                  <th scope="col">내용</th>
                  <th scope="col">일시</th>
                </tr>
              </thead>
              <tbody>
                {paginate(list, page).map(r => (
                  <tr key={r.id}>
                    <td className={styles.muted}>{r.id}</td>
                    <td>{r.email ? maskEmail(r.email) : '익명'}</td>
                    <td className={styles.mono}>{r.ticker || '전체'}</td>
                    <td className={styles.truncate} title={r.content}>{r.content}</td>
                    <td>{formatDate(r.createdAt, true)}</td>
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
