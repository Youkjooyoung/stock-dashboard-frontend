// 소셜 로그인 state: 로그인을 시작한 이 브라우저(탭)만 결과를 받도록 한다.
// 남이 발급받은 code 를 담은 링크(로그인 CSRF)는 이 탭에 같은 state 가 없어서 거부된다.
const KEY = 'oauthState';

export function createOAuthState(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(24));
  const state = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
  sessionStorage.setItem(KEY, state);
  return state;
}

// 한 번만 쓸 수 있다. 같으면 true.
export function consumeOAuthState(received: string | null): boolean {
  const expected = sessionStorage.getItem(KEY);
  sessionStorage.removeItem(KEY);
  return !!expected && received === expected;
}
