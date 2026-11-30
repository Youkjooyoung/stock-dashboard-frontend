import { describe, it, expect } from 'vitest';
import { getAccessToken, setAccessToken, isExpiringSoon } from './tokenStore';

const jwt = (expSecondsFromNow) => {
  const payload = btoa(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + expSecondsFromNow }))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return `h.${payload}.s`;
};

describe('tokenStore (액세스 토큰 메모리 보관)', () => {
  it('[보안] 토큰을 localStorage 에 쓰지 않는다', () => {
    setAccessToken('abc');
    expect(getAccessToken()).toBe('abc');
    expect(localStorage.getItem('accessToken')).toBeNull();
    setAccessToken(null);
    expect(getAccessToken()).toBeNull();
  });

  it('1분 안에 만료되는 토큰·형식이 깨진 토큰은 곧 만료로 본다', () => {
    expect(isExpiringSoon(jwt(30))).toBe(true);
    expect(isExpiringSoon(jwt(3600))).toBe(false);
    expect(isExpiringSoon('broken')).toBe(true);
    expect(isExpiringSoon(null)).toBe(true);
  });
});
