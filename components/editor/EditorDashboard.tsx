import React, { useMemo } from 'react';
import {
  ArrowRight,
  Clapperboard,
  Compass,
  Crown,
  Dices,
  FileJson,
  Film,
  FlaskConical,
  GitBranch,
  Layers,
  Map as MapIcon,
  MessageSquareText,
  Package,
  Play,
  ScrollText,
  Shield,
  Skull,
  Swords,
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

interface StudioModuleItem {
  id: string;
  label: string;
  count?: number;
  unit?: string;
  icon: React.ReactNode;
  summary: string;
}

interface StudioShelf {
  id: string;
  title: string;
  subtitle: string;
  modules: StudioModuleItem[];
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
    const agents = (Object.values(modService.getAllAgentsAndMobs(mods)) as Agent[]).filter(
      (a) => a.id !== 'player'
    ).length;
    const items = Object.keys(modService.getMergedItems(mods)).length;
    const world = Object.keys(modService.getMergedWorldNodes(mods)).length;
    const actionsCount = Object.keys(modService.getMergedActions(mods)).length;
    const events = modService.getMergedEvents(mods).length;
    const quests = questsList.length;
    const spells = Object.keys(modService.getMergedSpells(mods)).length;
    const skills = Object.keys(modService.getMergedAbilities(mods)).length;
    const bestiary = Object.keys(modService.getMergedMobs(mods)).length;
    const spawnLocations = Object.keys(modService.getMergedSpawnTable(mods)).length;
    const heroClasses = modService.getMergedHeroClasses(mods).length;
    const heroOrigins = modService.getMergedHeroOrigins(mods).length;
    const skillTreeNodes = modService.getMergedSkillTree(mods).nodes.length;
    const recipes = modService.getMergedRecipes(mods).length;

    return {
      activeStoryPack: mods.activeStoryPack || null,
      recentQuests: questsList.slice(0, 4),
      counts: {
        factions,
        narratives,
        agents,
        items,
        world,
        actions: actionsCount,
        events,
        quests,
        spells,
        skills,
        bestiary,
        spawnLocations,
        heroClasses: heroClasses + heroOrigins,
        skillTreeNodes,
        recipes,
        total:
          factions +
          narratives +
          agents +
          items +
          world +
          actionsCount +
          events +
          quests +
          spells +
          skills +
          bestiary +
          heroClasses +
          heroOrigins +
          skillTreeNodes +
          recipes,
      },
    };
  }, [packRefreshKey]);

  const shelves: StudioShelf[] = [
    {
      id: 'story',
      title: 'Story & Narrative',
      subtitle: 'Write branching quest arcs, playable in-world prologues, and staged PNG cutscenes.',
      modules: [
        {
          id: 'quests',
          label: 'Quests & Storylines',
          count: counts.quests,
          unit: 'quests',
          icon: <ScrollText size={18} />,
          summary:
            'Visual branching chapter graph, live swipe-card preview, D20 checks, prologue unlocks, and world consequences.',
        },
        {
          id: 'narratives',
          label: 'Cutscene Studio',
          count: counts.narratives,
          unit: 'scenes',
          icon: <Film size={18} />,
          summary:
            'Stage multi-actor portraits, camera motion, backdrops, and timed dialogue beats.',
        },
      ],
    },
    {
      id: 'world',
      title: 'World & Diplomacy',
      subtitle: 'Shape map locations, card decks, regional encounters, and realm factions.',
      modules: [
        {
          id: 'world',
          label: 'Locations & Decks',
          count: counts.world,
          unit: 'regions',
          icon: <MapIcon size={18} />,
          summary: 'Map coordinates, travel roads, biome backdrops, and per-location card decks.',
        },
        {
          id: 'factions',
          label: 'Factions & Diplomacy',
          count: counts.factions,
          unit: 'powers',
          icon: <Shield size={18} />,
          summary: 'Realm powers, reputation scales, rivalries, and diplomatic standing thresholds.',
        },
        {
          id: 'mobs',
          label: 'Spawn Tables',
          count: counts.spawnLocations,
          unit: 'zones',
          icon: <Compass size={18} />,
          summary: 'Regional monster encounter rosters and encounter weight probabilities.',
        },
      ],
    },
    {
      id: 'cast',
      title: 'Cast & Card Interactions',
      subtitle: 'Author characters, hostile encounters, and 4-direction card action mechanics.',
      modules: [
        {
          id: 'agents',
          label: 'NPCs & Mobs',
          count: counts.agents,
          unit: 'cards',
          icon: <Users size={18} />,
          summary: 'Characters, envoys, monsters, portraits, personal variables, and attached events.',
        },
        {
          id: 'events',
          label: 'Action Templates',
          count: counts.events,
          unit: 'templates',
          icon: <MessageSquareText size={18} />,
          summary: 'Map 1–4 card choices onto directional swipe slots (Right, Left, Down, Up).',
        },
        {
          id: 'actions',
          label: 'Card Actions',
          count: counts.actions,
          unit: 'actions',
          icon: <Dices size={18} />,
          summary: 'Reusable D20 checks, trade/combat triggers, audio cues, and world mutations.',
        },
      ],
    },
    {
      id: 'systems',
      title: 'Hero & Combat Systems',
      subtitle: 'Balance playable classes, equipment loot, enemy AI, spells, and martial techniques.',
      modules: [
        {
          id: 'classes',
          label: 'Hero Classes & Stats',
          count: counts.heroClasses,
          unit: 'presets',
          icon: <Crown size={18} />,
          summary: 'Hero archetypes, base attributes, starting origins, and stat point budgets.',
        },
        {
          id: 'skillTree',
          label: 'Skill Tree',
          count: counts.skillTreeNodes,
          unit: 'nodes',
          icon: <GitBranch size={18} />,
          summary: 'Visual skill branches with adjustable Level-Up SP, XP, and consumable item upgrades.',
        },
        {
          id: 'items',
          label: 'Items & Gear',
          count: counts.items,
          unit: 'items',
          icon: <Package size={18} />,
          summary: 'Weapons, armor, potions, quest relics, and merchant economy values.',
        },
        {
          id: 'bestiary',
          label: 'Bestiary & AI',
          count: counts.bestiary,
          unit: 'enemies',
          icon: <Skull size={18} />,
          summary: 'Monster stat templates, loot drop tables, resistances, and telegraphed intents.',
        },
        {
          id: 'spells',
          label: 'Spells & Grimoire',
          count: counts.spells,
          unit: 'spells',
          icon: <Wand2 size={18} />,
          summary: 'Arcane spells, mana costs, scaling attributes, and elemental status effects.',
        },
        {
          id: 'skills',
          label: 'Combat Skills',
          count: counts.skills,
          unit: 'skills',
          icon: <Swords size={18} />,
          summary: 'Martial techniques, stamina costs, defensive stances, and tactical buffs.',
        },
        {
          id: 'recipes',
          label: 'Alchemy Recipes',
          count: counts.recipes,
          unit: 'recipes',
          icon: <FlaskConical size={18} />,
          summary: 'Cauldron potion formulas, ingredient grids, discovery odds, and custom brews.',
        },
      ],
    },
  ];

  return (
    <div
      data-testid="editor-dashboard"
      className="h-full overflow-y-auto bg-[#100d0b] text-[#f3ead8]"
    >
      <div className="max-w-6xl mx-auto px-5 py-7 md:px-8 md:py-9 space-y-10">
        {/* Editorial Studio Hero */}
        <section className="border-b border-[#e8ce9e]/12 pb-8 flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#a6967f]">
              <span className="text-[#dfb563] font-medium">Active Story Pack</span>
              <span aria-hidden="true">·</span>
              <span>{activeStoryPack?.author ? `by ${activeStoryPack.author}` : 'Built-in Realm'}</span>
              {activeStoryPack?.version && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">v{activeStoryPack.version}</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">{counts.total} total entities</span>
            </div>

            <h1
              data-testid="editor-studio-heading"
              className="text-2xl md:text-3xl font-serif font-semibold text-[#f3ead8] tracking-tight"
              style={{ textWrap: 'balance' }}
            >
              <span data-testid="editor-active-pack-name">
                {activeStoryPack?.name || 'Chronicles of Tymeria'}
              </span>
            </h1>

            <p className="text-sm text-[#a6967f] leading-relaxed">
              Design quest-driven stories, location decks, characters, and combat systems in one
              workspace. Press <span className="font-mono text-[#d9cbb4]">⌘K</span> anytime to jump
              directly to any entity.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              data-testid="editor-open-quest-studio-btn"
              onClick={() => onSelectCategory('quests')}
              className="px-4 py-2.5 rounded-lg bg-[#dfb563] hover:bg-[#ecc981] text-[#100d0b] text-xs font-semibold flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
            >
              <ScrollText size={15} />
              <span>Open Quest Studio</span>
            </button>

            {onOpenPlaytest && (
              <button
                type="button"
                data-testid="editor-instant-playtest-btn"
                onClick={onOpenPlaytest}
                className="px-4 py-2.5 rounded-lg bg-[#18291e] hover:bg-[#213829] border border-[#59a976]/45 text-[#8be0aa] text-xs font-semibold flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
              >
                <Play size={15} />
                <span>Instant Playtest</span>
              </button>
            )}

            <button
              type="button"
              data-testid="editor-master-registry-btn"
              onClick={() => onSelectCategory('manager')}
              className="px-4 py-2.5 rounded-lg bg-[#1c1713] hover:bg-[#261f19] border border-[#e8ce9e]/14 text-[#f3ead8] text-xs font-medium flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Layers size={15} className="text-[#dfb563]" />
              <span>Master Registry</span>
            </button>

            <button
              type="button"
              data-testid="editor-story-pack-btn"
              onClick={() => onOpenStoryPacks('export')}
              className="px-4 py-2.5 rounded-lg bg-[#1c1713] hover:bg-[#261f19] border border-[#e8ce9e]/14 text-[#d9cbb4] text-xs font-medium flex items-center gap-2 transition-colors whitespace-nowrap cursor-pointer"
            >
              <FileJson size={15} className="text-[#a6967f]" />
              <span>Export / Import</span>
            </button>
          </div>
        </section>

        {/* Active Storylines Quick Strip */}
        {recentQuests.length > 0 && (
          <section className="space-y-3">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 className="text-sm font-semibold text-[#f3ead8]">Storylines in this Pack</h2>
                <p className="text-xs text-[#8d7e69] mt-0.5">
                  Jump directly into the visual chapter graph and card preview.
                </p>
              </div>
              <button
                type="button"
                onClick={() => onSelectCategory('quests')}
                className="text-xs font-medium text-[#dfb563] hover:text-[#ecc981] flex items-center gap-1 transition-colors whitespace-nowrap cursor-pointer"
              >
                <span>All {counts.quests} quests</span>
                <ArrowRight size={13} />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {recentQuests.map((q) => (
                <button
                  key={q.id}
                  type="button"
                  onClick={() => onSelectCategory('quests', q.id)}
                  className="p-4 rounded-xl bg-[#191512] hover:bg-[#221c17] border border-[#e8ce9e]/10 hover:border-[#dfb563]/40 text-left transition-colors flex flex-col justify-between gap-3 group cursor-pointer"
                >
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-mono tabular-nums text-[#a6967f]">
                      {q.steps.length} {q.steps.length === 1 ? 'chapter' : 'chapters'} · +
                      {q.rewards?.gold || 0}g
                    </div>
                    <h3 className="text-sm font-serif font-semibold text-[#f3ead8] group-hover:text-[#dfb563] transition-colors line-clamp-1">
                      {q.title}
                    </h3>
                    <p className="text-xs text-[#8d7e69] line-clamp-2 leading-relaxed">
                      {q.summary}
                    </p>
                  </div>
                  <div className="text-[11px] text-[#a6967f] group-hover:text-[#dfb563] flex items-center gap-1 transition-colors">
                    <span>Edit storyline</span>
                    <ArrowRight size={12} />
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Grouped Creative Pillar Shelves */}
        <div className="space-y-9">
          {shelves.map((shelf) => (
            <section key={shelf.id} className="space-y-3.5">
              <div className="border-b border-[#e8ce9e]/8 pb-2.5">
                <h2 className="text-sm font-semibold text-[#f3ead8]">{shelf.title}</h2>
                <p className="text-xs text-[#8d7e69] mt-0.5">{shelf.subtitle}</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
                {shelf.modules.map((mod) => (
                  <button
                    key={mod.id}
                    type="button"
                    data-testid={`editor-category-${mod.id}`}
                    onClick={() => onSelectCategory(mod.id)}
                    className="p-4 rounded-xl bg-[#191512] hover:bg-[#221c17] border border-[#e8ce9e]/10 hover:border-[#dfb563]/45 text-left transition-colors group flex flex-col justify-between gap-3 cursor-pointer"
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="w-9 h-9 rounded-lg bg-[#120f0c] border border-[#e8ce9e]/10 text-[#a6967f] group-hover:text-[#dfb563] group-hover:border-[#dfb563]/30 flex items-center justify-center transition-colors shrink-0">
                        {mod.icon}
                      </div>
                      {mod.count !== undefined && (
                        <span className="text-xs font-mono tabular-nums text-[#8d7e69] group-hover:text-[#dfb563] transition-colors">
                          {mod.count} {mod.unit}
                        </span>
                      )}
                    </div>

                    <div className="space-y-1">
                      <h3 className="text-sm font-semibold text-[#f3ead8] group-hover:text-[#dfb563] transition-colors">
                        {mod.label}
                      </h3>
                      <p className="text-xs text-[#8d7e69] leading-relaxed">{mod.summary}</p>
                    </div>
                  </button>
                ))}
              </div>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
};
