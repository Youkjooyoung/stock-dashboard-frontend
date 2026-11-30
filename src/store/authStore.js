import { create } from 'zustand';
import api from '../api/axiosInstance';
import { getAccessToken, setAccessToken } from '../api/tokenStore';

// 리프레시 토큰은 서버가 HttpOnly 쿠키로 관리한다(자바스크립트가 읽을 수 없어 XSS 로 빼갈 수 없다).
// 예전 버전이 localStorage 에 남긴 리프레시 토큰은 지운다.
localStorage.removeItem('refreshToken');
// 액세스 토큰도 이제 메모리에만 둔다(tokenStore). 예전 버전이 남긴 값은 지운다.
localStorage.removeItem('accessToken');

const useAuthStore = create((set) => ({
  token: getAccessToken(),
  user:  localStorage.getItem('userEmail')   || null,
  role:  localStorage.getItem('userRole')    || 'USER',

  logout: async () => {
    try {
      // 서버가 쿠키의 리프레시 토큰을 무효화하고 쿠키를 지운다.
      // 빈 JSON 본문: null 이면 폼 형식으로 나가 서버가 415 로 거부해 토큰이 무효화되지 않는다.
      await api.post('/auth/logout', {});
    } catch (error) {
      console.error("로그아웃 API 에러:", error);
    } finally {
      setAccessToken(null);
      localStorage.removeItem('refreshToken');
      localStorage.removeItem('userEmail');
      localStorage.removeItem('kakaoNickname');
      localStorage.removeItem('provider');
      localStorage.removeItem('userId');
      localStorage.removeItem('userRole');
      set({ user: null, token: null, role: 'USER' });
    }
  },

  setAuth: (email, accessToken, userId, role = 'USER') => {
    setAccessToken(accessToken);
    localStorage.setItem('userEmail',    email);
    localStorage.setItem('userRole',     role);
    if (userId) localStorage.setItem('userId', String(userId));
    set({ user: email, token: accessToken, role });
  },
}));

export default useAuthStore;