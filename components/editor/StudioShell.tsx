import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Crown,
  Dices,
  FileJson,
  Film,
  Home,
  Layers,
  Map as MapIcon,
  Package,
  Palette,
  PanelLeftClose,
  PanelLeftOpen,
  Play,
  ScrollText,
  Search,
  Shield,
  Skull,
  Users,
  Wand2,
  X,
} from 'lucide-react';
import { modService } from '../../services/modService';
import { COLOR_THEMES, resolveColorTheme } from '../../services/themeService';
import { Agent, ColorThemeId } from '../../types';
import { StudioCommandPalette } from './StudioCommandPalette';

export interface StudioShellProps {
  activeEditorState: string;
  packName: string;
  packRefreshKey?: number;
  activeColorTheme?: ColorThemeId;
  onChangeColorTheme?: (themeId: ColorThemeId) => void;
  onSelectCategory: (category: string, targetId?: string | null) => void;
  onOpenStoryPacks: (tab?: 'export' | 'import') => void;
  onOpenPlaytest?: () => void;
  onBackToLibrary: () => void;
  onExitToPackMenu: () => void;
  children: React.ReactNode;
}

interface SidebarNavItem {
  category: string;
  editorState: string;
  label: string;
  tooltip: string;
  icon: React.ReactNode;
  countKey?: keyof StudioCounts;
}

interface SidebarSection {
  title: string;
  items: SidebarNavItem[];
}

interface StudioCounts {
  quests: number;
  narratives: number;
  world: number;
  factions: number;
  characters: number;
  enemies: number;
  actions: number;
  classes: number;
  items: number;
  abilities: number;
  total: number;
}

const EDITOR_LABELS: Record<string, string> = {
  DASHBOARD: 'Overview',
  ENTITY_MANAGER: 'Registry',
  QUEST_EDITOR: 'Quests',
  NARRATIVE_EDITOR: 'Cutscenes',
  WORLD_EDITOR: 'Locations',
  FACTION_EDITOR: 'Factions',
  AGENT_EDITOR: 'NPCs',
  ENEMIES_WORKSPACE: 'Enemies',
  ACTIONS_WORKSPACE: 'Actions',
  CLASS_EDITOR: 'Classes',
  ITEMS_WORKSPACE: 'Items',
  ABILITIES_WORKSPACE: 'Abilities',
};

const SIDEBAR_SECTIONS: SidebarSection[] = [
  {
    title: 'Story',
    items: [
      {
        category: 'quests',
        editorState: 'QUEST_EDITOR',
        label: 'Quests',
        tooltip: 'Branching quest chapters & rewards',
        icon: <ScrollText size={16} />,
        countKey: 'quests',
      },
      {
        category: 'narratives',
        editorState: 'NARRATIVE_EDITOR',
        label: 'Cutscenes',
        tooltip: 'Staged actor scenes & dialogue beats',
        icon: <Film size={16} />,
        countKey: 'narratives',
      },
    ],
  },
  {
    title: 'World',
    items: [
      {
        category: 'world',
        editorState: 'WORLD_EDITOR',
        label: 'Locations',
        tooltip: 'Map nodes, roads & city cards',
        icon: <MapIcon size={16} />,
        countKey: 'world',
      },
      {
        category: 'factions',
        editorState: 'FACTION_EDITOR',
        label: 'Factions',
        tooltip: 'Powers, standing tiers & rivalries',
        icon: <Shield size={16} />,
        countKey: 'factions',
      },
    ],
  },
  {
    title: 'Cast',
    items: [
      {
        category: 'agents',
        editorState: 'AGENT_EDITOR',
        label: 'NPCs',
        tooltip: 'People & gatherable NPCs',
        icon: <Users size={16} />,
        countKey: 'characters',
      },
      {
        category: 'bestiary',
        editorState: 'ENEMIES_WORKSPACE',
        label: 'Enemies',
        tooltip: 'Bestiary stats, loot & regional spawn pools',
        icon: <Skull size={16} />,
        countKey: 'enemies',
      },
    ],
  },
  {
    title: 'Cards',
    items: [
      {
        category: 'actions',
        editorState: 'ACTIONS_WORKSPACE',
        label: 'Actions',
        tooltip: 'Define actions, D20 checks & swipe sets',
        icon: <Dices size={16} />,
        countKey: 'actions',
      },
    ],
  },
  {
    title: 'Systems',
    items: [
      {
        category: 'classes',
        editorState: 'CLASS_EDITOR',
        label: 'Classes',
        tooltip: 'Hero classes, origins & point rules',
        icon: <Crown size={16} />,
        countKey: 'classes',
      },
      {
        category: 'items',
        editorState: 'ITEMS_WORKSPACE',
        label: 'Items',
        tooltip: 'Gear catalog & alchemy recipes',
        icon: <Package size={16} />,
        countKey: 'items',
      },
      {
        category: 'spells',
        editorState: 'ABILITIES_WORKSPACE',
        label: 'Abilities',
        tooltip: 'Spells, combat skills & skill tree',
        icon: <Wand2 size={16} />,
        countKey: 'abilities',
      },
    ],
  },
];

export const StudioShell: React.FC<StudioShellProps> = ({
  activeEditorState,
  packName,
  packRefreshKey = 0,
  activeColorTheme,
  onChangeColorTheme,
  onSelectCategory,
  onOpenStoryPacks,
  onOpenPlaytest,
  onBackToLibrary,
  onExitToPackMenu,
  children,
}) => {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);
  const [isThemeMenuOpen, setIsThemeMenuOpen] = useState(false);
  const themeMenuRef = useRef<HTMLDivElement>(null);
  const activeTheme = useMemo(() => resolveColorTheme(activeColorTheme), [activeColorTheme]);

  useEffect(() => {
    if (!isThemeMenuOpen) return;
    const handleOutside = (e: MouseEvent) => {
      if (themeMenuRef.current && !themeMenuRef.current.contains(e.target as Node)) {
        setIsThemeMenuOpen(false);
      }
    };
    window.addEventListener('mousedown', handleOutside);
    return () => window.removeEventListener('mousedown', handleOutside);
  }, [isThemeMenuOpen]);

  const counts = useMemo<StudioCounts>(() => {
    const mods = modService.loadMods();
    const quests = modService.getMergedQuests(mods).length;
    const narratives = modService.getMergedNarratives(mods).length;
    const allEntities = Object.values(modService.getAllAgentsAndMobs(mods)) as Agent[];
    const cityCards = allEntities.filter((a) => a.type === 'CITY').length;
    const world = Object.keys(modService.getMergedWorldNodes(mods)).length + cityCards;
    const factions = modService.getMergedFactions(mods).length;
    const characters = allEntities.filter(
      (a) => a.id !== 'player' && a.type !== 'MONSTER' && a.type !== 'CITY'
    ).length;
    const enemies = Object.keys(modService.getMergedMobs(mods)).length;
    const actionsCount =
      modService.getMergedEvents(mods).length + Object.keys(modService.getMergedActions(mods)).length;
    const classes =
      modService.getMergedHeroClasses(mods).length +
      modService.getMergedHeroOrigins(mods).length;
    const items =
      Object.keys(modService.getMergedItems(mods)).length +
      modService.getMergedRecipes(mods).length;
    const abilities =
      Object.keys(modService.getMergedSpells(mods)).length +
      Object.keys(modService.getMergedAbilities(mods)).length +
      modService.getMergedSkillTree(mods).nodes.length;
    return {
      quests,
      narratives,
      world,
      factions,
      characters,
      enemies,
      actions: actionsCount,
      classes,
      items,
      abilities,
      total:
        quests +
        narratives +
        world +
        factions +
        characters +
        enemies +
        actionsCount +
        classes +
        items +
        abilities,
    };
  }, [packRefreshKey, activeEditorState]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsPaletteOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const currentSectionLabel = EDITOR_LABELS[activeEditorState] || 'Overview';

  const handleNavClick = (category: string) => {
    setMobileNavOpen(false);
    onSelectCategory(category, null);
  };

  return (
    <div
      data-testid="studio-shell"
      className="studio-atelier h-full w-full flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)] overflow-hidden"
    >
      {/* Clean Single-Row Theme-Aware Header */}
      <header className="h-12 px-3 md:px-4 border-b border-[var(--border-pixel)] bg-[var(--bg-surface)] flex items-center justify-between gap-4 shrink-0 z-20">
        <div className="flex items-center gap-2.5 min-w-0">
          <button
            type="button"
            onClick={() => {
              if (window.innerWidth < 1024) {
                setMobileNavOpen((v) => !v);
              } else {
                setSidebarCollapsed((v) => !v);
              }
            }}
            title={sidebarCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
            aria-label={sidebarCollapsed ? 'Expand studio sidebar' : 'Collapse studio sidebar'}
            className="h-8 w-8 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            {sidebarCollapsed ? <PanelLeftOpen size={17} /> : <PanelLeftClose size={17} />}
          </button>

          <nav
            aria-label="Studio breadcrumb"
            className="flex items-center gap-2 text-xs min-w-0 overflow-hidden"
          >
            <button
              type="button"
              onClick={() => handleNavClick('dashboard')}
              className="font-display font-bold text-sm text-[var(--text-primary)] hover:text-[var(--accent-gold)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Side Story Studio
            </button>
            <span className="text-[var(--text-muted)] shrink-0" aria-hidden="true">/</span>
            <span
              data-testid="studio-shell-pack-name"
              className="text-[var(--accent-gold)] font-semibold truncate max-w-[160px] sm:max-w-[220px]"
            >
              {packName}
            </span>
            {activeEditorState !== 'DASHBOARD' && (
              <>
                <span className="text-[var(--text-muted)] hidden sm:inline shrink-0" aria-hidden="true">/</span>
                <span className="text-[var(--text-secondary)] font-medium hidden sm:inline truncate">
                  {currentSectionLabel}
                </span>
              </>
            )}
          </nav>
        </div>

        <button
          type="button"
          data-testid="studio-quick-jump-btn"
          onClick={() => setIsPaletteOpen(true)}
          title="Quick jump (⌘K)"
          className="hidden md:flex items-center justify-between gap-3 w-64 lg:w-72 px-3 py-1.5 rounded-lg bg-[var(--bg-elevated)] border border-[var(--border-pixel)] hover:border-[var(--accent-gold)] text-xs text-[var(--text-secondary)] hover:text-[var(--text-primary)] transition-colors cursor-pointer shrink-0"
        >
          <span className="flex items-center gap-2 truncate">
            <Search size={13} className="text-[var(--accent-gold)] shrink-0" />
            <span className="truncate">Search...</span>
          </span>
          <span className="font-mono text-[11px] text-[var(--text-muted)] shrink-0">⌘K</span>
        </button>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setIsPaletteOpen(true)}
            aria-label="Quick search"
            className="md:hidden h-8 w-8 rounded-lg text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] flex items-center justify-center cursor-pointer"
          >
            <Search size={15} />
          </button>

          {onChangeColorTheme && (
            <div ref={themeMenuRef} className="relative">
              <button
                type="button"
                data-testid="studio-theme-btn"
                onClick={() => setIsThemeMenuOpen((v) => !v)}
                title={`Theme: ${activeTheme.name}`}
                aria-label={`Change theme (current: ${activeTheme.name})`}
                className="h-8 px-2.5 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-pixel)] text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Palette size={13} className="text-[var(--accent-gold)] shrink-0" />
                <span
                  className="w-3 h-3 rounded-full border border-black/15 shrink-0 hidden sm:inline-block"
                  style={{ background: activeTheme.previewGradientCss }}
                  aria-hidden="true"
                />
              </button>

              {isThemeMenuOpen && (
                <div
                  data-testid="studio-theme-popover"
                  className="absolute right-0 mt-2 w-[310px] sm:w-[340px] max-w-[calc(100vw-1.5rem)] z-50 bg-[var(--bg-surface)] border border-[var(--border-pixel)] rounded-2xl p-3.5 shadow-2xl space-y-2.5"
                >
                  <div className="flex items-center justify-between gap-2 pb-2 border-b border-[var(--border-pixel)]">
                    <div className="min-w-0">
                      <div className="text-xs font-display font-bold text-[var(--text-primary)]">
                        Theme Palette
                      </div>
                      <div className="text-[11px] text-[var(--text-muted)] truncate">
                        {activeTheme.name} · {activeTheme.mode === 'light' ? 'Light' : 'Dark'}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsThemeMenuOpen(false)}
                      aria-label="Close theme picker"
                      className="p-1 rounded-lg text-[var(--text-muted)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] cursor-pointer"
                    >
                      <X size={14} />
                    </button>
                  </div>

                  <div className="max-h-[340px] overflow-y-auto space-y-3 pr-0.5">
                    {([
                      { key: 'game', label: 'Game Palettes' },
                      { key: 'other', label: 'Classic & Studies' },
                    ] as const).map((group) => {
                      const items =
                        group.key === 'game'
                          ? COLOR_THEMES.filter((t) => t.category === 'game')
                          : COLOR_THEMES.filter((t) => t.category !== 'game');
                      return (
                        <div key={group.key} className="space-y-1.5">
                          <div className="text-[10px] font-mono uppercase tracking-wider text-[var(--text-muted)] px-0.5">
                            {group.label}
                          </div>
                          <div className="grid grid-cols-2 gap-1.5">
                            {items.map((theme) => {
                              const selected = theme.id === activeTheme.id;
                              return (
                                <button
                                  key={theme.id}
                                  type="button"
                                  data-testid={`studio-theme-option-${theme.id}`}
                                  onClick={() => {
                                    onChangeColorTheme(theme.id);
                                    setIsThemeMenuOpen(false);
                                  }}
                                  className={`p-1.5 rounded-xl border text-left transition-all cursor-pointer ${
                                    selected
                                      ? 'bg-[var(--bg-elevated)] border-[var(--accent-gold)]'
                                      : 'bg-[var(--bg-canvas)] border-[var(--border-pixel)] hover:border-[var(--accent-gold)]'
                                  }`}
                                >
                                  <div
                                    className="h-3.5 w-full rounded-md mb-1.5"
                                    style={{ background: theme.previewGradientCss }}
                                  />
                                  <div className="flex items-center justify-between gap-1">
                                    <span className="text-[11px] font-semibold text-[var(--text-primary)] truncate">
                                      {theme.name}
                                    </span>
                                    {selected && (
                                      <Check size={11} className="text-[var(--accent-gold)] shrink-0" />
                                    )}
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {onOpenPlaytest && (
            <button
              type="button"
              data-testid="studio-shell-playtest-btn"
              onClick={onOpenPlaytest}
              title="Run instant playtest"
              className="h-8 px-3 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/35 text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              style={{ color: activeTheme.mode === 'dark' ? '#6ee7b7' : '#065f46' }}
            >
              <Play size={13} />
              <span className="hidden sm:inline">Test</span>
            </button>
          )}

          <button
            type="button"
            data-testid="studio-shell-export-btn"
            onClick={() => onOpenStoryPacks('export')}
            title="Import or export story pack JSON"
            className="h-8 px-3 rounded-lg bg-[var(--bg-elevated)] hover:bg-[var(--bg-hover)] border border-[var(--border-pixel)] text-xs font-semibold text-[var(--text-primary)] flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileJson size={13} className="text-[var(--accent-gold)]" />
            <span className="hidden sm:inline">Packs</span>
          </button>

          <button
            type="button"
            data-testid="studio-shell-exit-btn"
            onClick={onExitToPackMenu}
            title="Exit editor and play pack"
            className="h-8 px-3.5 rounded-lg bg-[var(--accent-gold)] hover:bg-[var(--accent-hover)] text-[var(--accent-on)] text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft size={13} />
            <span>Play</span>
          </button>
        </div>
      </header>

      <div className="flex-1 flex min-h-0 overflow-hidden relative">
        {mobileNavOpen && (
          <div
            className="fixed inset-0 bg-black/40 z-30 lg:hidden"
            onClick={() => setMobileNavOpen(false)}
          />
        )}

        {/* Slim 10-Workspace Theme-Aware Sidebar */}
        <aside
          data-testid="studio-sidebar"
          className={`
            ${mobileNavOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
            ${sidebarCollapsed ? 'lg:w-[58px]' : 'lg:w-[216px]'}
            fixed lg:static inset-y-12 left-0 z-40 w-[232px]
            bg-[var(--bg-surface)] border-r border-[var(--border-pixel)] flex flex-col shrink-0
            transition-[width,transform] duration-150 ease-out overflow-hidden
          `}
        >
          <div className="p-2 border-b border-[var(--border-pixel)] space-y-0.5">
            <button
              type="button"
              data-testid="studio-nav-dashboard"
              onClick={() => handleNavClick('dashboard')}
              title="Overview"
              className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                activeEditorState === 'DASHBOARD'
                  ? 'text-[var(--accent-gold)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
              }`}
              style={
                activeEditorState === 'DASHBOARD'
                  ? { backgroundColor: 'rgba(var(--theme-accent-rgb), 0.14)' }
                  : undefined
              }
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Home size={16} className="shrink-0" />
                {!sidebarCollapsed && <span className="truncate">Overview</span>}
              </span>
            </button>

            <button
              type="button"
              data-testid="studio-nav-manager"
              onClick={() => handleNavClick('manager')}
              title="Browse all entities"
              className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                activeEditorState === 'ENTITY_MANAGER'
                  ? 'text-[var(--accent-gold)]'
                  : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
              }`}
              style={
                activeEditorState === 'ENTITY_MANAGER'
                  ? { backgroundColor: 'rgba(var(--theme-accent-rgb), 0.14)' }
                  : undefined
              }
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Layers size={16} className="shrink-0" />
                {!sidebarCollapsed && <span className="truncate">Registry</span>}
              </span>
              {!sidebarCollapsed && (
                <span className="font-mono text-[11px] text-[var(--text-muted)] tabular-nums">
                  {counts.total}
                </span>
              )}
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-2 py-3 space-y-4">
            {SIDEBAR_SECTIONS.map((section) => (
              <div key={section.title} className="space-y-0.5">
                {!sidebarCollapsed && (
                  <div className="px-2.5 pb-1 text-[11px] font-medium text-[var(--text-muted)]">
                    {section.title}
                  </div>
                )}
                {section.items.map((item) => {
                  const isActive = activeEditorState === item.editorState;
                  const countVal = item.countKey ? counts[item.countKey] : undefined;
                  return (
                    <button
                      key={item.category}
                      type="button"
                      data-testid={`studio-nav-${item.category}`}
                      onClick={() => handleNavClick(item.category)}
                      title={item.tooltip}
                      className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                        isActive
                          ? 'text-[var(--accent-gold)]'
                          : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                      }`}
                      style={
                        isActive
                          ? { backgroundColor: 'rgba(var(--theme-accent-rgb), 0.14)' }
                          : undefined
                      }
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <span className={`shrink-0 ${isActive ? 'text-[var(--accent-gold)]' : 'text-[var(--text-muted)]'}`}>
                          {item.icon}
                        </span>
                        {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                      </span>
                      {!sidebarCollapsed && countVal !== undefined && (
                        <span
                          className={`font-mono text-[11px] tabular-nums ${
                            isActive ? 'text-[var(--accent-gold)]' : 'text-[var(--text-muted)]'
                          }`}
                        >
                          {countVal}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>

          <div className="p-2 border-t border-[var(--border-pixel)]">
            <button
              type="button"
              data-testid="studio-nav-library"
              onClick={onBackToLibrary}
              title="Switch story pack"
              className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-semibold text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-hover)] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Package size={16} className="shrink-0 text-[var(--accent-gold)]" />
              {!sidebarCollapsed && <span className="truncate">Library</span>}
            </button>
          </div>
        </aside>

        <main className="flex-1 min-w-0 h-full overflow-hidden bg-[var(--bg-canvas)]">{children}</main>
      </div>

      <StudioCommandPalette
        isOpen={isPaletteOpen}
        onClose={() => setIsPaletteOpen(false)}
        onSelect={(cat, targetId) => onSelectCategory(cat, targetId)}
        refreshKey={packRefreshKey}
      />
    </div>
  );
};
