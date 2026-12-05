import { describe, it, expect } from 'vitest';
import { validatePassword } from './password';

// 서버(InputValidator.java) 정규식과 결과가 같아야 한다.
const SERVER = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*]).{8,64}$/;

describe('validatePassword', () => {
  it.each([
    'Abcdefg1!', 'Abcdefgh1234!', 'aB1!aB1!', `Aa1!${'x'.repeat(60)}`,
    '', 'abc123', 'abcdefg1!', 'ABCDEFG1!', 'Abcdefgh!', 'Abcdefgh1', 'Ab1!', `Aa1!${'x'.repeat(61)}`,
  ])('서버 규칙과 같은 판정: %s', (pw) => {
    expect(validatePassword(pw) === null).toBe(SERVER.test(pw));
  });
});
