import type { ReactNode } from 'react';
import styles from '../styles/components/NoticeFormat.module.css';

// 공지 본문: 관리자 편집기(Tiptap)가 만든 HTML 을 저장한다. 기존 공지·자동 안내는 일반 텍스트다.
// 화면에는 허용한 태그만 React 요소로 옮긴다. 브라우저 HTML 파서·innerHTML 을 쓰지 않고, 속성은 tone 하나만 읽는다.
const TAGS = new Set(['p', 'strong', 'u', 'h3', 'ul', 'ol', 'li', 'br', 'span']);
export const TONES: Record<string, string> = { red: styles.red, mint: styles.mint };
const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };

export const isRichNotice = (text: string) => /^<(p|h3|ul|ol)[\s>]/.test(text);

const decode = (text: string) => text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => {
  if (e[0] !== '#') return ENTITIES[e.toLowerCase()] ?? m;
  const code = e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : Number(e.slice(1));
  return code > 0 && code <= 0x10ffff ? String.fromCodePoint(code) : m;
});

interface Node { tag: string; tone?: string; children: (Node | string)[] }

/** 서식 본문을 그린다. 글 조각은 renderText 에 넘긴다([이미지N] 처리). 모르는 태그는 버리고 안의 글자만 남긴다. */
export function renderNotice(html: string, renderText: (text: string) => ReactNode = t => t): ReactNode {
  const root: Node = { tag: 'root', children: [] };
  const stack = [root];
  for (const token of html.split(/(<[^>]*>)/)) {
    const tag = /^<(\/?)([a-z0-9]+)([^>]*)>$/i.exec(token);
    if (!tag) { if (token) stack[stack.length - 1].children.push(decode(token)); continue; }
    const [, closing, rawName, attrs] = tag;
    const name = rawName.toLowerCase();
    if (!TAGS.has(name)) continue;
    if (closing) {
      const at = stack.map(n => n.tag).lastIndexOf(name);
      if (at > 0) stack.length = at; // 짝이 맞는 여는 태그까지 닫는다
      continue;
    }
    const node: Node = { tag: name, tone: TONES[/data-tone="([a-z]+)"/.exec(attrs)?.[1] ?? ''], children: [] };
    stack[stack.length - 1].children.push(node);
    if (name !== 'br') stack.push(node);
  }

  const draw = (n: Node | string, key: number): ReactNode => {
    if (typeof n === 'string') return renderText(n);
    const children = n.children.map(draw);
    if (n.tag === 'br') return <br key={key} />;
    if (n.tag === 'p' && !n.children.length) return <p key={key}><br /></p>; // 빈 줄
    if (n.tag === 'span') return <span key={key} className={n.tone}>{children}</span>;
    const Tag = n.tag as 'p';
    return <Tag key={key}>{children}</Tag>;
  };
  return <div className={styles.rich}>{root.children.map(draw)}</div>;
}

/** 일반 텍스트 공지를 편집기에 넣을 HTML 로(줄마다 문단, 글자는 이스케이프). */
export function toEditorHtml(text: string) {
  if (!text || isRichNotice(text)) return text;
  const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  return text.split('\n').map(line => `<p>${esc(line)}</p>`).join('');
}
