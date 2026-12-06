import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { serverMessage } from '../api/axiosInstance';
import shared from '../styles/pages/AuthShared.module.css';
import styles from '../styles/components/EmailVerifyStep.toss.module.css';

export default function EmailVerifyStep({ email }) {
    const navigate = useNavigate();
    const [resendStatus, setResendStatus] = useState(null);
    const [errorMsg, setErrorMsg] = useState('');

    const handleResend = async () => {
        setResendStatus('loading');
        try {
            await api.post('/auth/resend-verify', { email });
            setResendStatus('sent');
            setTimeout(() => setResendStatus(null), 60000); // 60초 뒤 다시 보낼 수 있다(로그인 화면과 같은 간격)
        } catch (err) {
            setErrorMsg(serverMessage(err) || '재발송에 실패했습니다. 잠시 후 다시 시도해 주십시오.'); // 시간당 횟수 제한 안내 등
            setResendStatus('error');
        }
    };

    return (
        <>
            <div className="auth-hero">
                <div className="auth-hero-emoji">✉️</div>
                <h1 className="auth-hero-title">이메일 인증을<br/>완료해 주십시오</h1>
                <p className="auth-hero-sub">아래 이메일로 인증 메일을 보냈습니다.<br/>메일함에서 인증 버튼을 눌러 주십시오.</p>
                <div className="auth-email-pill">
                    <span className={shared['email-pill-icon']}>✉</span> {email}
                </div>
            </div>

            <div className="auth-body">
                <ul className={styles['info-list']}>
                    <li>이메일 수신함을 확인해 주십시오.</li>
                    <li>스팸 메일함도 확인해 주십시오.</li>
                    <li>링크는 24시간 동안 유효합니다.</li>
                </ul>
                {resendStatus === 'sent' && (
                    <p className="auth-help-msg auth-success-msg" role="status">인증 메일을 다시 보냈습니다. 60초 뒤 다시 보낼 수 있습니다.</p>
                )}
                {resendStatus === 'error' && (
                    <p className="auth-error-msg" role="alert">{errorMsg}</p>
                )}
            </div>

            <div className="auth-cta-bar">
                <button
                    type="button"
                    className="auth-btn"
                    onClick={() => navigate('/login')}>
                    로그인 페이지로 이동
                </button>
                <button
                    type="button"
                    className={`auth-btn auth-btn-secondary ${shared['btn-secondary-spaced']}`}
                    onClick={handleResend}
                    disabled={resendStatus === 'loading' || resendStatus === 'sent'}>
                    {resendStatus === 'loading' ? '발송 중...' : '인증 메일 재발송'}
                </button>
            </div>
        </>
    );
}
