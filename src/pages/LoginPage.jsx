import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import api, { serverMessage } from '../api/axiosInstance';
import useAuthStore from '../store/authStore';
import { API_BASE_URL } from '../config/env';
import { createOAuthState } from '../utils/oauthState';
import styles from '../styles/pages/LoginPage.toss.module.css';
import PasswordInput from '../components/PasswordInput';

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { setAuth } = useAuthStore();

  const [email, setEmail]           = useState(localStorage.getItem('savedEmail') || '');
  const [error, setError]           = useState('');
  const [loading, setLoading]       = useState(false);
  const [password, setPassword]     = useState('');
  const [rememberMe, setRememberMe] = useState(!!localStorage.getItem('savedEmail'));
  const [showResend, setShowResend] = useState(false);
  const [resendStatus, setResendStatus] = useState(null);
  const [resendError, setResendError] = useState('');
  const [cooldown, setCooldown]     = useState(0);
  const cooldownRef                 = useRef(null);

  useEffect(() => {
    return () => clearInterval(cooldownRef.current);
  }, []);

  const handleGoogleLogin = () => {
    window.location.href = `${API_BASE_URL}/api/auth/google/login?state=${createOAuthState()}`;
  };

  const handleNaverLogin = () => {
    window.location.href = `${API_BASE_URL}/api/auth/naver/login?state=${createOAuthState()}`;
  };

  const handleKakaoLogin = () => {
    window.location.href = `${API_BASE_URL}/api/auth/kakao/login?state=${createOAuthState()}`;
  };

  const handleLogin = async () => {
    setError('');
    setShowResend(false);
    if (!email || !password) { setError('이메일과 비밀번호를 입력해 주십시오.'); return; }
    setLoading(true);
    try {
      const res = await api.post('/auth/login', { email, password });
      const { accessToken, userId, role, forcePwChange } = res.data;
      setAuth(email, accessToken, userId, role);
      if (rememberMe) localStorage.setItem('savedEmail', email);
      else localStorage.removeItem('savedEmail');
      if (forcePwChange) {
        sessionStorage.setItem('forcePwChange', 'Y');
        navigate('/change-password');
        return;
      }
      // 관리자 전용 계정은 관리자 페이지로, 그 밖에는 로그인 전에 보려던 화면으로 돌아간다.
      const from = location.state?.from;
      navigate(role === 'ADMIN' ? '/admin' : (from && from !== '/login' ? from : '/'), { replace: true });
    } catch (err) {
      const msg = serverMessage(err) || '로그인에 실패했습니다.';
      setError(msg);
      if (msg === '이메일 인증이 필요합니다.') setShowResend(true);
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (cooldown > 0 || resendStatus === 'loading') return;
    setResendStatus('loading');
    try {
      await api.post('/auth/resend-verify', { email });
      setResendStatus('sent');
      setCooldown(60);
      cooldownRef.current = setInterval(() => {
        setCooldown(prev => {
          if (prev <= 1) { clearInterval(cooldownRef.current); return 0; }
          return prev - 1;
        });
      }, 1000);
    } catch (err) {
      // 시간당 재발송 한도 등 서버가 알려 준 이유를 보여 준다.
      setResendError(serverMessage(err) || '발송에 실패했습니다. 잠시 후 다시 시도해 주십시오.');
      setResendStatus('error');
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    handleLogin();
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <form className="auth-body" onSubmit={handleSubmit} noValidate>
          <h1 className="auth-headline">반갑습니다!<br/>로그인해 주십시오</h1>
          <p className="auth-sub">관심 종목을 관리하고 시장을 분석하십시오</p>

          <div className="auth-field">
            <label className="auth-label" htmlFor="login-email">이메일</label>
            <input id="login-email"
              className="auth-input"
              type="email"
              placeholder="email@example.com"
              value={email}
              onChange={e => setEmail(e.target.value)}
              autoComplete="email"
            />
          </div>

          <div className="auth-field">
            <label className="auth-label" htmlFor="login-password">비밀번호</label>
            <PasswordInput
                id="login-password"
                placeholder="비밀번호 입력"
                value={password}
                onChange={e => setPassword(e.target.value)}
                autoComplete="current-password"
            />
          </div>

          <div className={styles['remember-row']}>
            <label className="check-label">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={e => setRememberMe(e.target.checked)}
              />
              아이디 기억하기
            </label>
            <Link to="/forgot-password" className={styles['forgot-link']}>비밀번호 찾기</Link>
          </div>

          {error && <p className="auth-error-msg" role="alert">{error}</p>}

          {showResend && (
            <div className={styles['resend-box']}>
              <p className={styles['resend-desc']}>인증 메일을 받지 못하셨습니까?</p>
              <button
                className={styles['btn-resend']}
                type="button"
                onClick={handleResend}
                disabled={cooldown > 0 || resendStatus === 'loading'}>
                {resendStatus === 'loading'
                  ? '발송 중...'
                  : cooldown > 0
                  ? `재발송 (${cooldown}초)`
                  : '인증 메일 재발송'}
              </button>
              {resendStatus === 'sent' && (
                <p className={styles['resend-msg-success']}>인증 메일을 다시 보냈습니다. 받은 편지함을 확인해 주십시오.</p>
              )}
              {resendStatus === 'error' && (
                <p className={styles['resend-msg-error']} role="alert">{resendError}</p>
              )}
            </div>
          )}

          <div className="auth-cta-bar">
            <button
              className="auth-btn"
              type="submit"
              disabled={loading}>
              {loading ? '처리 중...' : '로그인'}
            </button>

            <div className="auth-divider">또는</div>

            <div className="auth-social">
              <button type="button" className="auth-social-btn kakao" onClick={handleKakaoLogin}>
                <span className="icon-circle">K</span>
                카카오로 로그인
              </button>
              <button type="button" className="auth-social-btn google" onClick={handleGoogleLogin}>
                <span className="icon-circle">G</span>
                Google로 로그인
              </button>
              <button type="button" className="auth-social-btn naver" onClick={handleNaverLogin}>
                <span className="icon-circle">N</span>
                네이버로 로그인
              </button>
            </div>

            <div className="auth-foot">
              계정이 없으십니까?
              <button
                type="button"
                className={styles['toggle-link']}
                onClick={() => navigate('/signup')}>
                회원가입
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
