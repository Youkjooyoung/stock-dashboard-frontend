import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import useAuthStore from '../store/authStore';
import LogoMark from '../components/LogoMark';
import AdminStats from './admin/AdminStats';
import AdminUsers from './admin/AdminUsers';
import AdminStocks from './admin/AdminStocks';
import { AdminAlerts, AdminChats } from './admin/AdminRecords';
import AdminNotices from './admin/AdminNotices';
import AdminInquiries from './admin/AdminInquiries';
import styles from '../styles/pages/AdminPage.module.css';

const NAV_ITEMS = [
  { id: 'stats', label: '대시보드 통계' },
  { id: 'users', label: '회원 관리' },
  { id: 'stocks', label: '주식 종목 관리' },
  { id: 'notices', label: '공지사항' },
  { id: 'inquiries', label: '1:1 문의' },
  { id: 'alerts', label: '목표가 알림' },
  { id: 'chats', label: 'AI 채팅 이력' },
];

export default function AdminPage() {
  const navigate = useNavigate();
  const { role, logout } = useAuthStore();
  // 탭은 주소(?tab=)에 둔다: 새로고침·뒤로 가기·링크 공유에도 같은 탭이 열린다.
  const [params, setParams] = useSearchParams();
  const tab = NAV_ITEMS.some(i => i.id === params.get('tab')) ? params.get('tab') : 'stats';
  const setTab = (next) => setParams({ tab: next });
  const [userFilter, setUserFilter] = useState('ALL');

  useEffect(() => {
    if (role !== 'ADMIN') navigate('/');
  }, [role, navigate]);

  // 통계 화면의 "회원 관리 →"는 해당 필터를 건 채로 회원 관리를 연다.
  const go = (next, filter = 'ALL') => {
    setUserFilter(filter);
    setTab(next);
  };

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  if (role !== 'ADMIN') return null;

  return (
    <div className={styles.layout}>
      <aside className={styles.sidebar}>
        <div className={styles.brand}>
          <LogoMark size={26} />
          <span>개미레이더</span>
          <span className={styles.adminBadge}>관리자</span>
        </div>
        <button type="button" className={styles.backToSite} onClick={() => navigate('/', { state: { site: true } })}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M15 6l-6 6 6 6" /></svg>
          사이트 보기
        </button>
        <nav className={styles.nav} aria-label="관리 메뉴">
          {NAV_ITEMS.map(item => (
            <button
              key={item.id}
              type="button"
              aria-current={tab === item.id ? 'page' : undefined}
              className={`${styles.navItem} ${tab === item.id ? styles.navActive : ''}`}
              onClick={() => go(item.id)}>
              <span className={styles.navDot} aria-hidden="true" />
              {item.label}
            </button>
          ))}
        </nav>
        <button type="button" className={styles.logout} onClick={handleLogout}>로그아웃</button>
      </aside>

      <main className={styles.main}>
        {tab === 'stats' && <AdminStats onGo={go} />}
        {tab === 'users' && <AdminUsers key={userFilter} initialFilter={userFilter} />}
        {tab === 'stocks' && <AdminStocks />}
        {tab === 'notices' && <AdminNotices />}
        {tab === 'inquiries' && <AdminInquiries />}
        {tab === 'alerts' && <AdminAlerts />}
        {tab === 'chats' && <AdminChats />}
      </main>
    </div>
  );
}
