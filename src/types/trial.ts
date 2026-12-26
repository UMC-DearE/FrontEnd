// 임시 타입
import type { Emotion } from './create';

export interface TrialAnalyzeRequest {
  type: 'IMAGE' | 'TEXT';
  content?: string;
  images?: File[];
}

export interface TrialResultData {
  content: string;
  summary: string;
  emotions: Emotion[];
  imageUrls?: string[];
  imageIds?: number[];
  expiresAt: string;
  createdAt: string;
}

export interface TrialAnalyzeResponse extends TrialResultData {
  trialToken: string;
}

export interface TrialClaimRequest {
  fromName: string;
  bgColor: string;
  fontColor: string;
  date?: string;
  unknownDate: boolean;
  content?: string;
}

export interface TrialClaimResponse {
  letterId: number;
  createdAt: string;
}

export interface TrialUsage {
  count: number;
  date: string;
  limit: number;
}
