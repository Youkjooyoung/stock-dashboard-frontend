import { useEffect, useRef } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import FloatingAiChat from './FloatingAiChat';
import Header from './Header';
import AppFooter from './AppFooter';
import ScrollTopButton from './ScrollTopButton';
import StockTicker from './StockTicker';
import AlertNotification from './AlertNotification';
import useAuthStore from '../store/authStore';
import useRequireLogin from '../hooks/useRequireLogin';

// 대시보드·종목 비교·공지는 로그인 없이도 본다(백엔드 공개 API만 쓴다). 나머지는 회원 전용.
const isPublicPath = (pathname) => /^\/(compare|notices(\/.*)?)?$/.test(pathname);

export default function AppLayout() {
  const { pathname } = useLocation();
  const mainRef = useRef(null);

  const token = useAuthStore(s => s.token);
  const requireLogin = useRequireLogin();
  const guestBlocked = !token && !isPublicPath(pathname);
  // StrictMode 는 effect 를 두 번 돌린다. 같은 주소에서 안내가 두 번 뜨지 않게 막는다.
  const alertedPath = useRef(null);

  useEffect(() => {
    mainRef.current?.focus({ preventScroll: true });
  }, [pathname]);

  useEffect(() => {
    if (!guestBlocked || alertedPath.current === pathname) return;
    alertedPath.current = pathname;
    requireLogin({ replace: true }); // 뒤로 가기로 다시 이 주소에 와서 안내가 반복되지 않게 기록을 바꾼다
  }, [guestBlocked, pathname, requireLogin]);

  if (guestBlocked) return null;

  return (
    <div className="app-shell">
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
      <ScrollTopButton besideChat={!!token} />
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
