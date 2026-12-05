import { setAccessToken } from './tokenStore';
import { queryClient } from './queryClient';
import useAlertStore from '../store/alertStore';

const AUTH_KEYS = ['userEmail', 'userId', 'userRole', 'kakaoNickname', 'provider', 'userAvatar'];

// 로그아웃·세션 만료 공통: 토큰, 로그인 표시, 이전 사용자의 서버 데이터 캐시와 알림 배지를 지운다.
export function clearSession() {
  setAccessToken(null);
  AUTH_KEYS.forEach(k => localStorage.removeItem(k));
  sessionStorage.removeItem('forcePwChange');
  queryClient.clear();
  useAlertStore.getState().reset();
}
