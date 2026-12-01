import { useEffect, useState } from 'react';
import { useNotices } from '../hooks/useQueries';
import { markSeen, NOTICES_SEEN_KEY } from '../utils/headerNotices';
import styles from '../styles/pages/SectionPage.module.css';

const formatDate = v => (v ? new Date(v).toLocaleDateString('ko-KR') : '');

export default function NoticesPage() {
  const { data: notices = [], isLoading, isError } = useNotices();
  const [openId, setOpenId] = useState(null);

  useEffect(() => { if (!isLoading) markSeen(NOTICES_SEEN_KEY); }, [isLoading]);

  return (
    <div className={styles.page}>
      <h1 className={styles.title}>공지사항</h1>
      <section className={styles.card}>
        {isLoading && <p className={styles.rowDesc}>불러오는 중입니다…</p>}
        {isError && <p className={styles.rowDesc}>공지사항을 불러오지 못했습니다.</p>}
        {!isLoading && !isError && notices.length === 0 && <p className={styles.rowDesc}>등록된 공지사항이 없습니다.</p>}
        <ul className={styles.noticeList}>
          {notices.map(n => {
            const open = openId === n.noticeId;
            return (
              <li key={n.noticeId}>
                <button
                  type="button"
                  className={styles.noticeHead}
                  aria-expanded={open}
                  onClick={() => setOpenId(open ? null : n.noticeId)}>
                  {n.pinned === 'Y' && <span className={styles.tag}>고정</span>}
                  {n.source === 'SYSTEM' && <span className={styles.tagMuted}>자동 안내</span>}
                  <span className={styles.noticeTitle}>{n.title}</span>
                  <span className={styles.noticeDate}>{formatDate(n.createdAt)}</span>
                </button>
                {open && <div className={styles.noticeBody}>{n.content}</div>}
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}
