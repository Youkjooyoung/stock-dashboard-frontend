import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import './index.css';
import App from './App';
import ErrorBoundary from './components/ErrorBoundary';
import { ToastContainer } from './components/Toast';
import { restoreSession } from './api/session';

// 상승색 설정은 헤더가 없는 화면(로그인·관리자)에서도 처음부터 적용한다.
document.documentElement.setAttribute('data-up', localStorage.getItem('tweaks.up') === 'green' ? 'green' : 'red');

if (!document.documentElement.getAttribute('data-theme')) {
  document.documentElement.setAttribute('data-theme', 'light');
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 30 * 1000,
      gcTime:    5 * 60 * 1000,
      refetchOnWindowFocus: false,
    },
  },
});

// 새로고침하면 메모리의 액세스 토큰이 사라지므로, 그리기 전에 쿠키로 다시 받아 온다.
restoreSession().finally(() => createRoot(document.getElementById('root')).render(
  <StrictMode>
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <ToastContainer>
          <App />
        </ToastContainer>
      </QueryClientProvider>
    </ErrorBoundary>
  </StrictMode>
));
