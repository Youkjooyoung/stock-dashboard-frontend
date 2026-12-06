import { serverMessage } from '../../api/axiosInstance';
import styles from '../../styles/pages/AdminPage.module.css';

// 관리자 화면들이 같이 쓰는 필터 칩·검색창·페이지 버튼·빈 화면.

export function FilterChips({ label, options, value, onChange }) {
  return (
    <div className={styles.chips} role="group" aria-label={label}>
      {options.map(o => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          className={`${styles.chip} ${value === o.value ? styles.chipActive : ''}`}
          onClick={() => onChange(o.value)}>
          {o.label}
          {o.count != null && <span className={styles.chipCount}>{o.count}</span>}
        </button>
      ))}
    </div>
  );
}

export function SearchBox({ label, placeholder, value, onChange }) {
  return (
    <label className={styles.search}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <circle cx="11" cy="11" r="7" /><path d="M20 20l-3.5-3.5" />
      </svg>
      <span className={styles.srOnly}>{label}</span>
      <input type="search" placeholder={placeholder} value={value} onChange={e => onChange(e.target.value)} />
    </label>
  );
}

export function Pager({ page: rawPage, total, count, perPage, onChange }) {
  if (count === 0) return null;
  const page = Math.min(rawPage, total);
  const from = (page - 1) * perPage + 1;
  const to = Math.min(page * perPage, count);
  return (
    <nav className={styles.pager} aria-label="페이지">
      <span>{from.toLocaleString()}–{to.toLocaleString()} / {count.toLocaleString()}</span>
      <span className={styles.pagerButtons}>
        <button type="button" aria-label="이전 페이지" disabled={page <= 1} onClick={() => onChange(page - 1)}>‹</button>
        <span className={styles.pagerNow}>{page} / {total}</span>
        <button type="button" aria-label="다음 페이지" disabled={page >= total} onClick={() => onChange(page + 1)}>›</button>
      </span>
    </nav>
  );
}

// 불러오기 실패를 '결과 없음'과 구분해 보여 주고 다시 시도할 수 있게 한다.
export function TableState({ loading, error, onRetry, empty, children }) {
  if (loading) return <p className={styles.empty}>불러오는 중입니다…</p>;
  if (error) {
    return (
      <p className={styles.empty} role="alert">
        {serverMessage(error) || '목록을 불러오지 못했습니다.'}{' '}
        {onRetry && <button type="button" className={styles.btnSm} onClick={onRetry}>다시 시도</button>}
      </p>
    );
  }
  if (empty) return <p className={styles.empty}>{empty}</p>;
  return children;
}
