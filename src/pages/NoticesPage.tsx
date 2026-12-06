import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { serverMessage } from '../api/axiosInstance';
import { useNotices } from '../hooks/useQueries';
import { markSeen, NOTICES_SEEN_KEY } from '../utils/headerNotices';
import styles from '../styles/pages/SectionPage.module.css';
import type { Notice } from '../types';

const formatDate = (v: string) => (v ? new Date(v).toLocaleDateString('ko-KR') : '');

/** 공지 목록. 고정 공지는 연한 배경으로 위에 두고, 누르면 상세(/notices/:id)로 간다. */
export default function NoticesPage() {
  const { data: notices = [], isLoading, isError, error }: { data?: Notice[]; isLoading: boolean; isError: boolean; error: unknown } = useNotices();

  useEffect(() => { if (!isLoading) markSeen(NOTICES_SEEN_KEY); }, [isLoading]);

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>공지사항</h1>
      <section className={styles.card}>
        {isLoading && <p className={styles.rowDesc}>불러오는 중입니다…</p>}
        {isError && <p className={styles.rowDesc} role="alert">{serverMessage(error) || '공지사항을 불러오지 못했습니다.'}</p>}
        {!isLoading && !isError && notices.length === 0 && <p className={styles.rowDesc}>등록된 공지사항이 없습니다.</p>}
        {notices.length > 0 && (
          <div className={styles.noticeTableHead} aria-hidden="true"><span>제목</span><span>날짜</span></div>
        )}
        <ul className={styles.noticeList}>
          {notices.map(n => (
            <li key={n.noticeId} className={n.pinned === 'Y' ? styles.noticePinned : undefined}>
              <Link to={`/notices/${n.noticeId}`} className={`${styles.noticeHead} ${styles.noticeRow}`}>
                {n.pinned === 'Y' && <span className={styles.tag}>고정</span>}
                {n.source === 'SYSTEM' && <span className={styles.tagMuted}>자동 안내</span>}
                <span className={styles.noticeTitle}>{n.title}</span>
                <span className={styles.noticeDate}>{formatDate(n.createdAt)}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
