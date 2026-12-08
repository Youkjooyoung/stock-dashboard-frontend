# Codex Guide - Frontend

## Language
- Write every reply, plan, question, progress report and final summary to the user in Korean (합니다체, decided 2026-12-08). This holds even when the instructions, logs or tool output you just read are in English. Keep code, commands, file paths, identifiers and original error messages as they are.

## Project
- React 19 + Vite frontend for the stock dashboard.
- Uses Zustand, React Query, Axios, React Router, Chart.js, lightweight-charts, STOMP/SockJS, and CSS Modules.
- API calls should go through `src/api/axiosInstance.ts`.
- TypeScript is adopted gradually (2026-12-05): `src/utils`, `src/api`, `src/config` are `.ts`; components stay `.jsx` until touched. New non-component modules are `.ts`; shared server shapes live in `src/types.ts`. `npm run typecheck` checks `.ts`/`.tsx` files (`allowJs`, no `checkJs`). 2026-12-06: the six ~400-line components (StockTable, StockModal, Header, PortfolioTab, SignupFormStep, FloatingAiChat) were split and moved to `.tsx`. When a `.tsx` file uses a JS hook or component whose inferred types are wrong, add a JSDoc type to the JS file instead of converting it.
- Two TypeScript packages on purpose (2026-12-06): typescript-eslint does not support TS 7, so the `typescript` slot is TS 6 (`npm:@typescript/typescript6`) for ESLint, and TS 7 is installed as `typescript7` for `npm run typecheck` (called by path, because both packages ship a `tsc` binary). Drop the alias once typescript-eslint supports TS 7.

## Local Commands
- Install dependencies: `npm install`
- Run dev server: `npm run dev`
- Lint: `npm run lint`, CSS: `npm run lint:css` (Stylelint)
- Type check: `npm run typecheck`
- Test: `npm run test:run`
- E2E: `npm run test:e2e` (Playwright, mocked API in `e2e/mockApi.js`; first run `npx playwright install chromium`). Includes axe WCAG 2.1 AA checks (`e2e/a11y.spec.js`).
- Screenshot tests (`e2e/visual.spec.js`) run only on Linux because font rendering differs by OS; Windows skips them. After an intended UI change, regenerate the baselines in the Playwright Docker image matching `@playwright/test` and commit the PNGs:
  `docker run --rm --ipc=host -v "<repo>:/work" -v /work/node_modules -w /work mcr.microsoft.com/playwright:v1.65.2-noble bash -c "npm ci && npx playwright test visual --update-snapshots"`
- Build: `npm run build`

## Configuration
- Keep real credentials out of tracked files.
- Use `.env.example` as the public Vite environment checklist.
- `VITE_*` values are bundled into frontend code; do not put server-side secrets there.
- AI analysis is served by the backend `/api/ai/analyze` endpoint.
- CSP `form-action` allows `https://sa.inicis.com`: PortOne identity verification (KG Inicis) posts a form there from our page. Without it the verification popup stays on about:blank. Change it if the verification provider changes.
- Error monitoring: Sentry (`src/instrument.ts`), on only in production builds with `VITE_SENTRY_DSN` (local `.env`, GitHub secret for CI). SDK v11 collects user info, cookies, headers and bodies unless told not to, so `dataCollection` turns them off and query strings (reset, verify and OAuth tokens) are stripped from breadcrumbs and event URLs. The DSN origin is added to the CSP `connect-src`. Do not enable Session Replay; screens show personal data.

## Coding Rules
- Use CSS Modules for component styling and existing design tokens from `src/styles/global.css`.
- Keep auth state in `authStore` and notification state in `alertStore`.
- Use React Query for server state and invalidate affected query keys after mutations. Admin screens use `src/pages/admin/adminQueries.js` (`useAdminQuery`, `useAdminRun`, which invalidates every `['admin']` key).
- Dialogs use `useDialog` (Esc, focus trap, focus return, scroll lock); account-settings dialogs use `components/Modal`. Auth password fields use `components/PasswordInput`.
- Keep user-facing Korean text readable and avoid mojibake.
- UI copy uses 합니다체 only: every sentence ends in ~다 or ~까 (했습니다, 입니다, 해 주십시오, 하시겠습니까?). No ~요 endings anywhere on the site, including FAQ, placeholders, AI prompts and test strings (user decision, 2026-12-06; replaced the earlier 해요체 rule). Server messages follow the same rule. Use 관심종목 (not 즐겨찾기), 휴대폰, 중복 확인. Never reword strings compared with server messages.
- Price change is open → close of the latest trading day (the backend has no previous close). Compute it with `src/utils/stockChange.ts` (`openToClose`, `changeArrow`) and label it `CHANGE_BASIS` ('시가 대비'), never '전일 대비'. Show dates with `formatBasDt`.
- Inquiry and notice images (2026-12-06): upload with `buildFormData` and `UPLOAD_CONFIG` from `src/utils/contentImages.ts`, and use `ImagePicker`/`ImageGallery`. Do not set `Content-Type` on FormData requests; the browser adds the boundary. On edit or answer, send every kept image as `keepImageIds`, because a multipart request without it deletes all existing images. Image URLs are S3 links signed for 1 hour, so do not cache them long; `ContentBody` refetches once when an image fails to load. Bodies stay plain text; `[이미지N]` marks where image N (1-based, server order = imageId ascending) goes. `ImagePicker` inserts the marker at the textarea cursor and, when an image is removed, deletes its marker and renumbers the rest (kept images first, then new files, the same order the server stores). `ContentBody` renders text only (never `dangerouslySetInnerHTML`), puts each marked image at body width, and appends unused images below. Clicking an image opens it large in an in-page viewer (`useDialog`), not a new tab. In `ImagePicker`, clicking a thumbnail inserts its `[이미지N]` at the cursor, dragging it into the textarea drops the marker (not the blob preview URL), dropping image files from the PC onto the textarea attaches them, and a live preview (`ContentBody`) shows the body as it will look. Card tabs (1:1 문의, 관리자 공지) use `components/Tabs`.
- Notice formatting (2026-12-08, user decision): notice bodies are still stored as plain text (no backend change); the screen turns `**bold**`, `{빨강:text}` (`--danger`) and `{민트:text}` (`--primary`) into React elements with `formatNotice` (`src/utils/noticeFormat.tsx`), passed to `ContentBody`/`ImagePicker` as `format`. Notices only: 1:1 inquiries pass no `format` and show the markers as typed. Never HTML, no free colors (dark-mode contrast, WCAG, Stylelint tokens). Unclosed or unknown markers stay as text. The admin editor has [굵게] [빨강] [민트] buttons (`wrapSelection`, line by line).
- Notices (2026-12-06): the list links each row to `/notices/:noticeId` (`NoticeDetailPage`), which finds the notice in the `useNotices` list (no detail API) and shows title, date, body and one share button next to the title. Share with `shareLink` from `src/utils/share.ts` (Web Share API, else copy the URL). Header menus count sub-paths as current. `GET /api/notices` is public (backend `permitAll`), so `useNotices` has no login check. The bell's "새 공지 N건" stays for signed-in users only.
- Social first signup (2026-12-06): a new Kakao/Google/Naver user has no account until identity verification passes (under-14 users are blocked by the backend). `POST /auth/{provider}/exchange` returns `signupRequired` + `signupToken` (10 min); `OAuthCallbackPage` passes it to `/signup/social` (`SocialSignupPage`) in router state, never in the URL. That page takes nickname + terms, runs PortOne (`src/utils/portone.ts`) and posts `/auth/social/signup`: 400 shows on the nickname field, 403/410 drop the token and go to login, `existingMember` shows `ExistingAccountStep`. Nickname rules live in `src/utils/nickname.ts`.
- Guest access (2026-12-08): signed-out visitors see `/`, `/compare`, `/notices`, `/notices/:id` (backend: stock prices, news, notices and `/topic/prices` are public). Member-only screens and actions (watchlist, portfolio, profile, star, price alert, stock dialog AI/토론 tabs) call `useRequireLogin()` (`src/hooks/useRequireLogin.ts`): alert '로그인 후 이용 가능합니다.' and go to `/login` with `state.from`, so login returns there. `AppLayout` does this once per path for member-only URLs (guarded against StrictMode's double effect). `Header` has a guest mode: no bell or account menu, a 로그인 link instead. Never call a member API while signed out (no `accessToken` means the axios interceptor does not refresh, and the console shows 401): keep `enabled: isLoggedIn()` on member queries. Logout moves to `/` before clearing the token, so no login alert flashes on a member-only screen.
- Naver login (2026-12-08): same flow as Kakao/Google (`/oauth/naver` → `OAuthCallbackPage`), but Naver's exchange also needs `state`, so every provider's exchange posts `{ code, state }` (Kakao/Google ignore it). Replacement emails (no verified email from the provider) are detected only by `isReplacementEmail` (`src/utils/socialEmail.ts`, same rule as backend `EmailService.isAutoGeneratedEmail`); real mailboxes such as `naver_fan@naver.com` are not. The Naver button keeps the brand colors (`--naver` #03C75A, white text, contrast about 2.2:1) by user decision; `e2e/a11y.spec.js` skips only `color-contrast` on Naver elements. The Naver app is still in development mode: only IDs registered in the Naver Developers member list can sign in.
- Signup does not collect an address (backend dropped `address`/`addressDetail`): no address input, no postcode script, and the CSP no longer allows the Kakao postcode domains.
- `AppFooter` (in `AppLayout`, every signed-in page) has only real links and the data/investment notice. Do not add made-up company info (phone, business number, certification logos).
- Installable web app (2026-12-06): `public/manifest.webmanifest` + `public/icons/` (made from `stock-logo.png`; maskable and apple-touch icons have a white background). No service worker on purpose: prices and login always need the server, and a cache could show stale screens. No `viewport-fit=cover`, so the OS keeps content out of the notch and home bar. On touch devices `global.css` forces inputs to 16px, because iOS Safari zooms into inputs under 16px; do not use `maximum-scale` (blocks pinch zoom, fails axe). `e2e/mobile.spec.js` checks installability and the 16px rule.
- The stock ticker keeps scrolling even with OS reduced motion (user decision, 2026-12-06; hover or keyboard focus pauses it). Pause on `:has(:focus-visible)`, not `:focus-within`: closing the stock dialog returns focus to the clicked item, and `:focus-within` then kept the ticker stopped. Do not turn it into a manual scroll again.
- Every Chart.js canvas gets `aria-label={chartAriaLabel(title, data)}` (`src/utils/chartLabel.ts`); screen readers cannot read canvas.
- Pretendard loads only from the dynamic-subset link in `index.html`. Do not `@import` the full Pretendard CSS again: browsers then download the 2 MB full font (2026-12-06: 3.6 MB → 1.1 MB of fonts).
- Charts: Chart.js for bar/doughnut/line, lightweight-charts only for the candlestick chart (`CandlestickChart.jsx`). Kept both on purpose (2026-12-05): lightweight-charts has no doughnut or category bars, and Chart.js needs an extra plugin for candles.
- Errors and destructive actions use `--danger`, not the up color (`--c-up` turns green when the user picks green-up). Layering uses the `--z-*` tokens in `tokens.css`. Stylelint enforces tokens: no hex, named or `rgb()/hsl()` colors outside `tokens.css`, and `z-index` is a `--z-*` token or 0–99 for order inside a component's own stacking context. No file disables these rules (all old hardcoded colors moved to tokens, 2026-12-06). Text on `--primary` uses `--on-primary` (dark in dark mode for contrast); text on fixed dark or brand fills (`--bm-ink`, Google blue) uses `--on-strong`; medal numbers use `--bm-ink`; text on `--danger` uses `--text-inverse`. Brand, overlay, shadow, password-strength and medal colors have tokens (`--kakao*`, `--google*`, `--naver*`, `--overlay`, `--shadow-float`, `--shadow-popover`, `--strength-1..4`, `--medal-*`).
- Do not expose backend API keys, OAuth client secrets, JWT secrets, payment secrets, or AWS keys in frontend code.

## Security Rules
These rules come from the 2026-10-15 security review.
- Never put access or refresh tokens in URLs. Social account linking calls POST `/auth/link/{provider}/start`, redirects to the returned URL, and finishes with POST `/auth/link/callback` (`code`, `state`).
- WebSocket clients set headers in `beforeConnect` with `authConnectHeaders()` so every reconnect sends the latest token. Personal alerts subscribe to `/user/queue/alert`; publish only to `/app/**`.
- Do not send identity fields (nickname, email, user ID) in chat or other messages; the server decides who the sender is.
- Identify "my" items with public IDs (`senderId`, `userId`), never by comparing email addresses from shared responses.
- Show the server's `message` field for errors with `serverMessage(err) || '기본 문구'` from `axiosInstance` (JS and TS); it is safe to display. When the server sends no message, `serverMessage` returns a fitting reason for network loss, timeout, 413, 429 and 5xx (2026-12-06). A failed query shows its reason too: pass the query's `error` to `PageState`/`TableState`, or show `serverMessage(error)` in a `role="alert"` line, so a failure never looks like an empty list. Do not swallow errors in `catch {}` unless failing is harmless (background badges).
- Keep API paths relative to the axios `baseURL` (`/api` is already included). Delete unused API modules instead of keeping stale copies.
- Before release, run `npm audit` (runtime and dev). As of 2026-12-05 it reports 0 vulnerabilities.

## Deployment Notes
- Production is served through AWS/Nginx.
- Run `npm run build` before deployment.
- After completing frontend work, commit and push the changes, then verify the frontend GitHub Actions deployment result.
- Verify `VITE_API_BASE_URL` and `VITE_PORTONE_IMP_KEY` before uploading the built assets. WebSocket uses `VITE_API_BASE_URL + '/ws'` (SockJS), so there is no separate WS URL.

## Latest Verified State
- Date: 2026-12-06
- axe WCAG 2.1 AA checks pass on login, signup, dashboard + stock dialog, watchlist, portfolio, compare and profile (light and dark).
- Site logo/title, AI wording, and OpenAI documentation are current.
- WebSocket hooks are stabilized for callback freshness and reconnect behavior.
- Vite vendor chunking is package-aware; the docs-only Mermaid chunk is lazy-loaded through `/docs`.
- Required final checks before handoff: `npm run lint`, `npm run lint:css`, `npm run typecheck`, `npm run test:run`, `npm run test:e2e`, `npm run build`, GitHub Actions deploy success.
