import axios from 'axios';
import { API_BASE_URL } from '../config/env';
import { getAccessToken, setAccessToken } from './tokenStore';
import { clearSession } from './clearSession';

const BASE = `${API_BASE_URL}/api`;

const api = axios.create({
  baseURL:         BASE,
  timeout:         10000,
  withCredentials: true,
  xsrfCookieName:  'XSRF-TOKEN',
  xsrfHeaderName:  'X-XSRF-TOKEN',
});

api.interceptors.request.use((config) => {
  const token = getAccessToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

const clearAuthAndRedirect = () => {
  clearSession();
  window.location.href = '/login';
};

// ── 동시 401 처리용 큐 패턴 ──────────────────────────────
let isRefreshing = false;
let failedQueue: { resolve: (token: string | null) => void; reject: (err: unknown) => void }[] = [];

const processQueue = (error: unknown, token: string | null = null) => {
  failedQueue.forEach(({ resolve, reject }) => {
    if (error) reject(error); else resolve(token);
  });
  failedQueue = [];
};

// 리프레시 토큰은 HttpOnly 쿠키라 브라우저가 붙인다. 여러 탭이 동시에 갱신해도 서버가 30초 유예로 받아 준다.
export const tryRefresh = async (): Promise<string> => {
  // 본문 없이(null) 보내면 axios 가 폼 형식 Content-Type 을 붙여 서버가 415 로 거부한다. 빈 JSON 을 보낸다.
  const res = await axios.post(`${BASE}/auth/refresh`, {}, { withCredentials: true, timeout: 10000 });
  setAccessToken(res.data.accessToken);
  return res.data.accessToken;
};

// 서버가 리프레시 토큰을 거절했는지(401·403). 응답 없는 네트워크 오류나 서버 재시작 중 5xx 면 로그인을 유지한다.
export const isAuthRejection = (err: unknown) => [401, 403].includes((err as { response?: { status?: number } } | null)?.response?.status ?? 0);

// 서버가 보낸 오류 문구(화면에 보여도 되는 값). 없으면 undefined 라 호출부가 기본 문구를 붙인다.
export const serverMessage = (err: unknown): string | undefined => (err as { response?: { data?: { message?: string } } } | null)?.response?.data?.message;
// ─────────────────────────────────────────────────────────

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const status          = error.response?.status;
    // 메모리 토큰이 없어도 로그인했던 사용자(userEmail)면 쿠키로 갱신을 시도한다.
    const hasToken        = !!getAccessToken() || !!localStorage.getItem('userEmail');

    // 로그인·가입 같은 인증 요청의 401/403(잠김 등)은 그 자체가 답이다. 갱신을 시도하면 실패 시 화면이 새로 열려 안내가 사라진다.
    if ((status === 403 && !hasToken) || originalRequest?.url?.startsWith('/auth/')) {
      return Promise.reject(error);
    }

    if ((status === 401 || (status === 403 && hasToken)) && !originalRequest._retry) {
      originalRequest._retry = true;

      // 이미 refresh 진행 중이면 큐에 적재 후 대기
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          failedQueue.push({ resolve, reject });
        })
          .then(token => {
            originalRequest.headers.Authorization = `Bearer ${token}`;
            return api(originalRequest);
          });
      }

      isRefreshing = true;
      try {
        const newToken = await tryRefresh();
        processQueue(null, newToken);
        originalRequest.headers.Authorization = `Bearer ${newToken}`;
        return api(originalRequest);
      } catch (refreshError) {
        processQueue(refreshError, null);
        if (!isAuthRejection(refreshError)) return Promise.reject(error);
        clearAuthAndRedirect();
        return Promise.reject(refreshError);
      } finally {
        isRefreshing = false;
      }
    }

    return Promise.reject(error);
  }
);

export default api;
