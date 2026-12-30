// 홈 화면
import { useMemo, useRef, useState, useEffect } from 'react';
import { useOutletContext, useNavigate, useLocation } from 'react-router-dom';
import type { AppLayoutContext } from '@/layouts/AppLayout';
import ProfileCard from '@/components/home/ProfileCard';
import ProfileSettingSheet from '@/components/home/ProfileSettingSheet';
import ConfirmModal from '@/components/common/ConfirmModal';
import LetterCard, { type HomeCardLetter } from '@/components/home/LetterCard';
import AddLetterButton from '@/components/home/AddLetterButton';
import ProfileCustomSheet from '@/components/home/ProfileCustomSheet';
import CustomResetSheet from '@/components/home/CustomResetSheet';
import FriendInviteSheet from '@/components/common/FriendInviteSheet';
import InviteWelcomeSheet from '@/components/common/InviteWelcomeSheet';
import InviteUnlockSheet from '@/components/common/InviteUnlockSheet';
import CustomizingHeader from '@/components/header/CustomizingHeader';
import StickerLayer, { type StickerItem } from '@/components/home/StickerLayer';
import { uploadImage } from '@/api/upload';
import { useHomeQuery } from '@/hooks/queries/useHomeQuery';
import { useUpdateHome } from '@/hooks/mutations/useUpdateHome';
import { useRandomLetterQuery } from '@/hooks/queries/useRandomLetterQuery';
import { useLetterLists } from '@/hooks/queries/useLetterList';
import { usePinLetter } from '@/hooks/mutations/usePinLetter';
import { useUnpinLetter } from '@/hooks/mutations/useUnpinLetter';
import useToast from '@/hooks/useToast';
import { getErrorCode, PLUS_REQUIRED } from '@/api/errorCode';
import closeIcon from '@/assets/homePage/closeIcon.svg';
import PwaRecommendSheet from '@/components/pwa/PwaRecommendSheet';
import { useInviteLinkCopy } from '@/hooks/useInviteLinkCopy';
import { useMyMembership } from '@/hooks/queries/useMyMembership';
import { useCompleteInviteGuide } from '@/hooks/mutations/useCompleteInviteGuide';
import { useMeQuery } from '@/hooks/queries/useMeQuery';
import { useCompleteTutorial } from '@/hooks/mutations/useCompleteTutorial';
import { trackHomeStickerAttach, trackTutorialComplete, trackTutorialSkip } from '@/utils/ga';
import { hasSeenTutorial } from '@/utils/tutorialSeen';
import TutorialCoachmark from '@/components/home/TutorialCoachmark';

const loadImageSize = (src: string) =>
  new Promise<{ w: number; h: number }>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve({ w: img.naturalWidth, h: img.naturalHeight });
    img.onerror = reject;
    img.src = src;
  });

const fitToMaxSide = (w: number, h: number, maxSide: number) => {
  const m = Math.max(w, h);
  if (m <= maxSide) return { w, h };
  const r = maxSide / m;
  return { w: Math.round(w * r), h: Math.round(h * r) };
};

const cloneStickers = (arr: StickerItem[]) => arr.map((s) => ({ ...s }));

// 변경 여부 비교용
const stickerSignature = (arr: StickerItem[]) =>
  JSON.stringify(
    arr
      .map((s) => [s.id, s.imageId, s.x, s.y, s.z, s.rotation, s.scale])
      .sort((a, b) => Number(a[0]) - Number(b[0]))
  );

export default function HomePage() {
  const navigate = useNavigate();
  const { homeBgColor, setHomeBgColor } = useOutletContext<AppLayoutContext>();
  const { data: home, isLoading: homeLoading, isError: homeError } = useHomeQuery();
  const updateHomeMutation = useUpdateHome();

  const { data: randomData, isLoading: randomLoading } = useRandomLetterQuery();
  // 편지 보유 여부에 따라 안내 문구 렌더링
  // 1 -> 매일 자정에 초기화되는...
  // 0 -> 아직 추가한 편지가 없어요
  const { data: letterListData, isLoading: letterListLoading } = useLetterLists({
    page: 0,
    size: 1,
  });

  const hasAnyLetter = (letterListData?.data.totalElements ?? 0) > 0;

  const showRandom = !!randomData?.hasLetter;
  // 편지는 있는데 랜덤 편지가 없는 상태
  const isRandomWaiting = hasAnyLetter && !showRandom;

  const pinMutation = usePinLetter();
  const unpinMutation = useUnpinLetter();

  const letter: HomeCardLetter | null = useMemo(() => {
    if (!randomData) return null;

    if (!showRandom) {
      return {
        id: 0,
        excerpt: '',
        month: randomData.date.month,
        day: randomData.date.day,
        dayOfWeek: randomData.date.dayOfWeek,
      };
    }

    // 랜덤 편지
    return {
      id: randomData.letterId,
      excerpt: randomData.randomPhrase,
      month: randomData.date.month,
      day: randomData.date.day,
      dayOfWeek: randomData.date.dayOfWeek,
    };
  }, [randomData, showRandom]);

  const pinnedLetterId = useMemo(() => {
    if (!randomData || !showRandom) return null;
    return randomData.isPinned ? randomData.letterId : null;
  }, [randomData, showRandom]);

  const [pendingUnpinId, setPendingUnpinId] = useState<number | null>(null);

  const [openSheet, setOpenSheet] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [confirmCloseOpen, setConfirmCloseOpen] = useState(false);
  const [showResetSheet, setShowResetSheet] = useState(false);
  const [showInviteSheet, setShowInviteSheet] = useState(false);

  // 시트가 열릴 때 미리 초대 링크를 받아 둠 (복사 시 지연/실패 방지)
  const copyInviteLink = useInviteLinkCopy(showInviteSheet);

  // 잠금 해제 여부
  const { data: membership, refetch: refetchMembership } = useMyMembership();
  const isUnlocked = !!membership?.isPlus;

  // 초대 링크로 가입 완료 -> 환영 시트 노출
  const location = useLocation();
  const [invitedSignup] = useState(
    () => !!(location.state as { invitedSignup?: boolean } | null)?.invitedSignup
  );

  // 세션 내 재노출 방지 (서버 완료 처리 실패 시에도 다시 뜨지 않도록)
  const [inviteGuideDismissed, setInviteGuideDismissed] = useState(false);
  const [inviterGuideOpen, setInviterGuideOpen] = useState(false);
  const inviteGuideConsumed = useRef(false);
  const completeInviteGuideMutation = useCompleteInviteGuide();

  const { data: me, isLoading: isMeLoading } = useMeQuery();
  const { mutate: completeTutorial } = useCompleteTutorial();

  const isTutorialUnsaved = me?.tutorialDoneAt === null;
  const isTutorialSeen = !!me && hasSeenTutorial(me.userId);
  const isTutorialPending = isTutorialUnsaved && !isTutorialSeen;
  const tutorialOpen = isTutorialPending && !openSheet;
  const isTutorialFirst = isMeLoading || isTutorialPending;

  // 초대받은 신규 가입자: 홈 진입 즉시 환영 시트
  const showInviteWelcome =
    !isTutorialFirst &&
    !inviteGuideDismissed &&
    (invitedSignup || !!home?.setting.showDecorationUnlockGuide);

  // 초대한 기존 가입자: 홈 꾸미기 진입 시 해제 안내 시트
  const showInviterUnlock =
    !isTutorialFirst && !showInviteWelcome && !inviteGuideDismissed && inviterGuideOpen;

  const closeInviteGuide = () => {
    if (!inviteGuideConsumed.current) {
      inviteGuideConsumed.current = true;
      completeInviteGuideMutation.mutate();
    }
    setInviterGuideOpen(false);
    setInviteGuideDismissed(true);
  };

  useEffect(() => {
    if (!showInviteWelcome) return;
    // 새로고침, 뒤로가기로 다시 뜨지 않도록 라우터 state 소비 후 제거
    navigate('.', { replace: true, state: null });
  }, [showInviteWelcome, navigate]);

  const meId = me?.userId;
  const shouldResendTutorial = isTutorialUnsaved && isTutorialSeen;

  useEffect(() => {
    if (meId === undefined || !shouldResendTutorial) return;
    completeTutorial(meId);
  }, [meId, shouldResendTutorial, completeTutorial]);

  const handleTutorialComplete = () => {
    if (meId === undefined) return;
    trackTutorialComplete();
    completeTutorial(meId);
  };

  const handleTutorialSkip = (step: number) => {
    if (meId === undefined) return;
    trackTutorialSkip(step);
    completeTutorial(meId);
  };

  const containerRef = useRef<HTMLDivElement | null>(null);
  // 스티커 이동 범위 제한
  const topBarRef = useRef<HTMLDivElement | null>(null);
  const bottomBarRef = useRef<HTMLDivElement | null>(null);

  const [draftStickers, setDraftStickers] = useState<StickerItem[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [bgColorBackup, setBgColorBackup] = useState<string | null>(null);

  const DEFAULT_BG_COLOR = '#F7F8F9';

  const enabled = openSheet && !pickerOpen;

  const [sizeMap, setSizeMap] = useState<Map<string, { w: number; h: number }>>(new Map());

  const baseStickers: StickerItem[] = useMemo(() => {
    if (!home) return [];

    return home.stickers.map((s) => {
      const wh = sizeMap.get(s.imageUrl) ?? { w: 160, h: 160 };

      return {
        id: s.stickerId,
        src: s.imageUrl,
        x: s.posX,
        y: s.posY,
        z: s.posZ,
        rotation: s.rotation,
        scale: s.scale,
        imageId: s.imageId,
        w: wh.w,
        h: wh.h,
      };
    });
  }, [home, sizeMap]);

  const stickers = openSheet ? draftStickers : baseStickers;

  useEffect(() => {
    if (!home) return;
    setHomeBgColor(home.setting.homeColor);
  }, [home, setHomeBgColor]);

  useEffect(() => {
    if (!home) return;

    let alive = true;
    const urls = Array.from(new Set(home.stickers.map((s) => s.imageUrl)));

    (async () => {
      const fetched: Array<[string, { w: number; h: number }]> = [];

      for (const url of urls) {
        const size = await loadImageSize(url).catch(() => ({ w: 160, h: 160 }));
        const fitted = fitToMaxSide(size.w, size.h, 160);
        fetched.push([url, fitted]);
      }

      if (!alive) return;

      setSizeMap((prev) => {
        const next = new Map(prev);
        let changed = false;

        for (const [url, wh] of fetched) {
          if (next.has(url)) continue;
          next.set(url, wh);
          changed = true;
        }

        return changed ? next : prev;
      });
    })();

    return () => {
      alive = false;
    };
  }, [home]);

  const handlePin = async (letterId: number) => {
    try {
      await pinMutation.mutateAsync(letterId);
    } catch (e) {
      console.error(e);
    }
  };

  const handleRequestUnpin = (letterId: number) => setPendingUnpinId(letterId);
  const handleCancelUnpin = () => setPendingUnpinId(null);

  const handleConfirmUnpin = async () => {
    if (pendingUnpinId === null) return;

    try {
      await unpinMutation.mutateAsync(pendingUnpinId);
      setPendingUnpinId(null);
    } catch (e) {
      console.error(e);
    }
  };

  const openEditor = () => {
    setDraftStickers(cloneStickers(baseStickers));
    setBgColorBackup(homeBgColor);
    setSelectedId(null);
    setOpenSheet(true);
    setPickerOpen(false);

    if (membership?.showDecorationUnlockGuide) {
      setInviterGuideOpen(true);
    }
  };

  const handleRequestClose = () => setConfirmCloseOpen(true);
  const handleCancelClose = () => setConfirmCloseOpen(false);
  const handleConfirmClose = () => {
    setConfirmCloseOpen(false);
    setOpenSheet(false);
    setSelectedId(null);
    setPickerOpen(false);
    setShowResetSheet(false);
    setDraftStickers(cloneStickers(baseStickers));
    if (bgColorBackup !== null) {
      setHomeBgColor(bgColorBackup);
    }
    setBgColorBackup(null);
  };

  const closeEditor = () => {
    setOpenSheet(false);
    setSelectedId(null);
    setPickerOpen(false);
    setShowResetSheet(false);
    setBgColorBackup(null);
  };

  const handleCompleteCustomizing = async () => {
    const bgChanged = bgColorBackup !== null && homeBgColor !== bgColorBackup;
    const stickersChanged = stickerSignature(draftStickers) !== stickerSignature(baseStickers);

    // 변경 사항 없으면 저장, 바텀 시트 X
    if (!bgChanged && !stickersChanged) {
      closeEditor();
      return;
    }

    // 잠금 해제 전에는 저장할 수 없음
    // 편집 상태를 그대로 둔 채 초대 시트만 띄움 -> 변경 사항은 저장 X
    if (!isUnlocked) {
      setShowInviteSheet(true);
      return;
    }

    // 통합 API가 스티커 전체를 덮어쓰므로 추가/수정/삭제를 구분하지 않고 draft를 그대로 전송
    const saved = draftStickers.filter((s) => s.imageId !== null && s.imageId !== undefined);
    const droppedCount = draftStickers.length - saved.length;

    closeEditor();

    try {
      if (droppedCount > 0) {
        toast.show(`이미지 업로드에 실패한 스티커 ${droppedCount}개는 저장되지 않았어요.`);
      }
      await updateHomeMutation.mutateAsync({
        request: {
          homeColor: homeBgColor,
          stickers: saved.map((s) => ({
            imageId: s.imageId as number,
            posX: s.x,
            posY: s.y,
            posZ: s.z,
            rotation: s.rotation,
            scale: s.scale,
          })),
        },
        optimisticStickers: saved.map((s) => ({
          stickerId: s.id,
          imageId: s.imageId as number,
          imageUrl: s.src,
          posX: s.x,
          posY: s.y,
          posZ: s.z,
          rotation: s.rotation,
          scale: s.scale,
        })),
      });

      if (stickersChanged) {
        trackHomeStickerAttach(saved.length);
      }
    } catch (e) {
      // 캐시된 멤버십이 서버와 어긋난 경우 (다른 기기에서 변경 등)
      if (getErrorCode(e) === PLUS_REQUIRED) {
        await refetchMembership();
        setShowInviteSheet(true);
        return;
      }
      console.error(e);
      toast.show('홈 화면 저장에 실패했어요. 잠시 후 다시 시도해 주세요.');
    }
  };

  const toast = useToast();

  // 초대 링크 복사
  const handleCopyInviteLink = async () => {
    await copyInviteLink();
    setShowInviteSheet(false);
  };

  const addStickerFromFile = async (file: File) => {
    const rect = containerRef.current?.getBoundingClientRect();
    const cx = rect ? rect.width / 2 : 196;
    const cy = rect ? rect.height / 2 : 320;

    const localUrl = URL.createObjectURL(file);

    const size = await loadImageSize(localUrl).catch(() => ({ w: 160, h: 160 }));
    const fitted = fitToMaxSide(size.w, size.h, 160);

    const uploaded = await uploadImage(file, 'sticker');
    const src = uploaded.data.url ?? localUrl;
    const imageId = uploaded.data.imageId ?? null;

    const tempStickerId = -Date.now();
    const maxZ = draftStickers.reduce((m, s) => Math.max(m, s.z), 0) + 1;

    setDraftStickers((prev) => {
      const next: StickerItem = {
        id: tempStickerId,
        src,
        x: cx,
        y: cy,
        z: maxZ,
        rotation: 0,
        scale: 1,
        imageId,
        w: fitted.w,
        h: fitted.h,
      };

      return [...prev, next];
    });

    setSelectedId(tempStickerId);
    setOpenSheet(true);
  };

  const onChangeStickers = (next: StickerItem[]) => {
    if (!enabled) return;
    setDraftStickers(next);
  };

  const onDeleteSticker = (id: number) => {
    if (!enabled) return;

    setDraftStickers((prev) => prev.filter((s) => s.id !== id));
    setSelectedId((cur) => (cur === id ? null : cur));
  };

  const handleResetStickers = () => {
    setDraftStickers([]);
    setSelectedId(null);
    setShowResetSheet(false);
  };

  const handleResetBgColor = () => {
    setHomeBgColor(DEFAULT_BG_COLOR);
    setShowResetSheet(false);
  };

  const handleResetAll = () => {
    setDraftStickers([]);
    setHomeBgColor(DEFAULT_BG_COLOR);
    setSelectedId(null);
    setShowResetSheet(false);
  };

  const onCommitSticker = (_id: number) => {
    // 저장 버튼을 누를 때까지 서버에 반영하지 않음
  };

  const [showPwaSheet, setShowPwaSheet] = useState(() => {
    const isIOS = /iphone|ipad|ipod/i.test(window.navigator.userAgent);

    const isSafari =
      /safari/i.test(window.navigator.userAgent) &&
      !/chrome|android/i.test(window.navigator.userAgent);

    const isStandalone =
      window.matchMedia('(display-mode: standalone)').matches ||
      (window.navigator as Navigator & { standalone?: boolean }).standalone === true;

    let isHidden = false;
    try {
      const hideUntil = localStorage.getItem('hidePwaSheetUntil');
      isHidden = hideUntil !== null && Number(hideUntil) > Date.now();
    } catch {
      // localStorage 접근 불가 시 시트 표시
    }

    return isIOS && isSafari && !isStandalone && !isHidden;
  });

  const handleClosePwaSheet = () => {
    try {
      const hideUntil = Date.now() + 7 * 24 * 60 * 60 * 1000;
      localStorage.setItem('hidePwaSheetUntil', String(hideUntil));
    } catch {
      // localStorage 저장 실패 시 무시
    }
    setShowPwaSheet(false);
  };

  if (homeLoading || randomLoading || letterListLoading) return <div>로딩 중...</div>;
  if (homeError || !home) return <div>에러</div>;

  return (
    <div ref={containerRef} style={{ backgroundColor: homeBgColor }}>
      {openSheet && (
        <div ref={topBarRef} className="fixed top-0 left-0 right-0 z-[55] flex justify-center">
          <div className="w-full max-w-[440px]">
            <CustomizingHeader
              title="홈 편집"
              left={
                <button
                  type="button"
                  onClick={handleRequestClose}
                  className="flex items-center justify-center cursor-pointer"
                >
                  <img src={closeIcon} alt="닫기" className="h-6 w-6" />
                </button>
              }
              right={
                <button
                  type="button"
                  onClick={handleCompleteCustomizing}
                  disabled={showResetSheet}
                  className="flex h-[29px] w-[49px] items-center justify-center rounded-[6px] bg-[#FF5F2F] px-[12px] py-[6px] cursor-pointer"
                >
                  <p className="text-white font-semibold text-[14px] leading-none">저장</p>
                </button>
              }
            />
          </div>
        </div>
      )}
      <div className="relative z-30">
        <StickerLayer
          enabled={enabled}
          containerRef={containerRef}
          stickers={stickers}
          selectedId={selectedId}
          onSelect={(id) => {
            if (!enabled) return;
            setSelectedId(id);
          }}
          onDeselect={() => {
            if (!enabled) return;
            setSelectedId(null);
          }}
          onChange={onChangeStickers}
          onDelete={onDeleteSticker}
          onCommit={onCommitSticker}
          topBoundRef={topBarRef}
          bottomBoundRef={bottomBarRef}
        />
      </div>
      <ProfileCard
        nickname={home.user.nickname}
        bio={home.user.intro}
        imgUrl={home.user.imgUrl}
        onClickSettings={() => setProfileMenuOpen(true)}
      />
      <ProfileSettingSheet
        open={profileMenuOpen}
        onClose={() => setProfileMenuOpen(false)}
        onSelect={(type) => {
          setProfileMenuOpen(false);
          if (type === 'editProfile') {
            navigate('/my/profile');
          } else {
            openEditor();
          }
        }}
      />
      <ProfileCustomSheet
        open={openSheet}
        bottomBarRef={bottomBarRef}
        bgColor={homeBgColor}
        onChangeBgColor={setHomeBgColor}
        onPickerStateChange={setPickerOpen}
        onDeselectSticker={() => setSelectedId(null)}
        onClickReset={() => setShowResetSheet(true)}
        onClose={handleConfirmClose}
        onPickStickerFile={async (file) => {
          try {
            await addStickerFromFile(file);
          } catch (e) {
            console.error(e);
          }
        }}
      />
      {showResetSheet && (
        <CustomResetSheet
          onClose={() => setShowResetSheet(false)}
          onResetStickers={handleResetStickers}
          onResetBgColor={handleResetBgColor}
          onResetAll={handleResetAll}
        />
      )}
      <FriendInviteSheet
        open={showInviteSheet}
        onClose={() => setShowInviteSheet(false)}
        onInvite={handleCopyInviteLink}
      />
      <InviteWelcomeSheet
        open={showInviteWelcome}
        onClose={closeInviteGuide}
        onGoCustomize={() => {
          closeInviteGuide();
          openEditor();
        }}
      />
      <InviteUnlockSheet open={showInviterUnlock} onClose={closeInviteGuide} />
      <LetterCard
        letter={letter}
        isPinned={letter?.id === pinnedLetterId}
        onPin={handlePin}
        onRequestUnpin={handleRequestUnpin}
        waiting={isRandomWaiting}
      />
      <ConfirmModal
        open={pendingUnpinId !== null}
        title="편지 고정 해제"
        description="편지 고정을 해제할까요?"
        cancelText="취소"
        confirmText="해제"
        onCancel={handleCancelUnpin}
        onConfirm={handleConfirmUnpin}
      />
      <ConfirmModal
        open={confirmCloseOpen}
        title="저장하지 않고 나갈까요?"
        description="변경한 내용이 저장되지 않아요"
        cancelText="나가기"
        confirmText="계속 편집"
        onCancel={handleConfirmClose}
        onConfirm={handleCancelClose}
      />
      {!openSheet && (
        <div className="absolute bottom-[127px] right-4">
          <AddLetterButton />
        </div>
      )}
      {showPwaSheet &&
        !isTutorialFirst &&
        !showInviteWelcome &&
        !showInviterUnlock &&
        !openSheet && <PwaRecommendSheet onClose={handleClosePwaSheet} />}

      {tutorialOpen && (
        <TutorialCoachmark onComplete={handleTutorialComplete} onSkip={handleTutorialSkip} />
      )}
    </div>
  );
}
