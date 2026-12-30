export type MembershipPlan = 'FREE' | 'PLUS';

export type Provider = 'KAKAO' | 'GOOGLE';

export interface UserProfile {
  userId: number;
  nickname: string;
  intro: string | null;
  profileImageUrl: string | null;
  membershipPlan: MembershipPlan;
  email: string | null;
  provider: Provider;
  tutorialDoneAt: string | null;
  letterCount: number;
}

export interface UpdateMeRequest {
  nickname?: string;
  intro?: string;
  imageId?: number;
  resetProfileImage?: boolean;
  tutorialDone?: boolean;
}

export interface UpdateMeResponse {
  userId: number;
  nickname: string;
  intro: string | null;
  profileImageUrl: string | null;
  tutorialDoneAt: string | null;
}
