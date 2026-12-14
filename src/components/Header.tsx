import { ArrowLeftRight, Bell, Coins, Moon, RotateCcw, Sun } from 'lucide-react';
import { ROLL_NO, TABS } from '../constants';
import type { Member, TabId } from '../types';
import { Avatar } from './Avatar';

interface HeaderProps {
  activeTab: TabId;
  onTabChange: (tab: TabId) => void;
  members: Member[];
  activeMember: Member;
  balance: number;
  alertCount: number;
  isDark: boolean;
  onToggleTheme: () => void;
  onMemberChange: (memberId: string) => void;
  onRequestReset: () => void;
}

export function Header({
  activeTab,
  onTabChange,
  members,
  activeMember,
  balance,
  alertCount,
  isDark,
  onToggleTheme,
  onMemberChange,
  onRequestReset,
}: HeaderProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-slate-200/70 glass-panel shadow-[0_1px_12px_rgba(15,23,42,0.04)]">
      <div className="mx-auto flex min-h-[68px] max-w-6xl items-center justify-between gap-3 px-4 py-2 sm:px-6">
        {/* Brand + Roll No */}
        <button
          type="button"
          onClick={() => onTabChange('marketplace')}
          className="flex min-w-0 items-center gap-2.5 rounded-xl text-left"
        >
          <span
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-rose-500 via-orange-500 to-amber-500 text-white shadow-md shadow-rose-500/25 ring-1 ring-white/20 transition duration-300 hover:scale-105 hover:[transform:perspective(300px)_rotateY(18deg)]"
            aria-hidden="true"
          >
            <ArrowLeftRight className="h-5 w-5" />
          </span>
          <span className="min-w-0">
            <span className="block text-base font-extrabold leading-tight tracking-tight text-slate-950 sm:text-lg">
              SkillSwap
            </span>
            <span className="block text-[11px] font-semibold leading-tight text-slate-500">
              Roll No: <strong className="text-rose-600 dark:text-rose-400">{ROLL_NO}</strong>
            </span>
          </span>
        </button>

        {/* Center Floating Pill Segmented Nav (Desktop) */}
        <nav
          className="hidden items-center gap-1 rounded-full border border-slate-200/80 bg-slate-100/90 p-1 shadow-inner md:flex"
          aria-label="Main navigation"
        >
          {TABS.map((tab) => {
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id)}
                aria-current={isActive ? 'page' : undefined}
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3.5 py-1.5 text-sm font-semibold transition-all duration-200 ${
                  isActive
                    ? 'bg-gradient-to-r from-rose-500 to-orange-500 text-white shadow-sm shadow-rose-500/30'
                    : 'text-slate-600 hover:bg-white/70 hover:text-slate-950 dark:hover:bg-white/10 dark:hover:text-white'
                }`}
              >
                {tab.id === 'notifications' && (
                  <Bell className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{tab.label}</span>
                {tab.id === 'notifications' && alertCount > 0 && (
                  <span
                    className={`inline-flex h-5 min-w-[20px] items-center justify-center rounded-full px-1 text-[11px] font-bold tabular-nums ${
                      isActive
                        ? 'bg-white/25 text-white'
                        : 'bg-rose-500 text-white'
                    }`}
                  >
                    {alertCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* Right Controls: Member switcher, Balance, Reset */}
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-full border border-slate-200/90 bg-white pl-1 pr-2 shadow-sm">
            <div className="hidden sm:block">
              <Avatar name={activeMember.name} color={activeMember.avatarColor} size="sm" />
            </div>
            <label htmlFor="active-member-select" className="sr-only">
              Active member
            </label>
            <select
              id="active-member-select"
              value={activeMember.id}
              onChange={(e) => onMemberChange(e.target.value)}
              className="min-h-[40px] cursor-pointer rounded-full bg-transparent px-1.5 text-sm font-semibold text-slate-900 focus-visible:ring-offset-0"
            >
              {members.map((member) => (
                <option key={member.id} value={member.id}>
                  {member.name}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => onTabChange('wallet')}
            className="btn-shimmer inline-flex min-h-[42px] items-center gap-1.5 rounded-full border border-rose-200/90 bg-rose-50 px-3.5 py-1.5 text-sm font-bold text-rose-900 shadow-sm transition hover:-translate-y-0.5 hover:bg-rose-100 tabular-nums dark:border-rose-500/30 dark:bg-rose-500/15 dark:text-rose-200"
            title="Open Wallet"
            aria-label={`Current balance: ${balance} credits. Open Wallet.`}
          >
            <Coins className="h-4 w-4 animate-coin-3d text-amber-500" aria-hidden="true" />
            <span>{balance}</span>
            <span className="hidden text-xs font-medium text-rose-700 dark:text-rose-300 sm:inline">cr</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            className="inline-flex min-h-[42px] min-w-[42px] items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-sm transition hover:border-rose-300 hover:text-rose-600 dark:border-white/15 dark:bg-zinc-900 dark:text-amber-300 dark:hover:border-amber-400/50"
            title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {isDark ? <Sun className="h-4 w-4" aria-hidden="true" /> : <Moon className="h-4 w-4" aria-hidden="true" />}
          </button>

          <button
            type="button"
            onClick={onRequestReset}
            className="inline-flex min-h-[42px] min-w-[42px] items-center justify-center gap-1.5 rounded-full border border-slate-200 bg-white px-2.5 text-sm font-medium text-slate-700 shadow-sm transition hover:border-slate-300 hover:bg-slate-50 hover:text-slate-950 sm:px-3"
            title="Reset demo data"
            aria-label="Reset demo"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
            <span className="hidden lg:inline">Reset</span>
          </button>
        </div>
      </div>
    </header>
  );
}
