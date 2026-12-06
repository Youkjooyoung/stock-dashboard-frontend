import { Link } from 'react-router-dom';
import LogoMark from './LogoMark';
import styles from '../styles/components/AppFooter.module.css';

// 개인 프로젝트라 전화번호·사업자 정보 같은 회사 정보는 넣지 않는다(지어낸 값 금지).
const GROUPS = [
  { title: '서비스', links: [['대시보드', '/'], ['종목 비교', '/compare'], ['관심종목', '/watchlist'], ['포트폴리오', '/portfolio']] },
  { title: '고객지원', links: [['공지사항', '/notices'], ['1:1 문의', '/profile?section=inquiry']] },
  { title: '약관 및 정책', links: [['이용약관', '/terms'], ['개인정보처리방침', '/privacy']] },
];

export default function AppFooter() {
  return (
    <footer className={styles.footer}>
      <div className={styles.inner}>
        <div className={styles.top}>
          <div className={styles.brand}>
            <p className={styles.name}><LogoMark size={24} title="" />개미레이더</p>
            <p className={styles.desc}>공공데이터 시세와 AI 분석을 한눈에 보는 투자 참고 서비스</p>
          </div>
          <nav className={styles.columns} aria-label="바닥글 메뉴">
            {GROUPS.map(g => (
              <div key={g.title}>
                <h2 className={styles.heading}>{g.title}</h2>
                <ul className={styles.links}>
                  {g.links.map(([label, to]) => (
                    <li key={to}>
                      <Link to={to} className={to === '/privacy' ? styles.strong : undefined}>{label}</Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        <div className={styles.bottom}>
          <p>시세는 공공데이터 종가 기준이며 실시간이 아닙니다.</p>
          <p>시세·AI 분석은 투자 참고용이며, 투자 판단의 책임은 본인에게 있습니다.</p>
          <p className={styles.copy}>Copyright © 2026 개미레이더</p>
        </div>
      </div>
    </footer>
  );
}
