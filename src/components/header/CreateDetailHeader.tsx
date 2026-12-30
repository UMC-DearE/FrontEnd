// 편지 추가 - 내용 분석 페이지 헤더 (페이지 내부에서 사용)

import { useNavigate } from 'react-router-dom';
import ThumbnailHeader from './presets/ThumbnailHeader';

type ImageSource = File | string;

type Props = {
  images?: ImageSource[];
  onCancel?: () => void;
};

export default function CreateDetailHeader({ images, onCancel }: Props) {
  const navigate = useNavigate();

  return (
    <ThumbnailHeader
      title="내용 확인"
      confirmTitle="편지 추가 취소"
      confirmDescription={'편지 추가를 취소할까요?\n편지는 저장되지 않아요'}
      onConfirmExit={onCancel ?? (() => navigate('/'))}
      images={images}
    />
  );
}
