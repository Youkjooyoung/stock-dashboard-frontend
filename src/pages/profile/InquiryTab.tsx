import { useEffect, useState, type FormEvent } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import api, { serverMessage } from '../../api/axiosInstance';
import { QUERY_KEYS, useMyInquiries } from '../../hooks/useQueries';
import { useToast } from '../../hooks/useToast';
import ImagePicker from '../../components/ImagePicker';
import ImageGallery from '../../components/ImageGallery';
import { buildFormData, categoryLabel, INQUIRY_CATEGORIES, UPLOAD_CONFIG } from '../../utils/contentImages';
import section from '../../styles/pages/SectionPage.module.css';
import { INQUIRIES_SEEN_KEY, markSeen } from '../../utils/headerNotices';
import type { Inquiry } from '../../types';

const formatDate = (v: string | null) => (v ? new Date(v).toLocaleString('ko-KR') : '');

/** 계정 설정 > 1:1 문의: 새 문의 작성(카테고리·이미지)과 내 문의·답변 보기. */
export default function InquiryTab() {
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const { data: inquiries = [], isLoading, refetch }: { data?: Inquiry[]; isLoading: boolean; refetch: () => unknown } = useMyInquiries();
  const [category, setCategory] = useState('');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [files, setFiles] = useState<File[]>([]);
  const [sending, setSending] = useState(false);
  const [openId, setOpenId] = useState<number | null>(null);

  useEffect(() => { if (!isLoading) markSeen(INQUIRIES_SEEN_KEY); }, [isLoading]);

  const ready = category && title.trim() && content.trim();

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    if (!ready) return;
    setSending(true);
    try {
      const body = buildFormData({ title: title.trim(), content: content.trim(), category }, files);
      await api.post('/inquiries', body, UPLOAD_CONFIG);
      setCategory('');
      setTitle('');
      setContent('');
      setFiles([]);
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.myInquiries });
      showToast('문의를 보냈어요. 답변이 달리면 여기에서 확인할 수 있어요.', 'success');
    } catch (err) {
      showToast(serverMessage(err) || '문의를 보내지 못했어요.', 'error');
    } finally {
      setSending(false);
    }
  };

  return (
    <>
      <section className={section.card}>
        <h2 className={section.cardTitle}>새 문의</h2>
        <form className={section.form} onSubmit={submit}>
          <label className={section.field}>
            <span>문의 종류</span>
            <select className={section.input} value={category} required onChange={e => setCategory(e.target.value)}>
              <option value="">골라 주세요</option>
              {INQUIRY_CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
            </select>
          </label>
          <label className={section.field}>
            <span>제목</span>
            <input className={section.input} value={title} maxLength={100} onChange={e => setTitle(e.target.value)} placeholder="무엇이 궁금하신가요?" />
          </label>
          <label className={section.field}>
            <span>내용</span>
            <textarea className={section.textarea} value={content} maxLength={2000} rows={5} onChange={e => setContent(e.target.value)} placeholder="자세히 적어 주시면 더 정확히 답할 수 있어요." />
          </label>
          <ImagePicker files={files} onFilesChange={setFiles} disabled={sending} />
          <div className={section.formFoot}>
            <span className={section.rowDesc}>{content.length} / 2000 · 1시간에 5건까지</span>
            <button type="submit" className={`${section.btn} ${section.btnPrimary}`} disabled={sending || !ready}>
              {sending ? '보내는 중…' : '문의 보내기'}
            </button>
          </div>
        </form>
      </section>

      <section className={section.card}>
        <h2 className={section.cardTitle}>내 문의</h2>
        {isLoading && <p className={section.rowDesc}>불러오는 중이에요…</p>}
        {!isLoading && inquiries.length === 0 && <p className={section.rowDesc}>남긴 문의가 없어요.</p>}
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
                    <div>{q.content}</div>
                    <ImageGallery images={q.images} label="문의 이미지" onExpired={refetch} />
                    {answered && (
                      <div className={section.answer}>
                        <strong>답변</strong> <span className={section.rowDesc}>{formatDate(q.answeredAt)}</span>
                        <div>{q.answer}</div>
                        <ImageGallery images={q.answerImages} label="답변 이미지" onExpired={refetch} />
                      </div>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </section>
    </>
  );
}
