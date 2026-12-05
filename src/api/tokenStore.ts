// 액세스 토큰은 메모리에만 둔다(localStorage 에 두면 XSS 로 빼갈 수 있다).
// 새로고침하면 사라지므로 앱 시작 때 HttpOnly 쿠키(리프레시 토큰)로 다시 받는다(session.ts).
let accessToken: string | null = null;

export const getAccessToken = () => accessToken;

export const setAccessToken = (token: string | null | undefined) => {
  accessToken = token || null;
};

// JWT 의 exp(초)를 읽어 withinMs 안에 만료되면 true. 형식이 이상하면 만료된 것으로 본다.
export function isExpiringSoon(token: string | null, withinMs = 60_000): boolean {
  if (!token) return true;
  try {
    const payload = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')));
    return payload.exp * 1000 - Date.now() < withinMs;
  } catch {
    return true;
  }
}
