type Props = {
  onClick: () => void;
};

export default function SampleLetterBanner({ onClick }: Props) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full items-center justify-between rounded-[12px] bg-[#FFF0EA] px-5 py-4 text-left"
    >
      <div className="flex flex-col gap-1">
        <p className="text-[14px] font-bold text-primary">편지가 아직 없나요?</p>
        <p className="text-[13px] font-normal text-[#585A5F]">예시 편지로 먼저 해 볼 수 있어요</p>
      </div>

      <span className="shrink-0 text-[14px] font-bold text-[#FF5F2F]">예시 보기 →</span>
    </button>
  );
}
