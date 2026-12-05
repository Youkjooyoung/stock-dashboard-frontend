import { QueryClient } from '@tanstack/react-query';

// 로그아웃 때 캐시를 비우려고(clearSession) 컴포넌트 밖에서도 쓰는 단일 인스턴스.
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30 * 1000,
      gcTime:    5 * 60 * 1000,
      refetchOnWindowFocus: false,
    },
  },
});
