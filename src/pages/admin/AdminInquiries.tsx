import { useRef, useState, type FormEvent } from 'react';
import api from '../../api/axiosInstance';
import { useAdminQuery, useAdminRun } from './adminQueries';
import { maskEmail } from '../../utils/maskEmail';
import { FilterChips, TableState } from './AdminUi';
import { formatDate } from './adminList';
import ImagePicker from '../../components/ImagePicker';
import ContentBody from '../../components/ContentBody';
import { buildFormData, categoryLabel, INQUIRY_CATEGORIES, UPLOAD_CONFIG } from '../../utils/contentImages';
import styles from '../../styles/pages/AdminPage.module.css';
import detail from '../../styles/pages/AdminDetail.module.css';
import type { Inquiry, UploadedImage } from '../../types';

const PANEL_ID = 'admin-inquiry-panel';
const scrollToPanel = () => requestAnimationFrame(() => document.getElementById(PANEL_ID)?.scrollIntoView({ block: 'nearest' }));

/** 관리자 1:1 문의: 상태·카테고리 필터, 행을 누르면 읽기 전용 상세, 답변(이미지 포함). 나중에 자동화(RPA)가 분류·답변 초안을 만들 자리. */
export default function AdminInquiries() {
  const [status, setStatus] = useState('OPEN');
  const [category, setCategory] = useState('ALL');
  // 필터가 쿼리 키에 들어가므로 필터를 바꾸면 알아서 다시 불러온다.
  const params = { status: status === 'ALL' ? undefined : status, category: category === 'ALL' ? undefined : category };
  const { data: rows = [], isLoading, isError, refetch }: { data?: Inquiry[]; isLoading: boolean; isError: boolean; refetch: () => unknown } = useAdminQuery('/admin/inquiries', params);
  const run = useAdminRun();
  // 저장 뒤 목록을 다시 받으면 상세도 새 값으로 보이게 ID 만 들고 있는다
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const selected = rows.find(q => q.inquiryId === selectedId) ?? null;
  const [editing, setEditing] = useState(false);
  const [answer, setAnswer] = useState('');
  const answerRef = useRef<HTMLTextAreaElement>(null);
  const [kept, setKept] = useState<UploadedImage[]>([]);
  const [files, setFiles] = useState<File[]>([]);
  const [saving, setSaving] = useState(false);

  const view = (q: Inquiry) => {
    setSelectedId(selectedId === q.inquiryId && !editing ? null : q.inquiryId);
    setEditing(false);
    scrollToPanel();
  };

  const edit = (q: Inquiry) => {
    setSelectedId(q.inquiryId);
    setAnswer(q.answer || '');
    setKept(q.answerImages ?? []);
    setFiles([]);
    setEditing(true);
    scrollToPanel();
  };

  const close = () => { setSelectedId(null); setEditing(false); };

  const changeFilter = (set: (v: string) => void) => (v: string) => { set(v); close(); };

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setSaving(true);
    // 남길 기존 답변 이미지를 빠짐없이 보낸다(안 보내면 서버가 모두 지운다)
    const body = buildFormData({ answer: answer.trim() }, files, kept.map(i => i.imageId));
    const ok = await run(() => api.post(`/admin/inquiries/${selected.inquiryId}/answer`, body, UPLOAD_CONFIG),
      '답변을 저장했습니다.', '답변을 저장하지 못했습니다.');
    setSaving(false);
    if (ok) { setEditing(false); setFiles([]); }
  };

  return (
    <div className={styles.stack}>
      <div className={styles.pageHead}>
        <div>
          <h1 className={styles.pageTitle}>1:1 문의</h1>
          <p className={styles.pageSub}>이메일은 가려서 보여 줍니다. 행을 누르면 내용을 봅니다. 답변은 사용자의 계정 설정 › 1:1 문의에 바로 보입니다.</p>
        </div>
        <button type="button" className={styles.btn} onClick={() => refetch()}>새로고침</button>
      </div>

      <div className={styles.toolbar}>
        <FilterChips
          label="문의 상태"
          options={[{ value: 'OPEN', label: '답변 대기' }, { value: 'ANSWERED', label: '답변 완료' }, { value: 'ALL', label: '전체' }]}
          value={status}
          onChange={changeFilter(setStatus)} />
        {/* 종류는 여섯 가지라 칩 대신 드롭다운으로 */}
        <label className={detail.filterSelect}>
          <span>문의 종류</span>
          <select value={category} onChange={e => changeFilter(setCategory)(e.target.value)}>
            <option value="ALL">모든 종류</option>
            {INQUIRY_CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
          </select>
        </label>
      </div>

      <section className={styles.tableCard}>
        <TableState loading={isLoading} error={isError} onRetry={refetch} empty={rows.length === 0 && '해당하는 문의가 없습니다.'}>
          <div className={styles.tableScroll}>
            <table className={styles.table}>
              <thead>
                <tr>
                  <th scope="col">ID</th>
                  <th scope="col">사용자</th>
                  <th scope="col">종류</th>
                  <th scope="col">제목</th>
                  <th scope="col">상태</th>
                  <th scope="col">접수</th>
                  <th scope="col" className={styles.right}>관리</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(q => (
                  <tr key={q.inquiryId} className={`${detail.clickable} ${selectedId === q.inquiryId ? styles.rowSelected : ''}`} onClick={() => view(q)}>
                    <td className={styles.muted}>{q.inquiryId}</td>
                    <td>{maskEmail(q.userEmail)}</td>
                    <td>{categoryLabel(q.category)}</td>
                    <td>
                      <button type="button" className={detail.titleButton} title={q.title} aria-expanded={selectedId === q.inquiryId} aria-controls={PANEL_ID}
                        onClick={e => { e.stopPropagation(); view(q); }}>
                        {q.title}
                      </button>
                    </td>
                    <td><span className={`${styles.state} ${q.status === 'ANSWERED' ? styles.stateOk : styles.stateWarn}`}>{q.status === 'ANSWERED' ? '답변 완료' : '답변 대기'}</span></td>
                    <td>{formatDate(q.createdAt, true)}</td>
                    <td className={styles.right}>
                      <button type="button" className={styles.btnSm} onClick={e => { e.stopPropagation(); edit(q); }}>{q.status === 'ANSWERED' ? '답변 수정' : '답변하기'}</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </TableState>
      </section>

      {selected && (
        <section id={PANEL_ID} className={`${styles.card} ${styles.stack}`} aria-label={`문의 상세: ${selected.title}`}>
          <div>
            <h2 className={styles.cardTitle}>{selected.title}</h2>
            <p className={detail.meta}>{categoryLabel(selected.category)} · {maskEmail(selected.userEmail)} · 접수 {formatDate(selected.createdAt, true)}</p>
          </div>
          <div className={detail.section}>
            <h3 className={detail.sectionTitle}>문의 내용</h3>
            <ContentBody className={styles.prewrap} text={selected.content} images={selected.images} onExpired={refetch} />
          </div>

          {editing ? (
            <form className={styles.stack} onSubmit={submit} aria-label="문의 답변">
              <label className={styles.field}>
                <span>답변</span>
                <textarea ref={answerRef} className={styles.textarea} rows={5} maxLength={2000} value={answer} onChange={e => setAnswer(e.target.value)} />
              </label>
              <ImagePicker files={files} onFilesChange={setFiles} kept={kept} onRemoveKept={id => setKept(kept.filter(i => i.imageId !== id))} disabled={saving}
                body={{ value: answer, onChange: setAnswer, textareaRef: answerRef }} />
              <div className={styles.collectControls}>
                <button type="button" className={styles.btn} onClick={() => setEditing(false)}>취소</button>
                <button type="submit" className={styles.btnPrimary} disabled={saving || !answer.trim()}>{saving ? '저장 중…' : '답변 저장'}</button>
              </div>
            </form>
          ) : (
            <>
              {selected.status === 'ANSWERED' && (
                <div className={detail.section}>
                  <h3 className={detail.sectionTitle}>답변</h3>
                  <p className={detail.meta}>{formatDate(selected.answeredAt, true)}</p>
                  <ContentBody className={styles.prewrap} text={selected.answer} images={selected.answerImages} onExpired={refetch} />
                </div>
              )}
              <div className={styles.collectControls}>
                <button type="button" className={styles.btn} onClick={close}>닫기</button>
                <button type="button" className={styles.btnPrimary} onClick={() => edit(selected)}>{selected.status === 'ANSWERED' ? '답변 수정' : '답변하기'}</button>
              </div>
            </>
          )}
        </section>
      )}
    </div>
  );
}
