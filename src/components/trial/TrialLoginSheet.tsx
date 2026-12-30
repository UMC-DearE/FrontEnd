import { useState } from 'react';
import BottomSheet from '@/components/common/BottomSheet';
import { SocialLoginButton } from '@/components/common/SocialLoginButton';
import { getOAuthAuthorizeUrl } from '@/api/auth';
import useToast from '@/hooks/useToast';

type Props = {
  open: boolean;
  onClose: () => void;
};

export default function TrialLoginSheet({ open, onClose }: Props) {
  const [isLoading, setIsLoading] = useState(false);
  const toast = useToast();

  const startOAuth = async (provider: 'kakao' | 'google') => {
    if (isLoading) return;

    setIsLoading(true);

    try {
      sessionStorage.setItem('trial_login_pending', 'true');

      const url = await getOAuthAuthorizeUrl(provider);
      window.location.href = url;
    } catch {
      sessionStorage.removeItem('trial_login_pending');
      toast.show('로그인 준비 중 오류가 발생했습니다.');
      setIsLoading(false);
    }
  };

  return (
    <BottomSheet open={open} onClose={onClose} className="!pb-6">
      <div className="w-full px-4 pt-6 pb-6">
        <div className="mb-6 text-center">
          <h2 className="text-[18px] font-bold leading-snug text-primary">
            편지를 저장하려면
            <br />
            로그인이 필요해요
          </h2>

          <p className="mt-2 text-sm leading-relaxed text-[#585A5F] font-medium">
            3초면 끝나요. 지금 분석한 내용은
            <br />
            로그인 후 그대로 이어서 저장돼요.
          </p>
        </div>

        <div className="flex flex-col gap-3">
          <SocialLoginButton
            provider="kakao"
            onClick={() => startOAuth('kakao')}
            disabled={isLoading}
          />

          <SocialLoginButton
            provider="google"
            onClick={() => startOAuth('google')}
            disabled={isLoading}
          />
        </div>

        <button
          type="button"
          onClick={onClose}
          disabled={isLoading}
          className="mt-5 w-full text-center text-[13px] font-medium text-[#A1A4AA] underline"
        >
          나중에 할게요
        </button>
      </div>
    </BottomSheet>
  );
}
