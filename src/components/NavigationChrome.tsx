import {
  Calendar,
  Home,
  ListOrdered,
  PieChart,
  Plus,
  Settings,
} from 'lucide-react';
import { triggerHaptic } from '../lib/haptics';
import { cn } from '../lib/utils';
import type { TabId } from '../types/budget';

const NAV_ITEMS: Array<{
  id: TabId;
  label: string;
  icon: typeof Home;
}> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'transactions', label: 'Transactions', icon: ListOrdered },
  { id: 'calendar', label: 'Calendar', icon: Calendar },
  { id: 'analytics', label: 'Analytics', icon: PieChart },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export interface NavigationChromeProps {
  activeTab: TabId;
  onSelectTab: (tab: TabId) => void;
  onOpenQuickAdd: () => void;
  hapticsEnabled: boolean;
  isOnline: boolean;
}

export function DesktopSidebar({
  activeTab,
  onSelectTab,
  onOpenQuickAdd,
  hapticsEnabled,
  isOnline,
}: NavigationChromeProps) {
  return (
    <aside className="hidden lg:flex lg:flex-col lg:w-[252px] lg:shrink-0 lg:sticky lg:top-0 lg:h-dvh p-4">
      <div className="h-full rounded-[26px] ios-glass p-4 flex flex-col justify-between">
        <div className="space-y-6">
          {/* App Brand */}
          <div className="flex items-center gap-3 px-2 pt-1">
            <img
              src="/logo.png"
              alt="Folio logo"
              className="h-10 w-10 rounded-[12px] object-cover shadow-[0_6px_16px_rgba(28,28,30,0.12)]"
            />
            <div>
              <div className="text-[17px] font-bold tracking-tight text-[#1C1C1E] leading-tight">
                Folio
              </div>
              <div className="text-[12px] font-medium text-[#8E8E93]">
                {isOnline ? 'Offline Ready' : 'Offline Mode'}
              </div>
            </div>
          </div>

          {/* Primary Nav */}
          <nav aria-label="Primary navigation" className="space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    triggerHaptic('selection', hapticsEnabled);
                    onSelectTab(item.id);
                  }}
                  aria-current={active ? 'page' : undefined}
                  className={cn(
                    'w-full flex items-center gap-3 px-3.5 py-2.5 rounded-[14px] text-[15px] font-semibold transition-all ios-tap',
                    active
                      ? 'bg-[#007AFF] text-white shadow-[0_6px_16px_rgba(0,122,255,0.24)]'
                      : 'text-[#636366] hover:bg-white/75 hover:text-[#1C1C1E]'
                  )}
                >
                  <Icon className="h-[19px] w-[19px]" strokeWidth={2} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Quick Entry Action */}
        <button
          type="button"
          onClick={() => {
            triggerHaptic('light', hapticsEnabled);
            onOpenQuickAdd();
          }}
          className="w-full h-12 rounded-[16px] bg-[#007AFF] text-white font-semibold text-[15px] flex items-center justify-center gap-2 ios-fab-shadow ios-tap hover:bg-[#0071EB]"
        >
          <Plus className="h-5 w-5" strokeWidth={2.4} />
          <span>New Transaction</span>
        </button>
      </div>
    </aside>
  );
}

export function MobileBottomTabBar({
  activeTab,
  onSelectTab,
  hapticsEnabled,
}: Omit<NavigationChromeProps, 'onOpenQuickAdd' | 'isOnline'>) {
  return (
    <nav
      aria-label="Bottom tab navigation"
      className="lg:hidden fixed bottom-[max(0.75rem,env(safe-area-inset-bottom))] inset-x-3 sm:inset-x-auto sm:left-1/2 sm:-translate-x-1/2 sm:w-[460px] z-40"
    >
      <div className="ios-glass rounded-[28px] px-1.5 py-1.5 grid grid-cols-5 gap-0.5">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                triggerHaptic('selection', hapticsEnabled);
                onSelectTab(item.id);
              }}
              aria-current={active ? 'page' : undefined}
              className={cn(
                'flex flex-col items-center justify-center py-1.5 px-1 rounded-[22px] transition-all duration-200 ios-tap',
                active
                  ? 'bg-[#007AFF]/12 text-[#007AFF]'
                  : 'text-[#8E8E93] hover:text-[#1C1C1E]'
              )}
            >
              <Icon
                className="h-[20px] w-[20px]"
                strokeWidth={active ? 2.25 : 1.85}
              />
              <span className="text-[10px] font-semibold mt-0.5 tracking-[0.01em] leading-none">
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

export function FloatingQuickAddButton({
  onClick,
}: {
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label="Quick add transaction"
      onClick={onClick}
      className="fixed z-40 right-4 bottom-[calc(5.25rem+env(safe-area-inset-bottom))] lg:bottom-8 lg:right-8 h-14 w-14 rounded-full bg-[#007AFF] text-white flex items-center justify-center ios-fab-shadow ios-tap hover:bg-[#0071EB] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#007AFF] focus-visible:ring-offset-2"
    >
      <Plus className="h-7 w-7" strokeWidth={2.35} />
    </button>
  );
}
