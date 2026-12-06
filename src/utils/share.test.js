import { afterEach, describe, expect, it, vi } from 'vitest';
import { shareLink } from './share';

const LINK = { title: '점검 안내', url: 'https://example.test/notices/1' };

function stub({ share, writeText = vi.fn().mockResolvedValue() }) {
  Object.defineProperty(navigator, 'share', { value: share, configurable: true });
  Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
  return writeText;
}

afterEach(() => { delete navigator.share; delete navigator.clipboard; });

describe('shareLink', () => {
  it('공유 창이 있으면 그걸 쓴다', async () => {
    const share = vi.fn().mockResolvedValue();
    const writeText = stub({ share });
    expect(await shareLink(LINK)).toBe('shared');
    expect(share).toHaveBeenCalledWith(LINK);
    expect(writeText).not.toHaveBeenCalled();
  });

  it('공유 창이 없으면 클립보드에 주소를 복사한다', async () => {
    const writeText = stub({ share: undefined });
    expect(await shareLink(LINK)).toBe('copied');
    expect(writeText).toHaveBeenCalledWith(LINK.url);
  });

  it('공유 창을 닫으면 cancelled, 그 밖의 실패는 복사로 넘어간다', async () => {
    stub({ share: vi.fn().mockRejectedValue(Object.assign(new Error(), { name: 'AbortError' })) });
    expect(await shareLink(LINK)).toBe('cancelled');
    const writeText = stub({ share: vi.fn().mockRejectedValue(Object.assign(new Error(), { name: 'NotAllowedError' })) });
    expect(await shareLink(LINK)).toBe('copied');
    expect(writeText).toHaveBeenCalledWith(LINK.url);
  });
});
