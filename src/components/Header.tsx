import { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import useAuthStore from '../store/authStore';
import useDarkMode from '../hooks/useDarkMode';
import { useStockPrices } from '../hooks/useQueries';
import { formatBasDt, isMarketOpen, latestBasDt } from '../utils/marketStatus';
import TweaksPanel from './TweaksPanel';
import LogoMark from './LogoMark';
import HeaderAlertBell from './HeaderAlertBell';
import useRequireLogin from '../hooks/useRequireLogin';
import useScrolledPast from '../hooks/useScrolledPast';
import { isReplacementEmail } from '../utils/socialEmail';
import styles from '../styles/components/Header.module.css';

interface NavItem { label: string; path: string; personal?: boolean }

const NAV_ITEMS: NavItem[] = [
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
  // 하위 주소(/notices/1)에서도 그 메뉴를 선택된 것으로 본다
  const isCurrent = (path: string) => location.pathname === path || location.pathname.startsWith(`${path}/`);
  const { logout } = useAuthStore();
  const isMember = !!useAuthStore(s => s.token);
  const requireLogin = useRequireLogin();
  // 비회원이 관심종목·포트폴리오 메뉴를 누르면 이동하지 않고 로그인 안내를 띄운다.
  const guardPersonal = (item: NavItem) => (e: { preventDefault: () => void }) => {
    if (item.personal && !requireLogin()) e.preventDefault();
  };
  const isAdmin = useAuthStore(s => s.role) === 'ADMIN';
  // 관리자 전용 계정은 사이트를 보기만 한다: 개인 기능(관심종목·포트폴리오)과 계정 설정은 숨긴다.
  const navItems = isAdmin ? NAV_ITEMS.filter(item => !item.personal) : NAV_ITEMS;
  const [dark, setDark] = useDarkMode();
  const [mobileOpen, setMobileOpen] = useState(false);
  const scrolled = useScrolledPast(0);

  const email    = localStorage.getItem('userEmail') || '';
  const nickname = localStorage.getItem('kakaoNickname') || '';
  const provider = localStorage.getItem('provider') || '';
  const isGoogle = provider === 'google';
  const isKakao  = email.startsWith('kakao_') || provider === 'kakao';
  const isNaver  = provider === 'naver' || (isReplacementEmail(email) && email.startsWith('naver_'));
  const displayName = nickname || (isGoogle ? 'Google 사용자' : isKakao ? '카카오 사용자' : isNaver ? '네이버 사용자' : email);

  const [isAccountOpen, setIsAccountOpen] = useState(false);
  const accountRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (accountRef.current && !accountRef.current.contains(e.target as Node)) {
        setIsAccountOpen(false);
      }
    };
    // Esc 로 열린 계정 메뉴·모바일 메뉴를 닫는다(알림 목록은 HeaderAlertBell 이 닫는다).
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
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

  const handleLogout = async () => {
    if (!window.confirm('로그아웃하시겠습니까?')) return;
    // 공개 화면으로 먼저 옮긴다. 회원 전용 화면에서 토큰이 먼저 지워지면 '로그인 후 이용' 안내가 뜬다.
    navigate('/', { state: { site: true } }); // 관리자도 관리자 페이지로 튀지 않게
    await logout();
  };

  const closeMobile = () => setMobileOpen(false);

  return (
    <>
      <header className={scrolled ? 'header scrolled' : 'header'}>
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
                className={`header-nav-item ${isCurrent(item.path) ? 'active' : ''}`}
                aria-current={isCurrent(item.path) ? 'page' : undefined}
                onClick={guardPersonal(item)}>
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
              aria-label={dark ? '다크 모드, 라이트 모드로 전환' : '라이트 모드, 다크 모드로 전환'}>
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

            {isMember ? (
              <>
                <HeaderAlertBell />

                <div className={styles['account-wrap']} ref={accountRef}>
                  <button
                    type="button"
                    className="header-username"
                    onClick={() => setIsAccountOpen(p => !p)}
                    aria-expanded={isAccountOpen}
                    aria-controls="header-account-menu">
                    {isKakao && <span className="provider-badge kakao">K</span>}
                    {isGoogle && <span className="provider-badge google">G</span>}
                    {isNaver && <span className="provider-badge naver">N</span>}
                    {!isKakao && !isGoogle && !isNaver && <span className="provider-badge email" aria-hidden="true">{(displayName || '?').charAt(0).toUpperCase()}</span>}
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
              </>
            ) : (
              <Link to="/login" state={{ from: location.pathname }} className="header-pill">로그인</Link>
            )}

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
                className={`${styles['mobile-nav-item']} ${isCurrent(item.path) ? styles.active : ''}`}
                aria-current={isCurrent(item.path) ? 'page' : undefined}
                onClick={e => { guardPersonal(item)(e); closeMobile(); }}>
                {item.label}
              </Link>
            ))}
            {isMember && !isAdmin && (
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
                aria-label={dark ? '다크 모드, 라이트 모드로 전환' : '라이트 모드, 다크 모드로 전환'}>
                {dark ? '다크' : '라이트'}
              </button>
              <TweaksPanel />
              {isMember && (
                <button type="button" className="header-logout" onClick={handleLogout}>
                  로그아웃
                </button>
              )}
            </div>
          </div>
        </div>
      </header>
    </>
  );
}
