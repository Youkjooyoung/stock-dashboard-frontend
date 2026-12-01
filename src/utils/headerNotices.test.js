import { describe, it, expect, beforeEach, vi } from 'vitest';
import { countNew, markSeen, NOTICES_SEEN_KEY, SEEN_EVENT } from './headerNotices';

const now = new Date('2026-12-01T12:00:00Z').getTime();
const day = 24 * 60 * 60 * 1000;
const notices = [
  { createdAt: new Date(now - 1 * day).toISOString() },
  { createdAt: new Date(now - 3 * day).toISOString() },
  { createdAt: new Date(now - 30 * day).toISOString() },
  { createdAt: null },
];

describe('countNew (헤더의 새 공지·답변 수)', () => {
  beforeEach(() => localStorage.clear());

  it('처음 쓰는 사용자는 최근 7일 것만 센다', () => {
    expect(countNew(notices, 'createdAt', NOTICES_SEEN_KEY, now)).toBe(2);
  });

  it('마지막으로 본 시각보다 늦은 것만 센다', () => {
    localStorage.setItem(NOTICES_SEEN_KEY, String(now - 2 * day));
    expect(countNew(notices, 'createdAt', NOTICES_SEEN_KEY, now)).toBe(1);
  });

  it('markSeen 하면 0이 되고 헤더에 이벤트를 보낸다', () => {
    const listener = vi.fn();
    window.addEventListener(SEEN_EVENT, listener);
    markSeen(NOTICES_SEEN_KEY, now);
    expect(countNew(notices, 'createdAt', NOTICES_SEEN_KEY, now)).toBe(0);
    expect(listener).toHaveBeenCalledTimes(1);
    window.removeEventListener(SEEN_EVENT, listener);
  });
});
