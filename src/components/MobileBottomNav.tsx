import { Bell, CalendarCheck, Compass, GraduationCap, Wallet } from 'lucide-react';
import { TABS } from '../constants';
import type { TabId } from '../types';

interface MobileBottomNavProps {
  activeTab: TabId;
  alertCount: number;
  onTabChange: (tab: TabId) => void;
}

const ICONS = {
  marketplace: Compass,
  wallet: Wallet,
  sessions: CalendarCheck,
  mentor: GraduationCap,
  notifications: Bell,
};

export function MobileBottomNav({ activeTab, alertCount, onTabChange }: MobileBottomNavProps) {
  return (
    <nav
      className="fixed inset-x-3 bottom-3 z-40 rounded-2xl border border-slate-800/10 bg-slate-950/95 p-1.5 text-white shadow-2xl shadow-slate-950/30 backdrop-blur-xl md:hidden"
      aria-label="Mobile navigation"
    >
      <div className="grid grid-cols-5 gap-1">
        {TABS.map((tab) => {
          const Icon = ICONS[tab.id];
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => onTabChange(tab.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex min-h-[50px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1 text-[10px] font-semibold transition ${
                isActive
                  ? 'bg-gradient-to-r from-rose-500 to-orange-500 text-white shadow-sm'
                  : 'text-slate-300 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span>{tab.shortLabel}</span>
              {tab.id === 'notifications' && alertCount > 0 && (
                <span className="absolute right-1.5 top-1 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-500 px-1 text-[9px] font-bold text-white tabular-nums">
                  {alertCount}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
