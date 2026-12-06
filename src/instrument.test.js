import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

vi.mock('@sentry/react', () => ({ init: vi.fn(), reactErrorHandler: vi.fn(() => () => {}) }));

describe('instrument (Sentry)', () => {
  beforeEach(() => vi.resetModules());
  afterEach(() => vi.unstubAllEnvs());

  it('DSN 이 없으면 켜지 않는다', async () => {
    vi.stubEnv('VITE_SENTRY_DSN', '');
    vi.stubEnv('PROD', true);
    const Sentry = await import('@sentry/react');
    const { sentryRootOptions } = await import('./instrument');
    expect(Sentry.init).not.toHaveBeenCalled();
    expect(sentryRootOptions).toBeUndefined();
  });

  it('개인정보는 끄고, 이동 기록·오류 주소의 토큰(쿼리)은 지운다', async () => {
    vi.stubEnv('VITE_SENTRY_DSN', 'https://k@o1.ingest.us.sentry.io/1');
    vi.stubEnv('PROD', true);
    const Sentry = await import('@sentry/react');
    Sentry.init.mockClear();
    const { sentryRootOptions } = await import('./instrument');
    const opts = Sentry.init.mock.calls[0][0];

    expect(opts.dataCollection).toMatchObject({ userInfo: false, cookies: false, urlQueryParams: false });
    const crumb = opts.beforeBreadcrumb({ category: 'navigation', data: { from: '/login', to: '/reset-password?token=secret' } });
    expect(crumb.data.to).toBe('/reset-password');
    expect(opts.beforeSend({ request: { url: 'https://jyyouk.store/verify-email?token=secret' } }).request.url)
      .toBe('https://jyyouk.store/verify-email');
    expect(sentryRootOptions).toHaveProperty('onCaughtError');
  });
});
