// 튜토리얼 완료/건너뛰기 저장
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { updateMe } from '@/api/http';
import { meQueryKey } from '@/hooks/queries/userKeys';
import type { UserProfile } from '@/types/user';
import { markTutorialSeen } from '@/utils/tutorialSeen';

export function useCompleteTutorial() {
  const queryClient = useQueryClient();

  const isCurrentUser = (userId: number) =>
    queryClient.getQueryData<UserProfile>(meQueryKey)?.userId === userId;

  const setTutorialDoneAt = (userId: number, tutorialDoneAt: string | null) =>
    queryClient.setQueryData<UserProfile>(meQueryKey, (prev) =>
      prev?.userId === userId ? { ...prev, tutorialDoneAt } : prev
    );

  return useMutation({
    mutationFn: async (userId: number) => {
      if (!isCurrentUser(userId)) throw new Error('Tutorial account changed');
      return updateMe({ tutorialDone: true });
    },
    retry: 2,
    onMutate: async (userId) => {
      markTutorialSeen(userId);
      await queryClient.cancelQueries({ queryKey: meQueryKey });
      setTutorialDoneAt(userId, new Date().toISOString());
    },
    onSuccess: (updated, userId) => setTutorialDoneAt(userId, updated.tutorialDoneAt),
  });
}
