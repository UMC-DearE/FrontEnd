// 홈 편지 카드

import pinOffIcon from '@/assets/homePage/pin-outline.svg';
import pinOnIcon from '@/assets/homePage/pin-filled.svg';

export type HomeCardLetter = {
  id: number;
  excerpt: string;
  month: string;
  day: number;
  dayOfWeek: string;
};

interface LetterCardProps {
  letter: HomeCardLetter | null;
  isPinned: boolean;
  onPin: (letterId: number) => void;
  onRequestUnpin: (letterId: number) => void;
  // 편지는 있지만 자정이 지나지 않아 오늘의 랜덤 편지가 아직 준비되지 않은 상태
  waiting?: boolean;
}

export default function LetterCard({
  letter,
  isPinned,
  onPin,
  onRequestUnpin,
  waiting = false,
}: LetterCardProps) {
  const isEmpty = !letter || !letter.excerpt;
  const letterId = letter?.id ?? null;

  const handlePinClick = () => {
    if (letterId == null || isEmpty) return;
    if (isPinned) {
      onRequestUnpin(letterId);
      return;
    }
    onPin(letterId);
  };

  return (
    <div
      data-tutorial-target="letter-card"
      className="relative mt-5 flex min-h-[97px] w-full max-w-[440px] items-center rounded-[10px] bg-white shadow-[0_0_4px_0_rgba(0,0,0,0.12)]"
    >
      {' '}
      {/* 날짜 뱃지 */}
      <div className="mx-3 flex h-[57px] w-[47px] shrink-0 flex-col items-center justify-center rounded-[10px] bg-[#FF4F18]/10">
        <p className="text-[10px] font-normal text-[#FF5F2F]">{letter?.month ?? ''}</p>
        <p className="text-[15px] font-bold text-[#FF5F2F]">{letter?.day ?? ''}</p>
        <p className="text-[12px] font-medium text-[#FF5F2F]">{letter?.dayOfWeek ?? ''}</p>
      </div>
      {/* 편지 내용 */}
      <div className="min-w-0 flex-1 py-4 pr-3">
        {isEmpty ? (
          waiting ? (
            <p className="break-keep text-[min(13px,4.74vw_-_5.45px)] leading-[1.5] tracking-[-0.01em] text-[#A1A4AA]">
              매일 자정에 초기화되는 랜덤 편지를 불러오고 있어요.
              <br />
              잠시만 기다려 주세요!
            </p>
          ) : (
            <p className="break-keep text-[min(13px,4.74vw_-_5.45px)] leading-[1.5] tracking-[-0.01em] text-[#A1A4AA]">
              아직 추가한 편지가 없어요.
              <br />
              하단 편지 추가 버튼을 눌러 편지를 추가해 보세요!
            </p>
          )
        ) : (
          <p className="line-clamp-2 break-all pr-3 text-[13px] leading-[1.5] tracking-[-0.01em] font-medium text-[#585A5F]">
            {letter.excerpt}
          </p>
        )}
      </div>
      {/* 핀 버튼 */}
      <button
        type="button"
        onClick={handlePinClick}
        disabled={letterId == null || isEmpty}
        className="absolute top-[10px] right-[10px] cursor-pointer"
      >
        <img src={isPinned ? pinOnIcon : pinOffIcon} alt="pin" className="h-[14px] w-[14px]" />
      </button>
    </div>
  );
}
