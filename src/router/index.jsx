import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { lazy, Suspense, useEffect } from 'react';
import AppLayout from '../components/AppLayout';
import ErrorBoundary from '../components/ErrorBoundary';
import { RouteLoading } from '../components/PageState';
import useAuthStore from '../store/authStore';

const LoginPage            = lazy(() => import('../pages/LoginPage'));
const SignupPage           = lazy(() => import('../pages/SignupPage'));
const SocialSignupPage     = lazy(() => import('../pages/SocialSignupPage'));
const DashboardPage        = lazy(() => import('../pages/DashboardPage'));
const ProfilePage          = lazy(() => import('../pages/ProfilePage'));
const OAuthCallbackPage    = lazy(() => import('../pages/OAuthCallbackPage'));
const OAuthLinkCallbackPage = lazy(() => import('../pages/OAuthLinkCallbackPage'));
const VerifyEmailPage      = lazy(() => import('../pages/VerifyEmailPage'));
const ForgotPasswordPage   = lazy(() => import('../pages/ForgotPasswordPage'));
const ResetPasswordPage    = lazy(() => import('../pages/ResetPasswordPage'));
const AdminPage            = lazy(() => import('../pages/AdminPage'));
const ComparePage          = lazy(() => import('../pages/ComparePage'));
const WatchlistPage        = lazy(() => import('../pages/WatchlistPage'));
const PortfolioPage        = lazy(() => import('../pages/PortfolioPage'));
const NoticesPage          = lazy(() => import('../pages/NoticesPage'));
const NoticeDetailPage     = lazy(() => import('../pages/NoticeDetailPage'));
const ChangePasswordPage   = lazy(() => import('../pages/ChangePasswordPage'));
const DocsPreviewPage      = lazy(() => import('../pages/DocsPreviewPage'));
const NotFoundPage         = lazy(() => import('../pages/NotFoundPage'));
const TermsPage            = lazy(() => import('../pages/legal/TermsPage'));
const PrivacyPage          = lazy(() => import('../pages/legal/PrivacyPage'));

// 관리자 전용 계정에는 개인 기능(관심종목·포트폴리오·계정 설정)이 없다. 주소로 들어와도 관리자 페이지로 보낸다.
function UserOnly({ children }) {
    const role = useAuthStore(s => s.role);
    return role === 'ADMIN' ? <Navigate to="/admin" replace /> : children;
}

// 관리자의 첫 화면은 관리자 페이지다(로그인이 유지된 채 사이트에 들어와도). 관리자 페이지의 '사이트 보기'로 온 때만 대시보드를 보인다.
function AdminHome({ children }) {
    const role = useAuthStore(s => s.role);
    const { state } = useLocation();
    return role === 'ADMIN' && !state?.site ? <Navigate to="/admin" replace /> : children;
}

// 탭 제목에 지금 화면을 보여 준다(여러 탭·방문 기록·스크린리더에서 구분되게).
const TITLES = {
    '/': '대시보드', '/watchlist': '관심종목', '/portfolio': '포트폴리오', '/notices': '공지사항',
    '/compare': '종목 비교', '/profile': '계정 설정', '/login': '로그인', '/signup': '회원가입', '/signup/social': '회원가입',
    '/forgot-password': '비밀번호 찾기', '/reset-password': '비밀번호 재설정', '/change-password': '비밀번호 변경',
    '/verify-email': '이메일 인증', '/admin': '관리자', '/terms': '이용약관', '/privacy': '개인정보처리방침',
};
function DocumentTitle() {
    const { pathname } = useLocation();
    useEffect(() => {
        document.title = TITLES[pathname] ? `${TITLES[pathname]} · 개미레이더` : '개미레이더';
    }, [pathname]);
    return null;
}

export default function AppRouter() {
    return (
        <BrowserRouter>
            <DocumentTitle />
            <Suspense fallback={<RouteLoading />}>
                <Routes>
                    <Route path="/login"         element={<LoginPage />} />
                    <Route path="/signup"        element={<SignupPage />} />
                    <Route path="/signup/social" element={<SocialSignupPage />} />
                    <Route path="/oauth"         element={<OAuthCallbackPage />} />
                    <Route path="/oauth/kakao"   element={<OAuthCallbackPage />} />
                    <Route path="/oauth/google"  element={<OAuthCallbackPage />} />
                    <Route path="/oauth/naver"   element={<OAuthCallbackPage />} />
                    <Route path="/oauth/link"    element={<OAuthLinkCallbackPage />} />
                    <Route path="/verify-email"      element={<VerifyEmailPage />} />
                    <Route path="/forgot-password"  element={<ForgotPasswordPage />} />
                    <Route path="/reset-password"   element={<ResetPasswordPage />} />
                    <Route path="/admin"            element={<AdminPage />} />
                    <Route path="/change-password"  element={<ChangePasswordPage />} />
                    <Route path="/docs"             element={<DocsPreviewPage />} />
                    <Route path="/terms"            element={<TermsPage />} />
                    <Route path="/privacy"          element={<PrivacyPage />} />

                    <Route element={<AppLayout />}>
                        <Route path="/" element={
                            <ErrorBoundary title="대시보드 오류" fallbackUrl="/">
                                <AdminHome><DashboardPage /></AdminHome>
                            </ErrorBoundary>
                        } />
                        <Route path="/watchlist" element={
                            <ErrorBoundary title="관심종목 오류" fallbackUrl="/watchlist">
                                <UserOnly><WatchlistPage /></UserOnly>
                            </ErrorBoundary>
                        } />
                        <Route path="/portfolio" element={
                            <ErrorBoundary title="포트폴리오 오류" fallbackUrl="/portfolio">
                                <UserOnly><PortfolioPage /></UserOnly>
                            </ErrorBoundary>
                        } />
                        <Route path="/notices" element={
                            <ErrorBoundary title="공지사항 오류" fallbackUrl="/notices">
                                <NoticesPage />
                            </ErrorBoundary>
                        } />
                        <Route path="/notices/:noticeId" element={
                            <ErrorBoundary title="공지사항 오류" fallbackUrl="/notices">
                                <NoticeDetailPage />
                            </ErrorBoundary>
                        } />
                        <Route path="/compare" element={
                            <ErrorBoundary title="종목 비교 오류" fallbackUrl="/compare">
                                <ComparePage />
                            </ErrorBoundary>
                        } />
                        <Route path="/profile" element={
                            <ErrorBoundary title="프로필 오류" fallbackUrl="/profile">
                                <UserOnly><ProfilePage /></UserOnly>
                            </ErrorBoundary>
                        } />
                    </Route>
                    <Route path="*" element={<NotFoundPage />} />
                </Routes>
            </Suspense>
        </BrowserRouter>
    );
}
