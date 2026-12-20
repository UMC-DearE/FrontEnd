import { useEffect, useState, type CSSProperties } from 'react';

type TutorialStep = 1 | 2 | 3;

type TargetRect = {
  top: number;
  left: number;
  width: number;
  height: number;
};

interface TutorialCoachmarkProps {
  open: boolean;
  letterCount: number;
  onClose: () => void;
}

const STEPS = {
  1: {
    target: 'add-letter',
    title: '여기서 편지를 추가해요',
    description: '받은 편지 사진을 올리거나 글로 붙여 넣으면 AI가 편지 속 마음을 읽어 줘요.',
  },
  2: {
    target: 'letter-card',
    title: '추가한 편지가 여기에 떠요',
    description: '매일 자정, 들어올 때마다 저장한 편지 한 통의 문장을 꺼내 보여 줘요.',
  },
  3: {
    target: 'report',
    title: '편지 3통이 모이면 리포트가 열려요',
    description: '누가 어떤 마음을 자주 보냈는지 감정 리포트로 정리해 드려요.',
  },
} satisfies Record<
  TutorialStep,
  {
    target: string;
    title: string;
    description: string;
  }
>;

const APP_MAX_WIDTH = 440;
const TOOLTIP_WIDTH = 272;
const TARGET_PADDING = 6;
const TOOLTIP_GAP = 14;

function getSpotlightRect(step: TutorialStep, rect: DOMRect): TargetRect {
  if (step === 3) {
    return {
      top: rect.top - 7,
      left: rect.left + (rect.width - 68) / 2,
      width: 68,
      height: 54,
    };
  }

  return {
    top: rect.top - TARGET_PADDING,
    left: rect.left - TARGET_PADDING,
    width: rect.width + TARGET_PADDING * 2,
    height: rect.height + TARGET_PADDING * 2,
  };
}

export default function TutorialCoachmark({ open, letterCount, onClose }: TutorialCoachmarkProps) {
  const [step, setStep] = useState<TutorialStep>(1);
  const [targetRect, setTargetRect] = useState<TargetRect | null>(null);

  useEffect(() => {
    if (!open) return;

    const updateTargetRect = () => {
      const targetName = STEPS[step].target;
      const element = document.querySelector<HTMLElement>(`[data-tutorial-target="${targetName}"]`);

      if (!element) {
        setTargetRect(null);
        return;
      }

      setTargetRect(getSpotlightRect(step, element.getBoundingClientRect()));
    };

    updateTargetRect();

    window.addEventListener('resize', updateTargetRect);
    window.addEventListener('scroll', updateTargetRect, true);

    return () => {
      window.removeEventListener('resize', updateTargetRect);
      window.removeEventListener('scroll', updateTargetRect, true);
    };
  }, [open, step]);

  if (!open) return null;

  const currentStep = STEPS[step];
  const isLastStep = step === 3;
  const reportLetterCount = Math.min(Math.max(letterCount, 0), 3);
  const reportProgress = `${(reportLetterCount / 3) * 100}%`;
  const appWidth = Math.min(window.innerWidth, APP_MAX_WIDTH);
  const appLeft = (window.innerWidth - appWidth) / 2;
  const appRight = appLeft + appWidth;

  const handleClose = () => {
    setStep(1);
    onClose();
  };

  const handleNext = () => {
    if (isLastStep) {
      handleClose();
      return;
    }

    setStep((current) => (current + 1) as TutorialStep);
  };

  const tooltipStyle: CSSProperties | undefined = targetRect
    ? step === 2
      ? {
          top: targetRect.top + targetRect.height + TOOLTIP_GAP,
          left: targetRect.left + TARGET_PADDING,
        }
      : {
          bottom: window.innerHeight - targetRect.top + TOOLTIP_GAP,
          left:
            step === 1
              ? targetRect.left + targetRect.width - TARGET_PADDING - TOOLTIP_WIDTH
              : appRight - 16 - TOOLTIP_WIDTH,
        }
    : undefined;

  return (
    <div className="fixed inset-0 z-[100] font-[Pretendard]" aria-live="polite">
      {targetRect ? (
        <div
          aria-hidden="true"
          className={`pointer-events-none fixed border-2 border-[#FF5F2F] ${
            step === 1 ? 'rounded-[25px]' : 'rounded-[14px]'
          }`}
          style={{
            top: targetRect.top,
            left: targetRect.left,
            width: targetRect.width,
            height: targetRect.height,
            boxShadow: '0 0 0 9999px rgba(18, 18, 18, 0.6)',
          }}
        />
      ) : (
        <div aria-hidden="true" className="fixed inset-0 bg-[rgba(18,18,18,0.6)]" />
      )}

      <button
        type="button"
        onClick={handleClose}
        className="fixed top-10 z-[1] cursor-pointer text-[14px] leading-[1.4] font-medium tracking-[-0.02em] text-white"
        style={{ left: appRight - 20 - 51 }}
      >
        건너뛰기
      </button>

      {targetRect && (
        <section
          role="dialog"
          aria-modal="true"
          aria-label="홈 화면 이용 안내"
          className="fixed z-[1] flex w-[272px] flex-col gap-1.5 overflow-hidden rounded-[14px] bg-white p-4 shadow-[0_4px_16px_rgba(0,0,0,0.15)]"
          style={tooltipStyle}
        >
          <p className="text-[12px] leading-[1.4] font-bold tracking-[-0.02em] text-[#FF5F2F]">
            {step} / 3
          </p>

          <h2 className="w-full text-[16px] leading-[1.4] font-bold tracking-[-0.02em] text-[#121212]">
            {currentStep.title}
          </h2>

          <p className="w-full text-[13px] leading-[1.5] font-medium tracking-[-0.02em] text-[#585A5F]">
            {currentStep.description}
          </p>

          {step === 3 && (
            <div className="flex w-full flex-col gap-1.5 pt-2">
              <div className="h-1.5 w-full overflow-hidden rounded-[3px] bg-[#F0F1F3]">
                <div
                  className="h-full rounded-[3px] bg-[#FF5F2F]"
                  style={{ width: reportProgress }}
                />
              </div>
              <p className="text-[12px] leading-[1.4] font-medium tracking-[-0.02em] text-[#A1A4AA]">
                지금 {reportLetterCount} / 3통
              </p>
            </div>
          )}

          <div className="flex w-full items-center justify-between pt-2">
            <div className="flex items-center gap-1" aria-hidden="true">
              {[1, 2, 3].map((dot) => (
                <span
                  key={dot}
                  className={`h-1.5 rounded-[3px] ${
                    dot === step ? 'w-4 bg-[#FF5F2F]' : 'w-1.5 bg-[#E7E8EB]'
                  }`}
                />
              ))}
            </div>

            <button
              type="button"
              onClick={handleNext}
              className="cursor-pointer rounded-2xl bg-[#FF5F2F] px-4 py-2 text-[13px] leading-[1.4] font-bold tracking-[-0.02em] text-white"
            >
              {isLastStep ? '시작하기' : '다음'}
            </button>
          </div>
        </section>
      )}
    </div>
  );
}
