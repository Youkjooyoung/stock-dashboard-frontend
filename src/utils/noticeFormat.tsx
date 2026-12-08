import type { ReactNode } from 'react';
import styles from '../styles/components/NoticeFormat.module.css';

// 공지 본문 강조. 본문은 텍스트로 저장하고 화면에서만 바꾼다(HTML 로 해석하지 않는다).
// 색은 정해진 이름만 받는다: 자유 색상은 다크 모드 대비·접근성을 지킬 수 없다.
const COLORS: Record<string, string> = { 빨강: styles.red, 민트: styles.mint };
const TOKEN = /(\*\*[^*\n]+\*\*|\{(?:빨강|민트):[^}\n]+\})/;
const BOLD = /(\*\*[^*\n]+\*\*)/;

// split 의 캡처 그룹 때문에 홀수 번째 조각이 표시와 맞은 부분이다.
const bold = (text: string) =>
  text.split(BOLD).map((p, i) => (i % 2 ? <strong key={i}>{p.slice(2, -2)}</strong> : p));

/** `**굵게**`, `{빨강:문장}`, `{민트:문장}`(색 안에 굵게 가능). 닫히지 않거나 모르는 이름은 글자 그대로 둔다. */
export function formatNotice(text: string): ReactNode[] {
  return text.split(TOKEN).map((part, i) => {
    if (i % 2 === 0) return part;
    if (part.startsWith('**')) return <strong key={i}>{part.slice(2, -2)}</strong>;
    const colon = part.indexOf(':');
    return <span key={i} className={COLORS[part.slice(1, colon)]}>{bold(part.slice(colon + 1, -1))}</span>;
  });
}

/** 선택한 글자를 표시로 감싼다. 여러 줄이면 줄마다 감싼다(표시는 줄을 넘지 않는다). 선택이 없으면 빈 표시 가운데에 커서. */
export function wrapSelection(value: string, start: number, end: number, before: string, after: string) {
  if (start === end) {
    return { value: value.slice(0, start) + before + after + value.slice(end), cursor: start + before.length };
  }
  const wrapped = value.slice(start, end).split('\n').map(line => (line ? before + line + after : line)).join('\n');
  return { value: value.slice(0, start) + wrapped + value.slice(end), cursor: start + wrapped.length };
}
