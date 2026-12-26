import { useCallback, useEffect, useMemo, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import type { CreateResultPayload } from '@/types/create';
import type { CreateFrom } from '@/types/from';
import LetterForm from '@/components/common/LetterForm';
import TrialLoginSheet from '@/components/trial/TrialLoginSheet';
import useToast from '@/hooks/useToast';
import { useCreateLetter } from '@/hooks/mutations/useCreateLetter';
import { useCreateFrom } from '@/hooks/mutations/useCreateFrom';
import CreateDetailHeader from '@/components/header/CreateDetailHeader';
import { claimTrialLetter } from '@/api/trial';
import { useTrialStore } from '@/stores/trialStore';
import { useAuthStore } from '@/stores/authStore';
import { trackLetterSaveComplete } from '@/utils/ga';
import BannerDot from '@/assets/create/banner-dot.svg';

type LocationState =
  | (CreateResultPayload & {
      selectedFromDraft?: CreateFrom;
      imageIds?: number[];
      imageUrls?: string[];
      images?: File[];
      date?: string;
      unknownDate?: boolean;
    })
  | null;

type Props = {
  isTrialMode?: boolean;
};

export default function CreateDetailPage({ isTrialMode = false }: Props) {
  const navigate = useNavigate();
  const location = useLocation();
  const locationState = location.state as LocationState;

  const toast = useToast();
  const authStatus = useAuthStore((s) => s.authStatus);
  const { trialToken, trialData, setTrialData, clearTrial } = useTrialStore();

  // 체험 결과 복원
  const state = useMemo<LocationState>(() => {
    if (isTrialMode && trialData) {
      return {
        ...locationState,
        content: trialData.content,
        aiResult: {
          summary: trialData.summary,
          emotions: trialData.emotions,
        },
        imageIds: trialData.imageIds,
        imageUrls: trialData.imageUrls,
      };
    }

    return locationState;
  }, [isTrialMode, trialData, locationState]);

  const [content, setContent] = useState<string>(state?.content ?? '');
  const [date, setDate] = useState<string>(state?.date ?? '');
  const [unknownDate, setUnknownDate] = useState<boolean>(state?.unknownDate ?? false);
  const [showLoginSheet, setShowLoginSheet] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const createLetterMutation = useCreateLetter();
  const createFromMutation = useCreateFrom();

  // 로그인 전 체험 화면 여부
  const isCurrentlyTrial = isTrialMode && authStatus === 'unauthenticated' && !!trialToken;

  const fromDraft: CreateFrom | undefined = state?.selectedFromDraft;
  const headerImages = state?.images?.length ? state.images : (state?.imageUrls ?? []);

  useEffect(() => {
    if (state?.content !== undefined) {
      setContent(state.content);
    }
  }, [state?.content]);

  // 인증 및 체험 데이터 복원 완료 후 접근 확인
  useEffect(() => {
    if (authStatus === 'checking' || isSubmitting) return;

    if (authStatus === 'signup_required') {
      navigate('/auth/terms', { replace: true });
      return;
    }

    if (isTrialMode) {
      if (!trialToken || !state) {
        navigate(authStatus === 'authenticated' ? '/' : '/trial', { replace: true });
      }
      return;
    }

    if (!state) {
      navigate('/create', { replace: true });
    }
  }, [authStatus, isTrialMode, trialToken, state, isSubmitting, navigate]);

  // 로그인 전 수정한 편지 내용 유지
  const handleTrialSubmit = useCallback(() => {
    if (!trialToken || !trialData) return;

    setTrialData({
      ...trialData,
      content,
    });

    setShowLoginSheet(true);
  }, [trialToken, trialData, content, setTrialData]);

  const handleSelectRecipient = () => {
    if (authStatus !== 'authenticated') return;

    if (isTrialMode && trialData) {
      setTrialData({
        ...trialData,
        content,
      });
    }

    navigate('/create/from', {
      state: {
        ...state,
        content,
        selectedFromDraft: fromDraft,
        date,
        unknownDate,
        returnTo: isTrialMode ? '/trial/detail' : '/create/detail',
      },
    });
  };

  // 체험 편지 추가 취소 시 임시 데이터 삭제
  const handleCancel = () => {
    if (isTrialMode) {
      clearTrial();
      sessionStorage.removeItem('trial_login_pending');
    }

    navigate(isCurrentlyTrial ? '/trial' : '/', { replace: true });
  };

  const handleSubmit = async (payload: {
    from: CreateFrom;
    date?: string | null;
    unknownDate: boolean;
    content?: string;
  }) => {
    if (authStatus !== 'authenticated' || isSubmitting || !state) return;

    const selectedFrom = payload.from ?? fromDraft;

    if (!selectedFrom) {
      toast.show('받는 사람을 선택해주세요.');
      return;
    }

    let fromId = selectedFrom.fromId;
    const finalContent = payload.content ?? content;

    setIsSubmitting(true);

    try {
      // 로그인 후 체험 편지 저장
      if (isTrialMode) {
        if (!trialToken) {
          toast.show('체험 결과가 만료되었습니다.');
          return;
        }

        const claimRes = await claimTrialLetter(trialToken, {
          fromName: selectedFrom.name,
          bgColor: selectedFrom.bgColor,
          fontColor: selectedFrom.fontColor,
          content: finalContent,
          date: payload.unknownDate ? undefined : (payload.date ?? ''),
          unknownDate: payload.unknownDate,
        });

        if (!claimRes.letterId) {
          toast.show('편지 저장에 실패했습니다.');
          return;
        }

        trackLetterSaveComplete(!!state.aiResult?.summary);

        clearTrial();
        navigate('/', { replace: true });
        return;
      }

      // 일반 회원 편지 저장
      if (!fromId) {
        const fromRes = await createFromMutation.mutateAsync({
          name: selectedFrom.name,
          bgColor: selectedFrom.bgColor,
          fontColor: selectedFrom.fontColor,
        });

        if (!fromRes.success) {
          toast.show(fromRes.message || '프롬 생성에 실패했습니다.');
          return;
        }

        fromId = fromRes.data.fromId;
      }

      const receivedAt = payload.unknownDate ? '' : (payload.date ?? '');
      const uniqueImageIds = Array.from(new Set(state.imageIds ?? []));

      const letterRes = await createLetterMutation.mutateAsync({
        content: finalContent,
        aiSummary: state.aiResult.summary,
        emotionIds: state.aiResult.emotions.map((e) => e.emotionId),
        fromId,
        receivedAt,
        imageIds: uniqueImageIds,
      });

      if (!letterRes.success) {
        toast.show(letterRes.message || '편지 생성에 실패했습니다.');
        return;
      }

      trackLetterSaveComplete(!!state.aiResult?.summary);

      navigate(`/letter/${letterRes.data.letterId}`, { replace: true });
    } catch {
      toast.show('편지 생성 중 오류가 발생했습니다.');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (authStatus === 'checking' || authStatus === 'signup_required') return null;
  if (!state || (isTrialMode && !trialToken)) return null;

  return (
    <>
      <div className="fixed top-0 left-0 right-0 z-50 flex justify-center">
        <div className="w-full max-w-[440px]">
          <CreateDetailHeader
            images={headerImages}
            onCancel={isTrialMode ? handleCancel : undefined}
          />
        </div>
      </div>

      <div
        className="flex-1 px-4"
        style={{
          marginTop: 'calc(78px + min(env(safe-area-inset-top, 0px), 32px) + 24px)',
        }}
      >
        {isCurrentlyTrial && (
          <div className="mb-6 px-[14px] py-[10px] bg-[#FFF0EA] border border-[#FFE0B2] rounded-lg flex items-center gap-2">
            <img src={BannerDot} alt="" className="h-[6px] w-[6px] shrink-0" />
            <p className="text-[13px] text-[#FF5F2F] font-medium">
              체험 중이에요 · 저장하려면 로그인이 필요해요
            </p>
          </div>
        )}

        <LetterForm
          mode="create"
          content={content}
          aiResult={state.aiResult}
          from={!isCurrentlyTrial ? fromDraft : undefined}
          initialDate={date}
          initialUnknownDate={unknownDate}
          onDateChange={setDate}
          onUnknownDateChange={setUnknownDate}
          onContentChange={setContent}
          onSelectRecipient={handleSelectRecipient}
          onSubmit={handleSubmit}
          hideFromSection={isCurrentlyTrial}
          onTrialSubmit={handleTrialSubmit}
          isSubmitting={isSubmitting}
        />
      </div>

      <TrialLoginSheet open={showLoginSheet} onClose={() => setShowLoginSheet(false)} />
    </>
  );
}
