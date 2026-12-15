import { Agent, PlayerQuestState, QuestDefinition, QuestStepCard, WorldNode } from '../types';
import { getQuestLocationMarkers } from './questService';

export type SceneTransitionKind =
  | 'TRAVEL'
  | 'QUEST_START'
  | 'QUEST_CHAPTER'
  | 'QUEST_COMPLETE'
  | 'CAMP_REST'
  | 'TURN_PASS'
  | 'COMBAT_START'
  | 'COMBAT_AFTERMATH'
  | 'REALM_UNLOCK'
  | 'CAMPAIGN_ENTRY';

export type SceneTransitionTone = 'gold' | 'crimson' | 'emerald' | 'ember' | 'slate';

export interface SceneTransitionPlanningCue {
  label: string;
  detail: string;
  emphasis?: 'normal' | 'warning' | 'quest' | 'positive';
}

export interface SceneTransitionHeroVitals {
  hp: number;
  maxHp: number;
  mana: number;
  maxMana: number;
  stamina: number;
  maxStamina: number;
  gold: number;
  level: number;
  skillPoints: number;
}

export interface SceneTransitionPayload {
  id: string;
  kind: SceneTransitionKind;
  tone: SceneTransitionTone;
  kicker: string;
  title: string;
  subtitle?: string;
  recapText: string;
  planningCues: SceneTransitionPlanningCue[];
  heroVitals?: SceneTransitionHeroVitals;
  backgroundImage?: string;
  environmentTheme?: WorldNode['environmentTheme'];
  locationName?: string;
  portraitIcon?: string;
  portraitAlt?: string;
  route?: {
    fromName: string;
    toName: string;
    fromDestroyed?: boolean;
    toDestroyed?: boolean;
  };
  durationMs: number;
  autoAdvance: boolean;
  continueLabel: string;
}

const makeTransitionId = (kind: SceneTransitionKind): string =>
  `transition_${kind.toLowerCase()}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

export const extractHeroVitals = (player?: Agent): SceneTransitionHeroVitals | undefined => {
  if (!player) return undefined;
  return {
    hp: Math.round(player.stats.hp),
    maxHp: Math.max(1, Math.round(player.stats.maxHp)),
    mana: Math.round(player.stats.mana),
    maxMana: Math.max(0, Math.round(player.stats.maxMana)),
    stamina: Math.round(player.stats.stamina),
    maxStamina: Math.max(0, Math.round(player.stats.maxStamina)),
    gold: Math.round(player.gold || 0),
    level: Math.max(1, Math.round(player.stats.level || player.level || 1)),
    skillPoints: Math.max(0, Math.round(player.skillPoints || 0)),
  };
};

const formatFactionLabel = (raw?: string): string => {
  const normalized = (raw || '').trim().toUpperCase();
  if (!normalized || normalized === 'NONE' || normalized === 'NEUTRAL') {
    return 'Neutral Territory';
  }
  if (normalized === 'GCPD') return 'GCPD';
  return raw!
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
};

const computeHeroReadinessCue = (player?: Agent): SceneTransitionPlanningCue | null => {
  if (!player) return null;
  const hpPct = Math.round((player.stats.hp / Math.max(1, player.stats.maxHp)) * 100);
  const mpPct = Math.round((player.stats.mana / Math.max(1, player.stats.maxMana)) * 100);

  if (hpPct <= 45) {
    return {
      label: 'Wounded',
      detail: `HP is at ${player.stats.hp}/${player.stats.maxHp} (${hpPct}%). Consider resting, healing, or trading before picking a fight.`,
      emphasis: 'warning',
    };
  }
  if (player.stats.unspentStatPoints && player.stats.unspentStatPoints > 0) {
    return {
      label: 'Level Up Ready',
      detail: `You have ${player.stats.unspentStatPoints} unspent stat point${
        player.stats.unspentStatPoints === 1 ? '' : 's'
      } ready in the Character Hub.`,
      emphasis: 'positive',
    };
  }
  if ((player.skillPoints || 0) > 0) {
    return {
      label: 'Skill Points Available',
      detail: `${player.skillPoints} SP unspent — open the Skill Tree to unlock new ranks before moving deeper.`,
      emphasis: 'positive',
    };
  }
  if (mpPct <= 25 && player.stats.maxMana > 0) {
    return {
      label: 'Low Mana',
      detail: `Mana is down to ${player.stats.mana}/${player.stats.maxMana}. Rest at camp or drink a tonic before relying on spells.`,
      emphasis: 'warning',
    };
  }
  return null;
};

export function getTransitionDurationMs(
  baseMs: number,
  speed: 'normal' | 'quick' = 'normal'
): number {
  if (speed === 'quick') {
    return Math.max(1200, Math.round(baseMs * 0.55));
  }
  return baseMs;
}

export function buildTravelTransition(params: {
  fromNode?: WorldNode;
  toNode: WorldNode;
  player?: Agent;
  quests?: QuestDefinition[];
  questState?: PlayerQuestState;
  nodes?: Record<string, WorldNode>;
  agentsMap?: Record<string, Agent>;
  deadAgentIds?: string[];
  turnCount: number;
  worldNotes?: string[];
  speed?: 'normal' | 'quick';
}): SceneTransitionPayload {
  const {
    fromNode,
    toNode,
    player,
    quests = [],
    questState,
    nodes = {},
    agentsMap = {},
    deadAgentIds = [],
    turnCount,
    worldNotes = [],
    speed = 'normal',
  } = params;

  const isRuined = Boolean(toNode.isDestroyed);
  const cues: SceneTransitionPlanningCue[] = [];

  // 1. Active quest hooks waiting at destination
  if (questState && quests.length > 0) {
    const markers = getQuestLocationMarkers(
      quests,
      questState,
      player,
      nodes,
      agentsMap,
      deadAgentIds
    );
    const destMarker = markers[toNode.id];
    const activeLead = destMarker?.activeSteps?.[0];
    const availableLead = destMarker?.availableQuests?.[0];
    if (activeLead) {
      cues.push({
        label: 'Quest Awaits Here',
        detail: `${activeLead.quest.title}: ${activeLead.step.objective || activeLead.step.title}`,
        emphasis: 'quest',
      });
    } else if (availableLead) {
      cues.push({
        label: 'New Story Lead',
        detail: `${availableLead.title} can be undertaken in this deck.`,
        emphasis: 'quest',
      });
    }
  }

  // 2. Destination status & encounter density
  const livingEncounters = (toNode.presentAgentIds || []).filter((id) => {
    if (player && id === player.id) return false;
    if (deadAgentIds.includes(id)) return false;
    const ag = agentsMap[id];
    return !ag || !ag.isDead;
  }).length;

  cues.push({
    label: isRuined ? 'Scorched Ruins' : formatFactionLabel(toNode.controllingFaction),
    detail: isRuined
      ? `Stability 0% · Only survivors and scavengers remain (${livingEncounters} encounters in deck).`
      : `Stability ${toNode.stability}% · ${livingEncounters} encounter${
          livingEncounters === 1 ? '' : 's'
        } ready on arrival.`,
    emphasis: isRuined || toNode.stability <= 35 ? 'warning' : 'normal',
  });

  // 3. World tick or hero readiness planning note
  const readiness = computeHeroReadinessCue(player);
  if (readiness) {
    cues.push(readiness);
  } else if (worldNotes.length > 0) {
    cues.push({
      label: 'While You Traveled',
      detail: worldNotes[0],
      emphasis: 'normal',
    });
  }

  return {
    id: makeTransitionId('TRAVEL'),
    kind: 'TRAVEL',
    tone: isRuined ? 'crimson' : 'gold',
    kicker: `Road Journey · Turn ${turnCount}`,
    title: isRuined ? `Ruins of ${toNode.name}` : `Arriving at ${toNode.name}`,
    subtitle: fromNode ? `Departing ${fromNode.name}` : toNode.type,
    recapText: isRuined
      ? toNode.destroyedSummary ||
        `Ash drifts over the broken stones of ${toNode.name}. Tread carefully among what remains.`
      : toNode.description || `You reach the outskirts of ${toNode.name} and survey the road ahead.`,
    planningCues: cues.slice(0, 3),
    heroVitals: extractHeroVitals(player),
    backgroundImage: toNode.backgroundImage,
    environmentTheme: toNode.environmentTheme,
    locationName: toNode.name,
    route: fromNode
      ? {
          fromName: fromNode.name,
          toName: toNode.name,
          fromDestroyed: Boolean(fromNode.isDestroyed),
          toDestroyed: isRuined,
        }
      : undefined,
    durationMs: getTransitionDurationMs(3400, speed),
    autoAdvance: true,
    continueLabel: `Enter ${toNode.name}`,
  };
}

export function buildQuestStartTransition(params: {
  quest: QuestDefinition;
  currentLocation: WorldNode;
  firstStepLocation?: WorldNode;
  player?: Agent;
  speed?: 'normal' | 'quick';
}): SceneTransitionPayload {
  const { quest, currentLocation, firstStepLocation, player, speed = 'normal' } = params;
  const firstStep = quest.steps[0];
  const isElsewhere =
    Boolean(firstStepLocation) && firstStepLocation!.id !== currentLocation.id;

  const cues: SceneTransitionPlanningCue[] = [];
  if (firstStep) {
    cues.push({
      label: 'First Objective',
      detail: firstStep.objective || firstStep.title,
      emphasis: 'quest',
    });
  }

  cues.push({
    label: isElsewhere ? 'Next Destination' : 'Immediate Lead',
    detail: isElsewhere
      ? `Open the World Map and travel toward ${firstStepLocation!.name} to begin Chapter 1.`
      : `${firstStep?.title || 'Chapter 1'} is now waiting at the front of the ${currentLocation.name} deck.`,
    emphasis: isElsewhere ? 'normal' : 'positive',
  });

  const readiness = computeHeroReadinessCue(player);
  if (readiness) {
    cues.push(readiness);
  }

  const backdropNode = firstStepLocation || currentLocation;

  return {
    id: makeTransitionId('QUEST_START'),
    kind: 'QUEST_START',
    tone: 'gold',
    kicker: `Quest Undertaken · ${
      quest.steps.length > 1 ? `${quest.steps.length} Chapters` : 'Storyline'
    }`,
    title: quest.title,
    subtitle: quest.starterCard.npcName
      ? `Entrusted by ${quest.starterCard.npcName}`
      : currentLocation.name,
    recapText: quest.summary,
    planningCues: cues.slice(0, 3),
    heroVitals: extractHeroVitals(player),
    backgroundImage: backdropNode.backgroundImage,
    environmentTheme: backdropNode.environmentTheme,
    locationName: backdropNode.name,
    portraitIcon: quest.starterCard.icon,
    portraitAlt: quest.starterCard.npcName || quest.title,
    durationMs: getTransitionDurationMs(3800, speed),
    autoAdvance: true,
    continueLabel: isElsewhere ? 'Plan Journey' : 'Begin Chapter',
  };
}

export function buildQuestCompleteTransition(params: {
  quest: QuestDefinition;
  endingTitle?: string;
  summaryText: string;
  consequenceNotes: string[];
  location: WorldNode;
  player?: Agent;
  isDevastating?: boolean;
  portraitIcon?: string;
  portraitAlt?: string;
  speed?: 'normal' | 'quick';
}): SceneTransitionPayload {
  const {
    quest,
    endingTitle,
    summaryText,
    consequenceNotes,
    location,
    player,
    isDevastating = false,
    portraitIcon,
    portraitAlt,
    speed = 'normal',
  } = params;

  const cleanNotes = consequenceNotes
    .map((n) => n.trim())
    .filter(Boolean)
    .slice(0, 3);

  const cues: SceneTransitionPlanningCue[] = cleanNotes.map((note, idx) => ({
    label: idx === 0 ? (isDevastating ? 'Irreversible Toll' : 'Outcome') : 'Ripple Effect',
    detail: note,
    emphasis: isDevastating ? 'warning' : 'positive',
  }));

  if (cues.length === 0) {
    cues.push({
      label: 'Chronicle Updated',
      detail: 'Your Journal and Faction standing now reflect this resolution.',
      emphasis: 'normal',
    });
  }

  return {
    id: makeTransitionId('QUEST_COMPLETE'),
    kind: 'QUEST_COMPLETE',
    tone: isDevastating ? 'crimson' : 'emerald',
    kicker: isDevastating ? 'Devastating Outcome · Chronicle Sealed' : 'Quest Concluded',
    title: endingTitle || quest.title,
    subtitle: quest.title,
    recapText: summaryText,
    planningCues: cues,
    heroVitals: extractHeroVitals(player),
    backgroundImage: location.backgroundImage,
    environmentTheme: location.environmentTheme,
    locationName: location.name,
    portraitIcon: portraitIcon || quest.starterCard.icon,
    portraitAlt: portraitAlt || quest.title,
    durationMs: getTransitionDurationMs(isDevastating ? 4600 : 3800, speed),
    autoAdvance: false,
    continueLabel: 'Reflect & Continue',
  };
}

export function buildCampRestTransition(params: {
  location: WorldNode;
  beforePlayer: Agent;
  afterPlayer: Agent;
  turnCount: number;
  worldNotes?: string[];
  speed?: 'normal' | 'quick';
}): SceneTransitionPayload {
  const { location, beforePlayer, afterPlayer, turnCount, worldNotes = [], speed = 'normal' } =
    params;
  const hpGain = Math.max(0, afterPlayer.stats.hp - beforePlayer.stats.hp);
  const mpGain = Math.max(0, afterPlayer.stats.mana - beforePlayer.stats.mana);

  const cues: SceneTransitionPlanningCue[] = [
    {
      label: 'Vitals Restored',
      detail: `HP ${afterPlayer.stats.hp}/${afterPlayer.stats.maxHp}${
        hpGain > 0 ? ` (+${hpGain})` : ''
      } · MP ${afterPlayer.stats.mana}/${afterPlayer.stats.maxMana}${
        mpGain > 0 ? ` (+${mpGain})` : ''
      } · Stamina Full`,
      emphasis: 'positive',
    },
  ];

  if (worldNotes.length > 0) {
    cues.push({
      label: 'Overnight News',
      detail: worldNotes[0],
      emphasis: 'normal',
    });
  } else {
    cues.push({
      label: 'Fresh Dawn',
      detail: `The encounter deck in ${location.name} has refreshed for Turn ${turnCount}.`,
      emphasis: 'normal',
    });
  }

  return {
    id: makeTransitionId('CAMP_REST'),
    kind: 'CAMP_REST',
    tone: 'ember',
    kicker: `Night at Camp · Turn ${turnCount}`,
    title: `Dawn Breaks Over ${location.name}`,
    subtitle: 'Wounds tended and supplies checked',
    recapText: `Embers fade to grey ash as first light reaches ${location.name}. Your pack is strapped and the road awaits.`,
    planningCues: cues,
    heroVitals: extractHeroVitals(afterPlayer),
    backgroundImage: location.backgroundImage,
    environmentTheme: location.environmentTheme,
    locationName: location.name,
    durationMs: getTransitionDurationMs(2900, speed),
    autoAdvance: true,
    continueLabel: 'Break Camp',
  };
}

export function buildTurnPassTransition(params: {
  location: WorldNode;
  fromTurn: number;
  toTurn: number;
  worldNotes?: string[];
  player?: Agent;
  speed?: 'normal' | 'quick';
}): SceneTransitionPayload {
  const { location, fromTurn, toTurn, worldNotes = [], player, speed = 'normal' } = params;
  const cues: SceneTransitionPlanningCue[] = [];

  if (worldNotes.length > 0) {
    cues.push({
      label: 'Realm Dispatches',
      detail: worldNotes[0],
      emphasis: 'normal',
    });
  } else {
    cues.push({
      label: 'Deck Refreshed',
      detail: `New faces and rumors circulate through ${location.name}.`,
      emphasis: 'normal',
    });
  }

  const readiness = computeHeroReadinessCue(player);
  if (readiness) {
    cues.push(readiness);
  } else if (worldNotes.length > 1) {
    cues.push({
      label: 'Elsewhere in the Realm',
      detail: worldNotes[1],
      emphasis: 'normal',
    });
  }

  return {
    id: makeTransitionId('TURN_PASS'),
    kind: 'TURN_PASS',
    tone: 'slate',
    kicker: `Passing of Time · Turn ${fromTurn} → ${toTurn}`,
    title: `A New Day in ${location.name}`,
    subtitle: `Stability ${location.stability}%`,
    recapText: `Word travels along the highways of the realm while shadows shift across ${location.name}.`,
    planningCues: cues.slice(0, 2),
    heroVitals: extractHeroVitals(player),
    backgroundImage: location.backgroundImage,
    environmentTheme: location.environmentTheme,
    locationName: location.name,
    durationMs: getTransitionDurationMs(2400, speed),
    autoAdvance: true,
    continueLabel: 'Continue',
  };
}

export function buildCombatStartTransition(params: {
  enemies: Agent[];
  location: WorldNode;
  player?: Agent;
  speed?: 'normal' | 'quick';
}): SceneTransitionPayload {
  const { enemies, location, player, speed = 'normal' } = params;
  const leadEnemy = enemies[0];
  const enemyNames = enemies.map((e) => e.name).join(', ');
  const cues: SceneTransitionPlanningCue[] = [
    {
      label: enemies.length > 1 ? `Hostile Formation (${enemies.length})` : 'Opponent Readout',
      detail: leadEnemy
        ? `${leadEnemy.name} · HP ${leadEnemy.stats.hp}/${leadEnemy.stats.maxHp} · AC ${leadEnemy.stats.ac}`
        : 'Prepare for battle.',
      emphasis: 'warning',
    },
  ];

  if (player) {
    cues.push({
      label: 'Your Stance',
      detail: `HP ${player.stats.hp}/${player.stats.maxHp} · MP ${player.stats.mana} · ST ${player.stats.stamina} — guard or strike first.`,
      emphasis: player.stats.hp <= player.stats.maxHp * 0.45 ? 'warning' : 'normal',
    });
  }

  return {
    id: makeTransitionId('COMBAT_START'),
    kind: 'COMBAT_START',
    tone: 'crimson',
    kicker: `Battle Joined · ${location.name}`,
    title: enemies.length > 1 ? `Ambush: ${leadEnemy?.name || 'Hostiles'} & Allies` : leadEnemy?.name || 'Hostile Encounter',
    subtitle: enemies.length > 1 ? enemyNames : leadEnemy?.role || 'Combatant',
    recapText: `Steel is drawn in ${location.name}. Read the field and plan your opening turn.`,
    planningCues: cues,
    heroVitals: extractHeroVitals(player),
    backgroundImage: location.backgroundImage,
    environmentTheme: location.environmentTheme,
    locationName: location.name,
    portraitIcon: leadEnemy?.icon,
    portraitAlt: leadEnemy?.name,
    durationMs: getTransitionDurationMs(2200, speed),
    autoAdvance: true,
    continueLabel: 'Draw Steel',
  };
}

export function buildRealmUnlockTransition(params: {
  location: WorldNode;
  unlockedCount: number;
  player?: Agent;
  speed?: 'normal' | 'quick';
}): SceneTransitionPayload {
  const { location, unlockedCount, player, speed = 'normal' } = params;
  return {
    id: makeTransitionId('REALM_UNLOCK'),
    kind: 'REALM_UNLOCK',
    tone: 'gold',
    kicker: 'Prologue Complete · Realm Opened',
    title: 'The Roads of Tymeria Lie Open',
    subtitle: `${unlockedCount} regions now accessible on the World Map`,
    recapText:
      'With the border blockade behind you, rival factions, war fronts, and ancient relics across the entire realm now react to your choices.',
    planningCues: [
      {
        label: 'Plan Your Campaign',
        detail:
          'Open the World Map to choose which faction capitals or war zones to visit first.',
        emphasis: 'quest',
      },
      {
        label: 'Permanent Consequences',
        detail:
          'Major decisions can raze cities into ruins, permanently slay characters, or shatter factions.',
        emphasis: 'warning',
      },
    ],
    heroVitals: extractHeroVitals(player),
    backgroundImage: location.backgroundImage,
    environmentTheme: location.environmentTheme,
    locationName: location.name,
    durationMs: getTransitionDurationMs(4400, speed),
    autoAdvance: false,
    continueLabel: 'Enter the Realm',
  };
}

export function buildQuestChapterTransition(params: {
  quest: QuestDefinition;
  completedStepTitle?: string;
  nextStep: QuestStepCard;
  currentLocation: WorldNode;
  nextStepLocation?: WorldNode;
  summaryText: string;
  consequenceNotes?: string[];
  pathLabel?: string;
  isDevastating?: boolean;
  player?: Agent;
  portraitIcon?: string;
  portraitAlt?: string;
  speed?: 'normal' | 'quick';
}): SceneTransitionPayload {
  const {
    quest,
    completedStepTitle,
    nextStep,
    currentLocation,
    nextStepLocation,
    summaryText,
    consequenceNotes = [],
    pathLabel,
    isDevastating = false,
    player,
    portraitIcon,
    portraitAlt,
    speed = 'normal',
  } = params;

  const isMovingRegion =
    Boolean(nextStepLocation) && nextStepLocation!.id !== currentLocation.id;
  const cues: SceneTransitionPlanningCue[] = [
    {
      label: `Chapter ${nextStep.stepNumber || 'Next'} Objective`,
      detail: nextStep.objective || nextStep.title,
      emphasis: 'quest',
    },
  ];

  if (isMovingRegion && nextStepLocation) {
    cues.push({
      label: 'Next Destination',
      detail: `Travel from ${currentLocation.name} toward ${nextStepLocation.name} to pursue ${nextStep.title}.`,
      emphasis: 'normal',
    });
  }

  const firstConsequence = consequenceNotes.map((n) => n.trim()).find(Boolean);
  if (firstConsequence) {
    cues.push({
      label: isDevastating ? 'Irreversible Toll' : 'World Shift',
      detail: firstConsequence,
      emphasis: isDevastating ? 'warning' : 'positive',
    });
  } else {
    const readiness = computeHeroReadinessCue(player);
    if (readiness) cues.push(readiness);
  }

  const backdropNode = nextStepLocation || currentLocation;

  return {
    id: makeTransitionId('QUEST_CHAPTER'),
    kind: 'QUEST_CHAPTER',
    tone: isDevastating ? 'crimson' : 'gold',
    kicker: pathLabel
      ? `${quest.title} · Path: ${pathLabel}`
      : `${quest.title} · Next Chapter`,
    title: nextStep.title,
    subtitle: completedStepTitle
      ? `Following "${completedStepTitle}"`
      : backdropNode.name,
    recapText: summaryText,
    planningCues: cues.slice(0, 3),
    heroVitals: extractHeroVitals(player),
    backgroundImage: backdropNode.backgroundImage,
    environmentTheme: backdropNode.environmentTheme,
    locationName: backdropNode.name,
    portraitIcon: portraitIcon || nextStep.icon || quest.starterCard.icon,
    portraitAlt: portraitAlt || nextStep.targetName || quest.title,
    route:
      isMovingRegion && nextStepLocation
        ? {
            fromName: currentLocation.name,
            toName: nextStepLocation.name,
            fromDestroyed: Boolean(currentLocation.isDestroyed),
            toDestroyed: Boolean(nextStepLocation.isDestroyed),
          }
        : undefined,
    durationMs: getTransitionDurationMs(isDevastating ? 4200 : 3500, speed),
    autoAdvance: !isDevastating,
    continueLabel: isMovingRegion ? 'Plan the Road' : 'Continue Quest',
  };
}

export function buildCombatAftermathTransition(params: {
  outcome: 'VICTORY' | 'FLEE';
  enemies: Agent[];
  location: WorldNode;
  player?: Agent;
  xpGained?: number;
  goldGained?: number;
  lootNames?: string[];
  speed?: 'normal' | 'quick';
}): SceneTransitionPayload {
  const {
    outcome,
    enemies,
    location,
    player,
    xpGained = 0,
    goldGained = 0,
    lootNames = [],
    speed = 'normal',
  } = params;

  const isVictory = outcome === 'VICTORY';
  const foeNames = enemies.map((e) => e.name).filter(Boolean);
  const foeLabel =
    foeNames.length > 1
      ? `${foeNames[0]} and ${foeNames.length - 1} other${foeNames.length === 2 ? '' : 's'}`
      : foeNames[0] || 'hostile forces';

  const cues: SceneTransitionPlanningCue[] = [];

  if (isVictory) {
    const rewardParts: string[] = [];
    if (xpGained > 0) rewardParts.push(`+${xpGained} XP`);
    if (goldGained > 0) rewardParts.push(`+${goldGained} Gold`);
    if (lootNames.length > 0) rewardParts.push(`Recovered ${lootNames.slice(0, 2).join(', ')}`);
    cues.push({
      label: 'Spoils & Standing',
      detail:
        rewardParts.length > 0
          ? rewardParts.join(' · ')
          : `You held the ground in ${location.name} against ${foeLabel}.`,
      emphasis: 'positive',
    });
  } else {
    cues.push({
      label: 'Tactical Retreat',
      detail: `You broke away from ${foeLabel} and regrouped at the edge of ${location.name}.`,
      emphasis: 'warning',
    });
  }

  const readiness = computeHeroReadinessCue(player);
  if (readiness) {
    cues.push(readiness);
  } else if (player) {
    cues.push({
      label: 'Ready to Press On',
      detail: `HP ${Math.round(player.stats.hp)}/${Math.round(player.stats.maxHp)} · MP ${Math.round(
        player.stats.mana
      )}/${Math.round(player.stats.maxMana)} — check your gear or continue exploring ${location.name}.`,
      emphasis: 'normal',
    });
  }

  return {
    id: makeTransitionId('COMBAT_AFTERMATH'),
    kind: 'COMBAT_AFTERMATH',
    tone: isVictory ? 'emerald' : 'slate',
    kicker: isVictory ? `Skirmish Cleared · ${location.name}` : `Escaped Battle · ${location.name}`,
    title: isVictory ? 'Dust Settles on the Field' : 'Out of Harm’s Way',
    subtitle: isVictory ? `Prevailed over ${foeLabel}` : `Disengaged from ${foeLabel}`,
    recapText: isVictory
      ? `The clash in ${location.name} is over. Catch your breath, check your wounds, and decide whether to camp, trade, or push deeper.`
      : `You slipped past ${foeLabel} before the fight turned fatal. Patch your wounds or change equipment before testing the road again.`,
    planningCues: cues.slice(0, 3),
    heroVitals: extractHeroVitals(player),
    backgroundImage: location.backgroundImage,
    environmentTheme: location.environmentTheme,
    locationName: location.name,
    durationMs: getTransitionDurationMs(2900, speed),
    autoAdvance: true,
    continueLabel: 'Return to Field',
  };
}

export function buildCampaignEntryTransition(params: {
  mode: 'NEW' | 'CONTINUE';
  location: WorldNode;
  player?: Agent;
  packName?: string;
  quests?: QuestDefinition[];
  questState?: PlayerQuestState;
  nodes?: Record<string, WorldNode>;
  agentsMap?: Record<string, Agent>;
  deadAgentIds?: string[];
  turnCount: number;
  isPrologue?: boolean;
  speed?: 'normal' | 'quick';
}): SceneTransitionPayload {
  const {
    mode,
    location,
    player,
    packName = 'Chronicles of Tymeria',
    quests = [],
    questState,
    nodes = {},
    agentsMap = {},
    deadAgentIds = [],
    turnCount,
    isPrologue = false,
    speed = 'normal',
  } = params;

  const cues: SceneTransitionPlanningCue[] = [];

  if (questState && quests.length > 0) {
    const markers = getQuestLocationMarkers(
      quests,
      questState,
      player,
      nodes,
      agentsMap,
      deadAgentIds
    );
    const hereActive = markers[location.id]?.activeSteps?.[0];
    const anyActive = Object.values(markers).find((m) => m.activeSteps.length > 0)?.activeSteps?.[0];
    const lead = hereActive || anyActive;
    if (lead) {
      cues.push({
        label: 'Active Objective',
        detail: `${lead.quest.title}: ${lead.step.objective || lead.step.title}`,
        emphasis: 'quest',
      });
    }
  }

  if (mode === 'NEW') {
    cues.push({
      label: isPrologue ? 'Opening Prologue' : 'First Steps',
      detail: isPrologue
        ? 'Clear the borderland encounters and break the Southgate blockade to unlock the full realm map.'
        : `Explore encounters in ${location.name}, trade for supplies, and chart your route on the World Map.`,
      emphasis: 'positive',
    });
  } else {
    const readiness = computeHeroReadinessCue(player);
    if (readiness) {
      cues.push(readiness);
    } else {
      cues.push({
        label: 'Current Position',
        detail: `${location.name} · ${formatFactionLabel(location.controllingFaction)} · Stability ${location.stability}%.`,
        emphasis: 'normal',
      });
    }
  }

  const heroTitle = player?.name || 'Adventurer';
  const heroClass = player?.stats?.class || 'Wayfarer';

  return {
    id: makeTransitionId('CAMPAIGN_ENTRY'),
    kind: 'CAMPAIGN_ENTRY',
    tone: location.isDestroyed ? 'crimson' : 'gold',
    kicker:
      mode === 'NEW'
        ? `${packName} · Opening Chapter`
        : `${packName} · Turn ${turnCount}`,
    title:
      mode === 'NEW'
        ? `Entering ${location.name}`
        : `Returning to ${location.name}`,
    subtitle: `${heroTitle}, Level ${player?.stats?.level || player?.level || 1} ${heroClass}`,
    recapText:
      location.isDestroyed
        ? location.destroyedSummary ||
          `Smoke still rises from the ruins of ${location.name}. Plan carefully before moving on.`
        : location.description ||
          `The road stretches before you at ${location.name}. Weigh every ally, rumor, and blade ahead.`,
    planningCues: cues.slice(0, 3),
    heroVitals: extractHeroVitals(player),
    backgroundImage: location.backgroundImage,
    environmentTheme: location.environmentTheme,
    locationName: location.name,
    portraitIcon: player?.icon,
    portraitAlt: heroTitle,
    durationMs: getTransitionDurationMs(mode === 'NEW' ? 3500 : 2800, speed),
    autoAdvance: true,
    continueLabel: mode === 'NEW' ? 'Begin Journey' : 'Resume Journey',
  };
}
