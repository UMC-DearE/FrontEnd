// 카카오톡 공유 (Kakao JS SDK)
import { INVITE_SHARE_MESSAGE } from '@/constants/invite';

const KAKAO_JS_KEY = import.meta.env.VITE_KAKAO_JS_KEY as string | undefined;
const SDK_URL = 'https://t1.kakaocdn.net/kakao_js_sdk/2.8.5/kakao.min.js';
const SDK_INTEGRITY = 'sha384-v6JKY3z4FUkWq21oZDHZe74YvuPk/WUrVLrDHTBojHXClOSa3iXy7sCXPY1jkFbj';

interface KakaoSdk {
  init: (key: string) => void;
  isInitialized: () => boolean;
  Share: {
    sendDefault: (settings: {
      objectType: 'text';
      text: string;
      link: { mobileWebUrl: string; webUrl: string };
      buttonTitle?: string;
    }) => void;
  };
}

declare global {
  interface Window {
    Kakao?: KakaoSdk;
  }
}

export function loadKakaoSdk() {
  if (!KAKAO_JS_KEY || document.querySelector(`script[src="${SDK_URL}"]`)) return;

  const script = document.createElement('script');
  script.src = SDK_URL;
  script.integrity = SDK_INTEGRITY;
  script.crossOrigin = 'anonymous';
  script.async = true;
  script.onload = () => {
    if (!window.Kakao?.isInitialized()) window.Kakao?.init(KAKAO_JS_KEY);
  };
  script.onerror = () => script.remove();
  document.head.appendChild(script);
}

export function shareInviteToKakao(inviteUrl: string): boolean {
  if (!window.Kakao?.isInitialized()) return false;

  try {
    window.Kakao.Share.sendDefault({
      objectType: 'text',
      text: INVITE_SHARE_MESSAGE,
      link: { mobileWebUrl: inviteUrl, webUrl: inviteUrl },
      buttonTitle: '디어리 시작하기',
    });
    return true;
  } catch (e) {
    console.error(e);
    return false;
  }
}
