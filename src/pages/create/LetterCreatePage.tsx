import { useEffect, useState } from 'react';
import { useNavigate, useOutletContext } from 'react-router-dom';

import AddTypeTabs from '@/components/create/AddModeTabs';
import ImageAddSection from '@/components/create/ImageAddSection';
import TextAddSection from '@/components/create/TextAddSection';
import LoadingSection from '@/components/common/LoadingSection';
import { BottomButton } from '@/components/common/BottomButton';
import SampleLetterBanner from '@/components/trial/SampleLetterBanner';

import { postAnalyzeLetter, runOcr } from '@/api/create';
import { uploadImage } from '@/api/upload';
import { analyzeTrialLetter } from '@/api/trial';
import { useTrialStore } from '@/stores/trialStore';

import type { AddMode } from '@/types/create';
import type { AppLayoutContext } from '@/layouts/AppLayout';

import useToast from '@/hooks/useToast';
import { trackAiAnalysisComplete, trackLetterUploadAttempt } from '@/utils/ga';

type Props = {
  isTrialMode?: boolean;
};

export default function LetterCreatePage({ isTrialMode = false }: Props) {
  const [mode, setMode] = useState<AddMode>('IMAGE');
  const [images, setImages] = useState<File[]>([]);
  const [text, setText] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  const navigate = useNavigate();
  const toast = useToast();
  const { setFixedAction } = useOutletContext<AppLayoutContext>();
  const setTrial = useTrialStore((s) => s.setTrial);

  const isValid = mode === 'IMAGE' ? images.length > 0 : text.trim().length > 0;

  const handleSubmit = async () => {
    if (!isValid || isLoading) return;

    trackLetterUploadAttempt(mode === 'IMAGE' ? 'image' : 'text');
    setIsLoading(true);

    try {
      // 비회원 체험
      if (isTrialMode) {
        const { trialToken, ...trialData } = await analyzeTrialLetter({
          type: mode,
          content: mode === 'TEXT' ? text : undefined,
          images: mode === 'IMAGE' ? images : undefined,
        });

        setTrial(trialToken, trialData);

        trackAiAnalysisComplete('success');

        navigate('/trial/detail', {
          state: {
            content: trialData.content,
            aiResult: {
              summary: trialData.summary,
              emotions: trialData.emotions,
            },
            images: mode === 'IMAGE' ? images : undefined,
            imageUrls: trialData.imageUrls,
            imageIds: trialData.imageIds,
          },
        });

        return;
      }

      // 기존 회원 편지 추가
      let finalContent = text;
      let uploadedImageUrls: string[] | undefined;
      let uploadedImageIds: number[] | undefined;

      if (mode === 'IMAGE') {
        // 1. 이미지 업로드
        const uploadResults = await Promise.all(images.map((file) => uploadImage(file, 'letter')));
        uploadedImageUrls = uploadResults.map((res) => res.data.url);
        uploadedImageIds = Array.from(new Set(uploadResults.map((res) => res.data.imageId)));

        // 2. OCR -> text 변환
        const ocrResponse = await runOcr(uploadedImageIds);
        if (!ocrResponse.success) {
          throw new Error(ocrResponse.message || 'OCR 실패');
        }
        finalContent = ocrResponse.data.combinedText || '';
      }

      // 3. AI 분석
      const aiResult = await postAnalyzeLetter({
        content: finalContent,
      });

      trackAiAnalysisComplete('success');

      // 4. 내용 분석 페이지로 이동 (이미지 모드일 경우 업로드된 File 배열을 함께 전달(서버 책임 줄어듦) 혹은 s3에 업로드 된 URL 전달 받아서 띄워도 됨)
      navigate('/create/detail', {
        state: {
          content: finalContent,
          aiResult,
          images: mode === 'IMAGE' ? images : undefined,
          imageUrls: uploadedImageUrls,
          imageIds: uploadedImageIds,
        },
      });
    } catch {
      trackAiAnalysisComplete('error');
      toast.show('편지 분석에 실패했어요.\n다시 시도해주세요.');
    } finally {
      setIsLoading(false);
    }
  };

  const renderBottomInfo = () =>
    mode === 'TEXT' ? (
      <p className="text-sm text-[#A1A4AA] text-center mb-5 font-medium">
        편지는 한 번에 하나만 등록할 수 있어요
      </p>
    ) : null;

  useEffect(() => {
    if (isLoading) {
      setFixedAction(null);
      return;
    }

    setFixedAction({
      node: (
        <>
          {renderBottomInfo()}

          {isTrialMode && (
            <div className="mb-[6px]">
              <SampleLetterBanner onClick={() => navigate('/trial/sample')} />
            </div>
          )}

          <BottomButton disabled={!isValid} onClick={handleSubmit}>
            완료
          </BottomButton>
        </>
      ),
      bgColor: '#FFFFFF',
    });

    return () => setFixedAction(null);
  }, [mode, isValid, text, images, isLoading, isTrialMode]);

  return (
    <div className="flex flex-col h-full">
      {isLoading ? (
        <LoadingSection />
      ) : (
        <>
          {isTrialMode && (
            <section className="mb-3">
              <p className="mt-[10px] mb-[6px] text-[13px] text-[#FF5F2F] font-medium">
                로그인 없이 바로 체험
              </p>

              <h1 className="text-[20px] font-bold leading-snug text-primary">
                받은 편지를 올리면
                <br />
                AI가 편지 속 마음을 읽어 줘요
              </h1>

              <p className="mt-[6px] text-[14px] text-[#585A5F]">
                분석 결과를 저장할 때만 로그인이 필요해요
              </p>
            </section>
          )}

          <AddTypeTabs mode={mode} onChange={setMode} />

          <div className="flex-1 mt-[24px]">
            {mode === 'IMAGE' ? (
              <ImageAddSection images={images} setImages={setImages} />
            ) : (
              <TextAddSection value={text} onChange={setText} />
            )}
          </div>
        </>
      )}
    </div>
  );
}
