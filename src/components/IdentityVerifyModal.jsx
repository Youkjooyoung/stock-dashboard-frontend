import { useState, useEffect } from 'react';
import api, { serverMessage } from '../api/axiosInstance';
import useDialog from '../hooks/useDialog';
import { loadPortOne, requestCertification } from '../utils/portone';
import styles from '../styles/components/IdentityVerifyModal.module.css';

export default function IdentityVerifyModal({ onVerified, onClose, title, description }) {
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState('');
    const dialogRef = useDialog(true, onClose);

    useEffect(loadPortOne, []);

    const handleVerify = async () => {
        setError('');
        setLoading(true); // 팝업이 열린 동안 버튼을 숨긴다

        let impUid;
        try {
            impUid = await requestCertification();
        } catch (err) {
            setLoading(false);
            setError(err.message); // 모듈 로딩 중·취소·실패 이유
            return;
        }

        try {
            const { data } = await api.post('/auth/verify-identity', { impUid });
            setLoading(false);
            onVerified(data.verifyToken);
        } catch (err) {
            setLoading(false);
            setError(serverMessage(err) || '본인인증 확인에 실패했습니다.');
        }
    };

    return (
        <div className={styles.overlay} onClick={onClose}>
            <div
                ref={dialogRef}
                className={styles.modal}
                role="dialog"
                aria-modal="true"
                aria-label={title || '본인인증'}
                onClick={e => e.stopPropagation()}
            >
                <h3 className={styles.title}>{title || '본인인증'}</h3>
                <p className={styles.desc}>
                    {description || '보안을 위해 본인인증이 필요합니다. 휴대폰 인증을 진행해 주십시오.'}
                </p>
                <div className={styles.icon}>🔐</div>

                {error && <p className={styles['error-msg']}>{error}</p>}

                {loading ? (
                    <p className={styles['loading-text']}>본인인증 확인 중...</p>
                ) : (
                    <>
                        <button className={styles['btn-verify']} onClick={handleVerify} autoFocus>
                            휴대폰 본인인증
                        </button>
                        <button className={styles['btn-cancel']} onClick={onClose}>
                            취소
                        </button>
                    </>
                )}
            </div>
        </div>
    );
}
