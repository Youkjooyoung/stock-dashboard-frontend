import { useEffect, useState } from 'react';
import { useNotices } from '../hooks/useQueries';
import { markSeen, NOTICES_SEEN_KEY } from '../utils/headerNotices';
import ImageGallery from '../components/ImageGallery';
import styles from '../styles/pages/SectionPage.module.css';
import type { Notice } from '../types';

const formatDate = (v: string) => (v ? new Date(v).toLocaleDateString('ko-KR') : '');

export default function NoticesPage() {
  const { data: notices = [], isLoading, isError, refetch }: { data?: Notice[]; isLoading: boolean; isError: boolean; refetch: () => unknown } = useNotices();
  const [openId, setOpenId] = useState<number | null>(null);

  useEffect(() => { if (!isLoading) markSeen(NOTICES_SEEN_KEY); }, [isLoading]);

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>공지사항</h1>
      <section className={styles.card}>
        {isLoading && <p className={styles.rowDesc}>불러오는 중이에요…</p>}
        {isError && <p className={styles.rowDesc}>공지사항을 불러오지 못했어요.</p>}
        {!isLoading && !isError && notices.length === 0 && <p className={styles.rowDesc}>등록된 공지사항이 없어요.</p>}
        <ul className={styles.noticeList}>
          {notices.map(n => {
            const open = openId === n.noticeId;
            return (
              <li key={n.noticeId}>
                <button
                  type="button"
                  className={styles.noticeHead}
                  aria-expanded={open}
                  aria-controls={`notice-${n.noticeId}`}
                  onClick={() => setOpenId(open ? null : n.noticeId)}>
                  {n.pinned === 'Y' && <span className={styles.tag}>고정</span>}
                  {n.source === 'SYSTEM' && <span className={styles.tagMuted}>자동 안내</span>}
                  <span className={styles.noticeTitle}>{n.title}</span>
                  <span className={styles.noticeDate}>{formatDate(n.createdAt)}</span>
                </button>
                {open && (
                  <div id={`notice-${n.noticeId}`} className={styles.noticeBody} role="region" aria-label={`${n.title} 내용`}>
                    {n.content}
                    <ImageGallery images={n.images} label="공지 이미지" onExpired={refetch} />
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
