import { useEffect, useState } from 'react';
import api from '../../api/axiosInstance';
import { useToast } from '../../hooks/useToast';
import { maskEmail } from '../../utils/maskEmail';
import { FilterChips, TableState } from './AdminUi';
import { formatDate } from './adminList';
import styles from '../../styles/pages/AdminPage.module.css';

/** 관리자 1:1 문의: 상태 필터·답변. 나중에 자동화(RPA)가 분류·답변 초안을 만들 자리. */
export default function AdminInquiries() {
  const { showToast } = useToast();
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('OPEN');
  const [selected, setSelected] = useState(null);
  const [answer, setAnswer] = useState('');

  const load = (s = status) => {
    setLoading(true);
    api.get('/admin/inquiries', { params: s === 'ALL' ? {} : { status: s } })
      .then(r => setRows(r.data))
      .catch(() => showToast('문의를 불러오지 못했습니다.', 'error'))
      .finally(() => setLoading(false));
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => load(status), [status]);

  const open = (q) => {
    setSelected(q);
    setAnswer(q.answer || '');
    // 답변 폼이 표 아래(화면 밖)에 열리므로 그리고 나서 보이는 곳으로 옮긴다
    requestAnimationFrame(() => document.getElementById('admin-inquiry-panel')?.scrollIntoView({ block: 'nearest' }));
  };

  const submit = async (e) => {
    e.preventDefault();
    try {
      await api.post(`/admin/inquiries/${selected.inquiryId}/answer`, { answer });
      showToast('답변을 저장했습니다.', 'success');
      setSelected(null);
      load();
    } catch (err) {
      showToast(err.response?.data?.message || '답변을 저장하지 못했습니다.', 'error');
    }
  };

  return (
    <div className={styles.stack}>
      <div className={styles.pageHead}>
        <div>
          <h1 className={styles.pageTitle}>1:1 문의</h1>
          <p className={styles.pageSub}>이메일은 가려서 보여 줍니다. 답변은 사용자의 계정 설정 › 1:1 문의에 바로 보입니다.</p>
        </div>
        <button type="button" className={styles.btn} onClick={() => load()}>새로고침</button>
      </div>

      <div className={styles.toolbar}>
        <FilterChips
          label="문의 상태"
          options={[{ value: 'OPEN', label: '답변 대기' }, { value: 'ANSWERED', label: '답변 완료' }, { value: 'ALL', label: '전체' }]}
          value={status}
          onChange={v => { setStatus(v); setSelected(null); }} />
      </div>

      <section className={styles.tableCard}>
        <TableState loading={loading} empty={rows.length === 0 && '해당하는 문의가 없습니다.'}>
          <div className={styles.tableScroll}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">ID</th>
                  <th scope="col">사용자</th>
                  <th scope="col">제목</th>
                  <th scope="col">상태</th>
                  <th scope="col">접수</th>
                  <th scope="col" className={styles.right}>관리</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(q => (
                  <tr key={q.inquiryId} className={selected?.inquiryId === q.inquiryId ? styles.rowSelected : ''}>
                    <td className={styles.muted}>{q.inquiryId}</td>
                    <td>{maskEmail(q.userEmail)}</td>
                    <td className={`${styles.strong} ${styles.truncate}`} title={q.title}>{q.title}</td>
                    <td><span className={`${styles.state} ${q.status === 'ANSWERED' ? styles.stateOk : styles.stateWarn}`}>{q.status === 'ANSWERED' ? '답변 완료' : '답변 대기'}</span></td>
                    <td>{formatDate(q.createdAt, true)}</td>
                    <td className={styles.right}><button type="button" className={styles.btnSm} onClick={() => open(q)}>{q.status === 'ANSWERED' ? '답변 수정' : '답변하기'}</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </TableState>
      </section>

      {selected && (
        <form id="admin-inquiry-panel" className={`${styles.card} ${styles.stack}`} onSubmit={submit} aria-label="문의 답변">
          <div>
            <h2 className={styles.cardTitle}>{selected.title}</h2>
            <p className={styles.pageSub}>{maskEmail(selected.userEmail)} · {formatDate(selected.createdAt, true)}</p>
          </div>
          <p className={styles.prewrap}>{selected.content}</p>
          <label className={styles.field}>
            <span>답변</span>
            <textarea className={styles.textarea} rows={5} maxLength={2000} value={answer} onChange={e => setAnswer(e.target.value)} />
          </label>
          <div className={styles.collectControls}>
            <button type="button" className={styles.btn} onClick={() => setSelected(null)}>닫기</button>
            <button type="submit" className={styles.btnPrimary} disabled={!answer.trim()}>답변 저장</button>
          </div>
        </form>
      )}
    </div>
  );
}
