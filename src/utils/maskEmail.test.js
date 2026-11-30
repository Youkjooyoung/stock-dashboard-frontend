import { describe, expect, it } from 'vitest';
import { maskEmail } from './maskEmail';

describe('maskEmail', () => {
  it('앞 3글자와 도메인만 남긴다', () => {
    expect(maskEmail('abcdef@example.com')).toBe('abc***@example.com');
    expect(maskEmail('ab@example.com')).toBe('ab***@example.com');
  });
  it('이메일이 아니면 그대로 둔다', () => {
    expect(maskEmail('admin')).toBe('admin');
    expect(maskEmail(null)).toBe('');
  });
});
