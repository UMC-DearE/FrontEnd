import { useTrialStore } from '@/stores/trialStore';

const hasValidTrial = () => {
  const { trialToken, trialData } = useTrialStore.getState();

  return !!trialToken && !!trialData && Date.parse(trialData.expiresAt) > Date.now();
};

export const getPostLoginPath = () => {
  const isTrialLogin = sessionStorage.getItem('trial_login_pending') === 'true';

  sessionStorage.removeItem('trial_login_pending');

  return isTrialLogin && hasValidTrial() ? '/trial/detail' : '/';
};

export const getLoginFailurePath = () => {
  const isTrialLogin = sessionStorage.getItem('trial_login_pending') === 'true';

  sessionStorage.removeItem('trial_login_pending');

  return isTrialLogin && hasValidTrial() ? '/trial/detail' : '/login';
};
