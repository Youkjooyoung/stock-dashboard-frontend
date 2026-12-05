// 헤더 종에 띄울 "새 공지·문의 답변" 수. 읽음 기준은 기존 가격 알림(readAlerts)처럼 이 브라우저의 localStorage에 둔다.
export const NOTICES_SEEN_KEY = 'noticesSeenAt';
export const INQUIRIES_SEEN_KEY = 'inquiriesSeenAt';
export const SEEN_EVENT = 'header-notices-seen';

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

/** 화면을 열어 본 시각을 남기고, 헤더가 숫자를 다시 세도록 알린다. */
export function markSeen(key: string, now = Date.now()): void {
  localStorage.setItem(key, String(now));
  window.dispatchEvent(new Event(SEEN_EVENT));
}

/** items 중 field 시각이 마지막으로 본 시각보다 늦은 것의 수. 처음이면 최근 7일만 센다(오래된 글이 한꺼번에 뜨지 않게). */
export function countNew(items: Record<string, unknown>[], field: string, key: string, now = Date.now()): number {
  const seen = Number(localStorage.getItem(key)) || now - WEEK_MS;
  return items.filter(item => item[field] && new Date(item[field] as string).getTime() > seen).length;
}
