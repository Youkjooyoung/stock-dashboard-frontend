import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import api from '../../api/axiosInstance';
import { useToast } from '../../hooks/useToast';
import { QUERY_KEYS } from '../../hooks/useQueries';
import { TableState } from './AdminUi';
import { formatDate } from './adminList';
import styles from '../../styles/pages/AdminPage.module.css';

const EMPTY = { noticeId: null, title: '', content: '', pinned: false };

/** 관리자 공지사항: 목록·작성·수정·삭제·고정. 자동화(RPA)가 올린 글은 "자동 안내"로 보인다. */
export default function AdminNotices() {
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(EMPTY);
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoading(true);
    api.get('/notices')
      .then(r => {
        setNotices(r.data);
        queryClient.invalidateQueries({ queryKey: QUERY_KEYS.notices }); // 헤더 공지 목록도 새로 받게
      })
      .catch(() => showToast('공지사항을 불러오지 못했습니다.', 'error'))
      .finally(() => setLoading(false));
  };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(load, []);

  const save = async (e) => {
    e.preventDefault();
    setSaving(true);
    const body = { title: form.title, content: form.content, pinned: form.pinned };
    try {
      if (form.noticeId) await api.put(`/admin/notices/${form.noticeId}`, body);
      else await api.post('/admin/notices', body);
      showToast(form.noticeId ? '공지사항을 수정했습니다.' : '공지사항을 올렸습니다.', 'success');
      setForm(EMPTY);
      load();
    } catch (err) {
      showToast(err.response?.data?.message || '저장하지 못했습니다.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (n) => {
    if (!window.confirm(`"${n.title}" 공지를 삭제할까요?`)) return;
    try {
      await api.delete(`/admin/notices/${n.noticeId}`);
      showToast('공지사항을 삭제했습니다.', 'success');
      if (form.noticeId === n.noticeId) setForm(EMPTY);
      load();
    } catch (err) {
      showToast(err.response?.data?.message || '삭제하지 못했습니다.', 'error');
    }
  };

  return (
    <div className={styles.stack}>
      <div className={styles.pageHead}>
        <div>
          <h1 className={styles.pageTitle}>공지사항</h1>
          <p className={styles.pageSub}>올린 공지는 사용자 화면의 공지사항 탭에 바로 보입니다. 자동화가 올린 글은 "자동 안내"로 표시됩니다.</p>
        </div>
        <button type="button" className={styles.btn} onClick={load}>새로고침</button>
      </div>

      <form className={`${styles.card} ${styles.stack}`} onSubmit={save} aria-label={form.noticeId ? '공지 수정' : '새 공지'}>
        <h2 className={styles.cardTitle}>{form.noticeId ? '공지 수정' : '새 공지'}</h2>
        <label className={styles.field}>
          <span>제목</span>
          <input className={styles.input} value={form.title} maxLength={100} onChange={e => setForm({ ...form, title: e.target.value })} />
        </label>
        <label className={styles.field}>
          <span>내용</span>
          <textarea className={styles.textarea} rows={6} maxLength={5000} value={form.content} onChange={e => setForm({ ...form, content: e.target.value })} />
        </label>
        <div className={styles.collectControls}>
          <label className={styles.check}>
            <input type="checkbox" checked={form.pinned} onChange={e => setForm({ ...form, pinned: e.target.checked })} />
            맨 위에 고정
          </label>
          {form.noticeId && <button type="button" className={styles.btn} onClick={() => setForm(EMPTY)}>취소</button>}
          <button type="submit" className={styles.btnPrimary} disabled={saving || !form.title.trim() || !form.content.trim()}>
            {saving ? '저장 중…' : form.noticeId ? '수정 저장' : '공지 올리기'}
          </button>
        </div>
      </form>

      <section className={styles.tableCard}>
        <TableState loading={loading} empty={notices.length === 0 && '등록된 공지사항이 없습니다.'}>
          <div className={styles.tableScroll}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">제목</th>
                  <th scope="col">구분</th>
                  <th scope="col">등록일</th>
                  <th scope="col" className={styles.right}>관리</th>
                </tr>
              </thead>
              <tbody>
                {notices.map(n => (
                  <tr key={n.noticeId}>
                    <td className={styles.strong}>{n.pinned === 'Y' && <span className={styles.badge}>고정</span>} {n.title}</td>
                    <td>{n.source === 'SYSTEM' ? '자동 안내' : '관리자'}</td>
                    <td>{formatDate(n.createdAt)}</td>
                    <td className={styles.right}>
                      <span className={styles.actionButtons}>
                        <button type="button" className={styles.btnSm} onClick={() => setForm({ noticeId: n.noticeId, title: n.title, content: n.content, pinned: n.pinned === 'Y' })}>수정</button>
                        <button type="button" className={styles.btnSm} onClick={() => remove(n)}>삭제</button>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </TableState>
      </section>
    </div>
  );
}
