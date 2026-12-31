// 초대 링크 타입

// 내 초대 코드 및 링크 발급
export interface InviteLink {
  inviteCode: string;
  inviteUrl: string;
}

export interface MyInvite extends InviteLink {
  joinedCount: number;
}
