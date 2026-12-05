// 관리자 표에서 이메일 가운데를 가린다: 'abcdef@x.com' → 'abc***@x.com'. 이메일 형식이 아니면 그대로.
export function maskEmail(email: string | null | undefined): string {
  const s = String(email ?? '');
  const at = s.indexOf('@');
  if (at <= 0) return s;
  return `${s.slice(0, Math.min(3, at))}***${s.slice(at)}`;
}
