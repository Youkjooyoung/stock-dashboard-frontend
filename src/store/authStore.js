import { create } from 'zustand';
import api from '../api/axiosInstance';

// 리프레시 토큰은 서버가 HttpOnly 쿠키로 관리한다(자바스크립트가 읽을 수 없어 XSS 로 빼갈 수 없다).
// 예전 버전이 localStorage 에 남긴 리프레시 토큰은 지운다.
localStorage.removeItem('refreshToken');

const useAuthStore = create((set) => ({
  token: localStorage.getItem('accessToken') || null,
  user:  localStorage.getItem('userEmail')   || null,
  role:  localStorage.getItem('userRole')    || 'USER',

  logout: async () => {
    try {
      // 서버가 쿠키의 리프레시 토큰을 무효화하고 쿠키를 지운다.
      await api.post('/auth/logout');
    } catch (error) {
      console.error("로그아웃 API 에러:", error);
    } finally {
      localStorage.removeItem('accessToken');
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
    localStorage.setItem('accessToken',  accessToken);
    localStorage.setItem('userEmail',    email);
    localStorage.setItem('userRole',     role);
    if (userId) localStorage.setItem('userId', String(userId));
    set({ user: email, token: accessToken, role });
  },
}));

export default useAuthStore;