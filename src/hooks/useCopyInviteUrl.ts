// 초대 문구와 링크를 복사하고 결과를 토스트로 안내
import { buildInviteShareText } from '@/constants/invite';
import { copyToClipboard } from '@/utils/clipboard';
import useToast from '@/hooks/useToast';
import { trackInviteShare } from '@/utils/ga';

export function useCopyInviteUrl() {
  const toast = useToast();

  return async (url: string) => {
    const copied = await copyToClipboard(buildInviteShareText(url));
    if (copied) trackInviteShare('copy');
    toast.show(copied ? '초대 링크를 복사했어요' : '초대 링크 복사에 실패했어요');
  };
}
