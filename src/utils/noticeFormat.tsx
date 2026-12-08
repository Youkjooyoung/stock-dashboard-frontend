import type { ReactNode } from 'react';
import styles from '../styles/components/NoticeFormat.module.css';

// 공지 본문: 관리자 편집기(Tiptap)가 만든 HTML 을 저장한다. 기존 공지·자동 안내는 일반 텍스트다.
// 화면에는 허용한 태그만 React 요소로 옮긴다(innerHTML 을 쓰지 않고 속성은 하나도 옮기지 않는다).
const TAGS: Record<string, string> = { P: 'p', STRONG: 'strong', U: 'u', H3: 'h3', UL: 'ul', OL: 'ol', LI: 'li', BR: 'br' };
export const TONES: Record<string, string> = { red: styles.red, mint: styles.mint };

export const isRichNotice = (text: string) => /^<(p|h3|ul|ol)[\s>]/.test(text);

/** 서식 본문을 그린다. 글 조각은 renderText 에 넘긴다([이미지N] 처리). 모르는 태그는 벗기고 글자만 남긴다. */
export function renderNotice(html: string, renderText: (text: string) => ReactNode = t => t): ReactNode {
  const walk = (node: Node, key: number): ReactNode => {
    if (node.nodeType === Node.TEXT_NODE) return renderText(node.textContent ?? '');
    if (!(node instanceof Element)) return null;
    const children = Array.from(node.childNodes, walk);
    const tag = TAGS[node.tagName];
    if (tag === 'br') return <br key={key} />;
    if (tag === 'p' && !children.length) return <p key={key}><br /></p>; // 빈 줄
    if (tag) { const Tag = tag as 'p'; return <Tag key={key}>{children}</Tag>; }
    const tone = node.tagName === 'SPAN' ? TONES[node.getAttribute('data-tone') ?? ''] : undefined;
    return tone ? <span key={key} className={tone}>{children}</span> : <span key={key}>{children}</span>;
  };
  const doc = new DOMParser().parseFromString(html, 'text/html'); // 스크립트가 실행되지 않는 문서
  return <div className={styles.rich}>{Array.from(doc.body.childNodes, walk)}</div>;
}

/** 일반 텍스트 공지를 편집기에 넣을 HTML 로(줄마다 문단, 글자는 이스케이프). */
export function toEditorHtml(text: string) {
  if (!text || isRichNotice(text)) return text;
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return text.split('\n').map(line => `<p>${esc(line)}</p>`).join('');
}
