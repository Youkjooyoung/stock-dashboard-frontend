import { Link, useParams } from 'react-router-dom';
import { serverMessage } from '../api/axiosInstance';
import { useNotices } from '../hooks/useQueries';
import { useToast } from '../hooks/useToast';
import ContentBody from '../components/ContentBody';
import { formatNotice } from '../utils/noticeFormat';
import { shareLink } from '../utils/share';
import section from '../styles/pages/SectionPage.module.css';
import styles from '../styles/pages/NoticeDetail.module.css';
import type { Notice } from '../types';

const formatDateTime = (v: string) => new Date(v).toLocaleString('ko-KR', { dateStyle: 'medium', timeStyle: 'short' });

const ShareIcon = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d="M4 12v7a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-7" /><path d="M16 6l-4-4-4 4" /><path d="M12 2v13" />
  </svg>
);

/** 공지 한 건: 제목·등록일·본문을 구분선으로 나눠 보이고, 제목 옆에 공유 버튼을 둔다. 목록 응답에서 ID 로 찾는다. */
export default function NoticeDetailPage() {
  const { noticeId } = useParams();
  const { showToast } = useToast();
  const { data: notices = [], isLoading, isError, error, refetch }: { data?: Notice[]; isLoading: boolean; isError: boolean; error: unknown; refetch: () => unknown } = useNotices();
  const notice = notices.find(n => String(n.noticeId) === noticeId);

  const share = async () => {
    if (!notice) return;
    try {
      const result = await shareLink({ title: notice.title, url: `${window.location.origin}/notices/${notice.noticeId}` });
      if (result === 'copied') showToast('링크를 복사했습니다.', 'success');
    } catch {
      showToast('링크를 복사하지 못했습니다.', 'error');
    }
  };

  return (
    <div className={section.page}>
      <h1 className={section.title}>공지사항</h1>
      <div className={`${section.card} ${styles.card}`}>
        {isLoading && <p className={styles.state}>불러오는 중입니다…</p>}
        {isError && <p className={styles.state} role="alert">{serverMessage(error) || '공지사항을 불러오지 못했습니다.'}</p>}
        {!isLoading && !isError && !notice && <p className={styles.state}>공지를 찾을 수 없습니다. 삭제됐거나 주소가 바뀌었을 수 있습니다.</p>}
        {notice && (
          <article className={styles.article}>
            <header className={styles.head}>
              {(notice.pinned === 'Y' || notice.source === 'SYSTEM') && (
                <div className={styles.tags}>
                  {notice.pinned === 'Y' && <span className={section.tag}>고정</span>}
                  {notice.source === 'SYSTEM' && <span className={section.tagMuted}>자동 안내</span>}
                </div>
              )}
              <h2 className={styles.title}>{notice.title}</h2>
              <div className={styles.metaRow}>
                <p className={styles.meta}>등록 {formatDateTime(notice.createdAt)}</p>
                <button type="button" className={styles.share} onClick={share}>
                  <ShareIcon />공유
                </button>
              </div>
            </header>
            <ContentBody className={styles.body} text={notice.content} images={notice.images} onExpired={refetch} format={formatNotice} />
          </article>
        )}
        <Link to="/notices" className={styles.back}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>
          목록으로
        </Link>
      </div>
    </div>
  );
}
