import { describe, it, expect, beforeEach } from 'vitest';
import { createOAuthState, consumeOAuthState } from './oauthState';

describe('oauthState', () => {
  beforeEach(() => sessionStorage.clear());

  it('이 탭에서 만든 state 만 통과하고, 한 번 쓰면 다시 쓸 수 없다', () => {
    const state = createOAuthState();
    expect(state).toMatch(/^[0-9a-f]{48}$/);
    expect(consumeOAuthState(state)).toBe(true);
    expect(consumeOAuthState(state)).toBe(false);
  });

  it('[보안] 로그인을 시작하지 않은 탭(남이 보낸 링크)은 거부한다', () => {
    expect(consumeOAuthState('attacker-state-0000000000')).toBe(false);
    expect(consumeOAuthState(null)).toBe(false);
  });

  it('다른 state 는 거부한다', () => {
    createOAuthState();
    expect(consumeOAuthState('0'.repeat(48))).toBe(false);
  });
});
