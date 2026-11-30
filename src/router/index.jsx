import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import AppLayout from '../components/AppLayout';
import ErrorBoundary from '../components/ErrorBoundary';
import { RouteLoading } from '../components/PageState';
import useAuthStore from '../store/authStore';

const LoginPage            = lazy(() => import('../pages/LoginPage'));
const SignupPage           = lazy(() => import('../pages/SignupPage'));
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

export default function AppRouter() {
    return (
        <BrowserRouter>
            <Suspense fallback={<RouteLoading />}>
                <Routes>
                    <Route path="/login"         element={<LoginPage />} />
                    <Route path="/signup"        element={<SignupPage />} />
                    <Route path="/oauth"         element={<OAuthCallbackPage />} />
                    <Route path="/oauth/kakao"   element={<OAuthCallbackPage />} />
                    <Route path="/oauth/google"  element={<OAuthCallbackPage />} />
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
                                <DashboardPage />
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
