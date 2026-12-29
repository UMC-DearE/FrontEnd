// 공유용 초대 링크에 유입 경로(UTM) 추가
export function withInviteUtm(inviteUrl: string) {
  const url = new URL(inviteUrl);
  url.searchParams.set('utm_source', 'invite');
  return url.toString();
}
