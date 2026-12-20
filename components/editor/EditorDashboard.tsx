import React, { useMemo } from 'react';
import {
  ArrowRight,
  Crown,
  Dices,
  FileJson,
  Film,
  Layers,
  Map as MapIcon,
  Package,
  Play,
  ScrollText,
  Shield,
  Skull,
  Users,
  Wand2,
} from 'lucide-react';
import { modService } from '../../services/modService';
import { Agent } from '../../types';

interface EditorDashboardProps {
  onSelectCategory: (category: string, targetId?: string | null) => void;
  onOpenStoryPacks: (initialTab?: 'export' | 'import') => void;
  onOpenPlaytest?: () => void;
  onBackToLibrary?: () => void;
  onExit: () => void;
  packRefreshKey?: number;
}

interface WorkspaceCard {
  id: string;
  label: string;
  count: number;
  icon: React.ReactNode;
  tooltip: string;
  subLabel?: string;
}

export const EditorDashboard: React.FC<EditorDashboardProps> = ({
  onSelectCategory,
  onOpenStoryPacks,
  onOpenPlaytest,
  packRefreshKey = 0,
}) => {
  const { counts, activeStoryPack, recentQuests } = useMemo(() => {
    const mods = modService.loadMods();
    const questsList = modService.getMergedQuests(mods);
    const factions = modService.getMergedFactions(mods).length;
    const narratives = modService.getMergedNarratives(mods).length;
    const allEntities = Object.values(modService.getAllAgentsAndMobs(mods)) as Agent[];
    const cities = allEntities.filter((a) => a.type === 'CITY').length;
    const standardNpcs = allEntities.filter(
      (a) => a.id !== 'player' && a.type !== 'MONSTER' && a.type !== 'CITY' && a.type !== 'RESOURCE_NPC'
    ).length;
    const gatherNpcs = allEntities.filter((a) => a.type === 'RESOURCE_NPC').length;
    const characters = standardNpcs + gatherNpcs;
    const items = Object.keys(modService.getMergedItems(mods)).length;
    const recipes = modService.getMergedRecipes(mods).length;
    const world = Object.keys(modService.getMergedWorldNodes(mods)).length;
    const swipes = modService.getMergedEvents(mods).length;
    const actionLogic = Object.keys(modService.getMergedActions(mods)).length;
    const quests = questsList.length;
    const spells = Object.keys(modService.getMergedSpells(mods)).length;
    const skills = Object.keys(modService.getMergedAbilities(mods)).length;
    const skillTree = modService.getMergedSkillTree(mods).nodes.length;
    const enemies = Object.keys(modService.getMergedMobs(mods)).length;
    const spawns = Object.keys(modService.getMergedSpawnTable(mods)).length;
    const classes =
      modService.getMergedHeroClasses(mods).length +
      modService.getMergedHeroOrigins(mods).length;

    return {
      activeStoryPack: mods.activeStoryPack || null,
      recentQuests: questsList.slice(0, 4),
      counts: {
        quests,
        narratives,
        world,
        cities,
        factions,
        standardNpcs,
        gatherNpcs,
        characters,
        enemies,
        spawns,
        swipes,
        actionLogic,
        classes,
        items,
        recipes,
        spells,
        skills,
        skillTree,
        total:
          quests +
          narratives +
          world +
          cities +
          factions +
          characters +
          enemies +
          swipes +
          actionLogic +
          classes +
          items +
          recipes +
          spells +
          skills +
          skillTree,
      },
    };
  }, [packRefreshKey]);

  const workspaces: WorkspaceCard[] = [
    {
      id: 'quests',
      label: 'Quests',
      count: counts.quests,
      icon: <ScrollText size={20} />,
      subLabel: 'Story arcs',
      tooltip: 'Branching chapters, checks & rewards',
    },
    {
      id: 'narratives',
      label: 'Cutscenes',
      count: counts.narratives,
      icon: <Film size={20} />,
      subLabel: 'Scenes',
      tooltip: 'Multi-actor dialogue & camera staging',
    },
    {
      id: 'world',
      label: 'Locations',
      count: counts.world + counts.cities,
      icon: <MapIcon size={20} />,
      subLabel: `${counts.world} map · ${counts.cities} cities`,
      tooltip: 'Map nodes, roads & city cards',
    },
    {
      id: 'factions',
      label: 'Factions',
      count: counts.factions,
      icon: <Shield size={20} />,
      subLabel: 'Diplomacy',
      tooltip: 'Powers, standing tiers & rivalries',
    },
    {
      id: 'agents',
      label: 'NPCs',
      count: counts.characters,
      icon: <Users size={20} />,
      subLabel: `${counts.standardNpcs} people · ${counts.gatherNpcs} gather`,
      tooltip: 'People & gatherable NPCs',
    },
    {
      id: 'bestiary',
      label: 'Enemies',
      count: counts.enemies,
      icon: <Skull size={20} />,
      subLabel: `${counts.spawns} spawn zones`,
      tooltip: 'Bestiary stats & regional Spawn Pools',
    },
    {
      id: 'events',
      label: 'Actions',
      count: counts.swipes + counts.actionLogic,
      icon: <Dices size={20} />,
      subLabel: `${counts.swipes} sets · ${counts.actionLogic} logic`,
      tooltip: 'Swipe Sets & reusable D20 Action Logic',
    },
    {
      id: 'classes',
      label: 'Classes',
      count: counts.classes,
      icon: <Crown size={20} />,
      subLabel: 'Origins & rules',
      tooltip: 'Playable archetypes, origins & stat budgets',
    },
    {
      id: 'items',
      label: 'Items',
      count: counts.items + counts.recipes,
      icon: <Package size={20} />,
      subLabel: `${counts.items} gear · ${counts.recipes} alchemy`,
      tooltip: 'Equipment catalog & potion recipes',
    },
    {
      id: 'spells',
      label: 'Abilities',
      count: counts.spells + counts.skills + counts.skillTree,
      icon: <Wand2 size={20} />,
      subLabel: `${counts.spells} spells · ${counts.skills} skills`,
      tooltip: 'Spells, Combat Skills & Skill Tree',
    },
  ];

  return (
    <div
      data-testid="editor-dashboard"
      className="h-full overflow-y-auto bg-[#eceff4] text-[#1a2230]"
    >
      <div className="max-w-6xl mx-auto px-5 py-7 md:px-8 md:py-9 space-y-8">
        {/* Crisp Matte Pack Header */}
        <section className="flex flex-col md:flex-row md:items-end justify-between gap-5 pb-6 border-b border-slate-200/90">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              <span>{activeStoryPack?.author || 'Built-in Pack'}</span>
              {activeStoryPack?.version && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">v{activeStoryPack.version}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{counts.total} entries</span>
            </div>
            <h1
              data-testid="editor-studio-heading"
              className="text-2xl md:text-3xl font-display font-bold text-slate-900 tracking-tight"
              style={{ textWrap: 'balance' }}
            >
              <span data-testid="editor-active-pack-name">
                {activeStoryPack?.name || 'Chronicles of Tymeria'}
              </span>
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              data-testid="editor-open-quest-studio-btn"
              onClick={() => onSelectCategory('quests')}
              className="h-10 px-4 rounded-xl bg-[#2b5b9e] hover:bg-[#234a82] text-white text-xs font-semibold flex items-center gap-2 shadow-[0_2px_0_#1d3e6e] active:translate-y-[1px] transition-all cursor-pointer whitespace-nowrap"
            >
              <ScrollText size={15} />
              <span>Quests</span>
            </button>

            {onOpenPlaytest && (
              <button
                type="button"
                data-testid="editor-instant-playtest-btn"
                onClick={onOpenPlaytest}
                title="Test pack live"
                className="h-10 px-4 rounded-xl bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
              >
                <Play size={15} />
                <span>Playtest</span>
              </button>
            )}

            <button
              type="button"
              data-testid="editor-master-registry-btn"
              onClick={() => onSelectCategory('manager')}
              title="Browse all entities"
              className="h-10 px-4 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <Layers size={15} className="text-[#2b5b9e]" />
              <span>Registry</span>
            </button>

            <button
              type="button"
              data-testid="editor-story-pack-btn"
              onClick={() => onOpenStoryPacks('export')}
              title="Import or export JSON"
              className="h-10 px-4 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-semibold flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
            >
              <FileJson size={15} className="text-slate-500" />
              <span>Packs</span>
            </button>
          </div>
        </section>

        {/* 10 Unique Zero-Overlap Workspaces Grid */}
        <section className="space-y-3">
          <h2 className="text-xs font-semibold text-slate-500">Workspaces</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
            {workspaces.map((ws) => (
              <button
                key={ws.id}
                type="button"
                data-testid={`editor-category-${ws.id}`}
                title={ws.tooltip}
                onClick={() => onSelectCategory(ws.id)}
                className="p-4 rounded-2xl bg-white hover:bg-slate-50 border border-slate-200 hover:border-[#2b5b9e]/50 shadow-[0_2px_0_rgba(15,23,42,0.05)] text-left transition-all group flex flex-col gap-3 cursor-pointer"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="w-10 h-10 rounded-xl bg-slate-100 group-hover:bg-[#2b5b9e]/10 text-slate-600 group-hover:text-[#2b5b9e] flex items-center justify-center transition-colors shrink-0">
                    {ws.icon}
                  </div>
                  <span className="font-mono text-base font-bold text-slate-900 tabular-nums">
                    {ws.count}
                  </span>
                </div>

                <div>
                  <div className="font-display font-bold text-sm text-slate-900 group-hover:text-[#2b5b9e] transition-colors">
                    {ws.label}
                  </div>
                  {ws.subLabel && (
                    <div className="text-[11px] text-slate-500 mt-0.5 truncate">{ws.subLabel}</div>
                  )}
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Recent Storylines Quick Strip */}
        {recentQuests.length > 0 && (
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-4">
              <h2 className="text-xs font-semibold text-slate-500">Storylines</h2>
              <button
                type="button"
                onClick={() => onSelectCategory('quests')}
                className="text-xs font-semibold text-[#2b5b9e] hover:text-[#234a82] flex items-center gap-1 transition-colors cursor-pointer"
              >
                <span>All {counts.quests}</span>
                <ArrowRight size={13} />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {recentQuests.map((q) => (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => onSelectCategory('quests', q.id)}
                  className="p-4 rounded-2xl bg-white hover:bg-slate-50 border border-slate-200 hover:border-[#2b5b9e]/50 shadow-[0_2px_0_rgba(15,23,42,0.05)] text-left transition-all flex flex-col justify-between gap-2.5 group cursor-pointer"
                >
                  <div className="space-y-1">
                    <div className="text-[11px] font-mono tabular-nums text-slate-500">
                      {q.steps.length} ch · +{q.rewards?.gold || 0}g
                    </div>
                    <h3 className="text-sm font-display font-bold text-slate-900 group-hover:text-[#2b5b9e] transition-colors truncate">
                      {q.title}
                    </h3>
                  </div>
                  <div className="text-[11px] font-semibold text-slate-500 group-hover:text-[#2b5b9e] flex items-center gap-1 transition-colors">
                    <span>Open</span>
                    <ArrowRight size={12} />
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
};
