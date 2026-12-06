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

// 사용자에게 보여 줄 오류 문구. 서버가 보낸 message(화면에 보여도 되는 값)가 먼저다.
// 없으면 연결 끊김·시간 초과·용량 초과·서버 장애처럼 상황을 알 수 있는 문구를 주고, 그 밖에는 undefined 라 호출부가 기본 문구를 붙인다.
export const serverMessage = (err: unknown): string | undefined => {
  const e = err as { code?: string; response?: { status?: number; data?: { message?: unknown } } } | null;
  const message = e?.response?.data?.message;
  if (typeof message === 'string' && message.trim()) return message;
  if (!e || typeof e !== 'object' || !('isAxiosError' in e || 'response' in e || 'code' in e)) return undefined;
  if (e.code === 'ECONNABORTED' || e.code === 'ETIMEDOUT') return '응답이 늦어지고 있습니다. 잠시 후 다시 시도해 주십시오.';
  const status = e.response?.status;
  if (!status) return e.code === 'ERR_CANCELED' ? undefined : '서버에 연결하지 못했습니다. 인터넷 연결을 확인하고 다시 시도해 주십시오.';
  if (status === 413) return '파일이 너무 큽니다. 크기를 줄여서 다시 올려 주십시오.';
  if (status === 429) return '요청이 너무 많습니다. 잠시 후 다시 시도해 주십시오.';
  if (status >= 500) return '서버에 문제가 생겼습니다. 잠시 후 다시 시도해 주십시오.';
  return undefined;
};
// ─────────────────────────────────────────────────────────

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;
    const status          = error.response?.status;
    // 메모리 토큰이 없어도 로그인했던 사용자(userEmail)면 쿠키로 갱신을 시도한다.
    const hasToken        = !!getAccessToken() || !!localStorage.getItem('userEmail');

    // 로그인·가입 같은 인증 요청의 401/403(잠김 등)은 그 자체가 답이다. 갱신을 시도하면 실패 시 화면이 새로 열려 안내가 사라진다.
    // 로그인한 적 없는 방문자의 401·403 도 갱신할 세션이 없으니 그대로 돌려준다(공지처럼 공개 화면에서 로그인 화면으로 튕기지 않게).
    if (([401, 403].includes(status) && !hasToken) || originalRequest?.url?.startsWith('/auth/')) {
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
