import * as Sentry from '@sentry/react';

// 운영 오류 수집. 배포 빌드에 DSN 이 있을 때만 켠다(로컬 개발·E2E 는 보내지 않는다).
const dsn = import.meta.env.VITE_SENTRY_DSN;
const enabled = !!dsn && import.meta.env.PROD;

// 비밀번호 재설정·이메일 인증·소셜 로그인 주소의 토큰(쿼리)을 보내지 않는다.
const noQuery = (url: unknown) => (typeof url === 'string' ? url.split('?')[0] : url);

if (enabled) {
  Sentry.init({
    dsn,
    // SDK v11 은 비워 두면 사용자 정보·쿠키·헤더·본문까지 모은다. 개인정보는 보내지 않는다.
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: { request: false, response: false },
      httpBodies: [],
      urlQueryParams: false,
    },
    beforeBreadcrumb(crumb) {
      if (crumb.category === 'navigation' && crumb.data) {
        crumb.data = { ...crumb.data, from: noQuery(crumb.data.from), to: noQuery(crumb.data.to) };
      }
      return crumb;
    },
    beforeSend(event) {
      if (event.request?.url) event.request.url = noQuery(event.request.url) as string;
      return event;
    },
  });
}

// React 19: ErrorBoundary 가 잡은 오류와 못 잡은 오류를 함께 보낸다. 꺼져 있으면 React 기본 동작 그대로.
export const sentryRootOptions = enabled
  ? {
      onUncaughtError: Sentry.reactErrorHandler((error) => console.error(error)),
      onCaughtError: Sentry.reactErrorHandler(),
      onRecoverableError: Sentry.reactErrorHandler(),
    }
  : undefined;
