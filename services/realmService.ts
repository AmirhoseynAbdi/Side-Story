import {
  Agent,
  FactionDefinition,
  FactionStandingTier,
  QuestDefinition,
  RealmChronicleCategory,
  RealmChronicleEntry,
  StoryWorldChange,
  WorldNode,
} from '../types';
import { ITEM_DEFINITIONS } from '../static/itemData';

export const MAX_CHRONICLE_ENTRIES = 80;

export const DEFAULT_RUINED_AGENT_IDS = [
  'npc_ruin_survivor',
  'npc_ash_scavenger',
  'mob_ash_looter',
];

export interface StoryWorldMutationOptions {
  deadAgentIds?: string[];
  destroyedFactionIds?: string[];
  factions?: FactionDefinition[];
}

export interface StoryWorldMutationResult {
  agents: Record<string, Agent>;
  worldNodes: Record<string, WorldNode>;
  deadAgentIds: string[];
  destroyedFactionIds: string[];
  destroyedLocationIds: string[];
  impactNotes: string[];
  logs: string[];
  xpGranted: number;
}

export function applyStoryWorldChanges(
  changes: StoryWorldChange[],
  agents: Record<string, Agent>,
  worldNodes: Record<string, WorldNode>,
  playerAgentId: string,
  options?: StoryWorldMutationOptions
): StoryWorldMutationResult {
  const nextAgents: Record<string, Agent> = { ...agents };
  const nextWorldNodes: Record<string, WorldNode> = { ...worldNodes };
  const deadSet = new Set<string>(options?.deadAgentIds || []);
  const destroyedFactionsSet = new Set<string>(
    (options?.destroyedFactionIds || []).map((f) => f.toUpperCase())
  );
  const destroyedLocationIds: string[] = [];
  const impactNotes: string[] = [];
  const logs: string[] = [];
  let xpGranted = 0;

  // Preserve any already-dead agents inside deadSet
  Object.values(nextAgents).forEach((ag) => {
    if (ag?.isDead) deadSet.add(ag.id);
  });

  const cloneAgent = (id: string): Agent | null => {
    const existing = nextAgents[id];
    if (!existing) return null;
    const copy = JSON.parse(JSON.stringify(existing)) as Agent;
    nextAgents[id] = copy;
    return copy;
  };

  const purgeAgentFromAllNodes = (agentId: string) => {
    Object.keys(nextWorldNodes).forEach((nodeId) => {
      const node = nextWorldNodes[nodeId];
      if (!node) return;
      const filtered = (node.presentAgentIds || []).filter(
        (id) => id !== agentId && !id.startsWith(`${agentId}_`)
      );
      if (filtered.length !== (node.presentAgentIds || []).length) {
        nextWorldNodes[nodeId] = {
          ...node,
          presentAgentIds: filtered,
        };
      }
    });
  };

  const killAgentById = (agentId: string, causeOfDeath?: string): Agent | null => {
    if (!agentId || agentId === playerAgentId) return null;
    deadSet.add(agentId);
    const target = cloneAgent(agentId);
    if (target) {
      target.isDead = true;
      target.causeOfDeath = causeOfDeath || target.causeOfDeath || 'Perished in the wars of Tymeria.';
      target.locationId = '';
      target.stats = {
        ...target.stats,
        hp: 0,
      };
    }
    purgeAgentFromAllNodes(agentId);
    return target;
  };

  const knownFactionIds = (options?.factions || []).map((f) => f.id);

  for (const change of changes) {
    if (change.kind === 'LOCATION_MUTATION' && change.locationId && nextWorldNodes[change.locationId]) {
      const prevLoc = nextWorldNodes[change.locationId];
      const nextStability =
        typeof change.stabilityDelta === 'number'
          ? Math.max(0, Math.min(100, (prevLoc.stability || 0) + change.stabilityDelta))
          : prevLoc.stability;
      nextWorldNodes[change.locationId] = {
        ...prevLoc,
        stability: prevLoc.isDestroyed ? 0 : nextStability,
        controllingFaction: prevLoc.isDestroyed
          ? 'NONE'
          : (change.controllingFaction ?? prevLoc.controllingFaction),
        isUnderSiege: prevLoc.isDestroyed
          ? false
          : (typeof change.isUnderSiege === 'boolean' ? change.isUnderSiege : prevLoc.isUnderSiege),
      };
      logs.push(`World Shift · ${change.summary}`);
      impactNotes.push(change.summary);
    } else if (change.kind === 'DESTROY_LOCATION' && change.locationId && nextWorldNodes[change.locationId]) {
      const locId = change.locationId;
      const prevLoc = nextWorldNodes[locId];
      const ruinedName = change.ruinedName || prevLoc.ruinedName || `Ruins of ${prevLoc.name}`;
      const ruinedDescription =
        change.ruinedDescription ||
        prevLoc.ruinedDescription ||
        `Nothing remains of ${prevLoc.name} save blackened foundations, drifting ash, and desperate survivors picking through the embers.`;

      // Permanently kill explicit casualties first
      const casualties = change.casualtyAgentIds || [];
      casualties.forEach((cid) => {
        const fallen = killAgentById(cid, change.causeOfDeath || `Slain during the fall of ${prevLoc.name}.`);
        if (fallen) {
          impactNotes.push(`Slain: ${fallen.name}`);
        }
      });

      // Build replacement ruined deck (keep player if standing here + survivors/scavengers/looters)
      const desiredRuinedIds =
        change.ruinedAgentIds && change.ruinedAgentIds.length > 0
          ? change.ruinedAgentIds
          : prevLoc.ruinedAgentIds && prevLoc.ruinedAgentIds.length > 0
            ? prevLoc.ruinedAgentIds
            : DEFAULT_RUINED_AGENT_IDS;

      const nextPresent: string[] = [];
      if ((prevLoc.presentAgentIds || []).includes(playerAgentId)) {
        nextPresent.push(playerAgentId);
      }

      // Displace surviving pre-war residents from this ruined node
      (prevLoc.presentAgentIds || []).forEach((residentId) => {
        if (residentId === playerAgentId || desiredRuinedIds.includes(residentId)) return;
        const resident = nextAgents[residentId];
        if (resident && !resident.isDead && resident.locationId === locId) {
          const displaced = cloneAgent(residentId);
          if (displaced) {
            displaced.locationId = '';
          }
        }
      });

      // Populate ruined survivors / scavengers / looters
      desiredRuinedIds.forEach((rid) => {
        if (deadSet.has(rid)) return;
        const candidate = cloneAgent(rid);
        if (candidate && !candidate.isDead) {
          candidate.locationId = locId;
          if (candidate.stats.hp <= 0) {
            candidate.stats = { ...candidate.stats, hp: candidate.stats.maxHp || 20 };
          }
          if (!nextPresent.includes(rid)) {
            nextPresent.push(rid);
          }
        }
      });

      nextWorldNodes[locId] = {
        ...prevLoc,
        name: ruinedName,
        description: ruinedDescription,
        isDestroyed: true,
        isUnderSiege: false,
        stability: 0,
        controllingFaction: 'NONE',
        associatedAgentId: undefined,
        destroyedSummary: change.summary,
        environmentTheme: change.ruinedTheme || 'dungeon',
        presentAgentIds: nextPresent,
      };
      destroyedLocationIds.push(locId);
      logs.push(`Location Destroyed · ${change.summary}`);
      impactNotes.push(`Razed: ${prevLoc.name} → ${ruinedName}`);
    } else if (change.kind === 'KILL_AGENT' && change.agentId) {
      const fallen = killAgentById(change.agentId, change.causeOfDeath || change.summary);
      const label = fallen?.name || change.agentId;
      logs.push(`Character Slain · ${change.summary}`);
      impactNotes.push(`Slain: ${label}`);
    } else if (change.kind === 'DESTROY_FACTION' && change.factionId) {
      const canonicalFaction = resolveCanonicalFactionId(change.factionId, knownFactionIds) || change.factionId.toUpperCase();
      destroyedFactionsSet.add(canonicalFaction);
      destroyedFactionsSet.add(change.factionId.toUpperCase());

      // Strip faction control from all territories and shake local stability
      Object.keys(nextWorldNodes).forEach((nodeId) => {
        const node = nextWorldNodes[nodeId];
        if (!node) return;
        const nodeCtrl = resolveCanonicalFactionId(node.controllingFaction, knownFactionIds) || (node.controllingFaction || '').toUpperCase();
        if (nodeCtrl === canonicalFaction || (node.controllingFaction || '').toUpperCase() === change.factionId!.toUpperCase()) {
          nextWorldNodes[nodeId] = {
            ...node,
            controllingFaction: 'NONE',
            stability: node.isDestroyed ? 0 : Math.max(15, (node.stability ?? 50) - 20),
          };
        }
      });
      const factionLabel = options?.factions?.find((f) => f.id.toUpperCase() === canonicalFaction)?.name || canonicalFaction;
      logs.push(`Faction Shattered · ${change.summary}`);
      impactNotes.push(`Shattered: ${factionLabel}`);
    } else if (change.kind === 'AGENT_DIALOGUE' && change.agentId && change.dialogues?.length) {
      if (!deadSet.has(change.agentId)) {
        const target = cloneAgent(change.agentId);
        if (target && !target.isDead) {
          target.dialogues = change.dialogues.map((d) => d.trim()).filter(Boolean);
          logs.push(`NPC Update · ${change.summary}`);
          impactNotes.push(change.summary);
        }
      }
    } else if (change.kind === 'PLAYER_FACTION' && change.faction) {
      const player = cloneAgent(playerAgentId);
      if (player) {
        const factions = Array.isArray(player.factions) ? [...player.factions] : [];
        if (!factions.includes(change.faction)) {
          factions.push(change.faction);
          player.factions = factions;
        }
        logs.push(`Allegiance · ${change.summary}`);
        impactNotes.push(change.summary);
      }
    } else if (change.kind === 'PLAYER_ITEM' && change.itemId) {
      const player = cloneAgent(playerAgentId);
      if (player) {
        const qty = change.quantity ?? 1;
        const def = ITEM_DEFINITIONS[change.itemId];
        const inv = Array.isArray(player.inventory) ? [...player.inventory] : [];
        const existing = inv.find((i) => i.itemId === change.itemId);
        if (existing && def?.stackable) {
          existing.quantity += qty;
        } else {
          inv.push({ itemId: change.itemId, quantity: qty });
        }
        player.inventory = inv;
        logs.push(`Acquired · ${change.summary}`);
        impactNotes.push(change.summary);
      }
    } else if (change.kind === 'PLAYER_RESOURCE') {
      const player = cloneAgent(playerAgentId);
      if (player) {
        if (typeof change.goldDelta === 'number') {
          player.gold = Math.max(0, (player.gold || 0) + change.goldDelta);
        }
        if (typeof change.xpDelta === 'number' && change.xpDelta > 0) {
          xpGranted += change.xpDelta;
        }
        logs.push(`Reward · ${change.summary}`);
        impactNotes.push(change.summary);
      }
    } else if (change.kind === 'UNLOCK_LOCATION') {
      const targetId = (change.locationId || '').trim();
      if (!targetId || targetId.toUpperCase() === 'ALL') {
        let unlockedCount = 0;
        Object.keys(nextWorldNodes).forEach((nodeId) => {
          const node = nextWorldNodes[nodeId];
          if (node?.isLocked) {
            nextWorldNodes[nodeId] = {
              ...node,
              isLocked: false,
              lockReason: undefined,
            };
            unlockedCount += 1;
          }
        });
        const label =
          change.summary ||
          (unlockedCount > 0
            ? `Realm Unlocked · ${unlockedCount} new regions and roads opened`
            : 'All Realm Roads Open');
        logs.push(`World Unlocked · ${label}`);
        impactNotes.push(label);
      } else if (nextWorldNodes[targetId]) {
        nextWorldNodes[targetId] = {
          ...nextWorldNodes[targetId],
          isLocked: false,
          lockReason: undefined,
        };
        const label = change.summary || `${nextWorldNodes[targetId].name} Unlocked`;
        logs.push(`Road Opened · ${label}`);
        impactNotes.push(label);
      }
    } else if (change.kind === 'LOCK_LOCATION' && change.locationId && nextWorldNodes[change.locationId]) {
      const prevLoc = nextWorldNodes[change.locationId];
      nextWorldNodes[change.locationId] = {
        ...prevLoc,
        isLocked: true,
        lockReason: change.lockReason || prevLoc.lockReason || 'Sealed by recent events.',
      };
      const label = change.summary || `${prevLoc.name} Sealed`;
      logs.push(`Road Sealed · ${label}`);
      impactNotes.push(label);
    }
  }

  return {
    agents: nextAgents,
    worldNodes: nextWorldNodes,
    deadAgentIds: Array.from(deadSet),
    destroyedFactionIds: Array.from(destroyedFactionsSet),
    destroyedLocationIds,
    impactNotes: Array.from(new Set(impactNotes)),
    logs,
    xpGranted,
  };
}

export function clampStanding(value: number): number {
  return Math.max(-100, Math.min(100, Math.round(value)));
}

export function getFactionStandingTier(score: number): FactionStandingTier {
  if (score >= 60) return 'Allied';
  if (score >= 20) return 'Friendly';
  if (score > -20) return 'Neutral';
  if (score > -60) return 'Wary';
  return 'Hostile';
}

export function createInitialFactionStandings(
  factions: FactionDefinition[]
): Record<string, number> {
  const map: Record<string, number> = {};
  factions.forEach((f) => {
    map[f.id] = clampStanding(f.startingStanding ?? 0);
  });
  return map;
}

export function normalizeFactionStandings(
  saved: Record<string, number> | undefined,
  factions: FactionDefinition[]
): Record<string, number> {
  const base = createInitialFactionStandings(factions);
  if (!saved || typeof saved !== 'object') return base;
  Object.entries(saved).forEach(([id, val]) => {
    if (typeof val === 'number' && Number.isFinite(val)) {
      base[id] = clampStanding(val);
    }
  });
  return base;
}

export function createInitialRealmChronicle(): RealmChronicleEntry[] {
  return [
    {
      id: 'chronicle_dawn_1',
      turn: 0,
      timestamp: Date.now(),
      category: 'WORLD',
      title: 'The Crossroads Stir',
      summary:
        'Reports of Iron Horde warbands massing beyond the northern gate reach the Crossroads. The Crown, Oakhaven Syndicate, and Ironhold clans await decisive leadership.',
      locationId: 'crossroads',
      impactNotes: ['Campaign Begun', 'Quests Await in the Deck'],
    },
  ];
}

export function appendChronicleEntry(
  entries: RealmChronicleEntry[],
  entry: Omit<RealmChronicleEntry, 'id' | 'timestamp'> & { id?: string; timestamp?: number }
): RealmChronicleEntry[] {
  const normalized: RealmChronicleEntry = {
    id: entry.id || `chron_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
    timestamp: entry.timestamp || Date.now(),
    turn: entry.turn,
    category: entry.category,
    title: entry.title,
    summary: entry.summary,
    locationId: entry.locationId,
    factionId: entry.factionId,
    impactNotes: entry.impactNotes,
  };
  return [normalized, ...entries].slice(0, MAX_CHRONICLE_ENTRIES);
}

export interface FactionDeltaResult {
  standings: Record<string, number>;
  logs: string[];
  impactNotes: string[];
}

export function applyFactionStandingDelta(
  currentStandings: Record<string, number>,
  factionId: string,
  delta: number,
  factions: FactionDefinition[],
  includeRivalSpillover = true
): FactionDeltaResult {
  if (!factionId || !delta) {
    return { standings: { ...currentStandings }, logs: [], impactNotes: [] };
  }

  const next = { ...currentStandings };
  const targetFaction = factions.find((f) => f.id === factionId);
  const label = targetFaction?.name || factionId;
  const before = next[factionId] ?? targetFaction?.startingStanding ?? 0;
  const after = clampStanding(before + delta);
  next[factionId] = after;

  const sign = delta > 0 ? '+' : '';
  const logs = [`Faction Standing: ${label} ${sign}${delta} (${after}, ${getFactionStandingTier(after)}).`];
  const impactNotes = [`${label} ${sign}${delta}`];

  // Subtle diplomatic spillover onto non-Horde rival factions when gaining standing
  if (includeRivalSpillover && delta > 0 && targetFaction?.rivalFactionIds?.length) {
    const rivalPenalty = Math.max(1, Math.round(delta * 0.25));
    targetFaction.rivalFactionIds.forEach((rivalId) => {
      if (rivalId === 'HORDE') return; // Iron Horde is already hostile by default
      const rival = factions.find((f) => f.id === rivalId);
      if (!rival) return;
      const rBefore = next[rivalId] ?? rival.startingStanding ?? 0;
      const rAfter = clampStanding(rBefore - rivalPenalty);
      next[rivalId] = rAfter;
      impactNotes.push(`${rival.name} -${rivalPenalty}`);
    });
  }

  return { standings: next, logs, impactNotes };
}

export interface RealmPulseSummary {
  averageStability: number;
  besiegedLocations: WorldNode[];
  contestedLocations: WorldNode[];
  destroyedLocations: WorldNode[];
  territoryCounts: Record<string, number>;
  activeTensions: Array<{
    factionA: FactionDefinition;
    factionB: FactionDefinition;
    reason: string;
  }>;
}

export function resolveCanonicalFactionId(
  raw: string | undefined,
  knownFactionIds: Iterable<string>
): string {
  const known = new Set(Array.from(knownFactionIds).map((id) => id.toUpperCase()));
  const upper = (raw || '').trim().toUpperCase();
  if (!upper || upper === 'NEUTRAL' || upper === 'WILD') return '';
  if (known.has(upper)) return upper;
  if (upper === 'KINGDOM' || upper === 'ROYAL' || upper === 'ALERION') {
    return known.has('CROWN') ? 'CROWN' : upper;
  }
  if (upper === 'MERCHANT' || upper === 'GUILD' || upper === 'SYNDICATE' || upper === 'OAKHAVEN') {
    return known.has('MERCHANTS') ? 'MERCHANTS' : upper;
  }
  if (upper === 'DWARF' || upper === 'IRONHOLD') {
    return known.has('DWARVES') ? 'DWARVES' : upper;
  }
  if (upper === 'ELF' || upper === 'ELDORIA') {
    return known.has('ELVES') ? 'ELVES' : upper;
  }
  if (upper === 'DRUID' || upper === 'FOREST' || upper === 'GROVE') {
    return known.has('DRUIDS') ? 'DRUIDS' : upper;
  }
  return upper;
}

export function computeRealmPulse(
  worldNodes: Record<string, WorldNode>,
  factions: FactionDefinition[],
  standings: Record<string, number>,
  destroyedFactionIds: string[] = []
): RealmPulseSummary {
  const nodes = Object.values(worldNodes);
  const count = Math.max(1, nodes.length);
  const totalStability = nodes.reduce((sum, n) => sum + (n.isDestroyed ? 0 : (n.stability ?? 50)), 0);
  const destroyedFactionSet = new Set(destroyedFactionIds.map((f) => f.toUpperCase()));

  const destroyedLocations = nodes.filter((n) => Boolean(n.isDestroyed));
  const besiegedLocations = nodes.filter((n) => Boolean(n.isUnderSiege) && !n.isDestroyed);
  const contestedLocations = nodes.filter(
    (n) => !n.isDestroyed && (Boolean(n.isUnderSiege) || (n.stability ?? 50) <= 50)
  );

  const territoryCounts: Record<string, number> = {};
  const knownIds = factions.map((f) => f.id);
  factions.forEach((f) => {
    territoryCounts[f.id] = 0;
  });
  nodes.forEach((n) => {
    if (n.isDestroyed) return;
    const ctrl = resolveCanonicalFactionId(n.controllingFaction, knownIds);
    if (ctrl && destroyedFactionSet.has(ctrl.toUpperCase())) return;
    if (ctrl in territoryCounts) {
      territoryCounts[ctrl] += 1;
    } else if (ctrl) {
      territoryCounts[ctrl] = (territoryCounts[ctrl] || 0) + 1;
    }
  });

  const seenPairs = new Set<string>();
  const activeTensions: RealmPulseSummary['activeTensions'] = [];

  factions.forEach((fA) => {
    if (destroyedFactionSet.has(fA.id.toUpperCase())) return;
    (fA.rivalFactionIds || []).forEach((rivalId) => {
      if (destroyedFactionSet.has(rivalId.toUpperCase())) return;
      const fB = factions.find((f) => f.id === rivalId);
      if (!fB) return;
      const key = [fA.id, fB.id].sort().join('__');
      if (seenPairs.has(key)) return;
      seenPairs.add(key);

      const sA = standings[fA.id] ?? fA.startingStanding;
      const sB = standings[fB.id] ?? fB.startingStanding;
      let reason = 'Strategic rivalry across contested trade and frontier borders.';
      if (fA.id === 'HORDE' || fB.id === 'HORDE') {
        reason =
          contestedLocations.length > 0
            ? `Active frontier raids across ${contestedLocations.length} unstable region${contestedLocations.length === 1 ? '' : 's'}.`
            : 'Iron Horde warbands contained near the Obsidian Cavern Gate.';
      } else if (Math.abs(sA - sB) >= 25) {
        reason = 'Diverging alignment as the hero favors one doctrine over its rival.';
      }

      activeTensions.push({ factionA: fA, factionB: fB, reason });
    });
  });

  return {
    averageStability: Math.round(totalStability / count),
    besiegedLocations,
    contestedLocations,
    destroyedLocations,
    territoryCounts,
    activeTensions,
  };
}

export interface WorldTurnSimulationResult {
  worldNodes: Record<string, WorldNode>;
  chronicleEntries: RealmChronicleEntry[];
  logs: string[];
}

/**
 * Deterministic lightweight world tick evaluated when turns advance.
 * Every 3 turns, besieged or hostile frontier strongholds press on neighbors while high-stability cities recover.
 */
export function simulateWorldTurnTick(
  worldNodes: Record<string, WorldNode>,
  turnCount: number
): WorldTurnSimulationResult {
  if (turnCount <= 0 || turnCount % 3 !== 0) {
    return { worldNodes, chronicleEntries: [], logs: [] };
  }

  const nextNodes: Record<string, WorldNode> = {};
  Object.entries(worldNodes).forEach(([id, node]) => {
    nextNodes[id] = { ...node };
  });

  const logs: string[] = [];
  const chronicleEntries: RealmChronicleEntry[] = [];

  Object.values(nextNodes).forEach((node) => {
    if (node.isDestroyed) return;
    // Besieged or hostile warlord strongholds destabilize direct neighbors (-2% stability)
    const isRaiderStronghold =
      Boolean(node.isUnderSiege) ||
      (node.controllingFaction?.toUpperCase() === 'HORDE' && (node.stability ?? 50) <= 35);

    if (isRaiderStronghold) {
      (node.neighbors || []).forEach((neighborId) => {
        const neighbor = nextNodes[neighborId];
        if (!neighbor || neighbor.isDestroyed || (neighbor.stability ?? 50) <= 15) return;
        const prevStability = worldNodes[neighborId]?.stability ?? neighbor.stability ?? 50;
        const nextStability = Math.max(10, (neighbor.stability ?? 50) - 2);
        neighbor.stability = nextStability;

        if (nextStability <= 50 && prevStability > 50) {
          const msg = `Frontier raids from ${node.name} unsettle ${neighbor.name} (Stability ${nextStability}%).`;
          logs.push(msg);
          chronicleEntries.push({
            id: `chron_raid_${neighborId}_${turnCount}`,
            turn: turnCount,
            timestamp: Date.now(),
            category: 'WORLD',
            title: `Frontier Pressure at ${neighbor.name}`,
            summary: msg,
            locationId: neighbor.id,
            impactNotes: [`${neighbor.name} -2% Stability`],
          });
        }
      });
    }

    // Stable, peaceful settlements slowly mend (+1% stability up to 95%)
    if (node.stability >= 70 && node.stability < 95 && !node.isUnderSiege) {
      node.stability = Math.min(95, node.stability + 1);
    }
  });

  return { worldNodes: nextNodes, chronicleEntries, logs };
}

/**
 * Applies any FACTION_STANDING entries inside a StoryWorldChange[] list and returns
 * the updated standings plus human-readable notes.
 */
export function applyFactionChangesFromWorldChanges(
  changes: StoryWorldChange[],
  currentStandings: Record<string, number>,
  factions: FactionDefinition[]
): FactionDeltaResult {
  let standings = { ...currentStandings };
  const logs: string[] = [];
  const impactNotes: string[] = [];

  changes.forEach((change) => {
    if (change.kind === 'FACTION_STANDING' && change.factionId && change.standingDelta) {
      const res = applyFactionStandingDelta(
        standings,
        change.factionId,
        change.standingDelta,
        factions
      );
      standings = res.standings;
      logs.push(...res.logs);
      impactNotes.push(...res.impactNotes);
    } else if (change.kind === 'PLAYER_FACTION' && change.faction) {
      // Map common Story Tree faction memberships to faction standing boosts
      const normalized = change.faction.toLowerCase();
      const matchedFaction =
        factions.find((f) => normalized.includes(f.id.toLowerCase())) ||
        (normalized.includes('ironhold') ? factions.find((f) => f.id === 'DWARVES') : undefined) ||
        (normalized.includes('syndicate') || normalized.includes('merchant')
          ? factions.find((f) => f.id === 'MERCHANTS')
          : undefined) ||
        (normalized.includes('eldoria') || normalized.includes('spire')
          ? factions.find((f) => f.id === 'ELVES')
          : undefined) ||
        (normalized.includes('alerion') || normalized.includes('crown') || normalized.includes('warden')
          ? factions.find((f) => f.id === 'CROWN')
          : undefined);

      if (matchedFaction) {
        const res = applyFactionStandingDelta(standings, matchedFaction.id, 15, factions);
        standings = res.standings;
        logs.push(...res.logs);
        impactNotes.push(...res.impactNotes);
      }
    }
  });

  return { standings, logs, impactNotes };
}

export interface QuestWorldImpactResult {
  worldNodes: Record<string, WorldNode>;
  agents: Record<string, Agent>;
  storyFlags: string[];
  factionStandings: Record<string, number>;
  deadAgentIds: string[];
  destroyedFactionIds: string[];
  chronicleEntry: RealmChronicleEntry;
  logs: string[];
}

/**
 * Bridges Quest completion directly into live World Nodes, Agents, Factions,
 * Story Flags, Casualties, Shattered Factions, and the Realm Chronicle.
 */
export function applyQuestWorldImpact(
  quest: QuestDefinition,
  worldNodes: Record<string, WorldNode>,
  agents: Record<string, Agent>,
  playerId: string,
  storyFlags: string[],
  factionStandings: Record<string, number>,
  factions: FactionDefinition[],
  turnCount: number,
  deadAgentIds: string[] = [],
  destroyedFactionIds: string[] = []
): QuestWorldImpactResult {
  const impact = quest.worldImpact;
  const changes = impact?.worldChanges || [];
  const appliedWorld = applyStoryWorldChanges(changes, agents, worldNodes, playerId, {
    deadAgentIds,
    destroyedFactionIds,
    factions,
  });

  let nextStandings = { ...factionStandings };
  const logs = [...appliedWorld.logs];
  const impactNotes: string[] = [...appliedWorld.impactNotes];
  const destroyedFactionsSet = new Set(appliedWorld.destroyedFactionIds.map((f) => f.toUpperCase()));

  if (impact?.factionDeltas) {
    Object.entries(impact.factionDeltas).forEach(([factionId, delta]) => {
      if (!delta) return;
      if (destroyedFactionsSet.has(factionId.toUpperCase())) return;
      const res = applyFactionStandingDelta(nextStandings, factionId, delta, factions);
      nextStandings = res.standings;
      logs.push(...res.logs);
      impactNotes.push(...res.impactNotes);
    });
  }

  const fromWorldChanges = applyFactionChangesFromWorldChanges(changes, nextStandings, factions);
  nextStandings = fromWorldChanges.standings;
  logs.push(...fromWorldChanges.logs);
  impactNotes.push(...fromWorldChanges.impactNotes);

  // Lock any shattered faction's standing to -100 so diplomacy reflects dissolution
  appliedWorld.destroyedFactionIds.forEach((fid) => {
    const matched = factions.find((f) => f.id.toUpperCase() === fid.toUpperCase());
    if (matched) {
      nextStandings[matched.id] = -100;
    }
  });

  const nextStoryFlags = Array.from(
    new Set([...(storyFlags || []), ...(impact?.storyFlagsGranted || [])])
  );

  const chronicleEntry: RealmChronicleEntry = {
    id: `chron_quest_${quest.id}_${turnCount}`,
    turn: turnCount,
    timestamp: Date.now(),
    category: 'QUEST' as RealmChronicleCategory,
    title: impact?.chronicleTitle || `Quest Resolved: ${quest.title}`,
    summary: impact?.chronicleSummary || quest.summary,
    locationId: quest.starterCard.locationId,
    impactNotes: impactNotes.length > 0 ? Array.from(new Set(impactNotes)) : [`Completed ${quest.title}`],
  };

  return {
    worldNodes: appliedWorld.worldNodes,
    agents: appliedWorld.agents,
    storyFlags: nextStoryFlags,
    factionStandings: nextStandings,
    deadAgentIds: appliedWorld.deadAgentIds,
    destroyedFactionIds: appliedWorld.destroyedFactionIds,
    chronicleEntry,
    logs,
  };
}
