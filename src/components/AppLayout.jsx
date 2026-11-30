import { useEffect, useRef } from 'react';
import { Outlet, Navigate, useLocation } from 'react-router-dom';
import FloatingAiChat from './FloatingAiChat';
import Header from './Header';
import StockTicker from './StockTicker';
import useAuthStore from '../store/authStore';

export default function AppLayout() {
  const { pathname } = useLocation();
  const mainRef = useRef(null);

  const token = useAuthStore(s => s.token);

  useEffect(() => {
    mainRef.current?.focus({ preventScroll: true });
  }, [pathname]);

  if (!token) return <Navigate to="/login" replace />;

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
      <FloatingAiChat />
    </>
  );
}
