// 마이페이지 친구 초대 카드
import kakaoTalkIcon from '@/assets/myPage/kakaoTalkIcon.svg';

interface FriendInviteCardProps {
  inviteUrl?: string;
  joinedCount?: number;
  isError?: boolean;
  onCopy: () => void;
  onShareKakao: () => void;
}

export default function FriendInviteCard({
  inviteUrl,
  joinedCount,
  isError = false,
  onCopy,
  onShareKakao,
}: FriendInviteCardProps) {
  const displayUrl = inviteUrl?.replace(/^https?:\/\//, '');
  const emptyText = isError ? '초대 링크를 불러오지 못했어요' : '초대 링크를 준비하고 있어요';

  return (
    <div className="flex w-full flex-col gap-[12px] rounded-[12px] bg-white px-[16px] pt-[20px] pb-[16px] leading-[1.4] tracking-[-0.02em]">
      <div className="flex flex-col gap-[4px]">
        <p className="text-[16px] font-bold text-[#121212]">친구에게 디어리를 알려 주세요</p>
        <p className="text-[13px] font-normal text-[#737478]">
          1명만 가입해도 테마·스티커·폰트가 열려요
        </p>
      </div>

      <div className="flex items-center justify-between gap-[12px] rounded-[10px] bg-[#F7F8F9] px-[14px] py-[12px] text-[14px]">
        <p className="min-w-0 flex-1 truncate font-medium text-[#585A5F]">
          {displayUrl ?? emptyText}
        </p>
        <button
          type="button"
          disabled={!inviteUrl}
          onClick={onCopy}
          className="shrink-0 cursor-pointer font-bold text-[#FF5F2F] disabled:cursor-default disabled:opacity-40"
        >
          복사
        </button>
      </div>

      <button
        type="button"
        disabled={!inviteUrl}
        onClick={onShareKakao}
        className="flex h-[44px] w-full cursor-pointer items-center justify-center gap-[8px] rounded-[12px] bg-[#FEE500] text-[15px] font-medium text-[#141517] disabled:cursor-default"
      >
        <img src={kakaoTalkIcon} alt="" />
        카카오톡으로 보내기
      </button>

      <div className="flex items-center justify-between text-[13px]">
        <p className="font-normal text-[#737478]">내 초대로 가입한 친구</p>
        <p className="font-bold text-[#FF5F2F]">
          {joinedCount === undefined ? '—' : `${joinedCount}명`}
        </p>
      </div>
    </div>
  );
}
