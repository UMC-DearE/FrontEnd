import { useEffect, useRef } from 'react';
import { useNavigate, useSearchParams, useParams } from 'react-router-dom';
import { useAuthStore } from '@/stores/authStore';
import { api } from '@/api/http';
import { clearPendingInviteCode } from '@/utils/inviteCode';
import { getPostLoginPath, getLoginFailurePath } from '@/utils/trial';

type ResultType = 'SIGNUP_REQUIRED' | 'REGISTERED';

export default function OAuthCallbackPage() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { provider } = useParams();

  const authStatus = useAuthStore((s) => s.authStatus);
  const setAuthStatus = useAuthStore((s) => s.setAuthStatus);
  const ran = useRef(false);

  useEffect(() => {
    // 인증 초기화 및 체험 데이터 복원 완료 후 실행
    if (authStatus === 'checking' || ran.current) return;
    ran.current = true;

    const handleFailure = () => {
      setAuthStatus('unauthenticated');
      navigate(getLoginFailurePath(), { replace: true });
    };

    const run = async () => {
      const code = params.get('code');
      const state = params.get('state');

      if (!code || !provider) {
        handleFailure();
        return;
      }

      const res = await api.get(`/auth/oauth2/${provider}/callback`, {
        params: { code, state },
      });

      const resultType = res.data?.data?.resultType as ResultType | undefined;

      if (resultType === 'SIGNUP_REQUIRED') {
        setAuthStatus('signup_required');
        navigate('/auth/terms', { replace: true });
        return;
      }

      if (resultType === 'REGISTERED') {
        // 기존 회원은 초대 혜택 대상이 아니므로 보관 중인 코드를 정리
        clearPendingInviteCode();
        setAuthStatus('authenticated');
        navigate(getPostLoginPath(), { replace: true });
        return;
      }

      handleFailure();
    };

    run().catch(handleFailure);
  }, [navigate, params, provider, authStatus, setAuthStatus]);

  return (
    <div className="flex min-h-screen items-center justify-center text-sm font-medium">
      로그인 처리 중...
    </div>
  );
}
