import { describe, it, expect } from 'vitest';
import { isReplacementEmail } from './socialEmail';

describe('isReplacementEmail', () => {
  it('서비스가 만든 대체 이메일은 true', () => {
    expect(isReplacementEmail('kakao_123@kakao.com')).toBe(true);
    expect(isReplacementEmail('google_456@google.com')).toBe(true);
    expect(isReplacementEmail(`naver_${'aB3-_'.repeat(8)}xyz@naver.com`)).toBe(true); // 43자
  });

  it('실제 메일 주소는 false', () => {
    expect(isReplacementEmail('naver_fan@naver.com')).toBe(false);
    expect(isReplacementEmail('kakao_fan@gmail.com')).toBe(false);
    expect(isReplacementEmail('user@naver.com')).toBe(false);
    expect(isReplacementEmail('')).toBe(false);
    expect(isReplacementEmail(null)).toBe(false);
  });
});
