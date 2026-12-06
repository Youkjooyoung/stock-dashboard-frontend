import type { InquiryCategory } from '../types';

// 문의·공지 첨부 이미지 규칙. 서버(백엔드)와 같은 값이고, 서버도 다시 검사한다.
export const MAX_IMAGES = 3;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/gif', 'image/webp'];

export const INQUIRY_CATEGORIES: { value: InquiryCategory; label: string }[] = [
  { value: 'ACCOUNT', label: '계정·로그인' },
  { value: 'MARKET', label: '시세·데이터' },
  { value: 'AI', label: 'AI 분석' },
  { value: 'PORTFOLIO', label: '포트폴리오·관심종목' },
  { value: 'BUG', label: '오류 신고' },
  { value: 'ETC', label: '기타' },
];

export const categoryLabel = (value: string | null | undefined) =>
  INQUIRY_CATEGORIES.find(c => c.value === value)?.label ?? '기타';

/** 새로 고른 파일이 규칙에 맞는지. 맞으면 null, 아니면 화면에 보일 이유. */
export function checkImages(files: File[], keptCount: number): string | null {
  if (keptCount + files.length > MAX_IMAGES) return `이미지는 ${MAX_IMAGES}장까지 올릴 수 있습니다.`;
  if (files.some(f => !IMAGE_TYPES.includes(f.type))) return 'PNG·JPG·GIF·WEBP 이미지만 올릴 수 있습니다.';
  if (files.some(f => f.size > MAX_IMAGE_BYTES)) return '이미지는 한 장에 5MB까지입니다.';
  return null;
}

/**
 * multipart 본문. keepImageIds 를 주면(수정·답변) 남길 기존 이미지 ID 를 하나씩 넣는다.
 * 서버는 multipart 에 keepImageIds 가 없으면 기존 이미지를 모두 지우므로, 남길 것을 빠짐없이 넘긴다.
 */
export function buildFormData(fields: Record<string, string | boolean>, files: File[], keepImageIds?: number[]): FormData {
  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) form.append(key, String(value));
  keepImageIds?.forEach(id => form.append('keepImageIds', String(id)));
  files.forEach(f => form.append('images', f));
  return form;
}

// 업로드는 일반 요청(10초)보다 오래 걸릴 수 있다.
// Content-Type 은 비워 둔다: 브라우저가 boundary 를 붙인 multipart 헤더를 넣는다.
export const UPLOAD_CONFIG = { timeout: 60000 };

// 본문 속 이미지 자리 표시. N 은 그 글 이미지 목록의 1부터 센 순서(서버가 돌려주는 imageId 오름차순)다.
export const imageMarker = (n: number) => `[이미지${n}]`;

/** 본문을 글 조각과 이미지 자리(0부터 센 번호)로 나눈다. 없는 번호의 표시는 글자 그대로 두고, 본문에 안 쓴 이미지 번호를 따로 돌려준다. */
export function splitBody(text: string, count: number): { parts: (string | number)[]; unused: number[] } {
  const parts: (string | number)[] = [];
  const used = new Set<number>();
  text.split(/\[이미지(\d+)\]/).forEach((piece, i) => {
    if (i % 2 === 0) { if (piece) parts.push(piece); return; }
    const n = Number(piece);
    if (n >= 1 && n <= count) { parts.push(n - 1); used.add(n - 1); }
    else parts.push(`[이미지${piece}]`);
  });
  return { parts, unused: [...Array(count).keys()].filter(i => !used.has(i)) };
}

/** n번 이미지를 뺐을 때: 그 표시를 지우고 뒤 번호를 하나씩 당긴다. */
export const removeImageMarker = (text: string, n: number) =>
  text.replace(/\[이미지(\d+)\]/g, (marker, d) => {
    const k = Number(d);
    return k === n ? '' : k > n ? imageMarker(k - 1) : marker;
  });
