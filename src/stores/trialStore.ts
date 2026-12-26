import { create } from 'zustand';
import type { TrialResultData } from '@/types/trial';

interface TrialState {
  trialToken: string | null;
  trialData: TrialResultData | null;

  setTrial: (token: string, data: TrialResultData) => void;
  setTrialData: (data: TrialResultData) => void;
  clearTrial: () => void;
  restoreFromLocalStorage: () => void;
}

const TRIAL_TOKEN_KEY = 'trial_token';
const TRIAL_DATA_KEY = 'trial_data';

export const useTrialStore = create<TrialState>((set, get) => ({
  trialToken: null,
  trialData: null,

  // 체험 토큰 및 분석 결과 저장
  setTrial: (token, data) => {
    set({
      trialToken: token,
      trialData: data,
    });

    localStorage.setItem(TRIAL_TOKEN_KEY, token);

    // API 연동 후 서버 결과 조회 방식으로 변경 필요
    localStorage.setItem(TRIAL_DATA_KEY, JSON.stringify(data));
  },

  // 체험 결과 수정
  setTrialData: (data) => {
    set({ trialData: data });
    localStorage.setItem(TRIAL_DATA_KEY, JSON.stringify(data));
  },

  // 체험 종료
  clearTrial: () => {
    set({
      trialToken: null,
      trialData: null,
    });

    localStorage.removeItem(TRIAL_TOKEN_KEY);
    localStorage.removeItem(TRIAL_DATA_KEY);
  },

  // 새로고침 및 OAuth 로그인 후 복원
  restoreFromLocalStorage: () => {
    try {
      const token = localStorage.getItem(TRIAL_TOKEN_KEY);
      const stored = localStorage.getItem(TRIAL_DATA_KEY);

      if (!token || !stored) {
        get().clearTrial();
        return;
      }

      const data: TrialResultData = JSON.parse(stored);
      const expiresAt = Date.parse(data.expiresAt);

      if (!Number.isFinite(expiresAt) || expiresAt <= Date.now()) {
        get().clearTrial();
        return;
      }

      set({
        trialToken: token,
        trialData: data,
      });
    } catch {
      get().clearTrial();
    }
  },
}));
