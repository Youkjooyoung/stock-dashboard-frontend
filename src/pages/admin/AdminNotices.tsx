import { useState, type FormEvent } from 'react';
import api from '../../api/axiosInstance';
import { QUERY_KEYS, useNotices } from '../../hooks/useQueries';
import { useAdminRun } from './adminQueries';
import { TableState } from './AdminUi';
import { formatDate } from './adminList';
import ImagePicker from '../../components/ImagePicker';
import ImageGallery from '../../components/ImageGallery';
import { buildFormData, UPLOAD_CONFIG } from '../../utils/contentImages';
import styles from '../../styles/pages/AdminPage.module.css';
import detail from '../../styles/pages/AdminDetail.module.css';
import type { Notice, UploadedImage } from '../../types';

interface Form { noticeId: number | null; title: string; content: string; pinned: boolean; kept: UploadedImage[] }
const EMPTY: Form = { noticeId: null, title: '', content: '', pinned: false, kept: [] };
const PANEL_ID = 'admin-notice-panel';

/** 관리자 공지사항: 목록·내용 보기·작성·수정(이미지 포함)·삭제·고정. 자동화(RPA)가 올린 글은 "자동 안내"로 보인다. */
export default function AdminNotices() {
  // 헤더 공지 알림과 같은 쿼리를 쓴다. 바꾸면 헤더 목록도 함께 새로 받는다.
  const { data: notices = [], isLoading, isError, refetch }: { data?: Notice[]; isLoading: boolean; isError: boolean; refetch: () => unknown } = useNotices();
  const run = useAdminRun(QUERY_KEYS.notices);
  const [form, setForm] = useState<Form>(EMPTY);
  const [files, setFiles] = useState<File[]>([]);
  const [saving, setSaving] = useState(false);
  const [viewId, setViewId] = useState<number | null>(null);
  const viewing = notices.find(n => n.noticeId === viewId) ?? null;

  const reset = () => { setForm(EMPTY); setFiles([]); };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const fields = { title: form.title, content: form.content, pinned: form.pinned };
    // 수정할 때는 남길 기존 이미지를 빠짐없이 보낸다(안 보내면 서버가 모두 지운다)
    const ok = await run(
      () => form.noticeId
        ? api.put(`/admin/notices/${form.noticeId}`, buildFormData(fields, files, form.kept.map(i => i.imageId)), UPLOAD_CONFIG)
        : api.post('/admin/notices', buildFormData(fields, files), UPLOAD_CONFIG),
      form.noticeId ? '공지사항을 수정했습니다.' : '공지사항을 올렸습니다.',
      '저장하지 못했습니다.');
    if (ok) reset();
    setSaving(false);
  };

  const startEdit = (n: Notice) => {
    setForm({ noticeId: n.noticeId, title: n.title, content: n.content, pinned: n.pinned === 'Y', kept: n.images ?? [] });
    setFiles([]);
  };

  const remove = async (n: Notice) => {
    if (!window.confirm(`"${n.title}" 공지를 삭제할까요?`)) return;
    const ok = await run(() => api.delete(`/admin/notices/${n.noticeId}`), '공지사항을 삭제했습니다.', '삭제하지 못했습니다.');
    if (ok && form.noticeId === n.noticeId) reset();
    if (ok && viewId === n.noticeId) setViewId(null);
  };

  const toggleView = (n: Notice) => {
    setViewId(viewId === n.noticeId ? null : n.noticeId);
    requestAnimationFrame(() => document.getElementById(PANEL_ID)?.scrollIntoView({ block: 'nearest' }));
  };

  return (
    <div className={styles.stack}>
      <div className={styles.pageHead}>
        <div>
          <h1 className={styles.pageTitle}>공지사항</h1>
          <p className={styles.pageSub}>올린 공지는 사용자 화면의 공지사항 탭에 바로 보입니다. 행을 누르면 내용을 봅니다. 자동화가 올린 글은 "자동 안내"로 표시됩니다.</p>
        </div>
        <button type="button" className={styles.btn} onClick={() => refetch()}>새로고침</button>
      </div>

      <form id="admin-notice-form" className={`${styles.card} ${styles.stack}`} onSubmit={save} aria-label={form.noticeId ? '공지 수정' : '새 공지'}>
        <h2 className={styles.cardTitle}>{form.noticeId ? '공지 수정' : '새 공지'}</h2>
        <label className={styles.field}>
          <span>제목</span>
          <input className={styles.input} value={form.title} maxLength={100} onChange={e => setForm({ ...form, title: e.target.value })} />
        </label>
        <label className={styles.field}>
          <span>내용</span>
          <textarea className={styles.textarea} rows={6} maxLength={5000} value={form.content} onChange={e => setForm({ ...form, content: e.target.value })} />
        </label>
        <ImagePicker files={files} onFilesChange={setFiles} kept={form.kept}
          onRemoveKept={id => setForm({ ...form, kept: form.kept.filter(i => i.imageId !== id) })} disabled={saving} />
        <div className={styles.collectControls}>
          <label className={styles.check}>
            <input type="checkbox" checked={form.pinned} onChange={e => setForm({ ...form, pinned: e.target.checked })} />
            맨 위에 고정
          </label>
          {form.noticeId && <button type="button" className={styles.btn} onClick={reset}>취소</button>}
          <button type="submit" className={styles.btnPrimary} disabled={saving || !form.title.trim() || !form.content.trim()}>
            {saving ? '저장 중…' : form.noticeId ? '수정 저장' : '공지 올리기'}
          </button>
        </div>
      </form>

      <section className={styles.tableCard}>
        <TableState loading={isLoading} error={isError} onRetry={refetch} empty={notices.length === 0 && '등록된 공지사항이 없습니다.'}>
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
                  <tr key={n.noticeId} className={`${detail.clickable} ${viewId === n.noticeId ? styles.rowSelected : ''}`} onClick={() => toggleView(n)}>
                    <td className={styles.strong}>
                      {n.pinned === 'Y' && <span className={styles.badge}>고정</span>}{' '}
                      <button type="button" className={detail.titleButton} aria-expanded={viewId === n.noticeId} aria-controls={PANEL_ID}
                        onClick={e => { e.stopPropagation(); toggleView(n); }}>
                        {n.title}
                      </button>
                    </td>
                    <td>{n.source === 'SYSTEM' ? '자동 안내' : '관리자'}</td>
                    <td>{formatDate(n.createdAt)}</td>
                    <td className={styles.right}>
                      <span className={styles.actionButtons}>
                        <button type="button" className={styles.btnSm} onClick={e => { e.stopPropagation(); startEdit(n); }}>수정</button>
                        <button type="button" className={styles.btnSm} onClick={e => { e.stopPropagation(); remove(n); }}>삭제</button>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </TableState>
      </section>

      {viewing && (
        <section id={PANEL_ID} className={`${styles.card} ${styles.stack}`} aria-label={`공지 내용: ${viewing.title}`}>
          <div>
            <h2 className={styles.cardTitle}>{viewing.title}</h2>
            <p className={detail.meta}>
              {viewing.pinned === 'Y' ? '맨 위 고정' : '고정 안 함'} · {viewing.source === 'SYSTEM' ? '자동 안내' : '관리자'} · 등록 {formatDate(viewing.createdAt, true)}
            </p>
          </div>
          <p className={styles.prewrap}>{viewing.content}</p>
          <ImageGallery images={viewing.images} label="공지 이미지" onExpired={refetch} />
          <div className={styles.collectControls}>
            <button type="button" className={styles.btn} onClick={() => setViewId(null)}>닫기</button>
            <button type="button" className={styles.btnPrimary} onClick={() => { startEdit(viewing); document.getElementById('admin-notice-form')?.scrollIntoView({ block: 'start' }); }}>수정</button>
          </div>
        </section>
      )}
    </div>
  );
}
