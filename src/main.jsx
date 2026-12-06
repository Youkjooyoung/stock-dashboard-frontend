// 오류 수집을 가장 먼저 시작해 시작 중 오류도 잡는다
import { sentryRootOptions } from './instrument';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClientProvider } from '@tanstack/react-query';
import { MotionConfig } from 'motion/react';
import './index.css';
import App from './App';
import ErrorBoundary from './components/ErrorBoundary';
import { ToastContainer } from './components/Toast';
import { restoreSession } from './api/session';
import { queryClient } from './api/queryClient';

// 상승색 설정은 헤더가 없는 화면(로그인·관리자)에서도 처음부터 적용한다.
document.documentElement.setAttribute('data-up', localStorage.getItem('tweaks.up') === 'green' ? 'green' : 'red');

// 저장된 테마도 헤더가 없는 화면에서 처음부터 적용한다(useDarkMode 와 같은 키).
document.documentElement.setAttribute('data-theme', localStorage.getItem('theme') === 'dark' ? 'dark' : 'light');

// 새로고침하면 메모리의 액세스 토큰이 사라지므로, 그리기 전에 쿠키로 다시 받아 온다.
restoreSession().finally(() => createRoot(document.getElementById('root'), sentryRootOptions).render(
  <StrictMode>
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        {/* OS '애니메이션 줄이기'면 motion 애니메이션(모달·토스트)도 움직임 없이 바로 보인다 */}
        <MotionConfig reducedMotion="user">
          <ToastContainer>
            <App />
          </ToastContainer>
        </MotionConfig>
      </QueryClientProvider>
    </ErrorBoundary>
  </StrictMode>
));
