// 튜토리얼 완료/건너뛰기 저장
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { updateMe } from '@/api/http';
import { meQueryKey } from '@/hooks/queries/userKeys';
import type { UserProfile } from '@/types/user';
import { markTutorialSeen } from '@/utils/tutorialSeen';

export function useCompleteTutorial() {
  const queryClient = useQueryClient();

  const setTutorialDoneAt = (tutorialDoneAt: string | null) =>
    queryClient.setQueryData<UserProfile>(meQueryKey, (prev) =>
      prev ? { ...prev, tutorialDoneAt } : prev
    );

  return useMutation({
    mutationFn: () => updateMe({ tutorialDone: true }),
    retry: 2,
    onMutate: async () => {
      const me = queryClient.getQueryData<UserProfile>(meQueryKey);
      if (me) markTutorialSeen(me.userId);

      await queryClient.cancelQueries({ queryKey: meQueryKey });
      setTutorialDoneAt(new Date().toISOString());
    },
    onSuccess: (updated) => setTutorialDoneAt(updated.tutorialDoneAt),
  });
}
