import { useEffect, useRef } from 'react';
import { Outlet, Navigate, useLocation } from 'react-router-dom';
import FloatingAiChat from './FloatingAiChat';
import Header from './Header';
import AppFooter from './AppFooter';
import StockTicker from './StockTicker';
import AlertNotification from './AlertNotification';
import useAuthStore from '../store/authStore';

export default function AppLayout() {
  const { pathname } = useLocation();
  const mainRef = useRef(null);

  const token = useAuthStore(s => s.token);

  useEffect(() => {
    mainRef.current?.focus({ preventScroll: true });
  }, [pathname]);

  if (!token) return <Navigate to="/login" replace state={{ from: pathname }} />;

  return (
    <>
      <a className="skip-link" href="#main-content">본문 바로가기</a>
      <Header />
      <StockTicker />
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
      <FloatingAiChat />
      {/* 가격 알림은 어느 화면에서든 받는다(대시보드에만 있으면 다른 화면에서 놓침) */}
      <AlertNotification userId={localStorage.getItem('userId')} />
    </>
  );
}
