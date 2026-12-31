// 내 초대 정보 조회 (초대 링크, 가입한 친구 수)
import { useQuery } from '@tanstack/react-query';
import { getMyInvite } from '@/api/invite';
import { inviteKeys } from '@/hooks/queries/inviteKeys';
import { useMeQuery } from '@/hooks/queries/useMeQuery';

export function useMyInvite() {
  const { data: me } = useMeQuery();
  const userId = me?.userId;

  return useQuery({
    queryKey: inviteKeys.me(userId),
    queryFn: getMyInvite,
    enabled: userId !== undefined,
  });
}
