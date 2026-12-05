import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import useAuthStore from '../store/authStore';
import useAlertStore from '../store/alertStore';
import useDarkMode from '../hooks/useDarkMode';
import { useAlerts, useDeleteAlert, useMyInquiries, useNotices, useStockPrices } from '../hooks/useQueries';
import { countNew, INQUIRIES_SEEN_KEY, NOTICES_SEEN_KEY, SEEN_EVENT } from '../utils/headerNotices';
import { useToast } from '../hooks/useToast';
import { formatBasDt, isMarketOpen, latestBasDt } from '../utils/marketStatus';
import TweaksPanel from './TweaksPanel';
import LogoMark from './LogoMark';
import styles from '../styles/components/Header.module.css';

const NAV_ITEMS = [
  { label: '대시보드', path: '/' },
  { label: '관심종목', path: '/watchlist', personal: true },
  { label: '포트폴리오', path: '/portfolio', personal: true },
  { label: '종목 비교', path: '/compare' },
  { label: '공지사항', path: '/notices' },
];

// 시세는 공공데이터 종가라 실시간이 아니다. 장 상태와 기준일을 그대로 보여 준다.
function MarketStatus() {
  const { data: stocks = [] } = useStockPrices();
  const date = formatBasDt(latestBasDt(stocks));
  if (!date) return null;
  return (
    <span className="header-pill header-status">
      <span className="dot" aria-hidden="true" />
      {isMarketOpen() ? '장 운영 중' : '장 마감'} · {date} 종가 기준
    </span>
  );
}

export default function Header() {
  const navigate  = useNavigate();
  const location  = useLocation();
  const { logout } = useAuthStore();
  const isAdmin = useAuthStore(s => s.role) === 'ADMIN';
  // 관리자 전용 계정은 사이트를 보기만 한다: 개인 기능(관심종목·포트폴리오)과 계정 설정은 숨긴다.
  const navItems = isAdmin ? NAV_ITEMS.filter(item => !item.personal) : NAV_ITEMS;
  const { showToast } = useToast();
  const [dark, setDark] = useDarkMode();
  const [mobileOpen, setMobileOpen] = useState(false);
  const { badgeCount: priceBadgeCount, reset } = useAlertStore();
  const { data: alerts = [] } = useAlerts();
  const { data: notices = [] } = useNotices();
  const { data: inquiries = [] } = useMyInquiries();
  // 공지사항·1:1 문의 화면을 열면(markSeen) 다시 센다.
  const [, setSeenTick] = useState(0);
  useEffect(() => {
    const recount = () => setSeenTick(t => t + 1);
    window.addEventListener(SEEN_EVENT, recount);
    return () => window.removeEventListener(SEEN_EVENT, recount);
  }, []);
  const newNotices = countNew(notices, 'createdAt', NOTICES_SEEN_KEY);
  const newAnswers = isAdmin ? 0 : countNew(inquiries, 'answeredAt', INQUIRIES_SEEN_KEY);
  const badgeCount = priceBadgeCount + newNotices + newAnswers;
  const deleteAlertMutation = useDeleteAlert();

  const email    = localStorage.getItem('userEmail') || '';
  const nickname = localStorage.getItem('kakaoNickname') || '';
  const provider = localStorage.getItem('provider') || '';
  const isGoogle = provider === 'google';
  const isKakao  = email.startsWith('kakao_') || provider === 'kakao';
  const displayName = nickname || (isGoogle ? 'Google 사용자' : isKakao ? '카카오 사용자' : email);

  const [isAlertOpen, setIsAlertOpen] = useState(false);
  const alertRef = useRef(null);
  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const accountRef = useRef(null);
  const [readAlerts, setReadAlerts] = useState(() => {
    try { return JSON.parse(localStorage.getItem('readAlerts') || '[]'); }
    catch { return []; }
  });

  const triggeredAlerts = alerts.filter(a => a.isTriggered === 'Y' || a.IS_TRIGGERED === 'Y')
                                .sort((a, b) => new Date(b.triggeredAt || b.TRIGGERED_AT || b.createdAt || b.CREATED_AT) - new Date(a.triggeredAt || a.TRIGGERED_AT || a.createdAt || a.CREATED_AT));

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (alertRef.current && !alertRef.current.contains(e.target)) {
        setIsAlertOpen(false);
      }
      if (accountRef.current && !accountRef.current.contains(e.target)) {
        setIsAccountOpen(false);
      }
    };
    // Esc 로 열린 드롭다운·모바일 메뉴를 닫는다.
    const handleEsc = (e) => {
      if (e.key !== 'Escape') return;
      setIsAlertOpen(false);
      setIsAccountOpen(false);
      setMobileOpen(false);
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

  const openFromBell = (path) => {
    setIsAlertOpen(false);
    navigate(path);
  };

  const markAsRead = (e, alertId) => {
    e.stopPropagation();
    if (readAlerts.includes(alertId)) return;
    const newRead = [...readAlerts, alertId];
    setReadAlerts(newRead);
    localStorage.setItem('readAlerts', JSON.stringify(newRead));
  };

  const markAllAsRead = () => {
    const allIds = triggeredAlerts.map(a => a.alertId || a.ALERT_ID);
    const merged = Array.from(new Set([...readAlerts, ...allIds]));
    setReadAlerts(merged);
    localStorage.setItem('readAlerts', JSON.stringify(merged));
  };

  const deleteAlert = async (e, alertId) => {
    e.stopPropagation();
    try {
      await deleteAlertMutation.mutateAsync(alertId);
    } catch (err) {
      showToast(err.response?.data?.message || '알림 삭제에 실패했어요.', 'error');
    }
  };

  const deleteAllAlerts = async () => {
    if (triggeredAlerts.length === 0) return;
    if (!window.confirm('수신된 모든 알림을 삭제할까요?')) return;
    try {
      await Promise.all(
        triggeredAlerts.map(a => deleteAlertMutation.mutateAsync(a.alertId || a.ALERT_ID))
      );
    } catch (err) {
      showToast(err.response?.data?.message || '일부 알림 삭제에 실패했어요.', 'error');
    }
  };

  const handleLogout = async () => {
    if (!window.confirm('로그아웃할까요?')) return;
    await logout();
    navigate('/login');
  };

  const closeMobile = () => setMobileOpen(false);

  return (
    <>
      <header className="header">
        <div className="header-inner">

          <Link to="/" className="header-logo" aria-label="개미레이더 홈">
            <LogoMark size={26} />
            <span className="header-logo-text">개미<span>레이더</span></span>
          </Link>

          <nav className="header-subnav" aria-label="주요 메뉴">
            {navItems.map(item => (
              <Link
                key={item.path}
                to={item.path}
                className={`header-nav-item ${location.pathname === item.path ? 'active' : ''}`}
                aria-current={location.pathname === item.path ? 'page' : undefined}>
                {item.label}
              </Link>
            ))}
          </nav>

          <div className="header-user">

            <MarketStatus />

            {/* 아주 좁은 화면에서는 햄버거 메뉴 안의 같은 버튼을 쓴다 */}
            <span className="header-desktop-only"><TweaksPanel /></span>

            <button
              type="button"
              className="header-pill header-desktop-only"
              onClick={() => setDark(d => !d)}
              title={dark ? '라이트 모드로 전환' : '다크 모드로 전환'}
              aria-label={dark ? '라이트 모드로 전환' : '다크 모드로 전환'}>
              <svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                {dark ? (
                  <path d="M6 .278a.768.768 0 0 1 .08.858 7.208 7.208 0 0 0-.878 3.46c0 4.021 3.278 7.277 7.318 7.277.527 0 1.04-.055 1.533-.16a.787.787 0 0 1 .81.316.733.733 0 0 1-.031.893A8.349 8.349 0 0 1 8.344 16C3.734 16 0 12.286 0 7.71 0 4.266 2.114 1.312 5.124.06A.752.752 0 0 1 6 .278z"/>
                ) : (
                  <>
                    <circle cx="8" cy="8" r="3.4"/>
                    <path d="M8 .8v1.6M8 13.6v1.6M.8 8h1.6M13.6 8h1.6M2.9 2.9l1.1 1.1M12 12l1.1 1.1M2.9 13.1l1.1-1.1M12 4l1.1-1.1" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round"/>
                  </>
                )}
              </svg>
              {dark ? '다크' : '라이트'}
            </button>

            <div className={styles['header-bell-wrap']} ref={alertRef}>
              <button
                type="button"
                className="header-bell"
                onClick={handleBellClick}
                title="알림 목록 열기"
                aria-label={badgeCount > 0 ? `알림 ${badgeCount}건 새로 옴` : '알림'}
                aria-expanded={isAlertOpen}
                aria-controls="header-alert-list">
                <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/>
                  <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>
                </svg>
                {badgeCount > 0 && (
                  <span className="badge">
                    {badgeCount > 99 ? '99+' : badgeCount}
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
                          <span className={styles['alert-item-desc']}>공지사항에서 확인하세요</span>
                        </span>
                      </button>
                    )}
                    {newAnswers > 0 && (
                      <button type="button" className={`${styles['alert-item']} ${styles['alert-link']}`} onClick={() => openFromBell('/profile?section=inquiry')}>
                        <span className={styles['alert-item-content']}>
                          <span className={styles['alert-item-title']}>문의 답변 {newAnswers}건</span>
                          <span className={styles['alert-item-desc']}>계정 설정 › 1:1 문의에서 확인하세요</span>
                        </span>
                      </button>
                    )}
                    {triggeredAlerts.length === 0 ? (newNotices + newAnswers === 0 &&
                      <div className={styles['alert-empty']}>수신된 알림이 없어요.</div>
                    ) : (
                      triggeredAlerts.map(a => {
                        const alertId = a.alertId || a.ALERT_ID;
                        const isRead = readAlerts.includes(alertId);
                        return (
                          <div key={alertId} className={`${styles['alert-item']} ${isRead ? styles.read : ''}`}>
                            <div className={styles['alert-item-content']}>
                              <div className={styles['alert-item-title']}>{a.stockName || a.STOCK_NAME}</div>
                              <div className={styles['alert-item-desc']}>
                                목표가 {(a.targetPrice || a.TARGET_PRICE)?.toLocaleString()}원 {(a.alertType || a.ALERT_TYPE) === 'ABOVE' ? '이상' : '이하'} 도달!
                              </div>
                              <div className={styles['alert-item-time']}>
                                {new Date(a.triggeredAt || a.TRIGGERED_AT || a.createdAt || a.CREATED_AT).toLocaleString('ko-KR')}
                              </div>
                            </div>
                            <div className={styles['alert-item-actions']}>
                              {!isRead && (
                                <button type="button" className={styles['alert-action-btn']} onClick={(e) => markAsRead(e, alertId)} aria-label={`${a.stockName || a.STOCK_NAME} 알림 읽음 처리`}>✓</button>
                              )}
                              <button type="button" className={`${styles['alert-action-btn']} ${styles.delete}`} onClick={(e) => deleteAlert(e, alertId)} aria-label={`${a.stockName || a.STOCK_NAME} 알림 삭제`}>✕</button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              )}
            </div>

            <div className={styles['account-wrap']} ref={accountRef}>
              <button
                type="button"
                className="header-username"
                onClick={() => setIsAccountOpen(p => !p)}
                aria-expanded={isAccountOpen}
                aria-controls="header-account-menu">
                {isKakao && <span className="provider-badge kakao">K</span>}
                {isGoogle && <span className="provider-badge google">G</span>}
                {!isKakao && !isGoogle && <span className="provider-badge email" aria-hidden="true">{(displayName || '?').charAt(0).toUpperCase()}</span>}
                <span className="header-username-text">{displayName}</span>
                <svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" strokeWidth="2.6" aria-hidden="true">
                  <path d={isAccountOpen ? 'M6 15l6-6 6 6' : 'M6 9l6 6 6-6'} />
                </svg>
              </button>
              {isAccountOpen && (
                <div id="header-account-menu" className={styles['account-menu']}>
                  {isAdmin && (
                    <button
                      type="button"
                      className={styles['account-item']}
                      onClick={() => { setIsAccountOpen(false); navigate('/admin'); }}>
                      관리자 페이지
                    </button>
                  )}
                  {!isAdmin && (
                    <button
                      type="button"
                      className={styles['account-item']}
                      aria-current={location.pathname === '/profile' ? 'page' : undefined}
                      onClick={() => { setIsAccountOpen(false); navigate('/profile'); }}>
                      계정 설정
                    </button>
                  )}
                  <button type="button" className={styles['account-item']} onClick={handleLogout}>
                    로그아웃
                  </button>
                </div>
              )}
            </div>

            <button
              type="button"
              className={`${styles['header-hamburger']} ${mobileOpen ? styles.open : ''}`}
              onClick={() => setMobileOpen(p => !p)}
              aria-label={mobileOpen ? '메뉴 닫기' : '메뉴 열기'}
              aria-expanded={mobileOpen}
              aria-controls="mobile-navigation">
              <span className={styles['hamburger-line']} />
              <span className={styles['hamburger-line']} />
              <span className={styles['hamburger-line']} />
            </button>
          </div>
        </div>
        <div id="mobile-navigation" className={`${styles['mobile-menu']} ${mobileOpen ? styles.open : ''}`}>
          <div className={styles['mobile-menu-inner']}>
            {navItems.map(item => (
              <Link
                key={item.path}
                to={item.path}
                className={`${styles['mobile-nav-item']} ${location.pathname === item.path ? styles.active : ''}`}
                aria-current={location.pathname === item.path ? 'page' : undefined}
                onClick={closeMobile}>
                {item.label}
              </Link>
            ))}
            {!isAdmin && (
              <Link
                to="/profile"
                className={`${styles['mobile-nav-item']} ${location.pathname === '/profile' ? styles.active : ''}`}
                aria-current={location.pathname === '/profile' ? 'page' : undefined}
                onClick={closeMobile}>
                계정 설정
              </Link>
            )}
            {isAdmin && (
              <Link to="/admin" className={styles['mobile-nav-item']} onClick={closeMobile}>
                관리자 페이지
              </Link>
            )}
            <hr className={styles['mobile-menu-divider']} />
            <div className={styles['mobile-menu-actions']}>
              <MarketStatus />
              <button
                type="button"
                className="header-pill"
                onClick={() => setDark(d => !d)}
                aria-label={dark ? '라이트 모드로 전환' : '다크 모드로 전환'}>
                {dark ? '다크' : '라이트'}
              </button>
              <TweaksPanel />
              <button type="button" className="header-logout" onClick={handleLogout}>
                로그아웃
              </button>
            </div>
          </div>
        </div>
      </header>
    </>
  );
}
