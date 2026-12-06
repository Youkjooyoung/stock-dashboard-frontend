import React, { useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import api, { serverMessage } from '../api/axiosInstance';

export default function OAuthLinkCallbackPage() {
  const navigate = useNavigate();
  const isRequestSent = useRef(false);

  useEffect(() => {
    if (isRequestSent.current) return;
    isRequestSent.current = true;

    const params = new URLSearchParams(window.location.search);
    const code   = params.get('code');
    const state  = params.get('state');
    // 주소창과 방문 기록에 code/state 가 남지 않도록 지운다.
    window.history.replaceState(null, '', window.location.pathname);

    if (!code || !state) {
      // 동의 화면에서 취소하면 소셜 서비스가 code 없이 error 만 붙여 돌려보낸다.
      const linkError = params.get('error') ? '소셜 계정 연동을 취소했습니다.' : '소셜 계정 연동 정보가 없습니다. 다시 시도해 주십시오.';
      navigate('/profile?linkError=true', { state: { linkError } });
      return;
    }

    // state 는 서버가 연동 시작 때 발급한 일회용 값이다. 누가 요청했는지는 서버가 기억한다.
    api.post('/auth/link/callback', { code, state })
      .then(res => navigate(`/profile?linked=${res.data.provider}`))
      .catch(err => navigate('/profile?linkError=true', {
        // 이유(예: 이미 다른 계정에 연동된 소셜 계정)는 주소가 아니라 화면 상태로 넘긴다.
        state: { linkError: serverMessage(err) || '소셜 계정 연동에 실패했습니다.' },
      }));
  }, [navigate]);

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-hero">
          <div className="auth-hero-emoji">🔗</div>
          <h2 className="auth-hero-title">계정 연동 처리 중...</h2>
          <p className="auth-hero-sub">잠시만 기다려 주십시오.</p>
        </div>
      </div>
    </div>
  );
}
