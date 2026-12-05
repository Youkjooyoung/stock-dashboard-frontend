import { describe, it, expect, vi } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

const post = vi.fn();
vi.mock('../api/axiosInstance', () => ({ default: { post: (...a) => post(...a), delete: vi.fn(), get: vi.fn() } }));

import { useToggleWatchlist, QUERY_KEYS } from './useQueries';

function setup() {
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  client.setQueryData(QUERY_KEYS.watchlist, ['005930']);
  const wrapper = ({ children }) => <QueryClientProvider client={client}>{children}</QueryClientProvider>;
  const { result } = renderHook(() => useToggleWatchlist(), { wrapper });
  return { client, result };
}

describe('useToggleWatchlist', () => {
  it('응답 전에 별이 먼저 켜진다', async () => {
    let resolve;
    post.mockReturnValueOnce(new Promise(r => { resolve = r; }));
    const { client, result } = setup();
    act(() => { result.current.mutate({ itemId: '000660', isWatched: false }); });
    await waitFor(() => expect(client.getQueryData(QUERY_KEYS.watchlist)).toEqual(['005930', '000660']));
    resolve({});
  });

  it('실패하면 원래 목록으로 되돌린다', async () => {
    post.mockRejectedValueOnce(new Error('fail'));
    const { client, result } = setup();
    await act(async () => {
      await result.current.mutateAsync({ itemId: '000660', isWatched: false }).catch(() => {});
    });
    expect(client.getQueryData(QUERY_KEYS.watchlist)).toEqual(['005930']);
  });
});
