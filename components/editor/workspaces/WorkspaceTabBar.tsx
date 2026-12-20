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
    <div className="h-12 px-3 md:px-4 border-b border-[var(--border-pixel)] bg-[var(--bg-surface)] flex items-center justify-between gap-3 shrink-0 z-20">
      <div className="flex items-center gap-2.5 min-w-0">
        <button
          type="button"
          onClick={onBack}
          title="Back to Overview"
          aria-label="Back to Overview"
          className="h-8 w-8 rounded-lg border border-[var(--border-pixel)] bg-[var(--bg-canvas)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] hover:text-[var(--text-primary)] flex items-center justify-center transition-colors shrink-0 cursor-pointer"
        >
          <ArrowLeft size={15} />
        </button>

        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[var(--accent-gold)] shrink-0">{icon}</span>
          <h2 className="font-display font-bold text-sm text-[var(--text-primary)] whitespace-nowrap truncate">
            {title}
          </h2>
        </div>

        <span className="h-5 w-px bg-[var(--border-pixel)] mx-1 hidden sm:block shrink-0" aria-hidden="true" />

        <nav
          role="tablist"
          aria-label={`${title} views`}
          className="flex items-center gap-1 p-1 rounded-xl bg-[var(--bg-elevated)] border border-[var(--border-pixel)] overflow-x-auto no-scrollbar"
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
                    ? 'bg-[var(--bg-surface)] text-[var(--accent-gold)] shadow-sm border border-[var(--border-pixel)]'
                    : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)] border border-transparent'
                }`}
              >
                <span className={active ? 'text-[var(--accent-gold)]' : 'text-[var(--text-muted)]'}>{tab.icon}</span>
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span
                    className={`font-mono text-[11px] tabular-nums ${
                      active ? 'text-[var(--accent-gold)]' : 'text-[var(--text-muted)]'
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
