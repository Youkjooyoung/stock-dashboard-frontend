// 서버 InputValidator.PASSWORD_PATTERN 과 같은 규칙: 8~64자, 소문자·대문자·숫자·특수문자(!@#$%^&*) 모두 포함.
export const PASSWORD_HINT = '영문 대소문자·숫자·특수문자 포함 8자 이상';

export function validatePassword(pw: string): string | null {
  if (!pw) return '비밀번호를 입력해 주십시오.';
  if (pw.length < 8) return '비밀번호는 8자 이상이어야 합니다.';
  if (pw.length > 64) return '비밀번호는 64자 이하여야 합니다.';
  if (!/[a-z]/.test(pw)) return '소문자(a-z)를 포함해야 합니다.';
  if (!/[A-Z]/.test(pw)) return '대문자(A-Z)를 포함해야 합니다.';
  if (!/[0-9]/.test(pw)) return '숫자를 포함해야 합니다.';
  if (!/[!@#$%^&*]/.test(pw)) return '특수문자(!@#$%^&*)를 포함해야 합니다.';
  return null;
}
