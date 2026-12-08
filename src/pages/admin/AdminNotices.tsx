import { useRef, useState, type FormEvent } from 'react';
import api from '../../api/axiosInstance';
import { QUERY_KEYS, useNotices } from '../../hooks/useQueries';
import { useAdminRun } from './adminQueries';
import { TableState } from './AdminUi';
import { formatDate } from './adminList';
import ImagePicker from '../../components/ImagePicker';
import ContentBody from '../../components/ContentBody';
import Tabs from '../../components/Tabs';
import { buildFormData, UPLOAD_CONFIG } from '../../utils/contentImages';
import { formatNotice, wrapSelection } from '../../utils/noticeFormat';
import styles from '../../styles/pages/AdminPage.module.css';
import detail from '../../styles/pages/AdminDetail.module.css';
import type { Notice, UploadedImage } from '../../types';

interface Form { noticeId: number | null; title: string; content: string; pinned: boolean; kept: UploadedImage[] }
const EMPTY: Form = { noticeId: null, title: '', content: '', pinned: false, kept: [] };
const PANEL_ID = 'admin-notice-panel';
// 본문 강조 버튼: 고른 글자를 표시로 감싼다(문법은 utils/noticeFormat)
const FORMATS = [
  { label: '굵게', before: '**', after: '**' },
  { label: '빨강', before: '{빨강:', after: '}' },
  { label: '민트', before: '{민트:', after: '}' },
];

/**
 * 관리자 공지사항: [공지 목록] 탭(내용 보기·삭제)과 [새 공지/공지 수정] 탭(이미지 포함). 공지가 없으면 작성부터 연다.
 * 자동화(RPA)가 올린 글은 "자동 안내"로 보인다.
 */
export default function AdminNotices() {
  // 헤더 공지 알림과 같은 쿼리를 쓴다. 바꾸면 헤더 목록도 함께 새로 받는다.
  const { data: notices = [], isLoading, error, refetch }: { data?: Notice[]; isLoading: boolean; error: unknown; refetch: () => unknown } = useNotices();
  const run = useAdminRun(QUERY_KEYS.notices);
  const [form, setForm] = useState<Form>(EMPTY);
  const [files, setFiles] = useState<File[]>([]);
  const contentRef = useRef<HTMLTextAreaElement>(null);
  const [saving, setSaving] = useState(false);
  const [viewId, setViewId] = useState<number | null>(null);
  const viewing = notices.find(n => n.noticeId === viewId) ?? null;
  const [view, setView] = useState<'list' | 'write' | null>(null);
  const current = view ?? (isLoading || notices.length ? 'list' : 'write');

  const reset = () => { setForm(EMPTY); setFiles([]); };
  const backToList = () => { reset(); setView('list'); };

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
    if (ok) backToList();
    setSaving(false);
  };

  const applyFormat = (before: string, after: string) => {
    const el = contentRef.current;
    if (!el) return;
    const { value, cursor } = wrapSelection(form.content, el.selectionStart, el.selectionEnd, before, after);
    setForm(f => ({ ...f, content: value }));
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(cursor, cursor); });
  };

  const startEdit = (n: Notice) => {
    setForm({ noticeId: n.noticeId, title: n.title, content: n.content, pinned: n.pinned === 'Y', kept: n.images ?? [] });
    setFiles([]);
    setView('write');
  };

  const remove = async (n: Notice) => {
    if (!window.confirm(`"${n.title}" 공지를 삭제하시겠습니까?`)) return;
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

      <Tabs label="공지 관리" idPrefix="admin-notice" value={current} onChange={setView}
        tabs={[{ key: 'list', label: `공지 목록 (${notices.length})` }, { key: 'write', label: form.noticeId ? '공지 수정' : '새 공지' }]} />

      {current === 'write' ? (
        <div id="admin-notice-panel-write" role="tabpanel" aria-labelledby="admin-notice-tab-write">
          <form className={`${styles.card} ${styles.stack}`} onSubmit={save} aria-label={form.noticeId ? '공지 수정' : '새 공지'}>
            <label className={styles.field}>
              <span>제목</span>
              <input className={styles.input} value={form.title} maxLength={100} onChange={e => setForm({ ...form, title: e.target.value })} />
            </label>
            <label className={styles.field}>
              <span>내용</span>
              <textarea ref={contentRef} className={styles.textarea} rows={6} maxLength={5000} value={form.content} onChange={e => setForm({ ...form, content: e.target.value })} />
            </label>
            <div className={styles.toolbar} role="group" aria-label="본문 강조">
              {FORMATS.map(f => (
                <button key={f.label} type="button" className={styles.btnSm} onClick={() => applyFormat(f.before, f.after)} disabled={saving}>{f.label}</button>
              ))}
              <span className={styles.muted}>글자를 고르고 누르십시오. **굵게**, {'{빨강:문장}'}, {'{민트:문장}'}으로 써도 됩니다.</span>
            </div>
            <ImagePicker files={files} onFilesChange={setFiles} kept={form.kept}
              onRemoveKept={id => setForm(f => ({ ...f, kept: f.kept.filter(i => i.imageId !== id) }))} disabled={saving}
              body={{ value: form.content, onChange: v => setForm(f => ({ ...f, content: v })), textareaRef: contentRef }} format={formatNotice} />
            <div className={styles.collectControls}>
              <label className={styles.check}>
                <input type="checkbox" checked={form.pinned} onChange={e => setForm({ ...form, pinned: e.target.checked })} />
                맨 위에 고정
              </label>
              {form.noticeId && <button type="button" className={styles.btn} onClick={backToList}>취소</button>}
              <button type="submit" className={styles.btnPrimary} disabled={saving || !form.title.trim() || !form.content.trim()}>
                {saving ? '저장 중…' : form.noticeId ? '수정 저장' : '공지 올리기'}
              </button>
            </div>
          </form>
        </div>
      ) : (
        <div id="admin-notice-panel-list" role="tabpanel" aria-labelledby="admin-notice-tab-list" className={styles.stack}>
          <section className={styles.tableCard}>
            <TableState loading={isLoading} error={error} onRetry={refetch} empty={notices.length === 0 && '등록된 공지사항이 없습니다.'}>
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
              <ContentBody className={styles.prewrap} text={viewing.content} images={viewing.images} onExpired={refetch} format={formatNotice} />
              <div className={styles.collectControls}>
                <button type="button" className={styles.btn} onClick={() => setViewId(null)}>닫기</button>
                <button type="button" className={styles.btnPrimary} onClick={() => startEdit(viewing)}>수정</button>
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
