import { useEffect, useRef } from 'react';
import { Link, Outlet, Navigate, useLocation } from 'react-router-dom';
import FloatingAiChat from './FloatingAiChat';
import Header from './Header';
import AppFooter from './AppFooter';
import LogoMark from './LogoMark';
import StockTicker from './StockTicker';
import AlertNotification from './AlertNotification';
import useAuthStore from '../store/authStore';

// 공지는 로그인 없이도 본다(공유 링크). 로그인 전에는 로그인이 필요한 헤더·시세·AI 채팅·알림 없이 보인다.
const isPublicPath = (pathname) => /^\/notices(\/|$)/.test(pathname);

export default function AppLayout() {
  const { pathname } = useLocation();
  const mainRef = useRef(null);

  const token = useAuthStore(s => s.token);

  useEffect(() => {
    mainRef.current?.focus({ preventScroll: true });
  }, [pathname]);

  if (!token && !isPublicPath(pathname)) return <Navigate to="/login" replace state={{ from: pathname }} />;

  return (
    <div className="app-shell">
      <a className="skip-link" href="#main-content">본문 바로가기</a>
      {token ? (
        <>
          <Header />
          <StockTicker />
        </>
      ) : (
        <header className="header">
          <div className="header-inner">
            <Link to="/login" className="header-logo" aria-label="개미레이더 로그인 화면으로">
              <LogoMark size={26} title="" />
              <span className="header-logo-text">개미<span>레이더</span></span>
            </Link>
            <div className="header-user">
              <Link to="/login" state={{ from: pathname }} className="header-pill">로그인</Link>
            </div>
          </div>
        </header>
      )}
      <main
        id="main-content"
        key={pathname}
        ref={mainRef}
        className="route-fade"
        tabIndex={-1}
      >
        <Outlet />
      </main>
      <AppFooter />
      {token && (
        <>
          <FloatingAiChat />
          {/* 가격 알림은 어느 화면에서든 받는다(대시보드에만 있으면 다른 화면에서 놓침) */}
          <AlertNotification userId={localStorage.getItem('userId')} />
        </>
      )}
    </div>
  );
}
