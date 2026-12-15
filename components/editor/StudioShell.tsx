import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Clapperboard,
  Compass,
  Crown,
  Dices,
  FileJson,
  Film,
  FlaskConical,
  GitBranch,
  Home,
  Layers,
  Map as MapIcon,
  MessageSquareText,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Play,
  ScrollText,
  Search,
  Shield,
  Skull,
  Swords,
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
  spawnLocations: number;
  agents: number;
  events: number;
  actions: number;
  classes: number;
  items: number;
  bestiary: number;
  spells: number;
  skills: number;
  skillTreeNodes: number;
  recipes: number;
  total: number;
}

const EDITOR_LABELS: Record<string, string> = {
  DASHBOARD: 'Overview',
  ENTITY_MANAGER: 'Master Registry',
  QUEST_EDITOR: 'Quests & Storylines',
  NARRATIVE_EDITOR: 'Cutscene Studio',
  WORLD_EDITOR: 'Locations & Decks',
  FACTION_EDITOR: 'Factions & Diplomacy',
  SPAWN_EDITOR: 'Spawn Tables',
  AGENT_EDITOR: 'NPCs & Mobs',
  EVENT_EDITOR: 'Action Templates',
  ACTION_EDITOR: 'Card Actions',
  CLASS_EDITOR: 'Hero Classes & Stats',
  SKILL_TREE_EDITOR: 'Skill Tree',
  RECIPE_EDITOR: 'Alchemy Recipes',
  ITEM_EDITOR: 'Items & Gear',
  BESTIARY_EDITOR: 'Bestiary & AI',
  SPELL_EDITOR: 'Spells & Grimoire',
  ABILITY_EDITOR: 'Combat Skills',
};

const SIDEBAR_SECTIONS: SidebarSection[] = [
  {
    title: 'Story',
    items: [
      {
        category: 'quests',
        editorState: 'QUEST_EDITOR',
        label: 'Quests & Storylines',
        icon: <ScrollText size={15} />,
        countKey: 'quests',
      },
      {
        category: 'narratives',
        editorState: 'NARRATIVE_EDITOR',
        label: 'Cutscene Studio',
        icon: <Film size={15} />,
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
        label: 'Locations & Decks',
        icon: <MapIcon size={15} />,
        countKey: 'world',
      },
      {
        category: 'factions',
        editorState: 'FACTION_EDITOR',
        label: 'Factions & Diplomacy',
        icon: <Shield size={15} />,
        countKey: 'factions',
      },
      {
        category: 'mobs',
        editorState: 'SPAWN_EDITOR',
        label: 'Spawn Tables',
        icon: <Compass size={15} />,
        countKey: 'spawnLocations',
      },
    ],
  },
  {
    title: 'Cast & Cards',
    items: [
      {
        category: 'agents',
        editorState: 'AGENT_EDITOR',
        label: 'NPCs & Mobs',
        icon: <Users size={15} />,
        countKey: 'agents',
      },
      {
        category: 'events',
        editorState: 'EVENT_EDITOR',
        label: 'Action Templates',
        icon: <MessageSquareText size={15} />,
        countKey: 'events',
      },
      {
        category: 'actions',
        editorState: 'ACTION_EDITOR',
        label: 'Card Actions',
        icon: <Dices size={15} />,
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
        label: 'Hero Classes',
        icon: <Crown size={15} />,
        countKey: 'classes',
      },
      {
        category: 'skillTree',
        editorState: 'SKILL_TREE_EDITOR',
        label: 'Skill Tree',
        icon: <GitBranch size={15} />,
        countKey: 'skillTreeNodes',
      },
      {
        category: 'items',
        editorState: 'ITEM_EDITOR',
        label: 'Items & Gear',
        icon: <Package size={15} />,
        countKey: 'items',
      },
      {
        category: 'bestiary',
        editorState: 'BESTIARY_EDITOR',
        label: 'Bestiary & AI',
        icon: <Skull size={15} />,
        countKey: 'bestiary',
      },
      {
        category: 'spells',
        editorState: 'SPELL_EDITOR',
        label: 'Spells',
        icon: <Wand2 size={15} />,
        countKey: 'spells',
      },
      {
        category: 'skills',
        editorState: 'ABILITY_EDITOR',
        label: 'Combat Skills',
        icon: <Swords size={15} />,
        countKey: 'skills',
      },
      {
        category: 'recipes',
        editorState: 'RECIPE_EDITOR',
        label: 'Alchemy Recipes',
        icon: <FlaskConical size={15} />,
        countKey: 'recipes',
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
    const world = Object.keys(modService.getMergedWorldNodes(mods)).length;
    const factions = modService.getMergedFactions(mods).length;
    const spawnLocations = Object.keys(modService.getMergedSpawnTable(mods)).length;
    const agents = (Object.values(modService.getAllAgentsAndMobs(mods)) as Agent[]).filter(
      (a) => a.id !== 'player'
    ).length;
    const events = modService.getMergedEvents(mods).length;
    const actions = Object.keys(modService.getMergedActions(mods)).length;
    const classes =
      modService.getMergedHeroClasses(mods).length +
      modService.getMergedHeroOrigins(mods).length;
    const items = Object.keys(modService.getMergedItems(mods)).length;
    const bestiary = Object.keys(modService.getMergedMobs(mods)).length;
    const spells = Object.keys(modService.getMergedSpells(mods)).length;
    const skills = Object.keys(modService.getMergedAbilities(mods)).length;
    const skillTreeNodes = modService.getMergedSkillTree(mods).nodes.length;
    const recipes = modService.getMergedRecipes(mods).length;
    return {
      quests,
      narratives,
      world,
      factions,
      spawnLocations,
      agents,
      events,
      actions,
      classes,
      items,
      bestiary,
      spells,
      skills,
      skillTreeNodes,
      recipes,
      total:
        quests +
        narratives +
        world +
        factions +
        agents +
        events +
        actions +
        classes +
        items +
        bestiary +
        spells +
        skills +
        skillTreeNodes +
        recipes,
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
      className="studio-atelier h-full w-full flex flex-col bg-[#100d0b] text-[#f3ead8] overflow-hidden"
    >
      {/* Single-Row Top Workspace Bar */}
      <header className="h-12 px-3 md:px-4 border-b border-[#e8ce9e]/12 bg-[#16120f] flex items-center justify-between gap-4 shrink-0 z-20">
        {/* Left: Sidebar Toggle + Breadcrumbs */}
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
            aria-label={sidebarCollapsed ? 'Expand studio sidebar' : 'Collapse studio sidebar'}
            className="p-1.5 rounded-lg text-[#a6967f] hover:text-[#f3ead8] hover:bg-[#221c17] transition-colors cursor-pointer shrink-0"
          >
            {sidebarCollapsed ? <PanelLeftOpen size={16} /> : <PanelLeftClose size={16} />}
          </button>

          <nav
            aria-label="Studio breadcrumb"
            className="flex items-center gap-2 text-xs min-w-0 overflow-hidden"
          >
            <button
              type="button"
              onClick={() => handleNavClick('dashboard')}
              className="font-serif font-semibold text-sm text-[#f3ead8] hover:text-[#dfb563] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Side Story Studio
            </button>
            <span className="text-[#5e5242] shrink-0" aria-hidden="true">/</span>
            <span
              data-testid="studio-shell-pack-name"
              className="text-[#dfb563] font-medium truncate max-w-[180px] sm:max-w-[220px]"
            >
              {packName}
            </span>
            {activeEditorState !== 'DASHBOARD' && (
              <>
                <span className="text-[#5e5242] hidden sm:inline shrink-0" aria-hidden="true">/</span>
                <span className="text-[#a6967f] hidden sm:inline truncate">
                  {currentSectionLabel}
                </span>
              </>
            )}
          </nav>
        </div>

        {/* Center: Instant Cmd/Ctrl+K Search Trigger */}
        <button
          type="button"
          data-testid="studio-quick-jump-btn"
          onClick={() => setIsPaletteOpen(true)}
          className="hidden md:flex items-center justify-between gap-4 w-72 lg:w-80 px-3 py-1.5 rounded-lg bg-[#100d0b] border border-[#e8ce9e]/12 hover:border-[#dfb563]/45 text-xs text-[#8d7e69] hover:text-[#d9cbb4] transition-colors cursor-pointer shrink-0"
        >
          <span className="flex items-center gap-2 truncate">
            <Search size={13} className="text-[#dfb563]/80 shrink-0" />
            <span className="truncate">Jump to quest, NPC, location...</span>
          </span>
          <span className="font-mono text-[11px] text-[#7f715d] shrink-0">⌘K</span>
        </button>

        {/* Right: Concise Primary Actions */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => setIsPaletteOpen(true)}
            aria-label="Quick search"
            className="md:hidden p-1.5 rounded-lg text-[#a6967f] hover:text-[#f3ead8] hover:bg-[#221c17] cursor-pointer"
          >
            <Search size={15} />
          </button>

          {onOpenPlaytest && (
            <button
              type="button"
              data-testid="studio-shell-playtest-btn"
              onClick={onOpenPlaytest}
              className="px-3 py-1.5 rounded-lg bg-[#1d2a20] hover:bg-[#253629] border border-[#59a976]/45 text-xs font-semibold text-[#8be0aa] flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Play size={13} />
              <span className="hidden sm:inline">Playtest</span>
            </button>
          )}

          <button
            type="button"
            data-testid="studio-shell-export-btn"
            onClick={() => onOpenStoryPacks('export')}
            className="px-3 py-1.5 rounded-lg bg-[#221c17] hover:bg-[#2b241d] border border-[#e8ce9e]/14 text-xs font-medium text-[#f3ead8] flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <FileJson size={13} className="text-[#dfb563]" />
            <span className="hidden sm:inline">Pack I/O</span>
          </button>

          <button
            type="button"
            data-testid="studio-shell-exit-btn"
            onClick={onExitToPackMenu}
            className="px-3 py-1.5 rounded-lg bg-[#dfb563] hover:bg-[#ecc981] text-[#100d0b] text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <ArrowLeft size={13} />
            <span>Play Pack</span>
          </button>
        </div>
      </header>

      {/* Body: Persistent Sidebar + Main Viewport */}
      <div className="flex-1 flex min-h-0 overflow-hidden relative">
        {/* Mobile Backdrop */}
        {mobileNavOpen && (
          <div
            className="fixed inset-0 bg-black/60 z-30 lg:hidden"
            onClick={() => setMobileNavOpen(false)}
          />
        )}

        {/* Collapsible Atelier Sidebar */}
        <aside
          data-testid="studio-sidebar"
          className={`
            ${mobileNavOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
            ${sidebarCollapsed ? 'lg:w-[58px]' : 'lg:w-[238px]'}
            fixed lg:static inset-y-12 left-0 z-40 w-[248px]
            bg-[#15120f] border-r border-[#e8ce9e]/10 flex flex-col shrink-0
            transition-[width,transform] duration-200 ease-out overflow-hidden
          `}
        >
          {/* Top Overview & Registry */}
          <div className="p-2 border-b border-[#e8ce9e]/8 space-y-0.5">
            <button
              type="button"
              data-testid="studio-nav-dashboard"
              onClick={() => handleNavClick('dashboard')}
              title="Studio Overview"
              className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                activeEditorState === 'DASHBOARD'
                  ? 'bg-[#251e18] text-[#dfb563]'
                  : 'text-[#c8b9a3] hover:bg-[#1e1915] hover:text-[#f3ead8]'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Home size={15} className="shrink-0" />
                {!sidebarCollapsed && <span className="truncate">Studio Overview</span>}
              </span>
            </button>

            <button
              type="button"
              data-testid="studio-nav-manager"
              onClick={() => handleNavClick('manager')}
              title="Master Registry"
              className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                activeEditorState === 'ENTITY_MANAGER'
                  ? 'bg-[#251e18] text-[#dfb563]'
                  : 'text-[#c8b9a3] hover:bg-[#1e1915] hover:text-[#f3ead8]'
              }`}
            >
              <span className="flex items-center gap-2.5 min-w-0">
                <Layers size={15} className="shrink-0" />
                {!sidebarCollapsed && <span className="truncate">Master Registry</span>}
              </span>
              {!sidebarCollapsed && (
                <span className="font-mono text-[11px] text-[#8d7e69] tabular-nums">
                  {counts.total}
                </span>
              )}
            </button>
          </div>

          {/* Grouped Creative Pillar Sections */}
          <div className="flex-1 overflow-y-auto px-2 py-3 space-y-4">
            {SIDEBAR_SECTIONS.map((section) => (
              <div key={section.title} className="space-y-0.5">
                {!sidebarCollapsed && (
                  <div className="px-2.5 pb-1 text-[11px] font-medium text-[#7f715d] tracking-wide">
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
                      title={item.label}
                      className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                        isActive
                          ? 'bg-[#261f18] text-[#dfb563]'
                          : 'text-[#b6a68d] hover:bg-[#1e1915] hover:text-[#f3ead8]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <span className={`shrink-0 ${isActive ? 'text-[#dfb563]' : 'text-[#8d7e69]'}`}>
                          {item.icon}
                        </span>
                        {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                      </span>
                      {!sidebarCollapsed && countVal !== undefined && (
                        <span
                          className={`font-mono text-[11px] tabular-nums ${
                            isActive ? 'text-[#dfb563]/90' : 'text-[#70624f]'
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

          {/* Footer: Story Library Switch */}
          <div className="p-2 border-t border-[#e8ce9e]/8">
            <button
              type="button"
              data-testid="studio-nav-library"
              onClick={onBackToLibrary}
              title="All Story Packs"
              className="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-xs font-medium text-[#a6967f] hover:text-[#f3ead8] hover:bg-[#1e1915] transition-colors cursor-pointer whitespace-nowrap"
            >
              <Package size={15} className="shrink-0 text-[#dfb563]/80" />
              {!sidebarCollapsed && <span className="truncate">Story Pack Library</span>}
            </button>
          </div>
        </aside>

        {/* Active Editor Viewport */}
        <main className="flex-1 min-w-0 h-full overflow-hidden bg-[#100d0b]">{children}</main>
      </div>

      {/* Cmd/Ctrl+K Command Palette */}
      <StudioCommandPalette
        isOpen={isPaletteOpen}
        onClose={() => setIsPaletteOpen(false)}
        onSelect={(cat, targetId) => onSelectCategory(cat, targetId)}
        refreshKey={packRefreshKey}
      />
    </div>
  );
};
