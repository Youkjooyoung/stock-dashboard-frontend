import { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from '../hooks/useToast';
import useAuthStore from '../store/authStore';
import api, { serverMessage } from '../api/axiosInstance';
import { consumeOAuthState } from '../utils/oauthState';

export default function OAuthCallbackPage() {
  const navigate = useNavigate();
  const { setAuth } = useAuthStore();
  const { showToast } = useToast();
  const isRequestSent = useRef(false);

  useEffect(() => {
    if (isRequestSent.current) return;
    isRequestSent.current = true;

    const params = new URLSearchParams(window.location.search);
    const code   = params.get('code');
    const state  = params.get('state');
    // code 가 방문 기록에 남지 않게 주소에서 바로 지운다.
    window.history.replaceState(null, '', window.location.pathname);

    // 토큰은 주소로 받지 않는다. code 는 이 탭에서 시작한 로그인(state 일치)일 때만 토큰으로 바꾼다.
    if (!code || !consumeOAuthState(state)) {
      // 동의 화면에서 취소했거나(error 파라미터) 다른 탭에서 시작한 로그인이다.
      showToast(params.get('error') ? '소셜 로그인을 취소했습니다.' : '소셜 로그인을 다시 시도해 주십시오.', 'warning');
      navigate('/login', { replace: true });
      return;
    }

    const path = window.location.pathname;
    const provider = path.includes('kakao') ? 'kakao' : path.includes('naver') ? 'naver' : 'google';
    // 네이버는 토큰 교환에도 state 가 필요하다(카카오·구글은 무시한다).
    api.post(`/auth/${provider}/exchange`, { code, state })
      .then(res => {
        // 처음 온 소셜 사용자: 계정이 아직 없다. 본인인증 화면으로 보낸다. 가입 토큰은 주소가 아니라 화면 상태로 넘긴다.
        if (res.data.signupRequired) {
          const { signupToken, suggestedNickname } = res.data;
          navigate('/signup/social', { replace: true, state: { signupToken, provider, suggestedNickname } });
          return;
        }
        const { accessToken, email, nickname, role, userId } = res.data;
        setAuth(email, accessToken, userId || null, role || 'USER');
        localStorage.setItem('kakaoNickname', nickname || '');
        localStorage.setItem('provider', provider);
        navigate(role === 'ADMIN' ? '/admin' : '/'); // 관리자 전용 계정은 관리자 페이지로
      })
      .catch(err => {
        // 탈퇴·잠금·관리자 계정 등 서버가 알려 준 이유를 보여 준다.
        showToast(serverMessage(err) || '소셜 로그인에 실패했습니다.', 'error');
        navigate('/login', { replace: true });
      });
  }, [navigate, setAuth, showToast]);

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-hero">
          <div className="auth-hero-emoji">⏳</div>
          <h2 className="auth-hero-title">로그인 처리 중...</h2>
          <p className="auth-hero-sub">잠시만 기다려 주십시오.</p>
        </div>
      </div>
    </div>
  );
}
