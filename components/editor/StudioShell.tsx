import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Crown,
  Dices,
  FileJson,
  Film,
  Home,
  Layers,
  Map as MapIcon,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Play,
  ScrollText,
  Search,
  Shield,
  Skull,
  Users,
  Wand2,
} from 'lucide-react';
import { modService } from '../../services/modService';
import { Agent } from '../../types';
import { StudioCommandPalette } from './StudioCommandPalette';

export interface StudioShellProps {
  activeEditorState: string;
  packName: string;
  packRefreshKey?: number;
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
        category: 'events',
        editorState: 'ACTIONS_WORKSPACE',
        label: 'Actions',
        tooltip: 'Swipe sets & reusable D20 action logic',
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
      className="studio-atelier h-full w-full flex flex-col bg-[#eceff4] text-[#1a2230] overflow-hidden"
    >
      {/* Clean Single-Row Matte Header */}
      <header className="h-12 px-3 md:px-4 border-b border-slate-200 bg-white flex items-center justify-between gap-4 shrink-0 z-20">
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
            className="h-8 w-8 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer shrink-0"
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
              className="font-display font-bold text-sm text-slate-900 hover:text-[#2b5b9e] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Side Story Studio
            </button>
            <span className="text-slate-300 shrink-0" aria-hidden="true">/</span>
            <span
              data-testid="studio-shell-pack-name"
              className="text-[#2b5b9e] font-semibold truncate max-w-[160px] sm:max-w-[220px]"
            >
              {packName}
            </span>
            {activeEditorState !== 'DASHBOARD' && (
              <>
                <span className="text-slate-300 hidden sm:inline shrink-0" aria-hidden="true">/</span>
                <span className="text-slate-500 font-medium hidden sm:inline truncate">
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
          className="hidden md:flex items-center justify-between gap-3 w-64 lg:w-72 px-3 py-1.5 rounded-lg bg-slate-100 border border-slate-200 hover:border-[#2b5b9e]/50 text-xs text-slate-500 hover:text-slate-800 transition-colors cursor-pointer shrink-0"
        >
          <span className="flex items-center gap-2 truncate">
            <Search size={13} className="text-[#2b5b9e] shrink-0" />
            <span className="truncate">Search...</span>
          </span>
          <span className="font-mono text-[11px] text-slate-400 shrink-0">⌘K</span>
        </button>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setIsPaletteOpen(true)}
            aria-label="Quick search"
            className="md:hidden h-8 w-8 rounded-lg text-slate-600 hover:bg-slate-100 flex items-center justify-center cursor-pointer"
          >
            <Search size={15} />
          </button>

          {onOpenPlaytest && (
            <button
              type="button"
              data-testid="studio-shell-playtest-btn"
              onClick={onOpenPlaytest}
              title="Run instant playtest"
              className="h-8 px-3 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-xs font-semibold text-emerald-800 flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
            className="h-8 px-3 rounded-lg bg-slate-100 hover:bg-slate-200 border border-slate-200 text-xs font-semibold text-slate-700 flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileJson size={13} className="text-[#2b5b9e]" />
            <span className="hidden sm:inline">Packs</span>
          </button>

          <button
            type="button"
            data-testid="studio-shell-exit-btn"
            onClick={onExitToPackMenu}
            title="Exit editor and play pack"
            className="h-8 px-3.5 rounded-lg bg-[#2b5b9e] hover:bg-[#234a82] text-white text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft size={13} />
            <span>Play</span>
          </button>
        </div>
      </header>

      <div className="flex-1 flex min-h-0 overflow-hidden relative">
        {mobileNavOpen && (
          <div
            className="fixed inset-0 bg-slate-900/30 z-30 lg:hidden"
            onClick={() => setMobileNavOpen(false)}
          />
        )}

        {/* Slim 10-Workspace Matte Sidebar */}
        <aside
          data-testid="studio-sidebar"
          className={`
            ${mobileNavOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
            ${sidebarCollapsed ? 'lg:w-[58px]' : 'lg:w-[216px]'}
            fixed lg:static inset-y-12 left-0 z-40 w-[232px]
            bg-white border-r border-slate-200 flex flex-col shrink-0
            transition-[width,transform] duration-150 ease-out overflow-hidden
          `}
        >
          <div className="p-2 border-b border-slate-100 space-y-0.5">
            <button
              type="button"
              data-testid="studio-nav-dashboard"
              onClick={() => handleNavClick('dashboard')}
              title="Overview"
              className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                activeEditorState === 'DASHBOARD'
                  ? 'bg-[#2b5b9e]/10 text-[#2b5b9e]'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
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
                  ? 'bg-[#2b5b9e]/10 text-[#2b5b9e]'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Layers size={16} className="shrink-0" />
                {!sidebarCollapsed && <span className="truncate">Registry</span>}
              </span>
              {!sidebarCollapsed && (
                <span className="font-mono text-[11px] text-slate-400 tabular-nums">
                  {counts.total}
                </span>
              )}
            </button>
          </div>

          <div className="flex-1 overflow-y-auto px-2 py-3 space-y-4">
            {SIDEBAR_SECTIONS.map((section) => (
              <div key={section.title} className="space-y-0.5">
                {!sidebarCollapsed && (
                  <div className="px-2.5 pb-1 text-[11px] font-medium text-slate-400">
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
                          ? 'bg-[#2b5b9e]/10 text-[#2b5b9e]'
                          : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <span className={`shrink-0 ${isActive ? 'text-[#2b5b9e]' : 'text-slate-400'}`}>
                          {item.icon}
                        </span>
                        {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                      </span>
                      {!sidebarCollapsed && countVal !== undefined && (
                        <span
                          className={`font-mono text-[11px] tabular-nums ${
                            isActive ? 'text-[#2b5b9e]' : 'text-slate-400'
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

          <div className="p-2 border-t border-slate-100">
            <button
              type="button"
              data-testid="studio-nav-library"
              onClick={onBackToLibrary}
              title="Switch story pack"
              className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Package size={16} className="shrink-0 text-[#2b5b9e]" />
              {!sidebarCollapsed && <span className="truncate">Library</span>}
            </button>
          </div>
        </aside>

        <main className="flex-1 min-w-0 h-full overflow-hidden bg-[#eceff4]">{children}</main>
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
