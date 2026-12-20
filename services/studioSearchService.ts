import { modService } from './modService';
import { Agent, WorldNode } from '../types';

export type StudioEntityKind =
  | 'quest'
  | 'agent'
  | 'location'
  | 'faction'
  | 'item'
  | 'event'
  | 'action'
  | 'narrative'
  | 'spell'
  | 'skill'
  | 'class'
  | 'module';

export interface StudioSearchItem {
  key: string;
  id: string;
  kind: StudioEntityKind;
  categoryLabel: string;
  editorCategory: string;
  title: string;
  subtitle: string;
  icon?: string;
  keywords: string;
}

const STUDIO_QUICK_MODULES: StudioSearchItem[] = [
  {
    key: 'mod_overview',
    id: '',
    kind: 'module',
    categoryLabel: 'Studio',
    editorCategory: 'dashboard',
    title: 'Studio Overview',
    subtitle: 'Story pack summary and grouped workspace shelves',
    keywords: 'home overview dashboard hub',
  },
  {
    key: 'mod_manager',
    id: '',
    kind: 'module',
    categoryLabel: 'Studio',
    editorCategory: 'manager',
    title: 'Master Registry',
    subtitle: 'Browse, edit, and prune every entity in the realm',
    keywords: 'registry manager all entities table list',
  },
  {
    key: 'mod_quests',
    id: '',
    kind: 'module',
    categoryLabel: 'Story',
    editorCategory: 'quests',
    title: 'Quests & Storylines',
    subtitle: 'Visual chapter graph, live card preview, and branching choices',
    keywords: 'quest story arc campaign chapter branch',
  },
  {
    key: 'mod_narratives',
    id: '',
    kind: 'module',
    categoryLabel: 'Story',
    editorCategory: 'narratives',
    title: 'Cutscene Studio',
    subtitle: 'Multi-actor PNG cutscenes, camera motion, and dialogue',
    keywords: 'cutscene narrative cinematic director',
  },
  {
    key: 'mod_intro',
    id: '',
    kind: 'module',
    categoryLabel: 'Story',
    editorCategory: 'intro',
    title: 'Intro Sequence',
    subtitle: '6-stage interactive playable prologue',
    keywords: 'intro prologue onboarding tutorial',
  },
  {
    key: 'mod_world',
    id: '',
    kind: 'module',
    categoryLabel: 'World',
    editorCategory: 'world',
    title: 'Locations & Decks',
    subtitle: 'World map nodes, routes, and location card decks',
    keywords: 'map location world node deck biome',
  },
  {
    key: 'mod_factions',
    id: '',
    kind: 'module',
    categoryLabel: 'World',
    editorCategory: 'factions',
    title: 'Factions & Diplomacy',
    subtitle: 'Realm powers, standing scales, and rivalries',
    keywords: 'faction diplomacy standing reputation',
  },
  {
    key: 'mod_agents',
    id: '',
    kind: 'module',
    categoryLabel: 'Cast',
    editorCategory: 'agents',
    title: 'Characters',
    subtitle: 'NPCs, gather nodes, and landmarks',
    keywords: 'npc agent character landmark gather',
  },
  {
    key: 'mod_bestiary',
    id: '',
    kind: 'module',
    categoryLabel: 'Cast',
    editorCategory: 'bestiary',
    title: 'Enemies — Bestiary',
    subtitle: 'Monster stats, loot, and AI',
    keywords: 'bestiary monster boss ai combat enemy',
  },
  {
    key: 'mod_mobs',
    id: '',
    kind: 'module',
    categoryLabel: 'Cast',
    editorCategory: 'mobs',
    title: 'Enemies — Spawn Pools',
    subtitle: 'Regional monster encounter zones',
    keywords: 'spawn table encounter pool zone',
  },
  {
    key: 'mod_events',
    id: '',
    kind: 'module',
    categoryLabel: 'Cards',
    editorCategory: 'events',
    title: 'Actions — Swipe Sets',
    subtitle: 'Assign 1–4 directional card slots',
    keywords: 'event template swipe options card',
  },
  {
    key: 'mod_actions',
    id: '',
    kind: 'module',
    categoryLabel: 'Cards',
    editorCategory: 'actions',
    title: 'Actions — Logic',
    subtitle: 'Labels, D20 checks, costs, and outcomes',
    keywords: 'action d20 check trigger effect',
  },
  {
    key: 'mod_classes',
    id: '',
    kind: 'module',
    categoryLabel: 'Systems',
    editorCategory: 'classes',
    title: 'Classes',
    subtitle: 'Hero classes, origins, and rules',
    keywords: 'hero class origin stats character creator',
  },
  {
    key: 'mod_items',
    id: '',
    kind: 'module',
    categoryLabel: 'Systems',
    editorCategory: 'items',
    title: 'Items — Gear',
    subtitle: 'Weapons, armor, consumables, and relics',
    keywords: 'item weapon armor potion loot gear',
  },
  {
    key: 'mod_recipes',
    id: '',
    kind: 'module',
    categoryLabel: 'Systems',
    editorCategory: 'recipes',
    title: 'Items — Alchemy',
    subtitle: 'Crafting recipes and ingredient grids',
    keywords: 'alchemy recipe potion craft brew',
  },
  {
    key: 'mod_spells',
    id: '',
    kind: 'module',
    categoryLabel: 'Systems',
    editorCategory: 'spells',
    title: 'Abilities — Spells',
    subtitle: 'Arcane spells and elemental effects',
    keywords: 'spell magic mana grimoire',
  },
  {
    key: 'mod_skills',
    id: '',
    kind: 'module',
    categoryLabel: 'Systems',
    editorCategory: 'skills',
    title: 'Abilities — Skills',
    subtitle: 'Martial abilities and stances',
    keywords: 'skill ability stamina combat',
  },
  {
    key: 'mod_skill_tree',
    id: '',
    kind: 'module',
    categoryLabel: 'Systems',
    editorCategory: 'skillTree',
    title: 'Abilities — Skill Tree',
    subtitle: 'Visual progression branches and unlocks',
    keywords: 'skill tree talent node mastery xp level upgrade',
  },
];

/**
 * Builds a flat cross-entity search index for the active story pack so the
 * Studio Command Palette (Cmd/Ctrl+K) can jump directly to any entity.
 */
export function buildStudioSearchIndex(): StudioSearchItem[] {
  const mods = modService.loadMods();
  const items: StudioSearchItem[] = [...STUDIO_QUICK_MODULES];

  const worldNodes = modService.getMergedWorldNodes(mods);

  modService.getMergedQuests(mods).forEach((q) => {
    const startLoc = worldNodes[q.starterCard?.locationId]?.name || q.starterCard?.locationId || 'Any Location';
    items.push({
      key: `quest_${q.id}`,
      id: q.id,
      kind: 'quest',
      categoryLabel: 'Quest',
      editorCategory: 'quests',
      title: q.title,
      subtitle: `${q.steps.length} ${q.steps.length === 1 ? 'chapter' : 'chapters'} · ${startLoc}`,
      icon: q.starterCard?.icon,
      keywords: `${q.id} ${q.title} ${q.summary} ${startLoc}`.toLowerCase(),
    });
  });

  (Object.values(modService.getAllAgentsAndMobs(mods)) as Agent[])
    .filter((a) => a.id !== 'player')
    .forEach((a) => {
      const locName = worldNodes[a.locationId]?.name || a.locationId || 'Roaming';
      items.push({
        key: `agent_${a.id}`,
        id: a.id,
        kind: 'agent',
        categoryLabel: a.type === 'MONSTER' ? 'Monster' : 'NPC',
        editorCategory: 'agents',
        title: a.name,
        subtitle: `${a.role || a.type} · ${locName}`,
        icon: a.icon,
        keywords: `${a.id} ${a.name} ${a.role || ''} ${a.type} ${locName}`.toLowerCase(),
      });
    });

  (Object.values(worldNodes) as WorldNode[]).forEach((node) => {
    items.push({
      key: `loc_${node.id}`,
      id: node.id,
      kind: 'location',
      categoryLabel: 'Location',
      editorCategory: 'world',
      title: node.name,
      subtitle: `${node.type} · ${(node.presentAgentIds || []).length} deck cards`,
      keywords: `${node.id} ${node.name} ${node.type} ${node.description || ''}`.toLowerCase(),
    });
  });

  modService.getMergedFactions(mods).forEach((f) => {
    items.push({
      key: `faction_${f.id}`,
      id: f.id,
      kind: 'faction',
      categoryLabel: 'Faction',
      editorCategory: 'factions',
      title: f.name,
      subtitle: f.motto || f.description || f.id,
      keywords: `${f.id} ${f.name} ${f.motto || ''}`.toLowerCase(),
    });
  });

  Object.values(modService.getMergedItems(mods)).forEach((item) => {
    items.push({
      key: `item_${item.id}`,
      id: item.id,
      kind: 'item',
      categoryLabel: 'Item',
      editorCategory: 'items',
      title: item.name,
      subtitle: `${item.type} · ${item.value} Gold`,
      keywords: `${item.id} ${item.name} ${item.type}`.toLowerCase(),
    });
  });

  modService.getMergedEvents(mods).forEach((evt) => {
    items.push({
      key: `event_${evt.id}`,
      id: evt.id,
      kind: 'event',
      categoryLabel: 'Template',
      editorCategory: 'events',
      title: evt.title,
      subtitle: `${evt.options.length} swipe choices · ${evt.id}`,
      keywords: `${evt.id} ${evt.title} ${evt.description || ''}`.toLowerCase(),
    });
  });

  Object.entries(modService.getMergedActions(mods)).forEach(([id, act]) => {
    items.push({
      key: `action_${id}`,
      id,
      kind: 'action',
      categoryLabel: 'Action',
      editorCategory: 'actions',
      title: act.type || id,
      subtitle: act.isCheck
        ? `${(act.checkAttribute || 'wis').toUpperCase()} DC ${act.difficultyClass || 10} · ${id}`
        : id,
      keywords: `${id} ${act.type || ''} ${act.success?.log || ''}`.toLowerCase(),
    });
  });

  modService.getMergedNarratives(mods).forEach((nar) => {
    items.push({
      key: `nar_${nar.id}`,
      id: nar.id,
      kind: 'narrative',
      categoryLabel: 'Cutscene',
      editorCategory: 'narratives',
      title: nar.title,
      subtitle: `${nar.trigger?.type || 'MANUAL'} · ${nar.id}`,
      keywords: `${nar.id} ${nar.title} ${nar.trigger?.type || ''}`.toLowerCase(),
    });
  });

  Object.values(modService.getMergedSpells(mods)).forEach((sp) => {
    items.push({
      key: `spell_${sp.id}`,
      id: sp.id,
      kind: 'spell',
      categoryLabel: 'Spell',
      editorCategory: 'spells',
      title: sp.name,
      subtitle: `${sp.manaCost} Mana · ${sp.id}`,
      keywords: `${sp.id} ${sp.name}`.toLowerCase(),
    });
  });

  Object.values(modService.getMergedAbilities(mods)).forEach((ab) => {
    items.push({
      key: `skill_${ab.id}`,
      id: ab.id,
      kind: 'skill',
      categoryLabel: 'Skill',
      editorCategory: 'skills',
      title: ab.name,
      subtitle: `${ab.staminaCost} Stamina · ${ab.id}`,
      keywords: `${ab.id} ${ab.name}`.toLowerCase(),
    });
  });

  modService.getMergedHeroClasses(mods).forEach((hc) => {
    items.push({
      key: `class_${hc.id}`,
      id: hc.id,
      kind: 'class',
      categoryLabel: 'Hero Class',
      editorCategory: 'classes',
      title: hc.name,
      subtitle: hc.tagline || hc.id,
      icon: hc.defaultPortrait,
      keywords: `${hc.id} ${hc.name} ${hc.tagline || ''}`.toLowerCase(),
    });
  });

  const skillTree = modService.getMergedSkillTree(mods);
  skillTree.nodes.forEach((node) => {
    items.push({
      key: `skilltree_${node.id}`,
      id: node.id,
      kind: 'skill',
      categoryLabel: 'Skill Tree',
      editorCategory: 'skillTree',
      title: node.title,
      subtitle: `Tier ${node.tier + 1} · ${node.branchId} · ${node.id}`,
      keywords: `${node.id} ${node.title} ${node.branchId} ${node.description || ''}`.toLowerCase(),
    });
  });

  return items;
}

/**
 * Ranks and filters StudioSearchItem results for instant Cmd/Ctrl+K navigation.
 */
export function filterStudioSearchItems(
  items: StudioSearchItem[],
  query: string,
  kindFilter: StudioEntityKind | 'all' = 'all',
  limit = 24
): StudioSearchItem[] {
  const q = query.trim().toLowerCase();
  const pool =
    kindFilter === 'all' ? items : items.filter((item) => item.kind === kindFilter);

  if (!q) {
    // Show quick modules first, then quests & key entities
    return pool.slice(0, limit);
  }

  const scored: { item: StudioSearchItem; score: number }[] = [];
  for (const item of pool) {
    const titleLower = item.title.toLowerCase();
    const idLower = item.id.toLowerCase();
    let score = 0;
    if (titleLower === q || idLower === q) score = 100;
    else if (titleLower.startsWith(q)) score = 80;
    else if (titleLower.includes(q)) score = 60;
    else if (idLower.includes(q)) score = 45;
    else if (item.keywords.includes(q)) score = 25;

    if (score > 0) {
      if (item.kind === 'quest') score += 6;
      if (item.kind === 'module') score += 4;
      scored.push({ item, score });
    }
  }

  scored.sort((a, b) => b.score - a.score || a.item.title.localeCompare(b.item.title));
  return scored.slice(0, limit).map((s) => s.item);
}
