import { useState, useRef, useEffect, type MouseEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import useAuthStore from '../store/authStore';
import useAlertStore from '../store/alertStore';
import { useAlerts, useDeleteAlert, useMyInquiries, useNotices } from '../hooks/useQueries';
import { countNew, INQUIRIES_SEEN_KEY, NOTICES_SEEN_KEY, SEEN_EVENT } from '../utils/headerNotices';
import { useToast } from '../hooks/useToast';
import { serverMessage } from '../api/axiosInstance';
import { useAdminQuery } from '../pages/admin/adminQueries';
import styles from '../styles/components/Header.module.css';
import type { Inquiry, PriceAlert } from '../types';

// 헤더 종 버튼과 알림 목록(목표가 알림 + 새 공지·문의 답변). 바깥 클릭·Esc 로 닫힌다.
export default function HeaderAlertBell() {
  const navigate = useNavigate();
  const isAdmin = useAuthStore(s => s.role) === 'ADMIN';
  const { showToast } = useToast();
  const { badgeCount: priceBadgeCount, reset } = useAlertStore();
  const { data: alerts = [] }: { data?: PriceAlert[] } = useAlerts();
  const { data: notices = [] } = useNotices();
  const { data: inquiries = [] } = useMyInquiries();
  // 공지사항·1:1 문의 화면을 열면(markSeen) 다시 센다.
  const [, setSeenTick] = useState(0);
  useEffect(() => {
    const recount = () => setSeenTick(t => t + 1);
    window.addEventListener(SEEN_EVENT, recount);
    return () => window.removeEventListener(SEEN_EVENT, recount);
  }, []);
  // 관리자는 공지를 직접 올리므로 새 공지 대신 답변 대기 문의 수를 본다(관리자 문의 화면과 같은 쿼리라 답변하면 줄어든다).
  const { data: openInquiries = [] }: { data?: Inquiry[] } = useAdminQuery('/admin/inquiries', { status: 'OPEN' }, { enabled: isAdmin });
  const newNotices = isAdmin ? 0 : countNew(notices, 'createdAt', NOTICES_SEEN_KEY);
  const newAnswers = isAdmin ? 0 : countNew(inquiries, 'answeredAt', INQUIRIES_SEEN_KEY);
  const pendingInquiries = isAdmin ? openInquiries.length : 0;
  const badgeCount = priceBadgeCount + newNotices + newAnswers + pendingInquiries;
  // 보이는 숫자를 버튼 이름에 그대로 넣는다(보이는 글자와 읽는 이름이 같아야 음성 명령이 통한다)
  const badgeText = badgeCount > 99 ? '99+' : String(badgeCount);
  const deleteAlertMutation = useDeleteAlert();

  const [isAlertOpen, setIsAlertOpen] = useState(false);
  const alertRef = useRef<HTMLDivElement>(null);
  const [readAlerts, setReadAlerts] = useState<number[]>(() => {
    try { return JSON.parse(localStorage.getItem('readAlerts') || '[]'); }
    catch { return []; }
  });

  const triggeredAlerts = alerts.filter(a => a.isTriggered === 'Y')
                                .sort((a, b) => new Date(b.triggeredAt || b.createdAt).getTime() - new Date(a.triggeredAt || a.createdAt).getTime());

  useEffect(() => {
    const handleClickOutside = (e: globalThis.MouseEvent) => {
      if (alertRef.current && !alertRef.current.contains(e.target as Node)) {
        setIsAlertOpen(false);
      }
    };
    // Esc 로 열린 목록을 닫는다(헤더의 다른 메뉴는 Header 가 따로 닫는다).
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setIsAlertOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEsc);
    };
  }, []);

  const handleBellClick = () => {
    setIsAlertOpen(p => !p);
    if (priceBadgeCount > 0) reset();
  };

  const openFromBell = (path: string) => {
    setIsAlertOpen(false);
    navigate(path);
  };

  const markAsRead = (e: MouseEvent, alertId: number) => {
    e.stopPropagation();
    if (readAlerts.includes(alertId)) return;
    const newRead = [...readAlerts, alertId];
    setReadAlerts(newRead);
    localStorage.setItem('readAlerts', JSON.stringify(newRead));
  };

  const markAllAsRead = () => {
    const allIds = triggeredAlerts.map(a => a.alertId);
    const merged = Array.from(new Set([...readAlerts, ...allIds]));
    setReadAlerts(merged);
    localStorage.setItem('readAlerts', JSON.stringify(merged));
  };

  const deleteAlert = async (e: MouseEvent, alertId: number) => {
    e.stopPropagation();
    try {
      await deleteAlertMutation.mutateAsync(alertId);
    } catch (err) {
      showToast(serverMessage(err) || '알림 삭제에 실패했습니다.', 'error');
    }
  };

  const deleteAllAlerts = async () => {
    if (triggeredAlerts.length === 0) return;
    if (!window.confirm('수신된 모든 알림을 삭제하시겠습니까?')) return;
    try {
      await Promise.all(
        triggeredAlerts.map(a => deleteAlertMutation.mutateAsync(a.alertId))
      );
    } catch (err) {
      showToast(serverMessage(err) || '일부 알림 삭제에 실패했습니다.', 'error');
    }
  };

  return (
      <div className={styles['header-bell-wrap']} ref={alertRef}>
        <button
          type="button"
          className="header-bell"
          onClick={handleBellClick}
          title="알림 목록 열기"
          aria-label={badgeCount > 0 ? `새 알림 ${badgeText}` : '알림'}
          aria-expanded={isAlertOpen}
          aria-controls="header-alert-list">
          <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/>
            <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>
          </svg>
          {badgeCount > 0 && (
            <span className="badge">
              {badgeText}
            </span>
          )}
        </button>

        {isAlertOpen && (
          <div id="header-alert-list" className={styles['alert-dropdown']} role="region" aria-label="수신 알림">
            <div className={styles['alert-dropdown-header']}>
              <span>알림 목록</span>
              {triggeredAlerts.length > 0 && (
                <div className={styles['alert-dropdown-header-actions']}>
                  <button
                    type="button"
                    className={styles['alert-header-btn']}
                    onClick={markAllAsRead}
                    title="모두 읽음 처리">
                    모두 읽음
                  </button>
                  <button
                    type="button"
                    className={`${styles['alert-header-btn']} ${styles['alert-header-btn-danger']}`}
                    onClick={deleteAllAlerts}
                    title="모두 삭제">
                    모두 삭제
                  </button>
                </div>
              )}
            </div>
            <div className={styles['alert-dropdown-body']}>
              {newNotices > 0 && (
                <button type="button" className={`${styles['alert-item']} ${styles['alert-link']}`} onClick={() => openFromBell('/notices')}>
                  <span className={styles['alert-item-content']}>
                    <span className={styles['alert-item-title']}>새 공지 {newNotices}건</span>
                    <span className={styles['alert-item-desc']}>공지사항에서 확인하십시오</span>
                  </span>
                </button>
              )}
              {newAnswers > 0 && (
                <button type="button" className={`${styles['alert-item']} ${styles['alert-link']}`} onClick={() => openFromBell('/profile?section=inquiry')}>
                  <span className={styles['alert-item-content']}>
                    <span className={styles['alert-item-title']}>문의 답변 {newAnswers}건</span>
                    <span className={styles['alert-item-desc']}>계정 설정 › 1:1 문의에서 확인하십시오</span>
                  </span>
                </button>
              )}
              {pendingInquiries > 0 && (
                <button type="button" className={`${styles['alert-item']} ${styles['alert-link']}`} onClick={() => openFromBell('/admin?tab=inquiries')}>
                  <span className={styles['alert-item-content']}>
                    <span className={styles['alert-item-title']}>답변 대기 문의 {pendingInquiries}건</span>
                    <span className={styles['alert-item-desc']}>관리자 › 1:1 문의에서 답변하십시오</span>
                  </span>
                </button>
              )}
              {triggeredAlerts.length === 0 ? (newNotices + newAnswers + pendingInquiries === 0 &&
                <div className={styles['alert-empty']}>수신된 알림이 없습니다.</div>
              ) : (
                triggeredAlerts.map(a => {
                  const alertId = a.alertId;
                  const isRead = readAlerts.includes(alertId);
                  return (
                    <div key={alertId} className={`${styles['alert-item']} ${isRead ? styles.read : ''}`}>
                      <div className={styles['alert-item-content']}>
                        <div className={styles['alert-item-title']}>{a.stockName}</div>
                        <div className={styles['alert-item-desc']}>
                          목표가 {a.targetPrice?.toLocaleString()}원 {a.alertType === 'ABOVE' ? '이상' : '이하'} 도달!
                        </div>
                        <div className={styles['alert-item-time']}>
                          {new Date(a.triggeredAt || a.createdAt).toLocaleString('ko-KR')}
                        </div>
                      </div>
                      <div className={styles['alert-item-actions']}>
                        {!isRead && (
                          <button type="button" className={styles['alert-action-btn']} onClick={(e) => markAsRead(e, alertId)} aria-label={`${a.stockName} 알림 읽음 처리`}>✓</button>
                        )}
                        <button type="button" className={`${styles['alert-action-btn']} ${styles.delete}`} onClick={(e) => deleteAlert(e, alertId)} aria-label={`${a.stockName} 알림 삭제`}>✕</button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>
  );
}
