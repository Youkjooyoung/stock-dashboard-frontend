import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import api, { serverMessage } from '../api/axiosInstance';
import useAuthStore from '../store/authStore';
import IdentityVerifyModal from '../components/IdentityVerifyModal';
import shared from '../styles/pages/AuthShared.module.css';
import PasswordInput from '../components/PasswordInput';

import { validatePassword, PASSWORD_HINT } from '../utils/password';

export default function ChangePasswordPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { logout } = useAuthStore();

  const stateVerifyToken = location.state?.verifyToken || '';

  const [verifyToken, setVerifyToken] = useState(stateVerifyToken);
  // 강제 변경이면 처음부터 본인인증 모달을 띄운다(첫 렌더에서 정해 effect 안 setState 를 피함).
  const [isForcePwChange] = useState(() => sessionStorage.getItem('forcePwChange') === 'Y');
  const [showIdentityModal, setShowIdentityModal] = useState(isForcePwChange);
  const [newPw, setNewPw]         = useState('');
  const [confirmPw, setConfirmPw] = useState('');
  const [msg, setMsg]             = useState('');
  const [msgType, setMsgType]     = useState('');
  const [loading, setLoading]     = useState(false);

  useEffect(() => {
    if (!isForcePwChange && !stateVerifyToken) navigate('/profile');
  }, [navigate, stateVerifyToken, isForcePwChange]);

  const handleIdentityVerified = (token) => {
    setVerifyToken(token);
    setShowIdentityModal(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMsg('');
    if (!newPw || !confirmPw) {
      setMsg('모든 항목을 입력해 주십시오.'); setMsgType('error'); return;
    }
    const pwErr = validatePassword(newPw);
    if (pwErr) { setMsg(pwErr); setMsgType('error'); return; }
    if (newPw !== confirmPw) {
      setMsg('새 비밀번호가 일치하지 않습니다.'); setMsgType('error'); return;
    }
    setLoading(true);
    try {
      await api.put('/user/password', { verifyToken, newPassword: newPw });
      sessionStorage.removeItem('forcePwChange'); // 변경이 끝나야 지운다(새로고침해도 강제 변경 화면 유지)
      setMsg('비밀번호를 바꿨습니다. 잠시 후 로그인 화면으로 이동합니다.'); setMsgType('success');
      // 이동할 때까지 버튼을 잠가 둔다(이미 쓴 인증 토큰으로 다시 보내지 않게).
      setTimeout(() => { logout(); navigate('/login'); }, 2000);
    } catch (err) {
      setMsg(serverMessage(err) || '비밀번호 변경에 실패했습니다.'); setMsgType('error');
      setLoading(false);
    }
  };

  if (showIdentityModal) {
    return (
      <div className="auth-page">
        <IdentityVerifyModal
          title="비밀번호 변경 본인인증"
          description="임시 비밀번호로 로그인되었습니다. 비밀번호 변경을 위해 본인인증이 필요합니다."
          onVerified={handleIdentityVerified}
          onClose={() => { logout(); navigate('/login'); }}
        />
      </div>
    );
  }

  if (!verifyToken) return null;

  return (
    <div className="auth-page">
      <div className="auth-card">
        {!isForcePwChange && (
          <div className="auth-topbar">
            <button type="button" className="auth-back" onClick={() => navigate('/profile')} aria-label="뒤로">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="15 18 9 12 15 6"/>
              </svg>
            </button>
            <span className={shared['topbar-spacer']} />
          </div>
        )}

        <form className="auth-body" onSubmit={handleSubmit} noValidate>
          <h1 className="auth-headline">비밀번호<br/>변경하기</h1>
          <p className="auth-sub">
            {isForcePwChange
              ? '계정이 복구되었습니다.\n보안을 위해 새 비밀번호를 설정해 주십시오.'
              : '본인인증이 완료되었습니다.\n새 비밀번호를 설정해 주십시오.'}
          </p>

          <div className="auth-field">
            <label className="auth-label" htmlFor="change-password">새 비밀번호</label>
            <PasswordInput
                id="change-password"
                placeholder={PASSWORD_HINT}
                value={newPw}
                onChange={e => { setNewPw(e.target.value); setMsg(''); }}
                autoComplete="new-password"
            />
          </div>

          <div className="auth-field">
            <label className="auth-label" htmlFor="change-password-confirm">새 비밀번호 확인</label>
            <PasswordInput
                id="change-password-confirm"
                placeholder="다시 한 번 입력"
                value={confirmPw}
                onChange={e => { setConfirmPw(e.target.value); setMsg(''); }}
                autoComplete="new-password"
                invalid={!!confirmPw && newPw !== confirmPw}
            />
            {confirmPw && newPw !== confirmPw && (
              <p className="auth-error-msg" role="alert">비밀번호가 일치하지 않습니다</p>
            )}
          </div>

          {msg && (
            msgType === 'success'
              ? <p className="auth-help-msg auth-success-msg" role="status">{msg}</p>
              : <p className="auth-error-msg" role="alert">{msg}</p>
          )}

          <div className="auth-cta-bar">
            <button
              type="submit"
              className={`auth-btn ${isForcePwChange ? shared['btn-submit-full'] : ''}`}
              disabled={loading || !newPw || newPw !== confirmPw}>
              {loading ? '변경 중...' : '비밀번호 변경'}
            </button>
            {!isForcePwChange && (
              <button
                type="button"
                className={`auth-btn auth-btn-secondary ${shared['btn-secondary-spaced']}`}
                onClick={() => navigate('/profile')}>
                취소
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
