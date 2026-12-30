// 닉네임 설정 페이지

import { useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { BottomButton } from '@/components/common/BottomButton';
import { postSignup } from '@/api/authSignup';
import { useAuthStore } from '@/stores/authStore';
import { clearPendingInviteCode, readPendingInviteCode } from '@/utils/inviteCode';
import { trackInviteSignup, trackSignUp } from '@/utils/ga';
import { getPostLoginPath, getLoginFailurePath } from '@/utils/trial';

const NICKNAME_REGEX = /^[A-Za-z0-9가-힣ㄱ-ㅎㅏ-ㅣ ]+$/;

type LocationState = { termIds: number[] };

const SetNamePage = () => {
  const navigate = useNavigate();
  const { state } = useLocation() as { state: LocationState | null };
  const termIds = state?.termIds ?? [];

  const [nickname, setNickname] = useState('');
  const [touched, setTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const setAuthStatus = useAuthStore.getState().setAuthStatus;

  const errorMessage = useMemo(() => {
    if (!touched) return '';

    const value = nickname;

    if (value.length === 0) return '';

    // 길이 제한(10 초과)
    if (value.length > 10) return '최대 10글자까지 설정이 가능해요.';

    // 2 미만
    if (value.length < 2) return '최소 2글자부터 설정이 가능해요.';

    // 특수문자 포함(한글/영문/숫자만 허용)
    if (!NICKNAME_REGEX.test(value)) {
      return '특수문자는 사용이 불가해요.';
    }

    return '';
  }, [nickname, touched]);

  const canProceed = useMemo(() => {
    const v = nickname;
    if (v.length < 2 || v.length > 10) return false;
    if (!NICKNAME_REGEX.test(v)) return false;
    if (v.trim().length < 2) return false;
    return true;
  }, [nickname]);

  const onNext = async () => {
    if (!canProceed || submitting) return;

    if (termIds.length === 0) {
      navigate('/auth/terms', { replace: true });
      return;
    }

    try {
      setSubmitting(true);

      // 회원가입 (signup_token 쿠키 필요)
      await postSignup({ nickname, termIds });

      setAuthStatus('authenticated');

      // 초대 링크를 타고 들어와 가입한 경우 홈에서 환영 시트를 띄움
      const invitedSignup = !!readPendingInviteCode();
      clearPendingInviteCode();

      trackSignUp(invitedSignup ? 'invite' : 'organic');
      if (invitedSignup) trackInviteSignup();

      const nextPath = getPostLoginPath();

      navigate(nextPath, {
        replace: true,
        state: nextPath === '/' && invitedSignup ? { invitedSignup: true } : null,
      });
    } catch (e) {
      console.error(e);

      setAuthStatus('unauthenticated');
      navigate(getLoginFailurePath(), { replace: true });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div>
      <main className="pt-[15px] pb-[110px]">
        <h2 className="text-[22px] font-semibold text-[#141517]">닉네임 설정</h2>
        <p className="pt-[13px] text-[14px] text-[#6C6C6C]">추후 프로필에서 변경이 가능해요</p>

        <input
          value={nickname}
          onChange={(e) => {
            if (!touched) setTouched(true);
            setNickname(e.target.value);
          }}
          onBlur={() => setTouched(true)}
          placeholder="닉네임 입력 (띄어쓰기 제외 2~10자)"
          className={`
            mt-[28px] h-[50px] w-full rounded-[12px] border-[1.2px]
            px-4 text-[16px] text-[#141517]
            placeholder:text-[#C2C4C7]
            focus:outline-none
            ${errorMessage}
          `}
        />
        {errorMessage && (
          <p className="mt-[10px] text-[12px] font-medium text-[#FF1D0D]">{errorMessage}</p>
        )}
      </main>

      <div className="fixed bottom-0 left-1/2 w-full max-w-[440px] -translate-x-1/2 bg-white px-4 pb-[52px] pt-3">
        <BottomButton disabled={!canProceed} onClick={onNext}>
          다음
        </BottomButton>
      </div>
    </div>
  );
};

export default SetNamePage;
