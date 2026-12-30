// 서버 응답 전 튜토리얼 중복 노출 방지용 로컬 기록 (계정별)
const keyOf = (userId: number) => `tutorialSeen:${userId}`;

export function hasSeenTutorial(userId: number) {
  try {
    return localStorage.getItem(keyOf(userId)) !== null;
  } catch {
    return false;
  }
}

export function markTutorialSeen(userId: number) {
  try {
    localStorage.setItem(keyOf(userId), '1');
  } catch {
    return;
  }
}
