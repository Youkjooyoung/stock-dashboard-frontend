import { useEffect, useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import api from '../../api/axiosInstance';
import { QUERY_KEYS, useMyInquiries } from '../../hooks/useQueries';
import { useToast } from '../../hooks/useToast';
import section from '../../styles/pages/SectionPage.module.css';
import { INQUIRIES_SEEN_KEY, markSeen } from '../../utils/headerNotices';

const formatDate = v => (v ? new Date(v).toLocaleString('ko-KR') : '');

/** 계정 설정 > 1:1 문의: 새 문의 작성과 내 문의·답변 보기. */
export default function InquiryTab() {
  const { showToast } = useToast();
  const queryClient = useQueryClient();
  const { data: inquiries = [], isLoading } = useMyInquiries();
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [sending, setSending] = useState(false);
  const [openId, setOpenId] = useState(null);

  useEffect(() => { if (!isLoading) markSeen(INQUIRIES_SEEN_KEY); }, [isLoading]);

  const submit = async (e) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    setSending(true);
    try {
      await api.post('/inquiries', { title: title.trim(), content: content.trim() });
      setTitle('');
      setContent('');
      queryClient.invalidateQueries({ queryKey: QUERY_KEYS.myInquiries });
      showToast('문의를 보냈습니다. 답변이 달리면 여기에서 확인할 수 있습니다.', 'success');
    } catch (err) {
      showToast(err.response?.data?.message || '문의를 보내지 못했습니다.', 'error');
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
            <span>제목</span>
            <input className={section.input} value={title} maxLength={100} onChange={e => setTitle(e.target.value)} placeholder="무엇이 궁금하신가요?" />
          </label>
          <label className={section.field}>
            <span>내용</span>
            <textarea className={section.textarea} value={content} maxLength={2000} rows={5} onChange={e => setContent(e.target.value)} placeholder="자세히 적어 주시면 더 정확히 답할 수 있습니다." />
          </label>
          <div className={section.formFoot}>
            <span className={section.rowDesc}>{content.length} / 2000 · 1시간에 5건까지</span>
            <button type="submit" className={`${section.btn} ${section.btnPrimary}`} disabled={sending || !title.trim() || !content.trim()}>
              {sending ? '보내는 중…' : '문의 보내기'}
            </button>
          </div>
        </form>
      </section>

      <section className={section.card}>
        <h2 className={section.cardTitle}>내 문의</h2>
        {isLoading && <p className={section.rowDesc}>불러오는 중입니다…</p>}
        {!isLoading && inquiries.length === 0 && <p className={section.rowDesc}>남긴 문의가 없습니다.</p>}
        <ul className={section.noticeList}>
          {inquiries.map(q => {
            const open = openId === q.inquiryId;
            const answered = q.status === 'ANSWERED';
            return (
              <li key={q.inquiryId}>
                <button type="button" className={section.noticeHead} aria-expanded={open} onClick={() => setOpenId(open ? null : q.inquiryId)}>
                  <span className={answered ? section.tag : section.tagMuted}>{answered ? '답변 완료' : '답변 대기'}</span>
                  <span className={section.noticeTitle}>{q.title}</span>
                  <span className={section.noticeDate}>{formatDate(q.createdAt)}</span>
                </button>
                {open && (
                  <div className={section.noticeBody}>
                    {q.content}
                    {answered && (
                      <div className={section.answer}>
                        <strong>답변</strong> <span className={section.rowDesc}>{formatDate(q.answeredAt)}</span>
                        <div>{q.answer}</div>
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
