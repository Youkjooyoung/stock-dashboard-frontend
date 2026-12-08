import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import api, { serverMessage } from '../api/axiosInstance';
import ExistingAccountStep from '../components/ExistingAccountStep';
import { useToast } from '../hooks/useToast';
import useAuthStore from '../store/authStore';
import { validateNickname, NICKNAME_HINT } from '../utils/nickname';
import { loadPortOne, requestCertification } from '../utils/portone';
import shared from '../styles/pages/AuthShared.module.css';
import styles from '../styles/components/SignupFormStep.toss.module.css';

// OAuthCallbackPage 가 넘긴 화면 상태. 가입 토큰(10분)은 주소에 넣지 않는다.
interface SocialSignupState { signupToken: string; provider: 'kakao' | 'google' | 'naver'; suggestedNickname?: string }
interface ExistingInfo { provider: string | null; maskedEmail: string | null }

const PROVIDER_LABELS = { kakao: '카카오', google: '구글', naver: '네이버' };

/** 처음 온 소셜 사용자의 가입: 닉네임·약관 동의 후 본인인증을 마쳐야 계정이 만들어진다(만 14세 미만 차단). */
export default function SocialSignupPage() {
    const navigate = useNavigate();
    const { showToast } = useToast();
    const setAuth = useAuthStore(s => s.setAuth);
    const signup = useLocation().state as SocialSignupState | null;
    const nicknameRef = useRef<HTMLInputElement>(null);
    const [nickname, setNickname] = useState(signup?.suggestedNickname ?? '');
    const [nicknameError, setNicknameError] = useState('');
    const [agreed, setAgreed] = useState(false);
    const [termsError, setTermsError] = useState('');
    const [loading, setLoading] = useState(false);
    const [existing, setExisting] = useState<ExistingInfo | null>(null);

    useEffect(loadPortOne, []);

    if (!signup?.signupToken) return <Navigate to="/login" replace />;

    const showNicknameError = (message: string) => {
        setNicknameError(message);
        nicknameRef.current?.focus();
    };

    const handleSubmit = async (e: FormEvent) => {
        e.preventDefault();
        const nickErr = validateNickname(nickname);
        setTermsError(agreed ? '' : '이용약관에 동의해 주십시오.');
        if (nickErr) { showNicknameError(nickErr); return; }
        setNicknameError('');
        if (!agreed) return;

        let impUid: string;
        try {
            impUid = await requestCertification();
        } catch (err) {
            showToast((err as Error).message, 'error');
            return;
        }

        setLoading(true);
        try {
            const { data } = await api.post('/auth/social/signup', { signupToken: signup.signupToken, impUid, nickname });
            if (data.existingMember) {
                setExisting({ provider: data.existingProvider ?? null, maskedEmail: data.existingMaskedEmail ?? null });
                return;
            }
            setAuth(data.email, data.accessToken, data.userId || null, data.role || 'USER');
            localStorage.setItem('kakaoNickname', data.nickname || '');
            localStorage.setItem('provider', signup.provider);
            navigate('/', { replace: true });
        } catch (err) {
            const status = (err as { response?: { status?: number } }).response?.status;
            const message = serverMessage(err);
            // 닉네임 형식은 보내기 전에 검사했으니, 칸 오류는 중복(409)만. 400(본인인증 실패 등)은 아래 토스트로 이유를 보여 준다.
            if (status === 409) { showNicknameError(message || '이미 사용 중인 닉네임입니다.'); return; }
            showToast(message || '가입 중 오류가 발생했습니다.', 'error');
            // 만 14세 미만(403)·가입 시간 만료(410): 이 가입 토큰은 더 못 쓴다. 화면 상태째 버리고 로그인으로.
            if (status === 403 || status === 410) navigate('/login', { replace: true });
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="auth-page">
            <div className="auth-card">
                <div className="auth-topbar">
                    <button type="button" className="auth-back" onClick={() => navigate('/login', { replace: true })} aria-label="로그인으로">
                        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="15 18 9 12 15 6"/>
                        </svg>
                    </button>
                    <span className={shared['topbar-spacer']} />
                </div>

                {existing ? (
                    <ExistingAccountStep provider={existing.provider} maskedEmail={existing.maskedEmail} />
                ) : (
                    <form className="auth-body" onSubmit={handleSubmit} noValidate>
                        <h1 className="auth-headline">본인인증하고<br/>가입을 마쳐 주십시오</h1>
                        <p className="auth-sub">
                            {PROVIDER_LABELS[signup.provider] ?? '소셜'} 계정으로 처음 오셨습니다. 만 14세 이상 본인 명의 휴대폰으로 인증하면 가입이 끝납니다.
                        </p>

                        <div className="auth-field">
                            <label className="auth-label" htmlFor="social-nickname">
                                닉네임 <span className={styles.required}>*</span>
                            </label>
                            <input
                                id="social-nickname"
                                ref={nicknameRef}
                                className={`auth-input ${nicknameError ? 'error' : ''}`}
                                aria-invalid={!!nicknameError}
                                aria-describedby={nicknameError ? 'social-nickname-hint social-nickname-error' : 'social-nickname-hint'}
                                name="nickname"
                                autoComplete="nickname"
                                placeholder="닉네임을 입력하십시오"
                                maxLength={8}
                                value={nickname}
                                onChange={e => setNickname(e.target.value)}
                            />
                            <p id="social-nickname-hint" className={styles.hint}>{NICKNAME_HINT}</p>
                            {nicknameError && <p id="social-nickname-error" className="auth-error-msg" role="alert">{nicknameError}</p>}
                        </div>

                        <div className={styles['terms-row']}>
                            <label className={styles['terms-label']}>
                                <input type="checkbox" name="agreedTerms" checked={agreed} onChange={e => setAgreed(e.target.checked)} />
                                <span>
                                    <a href="/terms" target="_blank" rel="noreferrer" className={styles['terms-link']}>이용약관</a>{' '}및{' '}
                                    <a href="/privacy" target="_blank" rel="noreferrer" className={styles['terms-link']}>개인정보처리방침</a>에 동의합니다{' '}
                                    <span className={styles.required}>(필수)</span>
                                </span>
                            </label>
                            {termsError && <p className="auth-error-msg" role="alert">{termsError}</p>}
                        </div>

                        <div className="auth-cta-bar">
                            <button className="auth-btn" type="submit" disabled={loading}>
                                {loading ? '가입 처리 중...' : '휴대폰 본인인증하고 가입하기'}
                            </button>
                        </div>
                    </form>
                )}
            </div>
        </div>
    );
}
