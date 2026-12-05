import { useEffect, useMemo, useState } from 'react';
import api from '../../api/axiosInstance';
import { useToast } from '../../hooks/useToast';
import { maskEmail } from '../../utils/maskEmail';
import { FilterChips, Pager, SearchBox, TableState } from './AdminUi';
import { PER_PAGE, formatDate, pageCount, paginate } from './adminList';
import styles from '../../styles/pages/AdminPage.module.css';

const isLocked = u => u.accountLocked === 'Y';
const isUnverified = u => u.emailVerified !== 'Y';
const FILTERS = {
  ALL: () => true,
  ADMIN: u => u.role === 'ADMIN',
  LOCKED: isLocked,
  UNVERIFIED: isUnverified,
};

function stateOf(u) {
  if (isLocked(u)) return { label: '잠김', cls: styles.stateBad };
  if (isUnverified(u)) return { label: '이메일 미인증', cls: styles.stateWarn };
  return { label: '정상', cls: styles.stateOk };
}

export default function AdminUsers({ initialFilter = 'ALL' }) {
  const { showToast } = useToast();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState(initialFilter);
  const [q, setQ] = useState('');
  const [page, setPage] = useState(1);
  const [selectedId, setSelectedId] = useState(null);

  const load = () => {
    setLoading(true);
    api.get('/admin/users')
      .then(r => setUsers(r.data))
      .catch(() => showToast('회원 목록을 불러오지 못했습니다.', 'error'))
      .finally(() => setLoading(false));
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(load, []);

  const list = useMemo(() => {
    const k = q.trim().toLowerCase();
    return users
      .filter(FILTERS[filter])
      .filter(u => !k || [u.email, u.name, u.nickname].some(v => (v || '').toLowerCase().includes(k)))
      .sort((a, b) => (a.userId ?? 0) - (b.userId ?? 0));
  }, [users, filter, q]);

  const selected = users.find(u => u.userId === selectedId) || null;
  const options = [
    { value: 'ALL', label: '전체', count: users.length },
    { value: 'ADMIN', label: '관리자', count: users.filter(FILTERS.ADMIN).length },
    { value: 'LOCKED', label: '잠김', count: users.filter(isLocked).length },
    { value: 'UNVERIFIED', label: '이메일 미인증', count: users.filter(isUnverified).length },
  ];

  const run = async (request, okMessage) => {
    try {
      await request();
      if (okMessage) showToast(okMessage, 'success');
      load();
    } catch (err) {
      // 자기 자신·마지막 관리자 권한 변경 같은 것은 서버가 이유와 함께 거부한다.
      showToast(err.response?.data?.message || '처리하지 못했습니다.', 'error');
    }
  };

  const unlock = u => window.confirm('이 계정의 잠금을 해제할까요?')
    && run(() => api.post(`/admin/users/${u.userId}/unlock`), '잠금을 해제했습니다.');
  const resend = u => run(() => api.post(`/admin/users/${u.userId}/resend-verify`), '인증 메일을 다시 보냈습니다.');
  const toggleRole = u => {
    const next = u.role === 'ADMIN' ? '일반' : '관리자';
    return window.confirm(`이 회원의 권한을 ${next}(으)로 바꿀까요?`)
      && run(() => api.post(`/admin/users/${u.userId}/role`), '권한을 바꿨습니다.');
  };

  return (
    <div className={styles.stack}>
      <div className={styles.pageHead}>
        <div>
          <h1 className={styles.pageTitle}>회원 관리</h1>
          <p className={styles.pageSub}>이메일은 가운데를 가려서 보여 줍니다. 전체 주소는 회원을 선택했을 때만 보입니다.</p>
        </div>
        <button type="button" className={styles.btn} onClick={load}>새로고침</button>
      </div>

      <div className={styles.toolbar}>
        <FilterChips label="회원 필터" options={options} value={filter} onChange={v => { setFilter(v); setPage(1); }} />
        <SearchBox label="회원 검색" placeholder="이메일 · 이름 · 닉네임" value={q} onChange={v => { setQ(v); setPage(1); }} />
      </div>

      <section className={styles.tableCard}>
        <TableState loading={loading} empty={list.length === 0 && '조건에 맞는 회원이 없습니다.'}>
          <div className={styles.tableScroll}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">ID</th>
                  <th scope="col">이메일</th>
                  <th scope="col">이름 / 닉네임</th>
                  <th scope="col">가입일</th>
                  <th scope="col">권한</th>
                  <th scope="col">상태</th>
                  <th scope="col" className={styles.right}>관리</th>
                </tr>
              </thead>
              <tbody>
                {paginate(list, page).map(u => {
                  const st = stateOf(u);
                  return (
                    <tr key={u.userId} aria-selected={u.userId === selectedId} className={u.userId === selectedId ? styles.rowSelected : ''}>
                      <td className={styles.muted}>{u.userId}</td>
                      <td className={styles.strong}>{maskEmail(u.email)}</td>
                      <td>{u.name || '-'} / {u.nickname || '-'}</td>
                      <td>{formatDate(u.createdAt)}</td>
                      <td><span className={u.role === 'ADMIN' ? styles.badgeAdmin : styles.badge}>{u.role === 'ADMIN' ? '관리자' : '일반'}</span></td>
                      <td><span className={`${styles.state} ${st.cls}`}>{st.label}</span></td>
                      <td className={styles.right}>
                        <button type="button" className={styles.btnSm} onClick={() => {
                          setSelectedId(u.userId === selectedId ? null : u.userId);
                          // 패널이 표 아래(화면 밖)에 열리므로 그리고 나서 보이는 곳으로 옮긴다
                          requestAnimationFrame(() => document.getElementById('admin-user-panel')?.scrollIntoView({ block: 'nearest' }));
                        }}>
                          {u.userId === selectedId ? '닫기' : '관리'}
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <Pager page={page} total={pageCount(list)} count={list.length} perPage={PER_PAGE} onChange={setPage} />
        </TableState>
      </section>

      {selected && (
        <section id="admin-user-panel" className={`${styles.card} ${styles.actionPanel}`} aria-label="선택한 회원 관리">
          <div>
            <p className={styles.cardTitle}>ID {selected.userId} · {selected.email}</p>
            <p className={styles.pageSub}>{stateOf(selected).label} · 가입 {formatDate(selected.createdAt)}</p>
          </div>
          <div className={styles.actionButtons}>
            {isLocked(selected) && <button type="button" className={styles.btnPrimary} onClick={() => unlock(selected)}>잠금 해제</button>}
            {isUnverified(selected) && <button type="button" className={styles.btn} onClick={() => resend(selected)}>인증 메일 다시 보내기</button>}
            <button type="button" className={styles.btn} onClick={() => toggleRole(selected)}>
              {selected.role === 'ADMIN' ? '일반 회원으로 변경' : '관리자로 변경'}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
