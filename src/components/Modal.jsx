import { useId } from 'react';
import useDialog from '../hooks/useDialog';
import styles from '../styles/pages/ProfilePage.module.css';

// 계정 설정의 작은 모달(사진·닉네임·탈퇴) 틀. 키보드·포커스 처리는 useDialog 가 맡는다.
// closeOnOverlay=false: 바깥을 눌러도 닫히지 않는다(실수로 닫으면 다시 해야 하는 작업용).
export default function Modal({ title, onClose, footer, children, danger = false, closeOnOverlay = true, busy = false, bodyClassName = '' }) {
  const titleId = useId();
  const close = () => { if (!busy) onClose(); };
  const ref = useDialog(true, close);

  return (
    <div className={styles['profile-modal-overlay']} onClick={closeOnOverlay ? close : undefined}>
      <div
        ref={ref}
        className={styles['profile-modal']}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={e => e.stopPropagation()}
      >
        <div className={styles['profile-modal-header']}>
          <h3 id={titleId} className={`${styles['profile-modal-title']} ${danger ? styles['profile-modal-title--danger'] : ''}`}>{title}</h3>
          <button type="button" className={styles['profile-modal-close']} onClick={close} aria-label="닫기" disabled={busy}>✕</button>
        </div>
        <div className={`${styles['profile-modal-body']} ${bodyClassName}`}>{children}</div>
        <div className={styles['profile-modal-footer']}>{footer}</div>
      </div>
    </div>
  );
}
