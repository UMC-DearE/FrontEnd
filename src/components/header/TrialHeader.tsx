import { useNavigate } from 'react-router-dom';
import TopSection from './TopSection';
import logo from '@/assets/logo/main-logo.svg';

export default function TrialHeader() {
  const navigate = useNavigate();

  return (
    <div className="relative">
      <TopSection
        left={<img src={logo} alt="dear.e" />}
        right={
          <button
            type="button"
            onClick={() => navigate('/login')}
            className="text-sm font-medium text-[#585A5F]"
          >
            로그인
          </button>
        }
      />
    </div>
  );
}
