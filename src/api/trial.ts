import { api, publicApi } from './http';
import type {
  TrialAnalyzeRequest,
  TrialAnalyzeResponse,
  TrialClaimRequest,
  TrialClaimResponse,
  TrialResultData,
} from '@/types/trial';

// mock 데이터 넣어 놓은거라 추후 api 연동 예정
const USE_MOCK = import.meta.env.DEV;

const mockContent =
  '안녕, 잘 지내? 우리 마지막으로 본 게 벌써 반년 전이네.\n' +
  '요즘 너랑 자주 가던 카페 앞만 지나가도 네 생각이 나.\n' +
  '바빠도 밥은 잘 먹고 있지?\n' +
  '겨울 가기 전에 꼭 한 번 보자. 정말 보고 싶다!';

const mockEmotions: TrialResultData['emotions'] = [
  {
    emotionId: 1,
    emotionName: '그리움',
    category: {
      categoryId: 1,
      categoryType: 'LONGING',
      bgColor: '#FFE4F0',
      fontColor: '#D81B60',
    },
  },
  {
    emotionId: 2,
    emotionName: '감사',
    category: {
      categoryId: 2,
      categoryType: 'GRATITUDE',
      bgColor: '#FFF9E6',
      fontColor: '#F57F17',
    },
  },
];

// 비회원 편지 분석
export const analyzeTrialLetter = async (
  payload: TrialAnalyzeRequest
): Promise<TrialAnalyzeResponse> => {
  if (USE_MOCK) {
    return {
      trialToken: crypto.randomUUID(),
      content: payload.type === 'TEXT' ? (payload.content ?? '') : mockContent,
      summary: '보고 싶은 마음과 그리움을 담은 친구의 애정 어린 편지',
      emotions: mockEmotions,
      createdAt: new Date().toISOString(),
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    };
  }

  const formData = new FormData();

  formData.append('type', payload.type);

  if (payload.content) {
    formData.append('content', payload.content);
  }

  payload.images?.forEach((image) => {
    formData.append('images', image);
  });

  const { data } = await publicApi.post<{
    data: TrialAnalyzeResponse;
  }>('/api/trial/analyze', formData);

  return data.data;
};

// 체험 결과 조회
export const getTrialResult = async (trialToken: string): Promise<TrialResultData> => {
  if (USE_MOCK) {
    const storedToken = localStorage.getItem('trial_token');
    const storedData = localStorage.getItem('trial_data');

    if (storedToken !== trialToken || !storedData) {
      throw new Error('체험 결과가 없습니다.');
    }

    const result: TrialResultData = JSON.parse(storedData);

    if (Date.parse(result.expiresAt) <= Date.now()) {
      throw new Error('체험 결과가 만료되었습니다.');
    }

    return result;
  }

  const { data } = await publicApi.get<{
    data: TrialResultData;
  }>(`/api/trial/${trialToken}`);

  return data.data;
};

// 체험 편지 저장
export const claimTrialLetter = async (
  trialToken: string,
  payload: TrialClaimRequest
): Promise<TrialClaimResponse> => {
  if (USE_MOCK) {
    await getTrialResult(trialToken);

    return {
      letterId: 1,
      createdAt: new Date().toISOString(),
    };
  }

  const { data } = await api.post<{
    data: TrialClaimResponse;
  }>(`/api/trial/${trialToken}/claim`, payload);

  return data.data;
};
