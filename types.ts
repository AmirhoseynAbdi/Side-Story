
export type ActionType = 'ACTION'; 

export interface Attributes {
  str: number;
  dex: number;
  con: number;
  int: number;
  wis: number;
  cha: number;
}

export type Attribute = keyof Attributes;

export interface CharacterStats extends Attributes {
  hp: number;
  maxHp: number;
  mana: number;
  maxMana: number;
  stamina: number;
  maxStamina: number;
  concentration: number;
  maxConcentration: number;
  ac: number;
  xp: number;
  maxXp: number;
  level: number;
  unspentStatPoints?: number;
  name: string;
  class: string;
  damage?: number;
  gold?: number; // Added to allow gold costs
}

export type ItemRarity = 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
export type ItemType = 'WEAPON' | 'ARMOR' | 'ACCESSORY' | 'CONSUMABLE' | 'RESOURCE' | 'QUEST' | 'LUXURY' | 'LORE';
export type LoreFont = 'serif' | 'handwritten' | 'runic' | 'mono';
export type EquipmentSlot = 'head' | 'amulet' | 'mainHand' | 'body' | 'offHand' | 'ring' | 'legs';
export type DamageType = 'slashing' | 'piercing' | 'bludgeoning' | 'fire' | 'ice' | 'cold' | 'lightning' | 'poison' | 'force' | 'radiant' | 'necrotic' | 'psychic' | 'physical' | 'charm' | 'blood';

export type VFXType = 
  | 'slash' | 'pierce' | 'blunt' | 'force' 
  | 'fire' | 'ice' | 'lightning' | 'chain_lightning' | 'poison' | 'acid' | 'frost_ray'
  | 'heal' | 'buff' | 'strength' | 'speed' | 'frenzy' | 'clairvoyance' | 'invisibility'
  | 'shield' | 'mage_armor' | 'stone' 
  | 'blood' | 'blood_lance' | 'crimson_pact' | 'hemorrhage'
  | 'hex' | 'drain' | 'slow' | 'charm' | 'blind' | 'silence' | 'bane' | 'necrotic' | 'psychic' 
  | 'entangle' | 'divine_fire' | 'scorch' | 'cold' | 'miss' 
  | 'bow_shot' | 'dagger_slash' | 'greatsword_swing' | 'hammer_smash' | 'blood_splash' | 'teleport' 
  | 'meteor' | 'blizzard' | 'shockwave_aoe' | null;

export type DiceString = string; // e.g. "1d6", "2d8+4"
export type StatusEffectType = 'stun' | 'root' | 'blind' | 'silence' | 'invisible' | 'charm' | 'poison' | 'regen' | 'burn' | 'knockback' | 'bleed';

export interface ItemBuff {
  attribute?: keyof CharacterStats; 
  amount?: number;
  duration: number;
  specialEffect?: string;
}

export interface ActiveBuff {
    id: string;
    sourceId: string; // Unified source
    name: string;
    remainingTurns: number;
    maxTurns?: number;
    effects: Partial<CharacterStats>; // The stat modifiers
    status?: StatusEffectType[]; // The status flags
    isDot: boolean; // Helper to distinguish between Stat Mod (Static) and Resource Mod (Tick)
}

export interface ItemDefinition {
  id: string;
  name: string;
  type: ItemType;
  description: string;
  stackable: boolean;
  value: number;
  icon: string;
  rarity: ItemRarity;
  equipSlot?: EquipmentSlot;
  isTwoHanded?: boolean;
  damageDice?: DiceString;
  damageType?: DamageType;
  attackAttribute?: Attribute;
  damageAttribute?: Attribute;
  bonuses?: Partial<CharacterStats>;
  consumeOnUse?: boolean;
  effect?: Partial<CharacterStats>; // Legacy support or convert to new system
  buff?: ItemBuff; // Legacy support
  teachesSpellId?: string;
  vfx?: VFXType;
  tags?: string[]; // New: e.g. ['sword', 'polearm', 'heavy', 'shield']
  spawnable?: boolean; // Whether item can spawn in NPC inventories (default true unless craftableOnly is true)
  craftableOnly?: boolean; // Whether item is only obtainable via crafting/alchemy (never spawns in NPC inventories)
  spawnChance?: number; // Optional override percentage (1-100) for NPC inventory spawning; otherwise derived from rarity
  loreText?: string; // Long-form text or journal entry for LORE / notebook items
  loreImage?: string; // Optional attached drawing, illustration, or photo URL/dataURL
  loreFont?: LoreFont; // Typography style used when rendering the lore module
}

export interface InventoryItem {
  itemId: string;
  quantity: number;
}

export interface Spell {
    id: string;
    name: string;
    description: string;
    icon: string;
    targetType: 'single' | 'aoe' | 'self'; 
    
    // Modular Engine Components
    costs: Partial<CharacterStats>; // Any stat can be a cost
    effects?: Partial<CharacterStats>; // Modifications (Heal/Buff/Debuff)
    damage?: DiceString;
    damageType?: DamageType;
    status?: StatusEffectType[];
    duration: number; // 0 = Instant, >0 = Buff/DoT/HoT
    cooldown?: number; // Turns before the spell can be used again

    // VFX
    vfx?: VFXType;
    
    // Legacy support for migration (optional)
    manaCost?: number; 
}

export interface Ability {
    id: string;
    name: string;
    description: string;
    icon: string;
    rarity: ItemRarity;
    targetType: 'single' | 'aoe' | 'self'; 
    
    // Modular Engine Components
    costs: Partial<CharacterStats>;
    effects?: Partial<CharacterStats>;
    damage?: DiceString;
    damageType?: DamageType;
    status?: StatusEffectType[];
    duration: number;
    cooldown?: number; // Turns before the ability can be used again

    // Advanced Weapon Logic
    reqTags?: string[]; // e.g. ['sword'] or ['shield'] or ['none'] for barehands
    reqSlot?: EquipmentSlot; // Defaults to mainHand if not specified
    weaponDamageMult?: number; // 1.0 = Add 100% weapon damage dice. 0 = Flat ability damage only.

    vfx?: VFXType;

    // Legacy
    staminaCost?: number;
    buff?: ItemBuff;
}

export interface AgentAction {
    id: string;
    name: string;
    type: 'attack' | 'spell' | 'ability' | 'item' | 'wait' | 'equip' | 'guard';
    damage: string;
    damageType: DamageType;
    description?: string;
    
    // Unified Costs for UI
    costs?: Partial<CharacterStats>;
    
    // Effects & Status Modifiers
    effects?: Partial<CharacterStats>;
    status?: StatusEffectType[];

    // UI State
    disabled?: boolean;
    disabledReason?: string;
    cooldownTurns?: number;
    cooldownRemaining?: number;
    
    // Legacy for compatibility during refactor
    manaCost?: number;
    staminaCost?: number;
    
    sourceItemId?: string;
    targetIds?: string[];
}

export type AgentType = 'PLAYER' | 'NPC' | 'MONSTER' | 'CITY' | 'RESOURCE_NPC';
export type AgentRole = 'NONE' | 'HERO' | 'MERCHANT' | 'GUARD' | 'VILLAGER' | 'LEADER' | 'BOSS' | 'ALCHEMIST' | 'FARM' | 'MINE' | 'TEMPLE' | 'TOWER';

export interface ResourceNpcConfig {
  yieldItems: string[];
  minAmount: number;
  maxAmount: number;
  cooldownTurns?: number;
  scalingStat?: Attribute;
  gatherLabel?: string;
}

export interface LootDropEntry {
  itemId: string;
  dropChance: number; // 1 - 100 percentage chance to drop on defeat
  minQuantity: number;
  maxQuantity: number;
}

export type MonsterAggression =
  | 'AGGRESSIVE'
  | 'TERRITORIAL'
  | 'AMBUSH'
  | 'DEFENSIVE'
  | 'BERSERK';

export type MonsterCombatTactic =
  | 'BALANCED'
  | 'MELEE_RUSH'
  | 'SPELLCASTER'
  | 'DEBUFFER'
  | 'EXECUTIONER'
  | 'TANK';

export type MonsterTelegraphStyle = 'BALANCED' | 'HEAVY_HITTER' | 'WARDEN' | 'HEXER';

export interface MonsterBehaviorProfile {
  aggression: MonsterAggression;
  combatTactic: MonsterCombatTactic;
  fleeThresholdPct: number; // 0 - 50% HP threshold for defensive/retreat behavior
  preferWeakestTarget?: boolean;
  preferSpellcasting?: boolean;
  telegraphStyle?: MonsterTelegraphStyle;
  guardThresholdPct?: number; // 0 - 60% HP threshold to telegraph Guard / Brace
  loreNotes?: string;
}

export type VariableValue = number | string | boolean;

export interface NpcVariables {
  relation: number; // -100 to 100 (Hostile -> Wary -> Neutral -> Friendly -> Devoted)
  trust: number; // 0 to 100
  fear: number; // 0 to 100
  debt: number; // favors/gold owed
  mood: string; // e.g. 'calm', 'friendly', 'suspicious', 'angry', 'afraid', 'hostile'
  timesMet: number;
  [key: string]: VariableValue;
}

export type NpcAttachedEventMode = 'OVERRIDE' | 'MERGE_OPTIONS';

export interface NpcAttachedEvent {
  id: string;
  eventId: string;
  priority: number;
  mode: NpcAttachedEventMode;
  conditions: Condition[];
  enabled?: boolean;
}

export interface Agent {
  id: string;
  name: string;
  type: AgentType;
  role: AgentRole;
  level: number;
  icon: string;
  locationId: string;
  gold: number;
  power: number;
  stats: CharacterStats;
  inventory: InventoryItem[];
  lootTable?: LootDropEntry[];
  behaviorProfile?: MonsterBehaviorProfile;
  equipment: Partial<Record<EquipmentSlot, string>>;
  activeBuffs: ActiveBuff[];
  knownSpells: Spell[];
  knownAbilities: string[]; 
  abilityCooldowns?: Record<string, number>;
  resistances: DamageType[];
  weaknesses: DamageType[];
  factions: string[];
  relationships: any[];
  questIds: string[];
  tradeConfig?: {
      buys: ItemType[];
      sells: ItemType[];
  };
  resourceConfig?: ResourceNpcConfig;
  dialogues?: string[];
  variables?: NpcVariables;
  /** Conditional events attached directly to this NPC in the NPC Designer */
  attachedEvents?: NpcAttachedEvent[];
  /** Card options dynamically or directly attached to this NPC */
  attachedOptions?: EventOption[];
  /** Base event option IDs dynamically hidden/removed on this NPC */
  removedOptionIds?: string[];
  /** Unspent Skill Points earned from Level Ups (or starting skill points) */
  skillPoints?: number;
  /** Map of SkillTreeNode.id -> unlocked rank (1..maxRank) */
  skillTreeRanks?: Record<string, number>;
  /** Permanently slain by narrative events or faction wars — never spawns again */
  isDead?: boolean;
  /** Recorded chronicle epitaph / cause of death for fallen characters */
  causeOfDeath?: string;
}

export type EnvironmentThemeId =
  | 'forest'
  | 'dungeon'
  | 'castle'
  | 'town'
  | 'desert'
  | 'mountain'
  | 'swamp'
  | 'tundra';

export interface EnvironmentTheme {
  id: EnvironmentThemeId;
  name: string;
  label: string;
  subtitle: string;
  token: string;
  standardImage: string;
  skyColor: string;
  groundColor: string;
  vignetteTint: string;
  accentColor: string;
  particles: 'fireflies' | 'embers' | 'snow' | 'dust' | 'mist' | 'none';
}

export interface CustomBackgroundAsset {
  id: string;
  name: string;
  dataUrl: string;
  createdAt: number;
}

export type AmbientSoundCueId =
  | 'auto'
  | 'silent'
  | 'woodland_breeze'
  | 'cavern_drips'
  | 'castle_echoes'
  | 'hearth_fire'
  | 'arid_wind'
  | 'alpine_gale'
  | 'marsh_night'
  | 'arctic_wind';

export type AmbientCadence = 'sparse' | 'natural' | 'lively';

export interface LocationAmbientConfig {
  cueId: AmbientSoundCueId;
  cadence: AmbientCadence;
  volume?: number; // 0.1 - 1.0
}

export interface WorldNode {
  id: string;
  name: string;
  type: 'CITY' | 'VILLAGE' | 'LANDMARK' | 'DUNGEON';
  description: string;
  x: number;
  y: number;
  neighbors: string[];
  environmentTheme?: EnvironmentThemeId;
  backgroundImage: string;
  ambientConfig?: LocationAmbientConfig;
  presentAgentIds: string[];
  associatedAgentId?: string;
  stability: number;
  controllingFaction: string;
  resources?: string[];
  producedItemTypes?: ItemType[];
  consumedItemTypes?: ItemType[];
  isUnderSiege?: boolean;
  /** True when a settlement or landmark has been razed into scorched ruins */
  isDestroyed?: boolean;
  /** Chronicle summary explaining how this location fell */
  destroyedSummary?: string;
  /** Replacement name applied when this location is destroyed */
  ruinedName?: string;
  /** Replacement description applied when this location is destroyed */
  ruinedDescription?: string;
  /** Replacement survivor/scavenger/looter deck cards populated when destroyed */
  ruinedAgentIds?: string[];
  /** True when this location is sealed until unlocked by story progress or prologue completion */
  isLocked?: boolean;
  /** Atmospheric reason shown on the World Map when this location is sealed */
  lockReason?: string;
  /** Marks this location as part of the opening playable prologue */
  isPrologueZone?: boolean;
  /** Arbitrary custom location variables mutated or checked by card options */
  variables?: Record<string, VariableValue>;
}

export interface GameLogEntry {
  id: string;
  timestamp: number;
  message: string;
  type: 'info' | 'system' | 'error' | 'combat' | 'magic' | 'loot';
}

export type FactionStandingTier = 'Allied' | 'Friendly' | 'Neutral' | 'Wary' | 'Hostile';

export interface FactionDefinition {
  id: string;
  name: string;
  motto: string;
  description: string;
  accentColor: string;
  leaderAgentId?: string;
  homeLocationId?: string;
  rivalFactionIds: string[];
  startingStanding: number; // -100..100
}

export type RealmChronicleCategory = 'STORY' | 'QUEST' | 'FACTION' | 'WORLD' | 'COMBAT';

export interface RealmChronicleEntry {
  id: string;
  turn: number;
  timestamp: number;
  category: RealmChronicleCategory;
  title: string;
  summary: string;
  locationId?: string;
  factionId?: string;
  impactNotes?: string[];
}

export interface StoryWorldChange {
    kind:
      | 'LOCATION_MUTATION'
      | 'AGENT_DIALOGUE'
      | 'PLAYER_FACTION'
      | 'PLAYER_ITEM'
      | 'PLAYER_RESOURCE'
      | 'FACTION_STANDING'
      | 'DESTROY_LOCATION'
      | 'KILL_AGENT'
      | 'DESTROY_FACTION'
      | 'UNLOCK_LOCATION'
      | 'LOCK_LOCATION';
    locationId?: string;
    stabilityDelta?: number;
    controllingFaction?: string;
    isUnderSiege?: boolean;
    agentId?: string;
    dialogues?: string[];
    faction?: string;
    factionId?: string;
    standingDelta?: number;
    itemId?: string;
    quantity?: number;
    goldDelta?: number;
    xpDelta?: number;
    /** Used by DESTROY_LOCATION to transform a city/hub into scorched ruins */
    ruinedName?: string;
    ruinedDescription?: string;
    ruinedAgentIds?: string[];
    casualtyAgentIds?: string[];
    ruinedTheme?: EnvironmentThemeId;
    /** Used by KILL_AGENT to record the permanent cause of death */
    causeOfDeath?: string;
    /** Used by LOCK_LOCATION to explain why a road is sealed */
    lockReason?: string;
    summary: string;
}

export type ComparisonOp = '>=' | '<=' | '>' | '<' | '==' | '!=' | 'CONTAINS' | 'NOT_CONTAINS';

export interface Condition {
    type:
      | 'AGENT_TYPE'
      | 'AGENT_ROLE'
      | 'HAS_FACTION'
      | 'MIN_POWER'
      | 'MAX_POWER'
      | 'MIN_LOCATION_STABILITY'
      | 'MAX_LOCATION_STABILITY'
      | 'HAS_ITEM'
      | 'HAS_QUEST'
      | 'COMPLETED_QUEST'
      | 'ACTIVE_QUEST'
      | 'IS_UNDER_SIEGE'
      | 'HAS_STORY_FLAG'
      | 'NPC_VAR'
      | 'PLAYER_VAR'
      | 'LOCATION_VAR'
      | 'FACTION_STANDING'
      | 'WORLD_VAR';
    key?: string;
    op?: ComparisonOp;
    value: any;
}

export type ActionTarget =
  | 'PLAYER'
  | 'TARGET'
  | 'WORLD'
  | 'LOCATION_CREATE'
  | 'FACTION'
  | 'STORY'
  | 'GAME'
  | 'AGENT'
  | 'AUDIO'
  | 'CINEMATIC'
  | 'QUEST';
export type ActionOp = 'ADD' | 'SUB' | 'SET' | 'MUL' | 'TOGGLE' | 'PUSH' | 'REMOVE';
export type SystemTrigger =
  | 'TRADE'
  | 'COMBAT'
  | 'SIEGE'
  | 'DEFEND'
  | 'ALCHEMY'
  | 'MAP'
  | 'CLOSE'
  | 'JOIN_DEFENDERS'
  | 'JOIN_ATTACKERS'
  | 'CUTSCENE'
  | 'SKILL_TREE'
  | 'LEVEL_UP'
  | 'LORE'
  | 'SPELLBOOK'
  | 'INVENTORY'
  | 'QUEST_JOURNAL'
  | 'CAMP_REST';

export interface CreateLocationEffectPayload {
  id: string;
  name: string;
  type?: 'CITY' | 'VILLAGE' | 'LANDMARK' | 'DUNGEON';
  description?: string;
  x?: number;
  y?: number;
  neighbors?: string[];
  environmentTheme?: EnvironmentThemeId;
  backgroundImage?: string;
  ambientConfig?: LocationAmbientConfig;
  stability?: number;
  controllingFaction?: string;
  presentAgentIds?: string[];
  resources?: string[];
  isUnderSiege?: boolean;
  teleportPlayer?: boolean;
  variables?: Record<string, VariableValue>;
}

export interface NpcAttachedOptionPayload {
  id?: string;
  label: string;
  actionId: string;
  slot?: CardSwipeSlot;
  priority?: number;
  action?: ActionDefinition;
}

export interface InlineCinematicPayload {
  title: string;
  subtitle?: string;
  heading?: string;
  speaker?: string;
  text: string;
  mediaUrl?: string;
  mediaKind?: NarrativeMediaKind;
  mediaLayout?: NarrativeMediaLayout;
  backgroundImage?: string;
  kind?: NarrativeKind;
}

export interface AudioEffectDirective {
  kind: 'PLAY_SFX' | 'PLAY_CUSTOM_AUDIO' | 'SET_AMBIENT_STATE' | 'SET_AMBIENT_CUE' | 'STOP_AMBIENT';
  value?: string;
  cadence?: AmbientCadence;
  volume?: number;
}

export interface CinematicEffectDirective {
  kind: 'PLAY_SCENE_ID' | 'PLAY_INLINE';
  sceneId?: string;
  inline?: InlineCinematicPayload;
}

export interface QuestEffectDirective {
  kind: 'START_QUEST' | 'COMPLETE_QUEST' | 'FAIL_QUEST' | 'ADD_QUEST_FLAG' | 'REMOVE_QUEST_FLAG';
  questId: string;
  flag?: string;
  summary?: string;
}

export interface ActionEffect {
    target: ActionTarget;
    targetId?: string; // Optional specific Agent ID, Location ID, Faction ID, or Quest ID
    field: string; 
    op: ActionOp;
    value: any; 
}

export interface QuestPathShift {
    questId: string;
    targetStepId: string;
    pathId?: string;
    pathLabel?: string;
    objectiveCompleted?: string;
    logNote: string;
    addQuestFlags?: string[];
    completeQuest?: boolean;
    endingTitle?: string;
    endingSummary?: string;
    worldImpactOverride?: QuestWorldImpact;
}

export type SkillCheckAltMode = 'BY_MARGIN' | 'RANDOM_CHANCE';

export type SkillCheckOutcomeTier =
    | 'CRITICAL_SUCCESS'
    | 'ALT_SUCCESS'
    | 'SUCCESS'
    | 'FAILURE'
    | 'ALT_FAILURE'
    | 'CRITICAL_FAILURE';

export interface CombatOutcomesPayload {
    victoryOutcome?: ActionOutcome;
    defeatOutcome?: ActionOutcome;
    fleeOutcome?: ActionOutcome;
}

export type OutcomeDisplayMode = 'AUTO' | 'CUSTOM';

export interface ActionOutcome {
    title?: string;
    log?: string;
    /** Controls whether the outcome card shows systemic auto-generated modules ('AUTO', default) or designer-written custom text ('CUSTOM'). */
    outcomeDisplayMode?: OutcomeDisplayMode;
    /** Designer-written custom outcome text shown instead of systemic auto modules when outcomeDisplayMode is 'CUSTOM' (supports template variables and multi-line items). */
    customOutcomeText?: string;
    effects?: ActionEffect[];
    trigger?: SystemTrigger;
    /** Optional Cutscene ID played immediately when this outcome executes (works with trigger: 'CUTSCENE' or alongside any other action). */
    cutsceneId?: string;
    /** Optional Lore Item ID opened when trigger is 'LORE' (falls back to loreTitle/loreText if omitted). */
    loreItemId?: string;
    /** Optional inline Lore title when trigger is 'LORE' without a loreItemId. */
    loreTitle?: string;
    /** Optional inline Lore body text when trigger is 'LORE' without a loreItemId. */
    loreText?: string;
    /** Optional explicit merchant/NPC Agent ID for trigger: 'TRADE' (defaults to active card target). */
    tradePartnerId?: string;
    nextDialogues?: string[];
    setStoryFlags?: string[];
    worldChanges?: StoryWorldChange[];
    questShift?: QuestPathShift;
    /** Outcomes executed automatically when a combat triggered by this outcome ends */
    combatVictoryOutcome?: ActionOutcome;
    combatDefeatOutcome?: ActionOutcome;
    combatFleeOutcome?: ActionOutcome;
}

export interface ActionDefinition {
  id: string;
  label?: string;
  type?: string;
  params?: any;
  reqItemId?: string;
  reqGold?: number;
  isCheck?: boolean;
  checkAttribute?: Attribute;
  difficultyClass?: number;
  success?: ActionOutcome;
  successAlt?: ActionOutcome;
  successAltMode?: SkillCheckAltMode;
  successAltMargin?: number; // Margin above DC (or Nat 20) to trigger successAlt when mode is BY_MARGIN (default 4)
  successAltChance?: number; // Percentage 1-99 to trigger successAlt when mode is RANDOM_CHANCE (default 50)
  failure?: ActionOutcome;
  failureAlt?: ActionOutcome;
  failureAltMode?: SkillCheckAltMode;
  failureAltMargin?: number; // Margin below DC (or Nat 1) to trigger failureAlt when mode is BY_MARGIN (default 4)
  failureAltChance?: number; // Percentage 1-99 to trigger failureAlt when mode is RANDOM_CHANCE (default 50)
  onSuccess?: ActionDefinition;
  onFailure?: ActionDefinition;
  nextActionId?: string;
}

export type CardSwipeSlot = 'LEFT' | 'RIGHT' | 'UP' | 'DOWN';

export interface EventOptionVariant {
    id: string;
    label: string;
    conditions: Condition[];
    priority?: number;
    action: ActionDefinition;
}

export interface EventOption {
    id: string;
    label: string;
    action: ActionDefinition;
    reqCondition?: Condition[];
    slot?: CardSwipeSlot;
    priority?: number;
    variants?: EventOptionVariant[];
}

export interface EventDefinition {
    id: string;
    priority: number;
    title: string;
    description: string;
    conditions: Condition[];
    options: EventOption[];
}

export interface GameEvent {
    id: string;
    definitionId: string;
    targetAgentId: string;
    locationId: string;
    description: string;
    options: EventOption[];
    /** Present on swipeable Quest Starter & Quest Chapter cards inside a location deck */
    questId?: string;
    questStepId?: string;
    questTitle?: string;
    questObjective?: string;
    questChapterLabel?: string;
    questStepOptions?: Record<string, QuestStepOption>;
}

export interface FloatingText {
    id: string;
    text: string;
    color: string; // Tailwind class
    icon?: string;
    isCrit?: boolean;
}

export type CombatIntentCategory =
  | 'ATTACK'
  | 'HEAVY_ATTACK'
  | 'SPELL'
  | 'DEBUFF'
  | 'DEFEND'
  | 'HEAL';

export interface EnemyPlannedIntent {
  enemyId: string;
  category: CombatIntentCategory;
  label: string;
  detail: string;
  estimatedDamage?: number;
  targetIds: string[];
  action: AgentAction;
}

export interface CombatState {
    isActive: boolean;
    opponentIds: string[]; 
    allyIds: string[];     
    thinkingAgentId?: string; // ID of the agent currently taking a turn (for UI)
    turnCount: number;
    combatLog: string[];
    vfxQueue: VFXType[]; 
    vfxTimestamp: number;
    victoryData?: {
        xp: number;
        gold: number;
        items: InventoryItem[];
    };
    enemyIntention?: {
        sourceId: string;
        targetIds: string[];
        type: 'harm' | 'help';
    };
    plannedIntents?: Record<string, EnemyPlannedIntent>;
    floatingTexts: Record<string, FloatingText[]>; // Map AgentID -> Texts
    screenShake: boolean; // Trigger global shake
    
    // INITIATIVE SYSTEM
    turnQueue: string[]; // Ordered list of Agent IDs
    currentTurnIndex: number; // Index in turnQueue
}

export interface DiceRollRequest {
    attribute: string;
    modifier: number;
    dc: number;
    onComplete: (roll: number, total: number) => void;
}

export type FontPresetId = 'pixel' | 'fantasy' | 'classic' | 'mono' | 'arcade';
export type ColorThemeId =
  | 'classic'
  | 'hyrule'
  | 'midgar'
  | 'bonfire'
  | 'phantom'
  | 'hollow'
  | 'underworld'
  | 'cybercity'
  | 'pipboy'
  | 'gameboy'
  | 'stardew'
  | 'horizon'
  | 'sorbet'
  | 'aurora'
  | 'blossom'
  | 'opal'
  | 'synthwave'
  | 'afterglow'
  | 'ember'
  | 'supernova'
  | 'riviera';

export type ScreenBackdropId =
  | 'theme_match'
  | 'obsidian_sanctuary'
  | 'crimson_velvet'
  | 'midnight_astral'
  | 'aged_parchment'
  | 'emerald_tavern'
  | 'custom';

export interface GameSettings {
    controlMode: 'swipe' | 'button' | 'hunter';
    eventMode: 'manual' | 'auto';
    diceSpeed?: 'normal' | 'quick';
    isMuted: boolean;
    masterVolume?: number; // 0 - 100 (default 85)
    musicVolume?: number; // 0 - 100 (default 72)
    sfxVolume?: number; // 0 - 100 (default 80)
    ambientVolume?: number; // 0 - 100 (default 70)
    isMusicMuted?: boolean;
    isSfxMuted?: boolean;
    isAmbientMuted?: boolean;
    ambientEnvironmentsEnabled?: boolean;
    ambientCadence?: 'auto' | AmbientCadence;
    combatDucking?: boolean;
    isVibrationEnabled: boolean;
    fontSize: 'normal' | 'large' | 'huge';
    fontFamily?: FontPresetId;
    colorTheme?: ColorThemeId;
    screenBackdrop?: ScreenBackdropId;
    customScreenBackdropUrl?: string;
}

export interface Recipe {
    id?: string;
    name?: string;
    ingredients: string[];
    result: string;
    /** Optional base discovery chance (5-95) when brewing without a recipe scroll (defaults to 30). */
    baseChance?: number;
    /** Optional director note / crafting hint shown in the Alchemist's Formula Book. */
    notes?: string;
}

export type QuestConditionType =
  | 'LOCATION_ID'
  | 'COMPLETED_QUEST_ID'
  | 'MIN_LEVEL'
  | 'MIN_POWER'
  | 'MIN_LOCATION_STABILITY'
  | 'HAS_ITEM'
  | 'HAS_FACTION'
  | 'PRESENT_AGENT_ID';

export interface QuestCondition {
  type: QuestConditionType;
  value: string | number;
}

export interface QuestStarterCard {
  title: string;
  description: string;
  npcName: string;
  targetAgentId?: string;
  locationId?: string;
  icon: string;
  acceptLabel: string;
  refuseLabel: string;
  /** Universal world/NPC/audio/cinematic/location effects applied when the player accepts this quest. */
  acceptEffects?: ActionEffect[];
  /** Universal world/NPC/audio/cinematic/location effects applied when the player refuses this quest. */
  refuseEffects?: ActionEffect[];
}

export interface QuestStepOption {
  id: string;
  label: string;
  /** Optional explicit directional swipe slot (LEFT / RIGHT / UP / DOWN) on the quest step card. */
  slot?: CardSwipeSlot;
  /** Optional gold cost required (and deducted) to choose this quest option. */
  reqGold?: number;
  /** Optional inventory item ID required to choose this quest option. */
  reqItemId?: string;
  nextStepIndex?: number | 'NEXT' | 'COMPLETE';
  nextStepId?: string;
  isCheck?: boolean;
  checkAttribute?: Attribute;
  difficultyClass?: number;
  failureNextStepIndex?: number | 'NEXT' | 'SAME' | 'COMPLETE';
  failureNextStepId?: string;
  failureLog?: string;
  failureHpLoss?: number;
  combatEnemyId?: string;
  /** Controls when combatEnemyId launches combat during a skill check (defaults to 'ALWAYS'). */
  combatTriggerOn?: 'ALWAYS' | 'SUCCESS' | 'FAILURE';
  /** Optional RPG module launched by this quest choice (TRADE, ALCHEMY, CUTSCENE, SKILL_TREE, LEVEL_UP, LORE, SPELLBOOK, INVENTORY, QUEST_JOURNAL, MAP, CAMP_REST, COMBAT, etc.). */
  trigger?: SystemTrigger;
  /** Controls when trigger launches on a skill check (defaults to 'SUCCESS'). */
  triggerOn?: 'ALWAYS' | 'SUCCESS' | 'FAILURE';
  /** Optional Cutscene ID played immediately when this choice resolves. */
  cutsceneId?: string;
  /** Optional Lore item ID opened when trigger is 'LORE'. */
  loreItemId?: string;
  /** Optional inline Lore title opened when trigger is 'LORE'. */
  loreTitle?: string;
  /** Optional inline Lore text opened when trigger is 'LORE'. */
  loreText?: string;
  /** Optional merchant/NPC Agent ID opened when trigger is 'TRADE'. */
  tradePartnerId?: string;
  /** Controls whether the outcome card shows auto modules ('AUTO') or custom director copy ('CUSTOM'). */
  outcomeDisplayMode?: OutcomeDisplayMode;
  /** Custom director outcome text when outcomeDisplayMode is 'CUSTOM'. */
  customOutcomeText?: string;
  /** Universal world/NPC/location/audio/cinematic/quest effects applied when this choice succeeds (or always when not a check). */
  effects?: ActionEffect[];
  /** Universal world/NPC/location/audio/cinematic/quest effects applied when this choice's skill check fails. */
  failureEffects?: ActionEffect[];
  /** Universal outcomes executed when combat triggered by this quest option ends in Victory, Defeat, or Flee. */
  combatVictoryOutcome?: ActionOutcome;
  combatDefeatOutcome?: ActionOutcome;
  combatFleeOutcome?: ActionOutcome;
  goldDelta?: number;
  hpDelta?: number;
  xpDelta?: number;
  rewardItemId?: string;
  resultLog?: string;
  pathId?: string;
  pathLabel?: string;
  branchTag?: string;
  setsQuestFlags?: string[];
  reqQuestFlags?: string[];
  reqNotQuestFlags?: string[];
  worldImpactOverride?: QuestWorldImpact;
  /** Mid-quest devastating or systemic world changes executed immediately when this choice succeeds */
  worldChanges?: StoryWorldChange[];
  rewardBonusGold?: number;
  rewardBonusXp?: number;
  endingTitle?: string;
  endingSummary?: string;
}

export interface QuestStepCard {
  id: string;
  stepNumber: number;
  title: string;
  objective: string;
  description: string;
  interactionType: 'NPC' | 'LOCATION';
  targetName: string;
  /** Optional linked NPC agent ID so TARGET universal effects mutate this exact NPC directly. */
  targetAgentId?: string;
  icon: string;
  backgroundImage?: string;
  pathId?: string;
  pathLabel?: string;
  locationId?: string;
  options: QuestStepOption[];
}

export interface QuestWorldCardOption {
  id: string;
  targetAgentId?: string;
  targetAgentRole?: AgentRole;
  targetFaction?: string;
  activeOnStepIds?: string[];
  reqQuestFlags?: string[];
  reqNotQuestFlags?: string[];
  hintText?: string;
  option: EventOption;
}

export interface QuestWorldImpact {
  worldChanges?: StoryWorldChange[];
  factionDeltas?: Record<string, number>;
  storyFlagsGranted?: string[];
  chronicleTitle?: string;
  chronicleSummary?: string;
}

export interface QuestDefinition {
  id: string;
  title: string;
  summary: string;
  conditions: QuestCondition[];
  starterCard: QuestStarterCard;
  steps: QuestStepCard[];
  worldCardOverrides?: QuestWorldCardOption[];
  rewards: {
    gold: number;
    xp: number;
    itemIds?: string[];
  };
  worldImpact?: QuestWorldImpact;
}

export interface QuestBranchHistoryEntry {
  turn: number;
  source: string;
  summary: string;
  pathLabel?: string;
}

export interface ActiveQuestProgress {
  questId: string;
  currentStepIndex: number;
  currentStepId?: string;
  activePathId?: string;
  activePathLabel?: string;
  visitedStepIds?: string[];
  completedObjectives?: string[];
  questFlags?: string[];
  branchHistory?: QuestBranchHistoryEntry[];
  endingTitle?: string;
  endingSummary?: string;
  startedAt: number;
  lastOutcomeLog?: string;
  isCompleted?: boolean;
}

export interface PlayerQuestState {
  activeQuests: Record<string, ActiveQuestProgress>;
  completedQuestIds: string[];
  focusedQuestId?: string | null;
  refusedQuestIdsThisTurn?: string[];
}

export type NarrativeKind = 'CUTSCENE' | 'CINEMATIC' | 'WRITING' | 'DIRECTOR';

export type NarrativeTriggerType =
  | 'MANUAL'
  | 'ON_NEW_GAME'
  | 'ON_LOCATION_ENTER'
  | 'ON_QUEST_ACCEPT'
  | 'ON_QUEST_COMPLETE';

export interface NarrativeTrigger {
  type: NarrativeTriggerType;
  targetId?: string;
  once?: boolean;
}

export type NarrativeMediaKind = 'IMAGE' | 'VIDEO';
export type NarrativeMediaLayout = 'FRAMED' | 'BACKDROP';

export interface NarrativeMediaAttachment {
  kind: NarrativeMediaKind;
  /** data:image/..., data:video/..., /src/assets/..., or https://... URL */
  url: string;
  /** Optional caption shown beneath a framed photo or video */
  caption?: string;
  /** FRAMED shows the photo/video alongside the text; BACKDROP fills the cinematic stage behind the text */
  layout?: NarrativeMediaLayout;
  /** Video playback loop toggle (defaults to true) */
  loop?: boolean;
  /** Video muted toggle (defaults to true for reliable browser autoplay) */
  muted?: boolean;
}

export type CutsceneActorAnimation =
  | 'FADE_IN'
  | 'SLIDE_LEFT'
  | 'SLIDE_RIGHT'
  | 'SLIDE_UP'
  | 'SLIDE_DOWN'
  | 'ZOOM_IN'
  | 'POP_BOUNCE'
  | 'NONE';

export type CutsceneActorExitAnimation =
  | 'FADE_OUT'
  | 'SLIDE_LEFT'
  | 'SLIDE_RIGHT'
  | 'SLIDE_DOWN'
  | 'ZOOM_OUT'
  | 'NONE';

export type CutsceneActorIdleMotion = 'NONE' | 'BREATHE' | 'FLOAT' | 'PULSE';

export type CutsceneBackgroundTransition =
  | 'FADE'
  | 'ZOOM_IN'
  | 'ZOOM_OUT'
  | 'PAN_LEFT'
  | 'PAN_RIGHT'
  | 'FLASH'
  | 'CUT';

export type CutsceneScreenShake = 'NONE' | 'SUBTLE' | 'HEAVY' | 'QUAKE';
export type CutsceneOverlayTint = 'NONE' | 'NOIR' | 'AMBER' | 'CRIMSON' | 'MIST';
export type CutsceneTextPosition = 'BOTTOM' | 'TOP' | 'CENTER';
export type CutsceneTextAnimation = 'FADE_UP' | 'TYPEWRITER' | 'SLIDE_LEFT' | 'FADE_IN' | 'NONE';

export interface CutsceneActor {
  id: string;
  label: string;
  /** Built-in/pack portrait filename, URL, or uploaded transparent PNG data URI */
  imageUrl: string;
  /** Horizontal anchor on the 16:9 stage (0..100%) */
  x: number;
  /** Vertical anchor on the 16:9 stage (0..100%) */
  y: number;
  /** Relative scale (0.3..2.2, default 1) */
  scale: number;
  /** Stacking layer order (1..20) */
  zIndex: number;
  flipX?: boolean;
  opacity?: number;
  /** Entrance transition style */
  enterAnimation: CutsceneActorAnimation;
  /** Delay in seconds from beat start before this actor appears */
  enterDelaySec: number;
  /** Entrance transition duration in seconds */
  enterDurationSec: number;
  /** Optional time in seconds from beat start when this actor exits (0 or undefined = stays for entire beat) */
  exitAtSec?: number;
  exitAnimation?: CutsceneActorExitAnimation;
  exitDurationSec?: number;
  idleMotion?: CutsceneActorIdleMotion;
}

export interface NarrativeBeat {
  id: string;
  heading: string;
  speaker?: string;
  portrait?: string;
  backgroundImage?: string;
  backgroundTransition?: CutsceneBackgroundTransition;
  screenShake?: CutsceneScreenShake;
  overlayTint?: CutsceneOverlayTint;
  /** Multiple foreground PNG actors staged with independent placement & timed animations */
  actors?: CutsceneActor[];
  /** Optional auto-advance duration in seconds (0 or undefined = manual Next click) */
  durationSec?: number;
  textPosition?: CutsceneTextPosition;
  textAnimation?: CutsceneTextAnimation;
  /** Delay in seconds before dialogue/text animates onto the stage */
  textDelaySec?: number;
  /** Text animation duration in seconds (for typewriter or fade/slide) */
  textDurationSec?: number;
  media?: NarrativeMediaAttachment;
  body: string;
  caption?: string;
}

export type DirectorStepType = 'SEGMENT' | 'DELAY' | 'FADE' | 'SHAKE';
export type DirectorFadeStyle = 'TO_BLACK' | 'FROM_BLACK' | 'TO_AMBER' | 'FLASH';
export type DirectorShakeIntensity = 'SUBTLE' | 'HEAVY' | 'QUAKE';

export interface NarrativeDirectorStep {
  id: string;
  type: DirectorStepType;
  /** Optional ID of an existing NarrativeScene (Cinematic or Writing) to chain */
  sceneId?: string;
  /** Optional inline beat fields when not referencing an existing scene */
  heading?: string;
  speaker?: string;
  portrait?: string;
  backgroundImage?: string;
  media?: NarrativeMediaAttachment;
  body?: string;
  caption?: string;
  /** Duration in seconds (0 on SEGMENT means wait for manual Next click) */
  durationSec: number;
  fadeStyle?: DirectorFadeStyle;
  shakeIntensity?: DirectorShakeIntensity;
  holdCaption?: string;
}

export interface NarrativeScene {
  id: string;
  title: string;
  subtitle?: string;
  kind: NarrativeKind;
  author?: string;
  eraLabel?: string;
  icon?: string;
  backgroundImage?: string;
  summary: string;
  trigger: NarrativeTrigger;
  beats: NarrativeBeat[];
  directorSteps?: NarrativeDirectorStep[];
  autoPlay?: boolean;
}

export type CustomAudioCategory = 'AMBIENT' | 'SFX' | 'MUSIC' | 'VOICE';

export interface CustomAudioAsset {
  id: string;
  name: string;
  category: CustomAudioCategory;
  /** Optional audio slot override (e.g. 'click', 'clash', 'fire', 'woodland_breeze') */
  slotKey?: string;
  mimeType: string;
  dataUrl: string;
  durationSec?: number;
  sizeBytes?: number;
  createdAt: string;
}

export type StoryPackAssetKind =
  | 'portrait'
  | 'background'
  | 'map'
  | 'illustration'
  | 'video'
  | 'sfx'
  | 'ambient'
  | 'music'
  | 'voice';

export interface StoryPackAssetEntry {
  id: string;
  /** Portable relative path inside the published bundle, e.g. assets/images/backgrounds/forest.jpg */
  path: string;
  kind: StoryPackAssetKind;
  mimeType: string;
  label: string;
  origin: 'builtin' | 'custom';
  slotKey?: string;
  /** Original runtime URL or data: URI prior to extraction (not written to zip story.json) */
  sourceUrl?: string;
  sizeBytes?: number;
  /** Present when assets are embedded inside a self-contained JSON export */
  dataUrl?: string;
}

export interface StoryPackAssetSummary {
  photos: number;
  sounds: number;
  videos?: number;
  customPhotos: number;
  customSounds: number;
  customVideos?: number;
  totalAssets: number;
}

export type StoryPackMode = 'COMPLETE_STORY' | 'PATCH';

export interface StoryPackManifest {
  id: string;
  name: string;
  author: string;
  description: string;
  version: string;
  tags: string[];
  mode: StoryPackMode;
  exportedAt: string;
  includesAssets?: boolean;
  photosCount?: number;
  soundsCount?: number;
  videosCount?: number;
  assetsCount?: number;
}

export interface SaveData {
  version: 7;
  profileId?: 'slot_1' | 'slot_2' | 'slot_3';
  agents: Record<string, Agent>;
  worldNodes: Record<string, WorldNode>;
  logs: GameLogEntry[];
  playerAgentId: string;
  combatState: CombatState;
  gameSettings: GameSettings;
  turnCount: number;
  timestamp: number;
  questState: PlayerQuestState;
  storyFlags?: string[];
  factionStandings: Record<string, number>;
  worldVariables?: Record<string, VariableValue>;
  seenNarrativeIds?: string[];
  realmChronicle: RealmChronicleEntry[];
  resourceNpcLastGatheredTurn: Record<string, number>;
  deadAgentIds?: string[];
  destroyedFactionIds?: string[];
  hasSeenIntro?: boolean;
}

export type SkillTreeCostRule = 'ANY_ONE' | 'ALL_REQUIRED';

export type SkillUpgradePaymentMethod = 'SKILL_POINTS' | 'XP' | 'ITEMS' | 'ALL_REQUIRED';

export interface SkillTreeItemCost {
  itemId: string;
  quantity: number;
}

export interface SkillTreeStatBonuses {
  str?: number;
  dex?: number;
  con?: number;
  int?: number;
  wis?: number;
  cha?: number;
  maxHp?: number;
  maxMana?: number;
  maxStamina?: number;
  ac?: number;
}

export interface SkillTreeBranch {
  id: string;
  name: string;
  tagline: string;
  accentColor: string;
  icon: string;
}

export interface SkillTreeNode {
  id: string;
  branchId: string;
  title: string;
  description: string;
  icon: string;
  /** Vertical progression tier (0 = root, 1..4 = deeper tiers) */
  tier: number;
  /** Horizontal slot within the branch or grid (0..2) */
  column: number;
  maxRank: number;
  minLevel?: number;
  prerequisiteNodeIds: string[];
  /**
   * ANY_ONE: Player may choose any ONE enabled & configured cost (Skill Points OR XP OR Item(s)).
   * ALL_REQUIRED: Player must pay all enabled & configured costs together (e.g. 1 Skill Point + 1 Tablet, or solely 1 Tablet if SP/XP cost is 0).
   */
  upgradeRule: SkillTreeCostRule;
  skillPointCost?: number;
  xpCost?: number;
  itemCosts?: SkillTreeItemCost[];
  bonuses: SkillTreeStatBonuses;
  unlockAbilityId?: string;
  unlockSpellId?: string;
  bonusGold?: number;
  storyFlagGranted?: string;
}

export interface SkillTreeConfig {
  id: string;
  title: string;
  subtitle: string;
  /** Allow nodes with skillPointCost > 0 to be upgraded via Level-Up Skill Points */
  allowSkillPointUpgrade: boolean;
  /** Skill points awarded on every hero Level Up */
  pointsPerLevel: number;
  /** Starting Skill Points granted to a new hero */
  startingSkillPoints: number;
  /** Allow nodes with xpCost > 0 to be upgraded by spending XP directly */
  allowXpUpgrade: boolean;
  /** Allow nodes with itemCosts to be upgraded by consuming items from inventory */
  allowItemUpgrade: boolean;
  branches: SkillTreeBranch[];
  nodes: SkillTreeNode[];
}



