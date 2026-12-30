import { createBrowserRouter } from 'react-router-dom';

import { BaseLayout } from '@/layouts/BaseLayout';
import { AppLayout } from '@/layouts/AppLayout';
import RouteErrorPage from '@/pages/error/RouteErrorPage';

import LoginPage from '@/pages/onboarding/LoginPage';
import OAuthCallbackPage from '@/pages/onboarding/OAuthCallbackPage';

import TermsPage from '@/pages/setup/TermsPage';
import ServicePage from '@/pages/setup/ServicePage';
import PrivacyPage from '@/pages/setup/PrivacyPage';
import SetNicknamePage from '@/pages/setup/SetNicknamePage';

import HomePage from '@/pages/home/HomePage';

import LetterCreatePage from '@/pages/create/LetterCreatePage';
import CreateDetailPage from '@/pages/create/CreateDetailPage';
import SetFromPage from '@/pages/create/SetFromPage';

import LetterBoxPage from '@/pages/letter/LetterBoxPage';
import LetterDetailPage from '@/pages/letter/LetterDetailPage';

import ReportPage from '@/pages/report/ReportPage';

import MyHomePage from '@/pages/my/MyhomePage';
import ProfilePage from '@/pages/my/ProfilePage';
import AccountPage from '@/pages/my/AccountPage';
import FromPage from '@/pages/my/FromPage';
import FromCreatePage from '@/pages/my/FromCreatePage';
import StylePage from '@/pages/my/StylePage';
import EditLetterPage from '@/pages/letter/EditLetterPage';
import AuthGuard from '@/routes/AuthGuard';
import LetterSelectPage from '@/pages/letter/LetterSelectPage';
import InvalidInvitePage from '@/pages/invite/InvalidInvitePage';
import InviteWelcomeSheet from '@/components/common/InviteWelcomeSheet';

const router = createBrowserRouter([
  {
    element: <BaseLayout />,
    errorElement: <RouteErrorPage />,
    children: [
      /* 헤더 따로 */
      {
        element: <AppLayout />,
        children: [
          // 비회원 체험
          {
            path: 'trial',
            children: [
              { index: true, element: <LetterCreatePage isTrialMode /> },
              { path: 'detail', element: <CreateDetailPage isTrialMode /> },
            ],
          },
          { path: 'login', element: <LoginPage /> },
          { path: 'auth/oauth2/:provider/callback', element: <OAuthCallbackPage /> },

          // 초대 링크
          { path: 'invite/invalid', element: <InvalidInvitePage /> },
          // 초대 가입 환영 시트 확인용 - 임시
          {
            path: 'invite/welcome-preview',
            element: <InviteWelcomeSheet open onClose={() => {}} onGoCustomize={() => {}} />,
          },

          {
            path: 'auth',
            children: [
              { path: 'terms', element: <TermsPage /> },
              { path: 'terms/service', element: <ServicePage /> },
              { path: 'terms/privacy', element: <PrivacyPage /> },
              { path: 'signup', element: <SetNicknamePage /> },
            ],
          },
        ],
      },
      {
        element: <AuthGuard />,
        children: [
          {
            element: <AppLayout />,
            children: [
              { index: true, element: <HomePage /> },

              {
                path: 'create',
                children: [
                  { index: true, element: <LetterCreatePage /> },
                  { path: 'detail', element: <CreateDetailPage /> },
                  { path: 'from', element: <SetFromPage /> },
                ],
              },

              {
                path: 'letter',
                children: [
                  { index: true, element: <LetterBoxPage /> },
                  { path: ':id', element: <LetterDetailPage /> },
                  { path: ':id/edit', element: <EditLetterPage /> },
                  { path: 'select', element: <LetterSelectPage /> },
                ],
              },

              { path: 'report', element: <ReportPage /> },

              {
                path: 'my',
                children: [
                  { index: true, element: <MyHomePage /> },
                  { path: 'profile', element: <ProfilePage /> },
                  { path: 'account', element: <AccountPage /> },
                  {
                    path: 'from',
                    children: [
                      { index: true, element: <FromPage /> },
                      { path: 'create', element: <FromCreatePage /> },
                    ],
                  },
                  { path: 'style', element: <StylePage /> },
                  { path: 'service', element: <ServicePage /> },
                  { path: 'privacy', element: <PrivacyPage /> },
                ],
              },
            ],
          },
        ],
      },
    ],
  },
]);

export default router;
