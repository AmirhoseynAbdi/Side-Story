import React from 'react';
import { ArrowLeft } from 'lucide-react';

export interface WorkspaceTabDef<T extends string> {
  id: T;
  label: string;
  icon: React.ReactNode;
  count?: number;
  title?: string;
}

interface WorkspaceTabBarProps<T extends string> {
  title: string;
  icon: React.ReactNode;
  tabs: WorkspaceTabDef<T>[];
  activeTab: T;
  onTabChange: (tab: T) => void;
  onBack: () => void;
  rightSlot?: React.ReactNode;
}

export function WorkspaceTabBar<T extends string>({
  title,
  icon,
  tabs,
  activeTab,
  onTabChange,
  onBack,
  rightSlot,
}: WorkspaceTabBarProps<T>) {
  return (
    <div className="h-12 px-3 md:px-4 border-b border-slate-200 bg-white flex items-center justify-between gap-3 shrink-0 z-20">
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onBack}
          title="Back to Overview"
          aria-label="Back to Overview"
          className="h-8 w-8 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 hover:text-slate-900 flex items-center justify-center transition-colors shrink-0 cursor-pointer"
        >
          <ArrowLeft size={15} />
        </button>

        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[#2b5b9e] shrink-0">{icon}</span>
          <h2 className="font-display font-bold text-sm text-slate-900 whitespace-nowrap truncate">
            {title}
          </h2>
        </div>

        <span className="h-5 w-px bg-slate-200 mx-1 hidden sm:block shrink-0" aria-hidden="true" />

        <nav
          role="tablist"
          aria-label={`${title} views`}
          className="flex items-center gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200/80 overflow-x-auto no-scrollbar"
        >
          {tabs.map((tab) => {
            const active = tab.id === activeTab;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                data-testid={`workspace-tab-${tab.id}`}
                title={tab.title || tab.label}
                onClick={() => onTabChange(tab.id)}
                className={`h-7 px-3 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white text-[#2b5b9e] shadow-sm border border-slate-200/80'
                    : 'text-slate-600 hover:text-slate-900 border border-transparent'
                }`}
              >
                <span className={active ? 'text-[#2b5b9e]' : 'text-slate-400'}>{tab.icon}</span>
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span
                    className={`font-mono text-[11px] tabular-nums ${
                      active ? 'text-[#2b5b9e]/80' : 'text-slate-400'
                    }`}
                  >
                    {tab.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>

      {rightSlot && <div className="hidden md:flex items-center gap-2 shrink-0">{rightSlot}</div>}
    </div>
  );
}
