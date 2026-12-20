import { NavLink } from 'react-router-dom';
import type { JSX } from 'react';
import HomeIcon from '../icons/HomeIcon';
import LetterIcon from '../icons/LetterIcon';
import ReportIcon from '../icons/ReportIcon';
import MyIcon from '../icons/MyIcon';

type NavItemProps = {
  to: string;
  label: string;
  Icon: ({ className, active }: { className?: string; active?: boolean }) => JSX.Element;
  tutorialTarget?: string;
};

function NavItem({ to, label, Icon, tutorialTarget }: NavItemProps) {
  return (
    <NavLink
      to={to}
      data-tutorial-target={tutorialTarget}
      className={({ isActive }) =>
        `flex-1 flex flex-col items-center gap-2 ${isActive ? 'text-primary' : 'text-[#CACBD1]'}`
      }
    >
      {({ isActive }) => (
        <>
          <div className="h-[18px] flex items-center justify-center">
            <Icon active={isActive} className="block" />
          </div>
          <span className={`text-xs ${isActive ? 'font-medium text-primary' : 'text-[#CACBD1]'}`}>
            {label}
          </span>
        </>
      )}
    </NavLink>
  );
}

export default function BottomNav() {
  return (
    <nav
      className="fixed inset-x-0 bottom-0 z-40 mx-auto w-full max-w-[440px] h-[95px] bg-[#FFFFFF]"
      style={{
        paddingBottom: 'env(safe-area-inset-bottom, 0px)',
      }}
    >
      <div className="flex h-full items-start pt-4 px-5 justify-between">
        <NavItem to="/" label="홈" Icon={HomeIcon} />
        <NavItem to="/letter" label="편지함" Icon={LetterIcon} />
        <NavItem to="/report" label="리포트" Icon={ReportIcon} tutorialTarget="report" />
        <NavItem to="/my" label="MY" Icon={MyIcon} />
      </div>
    </nav>
  );
}
