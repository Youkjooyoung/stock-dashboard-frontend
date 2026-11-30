import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { lazy, Suspense } from 'react';
import AppLayout from '../components/AppLayout';
import ErrorBoundary from '../components/ErrorBoundary';
import { RouteLoading } from '../components/PageState';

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
const ChangePasswordPage   = lazy(() => import('../pages/ChangePasswordPage'));
const DocsPreviewPage      = lazy(() => import('../pages/DocsPreviewPage'));
const NotFoundPage         = lazy(() => import('../pages/NotFoundPage'));
const TermsPage            = lazy(() => import('../pages/legal/TermsPage'));
const PrivacyPage          = lazy(() => import('../pages/legal/PrivacyPage'));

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
                                <WatchlistPage />
                            </ErrorBoundary>
                        } />
                        <Route path="/portfolio" element={
                            <ErrorBoundary title="포트폴리오 오류" fallbackUrl="/portfolio">
                                <PortfolioPage />
                            </ErrorBoundary>
                        } />
                        <Route path="/compare" element={
                            <ErrorBoundary title="종목 비교 오류" fallbackUrl="/compare">
                                <ComparePage />
                            </ErrorBoundary>
                        } />
                        <Route path="/profile" element={
                            <ErrorBoundary title="프로필 오류" fallbackUrl="/profile">
                                <ProfilePage />
                            </ErrorBoundary>
                        } />
                    </Route>
                    <Route path="*" element={<NotFoundPage />} />
                </Routes>
            </Suspense>
        </BrowserRouter>
    );
}
