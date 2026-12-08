import { useId } from 'react';
import useDialog from '../hooks/useDialog';
import { isReplacementEmail } from '../utils/socialEmail';
import styles from '../styles/components/SignupFormStep.toss.module.css';

interface Props {
    email: string;
    msg: string;
    loading: boolean;
    onRecover: () => void;
    onClose: () => void;
    onLogin: () => void;
}

// 탈퇴 보류 계정 복구 창. 결과 문구·진행 상태는 부모가 들고 있다(닫았다 열어도 결과가 남게).
export default function RecoverAccountModal({ email, msg, loading, onRecover, onClose, onLogin }: Props) {
    const titleId = useId();
    const ref = useDialog(true, onClose);
    return (
        <div className={styles['recover-overlay']} onClick={onClose}>
            <div
                ref={ref}
                className={styles['recover-modal']}
                role="dialog"
                aria-modal="true"
                aria-labelledby={titleId}
                onClick={e => e.stopPropagation()}>
                <h3 id={titleId} className={styles['recover-title']}>탈퇴된 계정 발견</h3>
                <p className={styles['recover-desc']}>
                    <strong>{email}</strong> 계정이 탈퇴 보류 상태입니다.<br/>
                    {isReplacementEmail(email)
                        ? '복구하시면 가입하신 카카오·구글·네이버 로그인으로 이용할 수 있습니다.'
                        : '복구하시면 해당 이메일로 임시 비밀번호가 발송됩니다.'}
                </p>
                {msg && (
                    <p className={styles['recover-msg']}>{msg}</p>
                )}
                {!msg ? (
                    <div className={styles['recover-btn-row']}>
                        <button
                            type="button"
                            className={styles['recover-btn-cancel']}
                            onClick={onClose}>
                            취소
                        </button>
                        <button
                            type="button"
                            className={styles['recover-btn-confirm']}
                            onClick={onRecover}
                            disabled={loading}>
                            {loading ? '처리 중...' : '계정 복구'}
                        </button>
                    </div>
                ) : (
                    <button
                        type="button"
                        className={styles['recover-login-link']}
                        onClick={onLogin}>
                        로그인 페이지로 이동
                    </button>
                )}
            </div>
        </div>
    );
}
