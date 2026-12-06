/**
 * 링크 공유: 공유 창이 있으면(주로 모바일) 그걸 쓰고, 없거나 막히면 클립보드에 복사한다.
 * 사용자가 공유 창을 닫으면 'cancelled'. 복사까지 실패하면 예외를 그대로 던진다.
 */
export async function shareLink({ title, url }: { title: string; url: string }): Promise<'shared' | 'copied' | 'cancelled'> {
  if (navigator.share) {
    try {
      await navigator.share({ title, url });
      return 'shared';
    } catch (err) {
      if ((err as Error)?.name === 'AbortError') return 'cancelled';
      // 그 밖의 실패(권한 등)는 복사로 넘어간다
    }
  }
  await navigator.clipboard.writeText(url);
  return 'copied';
}
