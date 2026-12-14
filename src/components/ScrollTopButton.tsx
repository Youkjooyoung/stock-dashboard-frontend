import useScrolledPast from '../hooks/useScrolledPast';
import styles from '../styles/components/ScrollTopButton.module.css';

/** 긴 화면(대시보드 표, 관리자 목록)에서 맨 위로 돌아가는 버튼. besideChat: 오른쪽 아래 AI 채팅 버튼 왼쪽에 둔다. */
export default function ScrollTopButton({ besideChat }: { besideChat: boolean }) {
  const show = useScrolledPast(400);
  if (!show) return null;

  const toTop = () => {
    // 올라가면 버튼이 사라진다. 포커스가 body 로 빠지지 않게 본문으로 옮긴다.
    document.getElementById('main-content')?.focus({ preventScroll: true });
    window.scrollTo({ top: 0 }); // html 의 scroll-behavior(움직임 줄이기면 즉시)를 따른다
  };

  return (
    <button type="button" className={`${styles.button} ${besideChat ? styles.besideChat : ''}`} onClick={toTop} aria-label="맨 위로" data-floating>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M6 15l6-6 6 6" /></svg>
    </button>
  );
}
