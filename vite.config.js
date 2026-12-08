/// <reference types="vitest" />
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

// 운영 빌드에만 CSP(Content-Security-Policy) 메타 태그를 넣는다. 개발 서버(HMR 인라인 스크립트·ws)는 건드리지 않는다.
// XSS 가 나더라도 허용한 곳 밖의 스크립트를 실행하거나 토큰을 다른 서버로 보내지 못하게 한다.
// CloudFront 정액 요금제는 사용자 지정 응답 헤더 정책을 못 써서 메타 태그로 넣는다(frame-ancestors 는 메타로 안 되며 X-Frame-Options 가 대신한다).
export function buildCsp(apiBaseUrl, sentryDsn) {
  const api = new URL(apiBaseUrl).origin;
  const sentry = sentryDsn ? ` ${new URL(sentryDsn).origin}` : '';
  const ws = api.replace(/^http/, 'ws');
  return [
    "default-src 'self'",
    "script-src 'self' https://cdn.iamport.kr",
    "style-src 'self' 'unsafe-inline' https://cdn.jsdelivr.net",
    "font-src 'self' data: https://cdn.jsdelivr.net",
    "img-src 'self' data: blob: https:",
    `connect-src 'self' ${api} ${ws} https://*.iamport.kr${sentry}`,
    "frame-src 'self' https://*.iamport.kr https://*.portone.io",
    "object-src 'none'",
    "base-uri 'self'",
    // PortOne 본인인증(KG이니시스 통합인증)이 부모 페이지에서 이 주소로 form 을 보낸다. 인증 업체를 바꾸면 이 주소도 바꾼다.
    "form-action 'self' https://sa.inicis.com",
  ].join('; ');
}

function cspPlugin(mode) {
  return {
    name: 'inject-csp',
    apply: 'build',
    transformIndexHtml(html) {
      const env = loadEnv(mode, __dirname, 'VITE_');
      const csp = buildCsp(env.VITE_API_BASE_URL || 'http://localhost:8443', env.VITE_SENTRY_DSN);
      return html.replace('<meta charset="UTF-8" />',
        `<meta charset="UTF-8" />
    <meta http-equiv="Content-Security-Policy" content="${csp}" />`);
    },
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [react({ jsxRuntime: 'automatic' }), cspPlugin(mode)],
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.js'],
    css: false,
    include: ['src/**/*.{test,spec}.{js,jsx}'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html', 'lcov'],
      include: ['src/**/*.{js,jsx,ts,tsx}'],
      exclude: [
        'src/**/*.{test,spec}.{js,jsx}',
        'src/test/**',
        'src/main.jsx',
        'src/router/**',
      ],
    },
  },
  server: {
    port: 5173,
    strictPort: true,
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  define: {
    global: 'globalThis',
  },
  build: {
    chunkSizeWarningLimit: 2000,
    rollupOptions: {
      output: {
        // Rolldown 은 묶음에 넣은 모듈의 의존성까지 함께 넣는다(includeDependenciesRecursively 기본 true).
        // React 를 먼저(priority) 묶지 않으면 React 를 쓰는 아무 묶음(차트·mermaid·편집기)에 React 가 들어가
        // 첫 화면이 그 묶음까지 미리 받는다.
        codeSplitting: {
          groups: [
            // 동적 import 도우미: mermaid 묶음에 끌려 들어가 첫 화면이 mermaid·d3·cytoscape 를 모두 받았다
            { name: 'preload-helper', test: /vite\/preload-helper/, priority: 30 },
            { name: 'vendor-react', test: /node_modules[\\/](react|react-dom|react-router-dom)[\\/]/, priority: 20 },
            { name: vendorChunk, priority: 10 },
          ],
        },
      },
    },
  },
}))

// 패키지마다 vendor-* 묶음. 자주 같이 쓰는 것은 이름 하나로 모은다.
function vendorChunk(id) {
  if (id.includes('node_modules')) {
    const normalized = id.replace(/\\/g, '/');
    const packagePath = normalized.split('/node_modules/')[1] || '';

    if (packagePath.startsWith('chart.js/') ||
        packagePath.startsWith('react-chartjs-2/') ||
        packagePath.startsWith('lightweight-charts/')) {
      return 'vendor-chart';
    }
    if (packagePath.startsWith('@stomp/') ||
        packagePath.startsWith('sockjs-client/')) {
      return 'vendor-stomp';
    }
    if (packagePath.startsWith('mermaid/') ||
        packagePath.startsWith('@mermaid-js/')) {
      return 'vendor-docs-mermaid';
    }
    if (packagePath.startsWith('marked/') ||
        packagePath.startsWith('github-markdown-css/')) {
      return 'vendor-docs-markdown';
    }
    // 관리자 공지 편집기(Tiptap)만 쓴다. 한 덩어리로 묶어 진입 번들이 미리 받지 않게 한다.
    if (/^(@tiptap\/|prosemirror-|orderedmap\/|rope-sequence\/|w3c-keyname\/|linkifyjs\/|fast-equals\/)/.test(packagePath)) {
      return 'vendor-editor';
    }
    if (packagePath.startsWith('@tanstack/react-query/') ||
        packagePath.startsWith('axios/') ||
        packagePath.startsWith('zustand/')) {
      return 'vendor-data';
    }

    const parts = packagePath.split('/');
    const packageName = packagePath.startsWith('@')
      ? `${parts[0]}-${parts[1]}`
      : parts[0];
    return `vendor-${packageName.replace(/[^a-zA-Z0-9_-]/g, '-')}`;
  }
  return null;
}
