import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import api, { serverMessage } from '../../api/axiosInstance';
import { QUERY_KEYS, useMyInquiries } from '../../hooks/useQueries';
import { useToast } from '../../hooks/useToast';
import ImagePicker from '../../components/ImagePicker';
import ContentBody from '../../components/ContentBody';
import Tabs from '../../components/Tabs';
import { buildFormData, categoryLabel, INQUIRY_CATEGORIES, UPLOAD_CONFIG } from '../../utils/contentImages';
import section from '../../styles/pages/SectionPage.module.css';
import { INQUIRIES_SEEN_KEY, markSeen } from '../../utils/headerNotices';
import type { Inquiry } from '../../types';

const formatDate = (v: string | null) => (v ? new Date(v).toLocaleString('ko-KR') : '');

/** 계정 설정 > 1:1 문의: [내 문의] 탭(답변 보기)과 [문의하기] 탭(카테고리·이미지). 문의가 없으면 문의하기부터 연다. */
export default function InquiryTab() {
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const { data: inquiries = [], isLoading, error, refetch }: { data?: Inquiry[]; isLoading: boolean; error: unknown; refetch: () => unknown } = useMyInquiries();
  const [category, setCategory] = useState('');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const contentRef = useRef<HTMLTextAreaElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [sending, setSending] = useState(false);
  const [openId, setOpenId] = useState<number | null>(null);
  const [view, setView] = useState<'list' | 'write' | null>(null);
  const current = view ?? (isLoading || error || inquiries.length ? 'list' : 'write'); // 못 불러왔으면 '없음'으로 보지 않는다

  useEffect(() => { if (!isLoading) markSeen(INQUIRIES_SEEN_KEY); }, [isLoading]);

  const ready = category && title.trim() && content.trim();

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!ready) return;
    setSending(true);
    try {
      const body = buildFormData({ title: title.trim(), content: content.trim(), category }, files);
      const { data: created } = await api.post<Inquiry>('/inquiries', body, UPLOAD_CONFIG);
      setCategory('');
      setTitle('');
      setContent('');
      setFiles([]);
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.myInquiries });
      setView('list');
      setOpenId(created?.inquiryId ?? null); // 방금 보낸 문의를 펼쳐 둔다
      showToast('문의를 보냈습니다. 답변이 달리면 여기에서 확인할 수 있습니다.', 'success');
    } catch (err) {
      showToast(serverMessage(err) || '문의를 보내지 못했습니다.', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <section className={section.card}>
      <Tabs label="1:1 문의" idPrefix="inquiry" value={current} onChange={setView}
        tabs={[{ key: 'list', label: `내 문의 (${inquiries.length})` }, { key: 'write', label: '문의하기' }]} />

      {current === 'write' ? (
        <div id="inquiry-panel-write" role="tabpanel" aria-labelledby="inquiry-tab-write">
          <form className={section.form} onSubmit={submit}>
            <label className={section.field}>
              <span>문의 종류</span>
              <select className={section.input} value={category} required onChange={e => setCategory(e.target.value)}>
                <option value="">골라 주십시오</option>
                {INQUIRY_CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </label>
            <label className={section.field}>
              <span>제목</span>
              <input className={section.input} value={title} maxLength={100} onChange={e => setTitle(e.target.value)} placeholder="무엇이 궁금하십니까?" />
            </label>
            <label className={section.field}>
              <span>내용</span>
              <textarea ref={contentRef} className={section.textarea} value={content} maxLength={2000} rows={5} onChange={e => setContent(e.target.value)} placeholder="자세히 적어 주시면 더 정확히 답할 수 있습니다." />
            </label>
            <ImagePicker files={files} onFilesChange={setFiles} disabled={sending} body={{ value: content, onChange: setContent, textareaRef: contentRef }} />
            <div className={section.formFoot}>
              <span className={section.rowDesc}>{content.length} / 2000 · 1시간에 5건까지</span>
              <button type="submit" className={`${section.btn} ${section.btnPrimary}`} disabled={sending || !ready}>
                {sending ? '보내는 중…' : '문의 보내기'}
              </button>
            </div>
          </form>
        </div>
      ) : (
        <div id="inquiry-panel-list" role="tabpanel" aria-labelledby="inquiry-tab-list">
          {isLoading && <p className={section.rowDesc}>불러오는 중입니다…</p>}
          {!isLoading && !!error && <p className={section.rowDesc} role="alert">{serverMessage(error) || '문의 목록을 불러오지 못했습니다.'}</p>}
          {!isLoading && !error && inquiries.length === 0 && <p className={section.rowDesc}>남긴 문의가 없습니다.</p>}
          <ul className={section.noticeList}>
            {inquiries.map(q => {
              const open = openId === q.inquiryId;
              const answered = q.status === 'ANSWERED';
              const bodyId = `inquiry-${q.inquiryId}`;
              return (
                <li key={q.inquiryId}>
                  <button type="button" className={section.noticeHead} aria-expanded={open} aria-controls={bodyId} onClick={() => setOpenId(open ? null : q.inquiryId)}>
                    <span className={answered ? section.tag : section.tagMuted}>{answered ? '답변 완료' : '답변 대기'}</span>
                    <span className={section.tagMuted}>{categoryLabel(q.category)}</span>
                    <span className={section.noticeTitle}>{q.title}</span>
                    <span className={section.noticeDate}>{formatDate(q.createdAt)}</span>
                  </button>
                  {open && (
                    <div id={bodyId} className={section.noticeBody} role="region" aria-label={`${q.title} 문의 상세`}>
                      <span className={section.rowDesc}>접수 {formatDate(q.createdAt)}</span>
                      <ContentBody text={q.content} images={q.images} onExpired={refetch} />
                      {answered && (
                        <div className={section.answer}>
                          <strong>답변</strong> <span className={section.rowDesc}>{formatDate(q.answeredAt)}</span>
                          <ContentBody text={q.answer} images={q.answerImages} onExpired={refetch} />
                        </div>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </section>
  );
}
