import { isAuthRejection, tryRefresh } from './axiosInstance';
import { getAccessToken, isExpiringSoon, setAccessToken } from './tokenStore';
import useAuthStore from '../store/authStore';
import { clearSession } from './clearSession';

// 로그인했던 사용자인지(비밀이 아닌 표시). 토큰 자체는 메모리와 HttpOnly 쿠키에만 있다.
const wasLoggedIn = () => !!localStorage.getItem('userEmail');

/** 앱 시작 때 쿠키(리프레시 토큰)로 액세스 토큰을 다시 받는다. 서버가 거절하면 로그인 표시를 지운다(로그인 화면으로 감).
 *  배포로 서버가 재시작 중이라 응답이 없으면 3초 뒤 한 번 더 시도한다. 비회원 화면은 회원 API 를 부르지 않아
 *  나중에 저절로 갱신될 기회가 없기 때문이다. 그래도 응답이 없으면 로그인 표시는 남긴다. */
export async function restoreSession() {
  if (!wasLoggedIn() || getAccessToken()) return;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const token = await tryRefresh();
      useAuthStore.setState({ token });
      return;
    } catch (err) {
      if (isAuthRejection(err)) {
        clearSession();
        useAuthStore.setState({ token: null, user: null, role: 'USER' });
        return;
      }
      if (attempt === 0) await new Promise(r => setTimeout(r, 3000));
    }
  }
}

/** 웹소켓 재접속 직전: 액세스 토큰이 1분 안에 만료되면 먼저 갱신한다. */
export async function ensureFreshAccessToken() {
  if (!wasLoggedIn() || !isExpiringSoon(getAccessToken())) return;
  try {
    const token = await tryRefresh();
    useAuthStore.setState({ token });
  } catch {
    /* 갱신 실패면 비로그인으로 접속한다(시세는 볼 수 있음). 다음 API 호출에서 로그인 화면으로 간다. */
  }
}

// 다른 탭에서 로그아웃하면(userEmail 삭제) 이 탭의 메모리 토큰도 버리고 로그인 화면으로 간다.
if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key === 'userEmail' && e.newValue === null && getAccessToken()) {
      setAccessToken(null);
      window.location.href = '/login';
    }
  });
}
