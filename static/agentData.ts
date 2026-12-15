import { Agent } from '../types';
import { INITIAL_STATS } from './characterData';
import { SPELLS } from './spellData';
import { MOB_TEMPLATES } from './mobData';

export const INITIAL_PLAYER: Agent = {
  id: 'player',
  name: 'Valerius',
  type: 'PLAYER',
  role: 'HERO',
  level: 1,
  icon: 'valerius.png',
  locationId: 'crossroads',
  gold: 45,
  power: 14,
  stats: { ...INITIAL_STATS },
  inventory: [
    { itemId: 'weathered_notebook', quantity: 1 },
    { itemId: 'ancient_chronicle', quantity: 1 },
    { itemId: 'potion_heal_minor', quantity: 1 },
    { itemId: 'potion_mana_minor', quantity: 1 },
    { itemId: 'red_herb', quantity: 1 },
    { itemId: 'blue_herb', quantity: 1 },
    { itemId: 'spring_water', quantity: 1 }
  ],
  equipment: {
    mainHand: 'rusty_sword',
    body: 'leather_armor',
    offHand: 'wooden_shield'
  },
  activeBuffs: [],
  knownSpells: [SPELLS.FIRE_BOLT, SPELLS.RAY_OF_FROST, SPELLS.MINOR_HEAL, SPELLS.MAGIC_MISSILE],
  knownAbilities: ['quick_slash', 'shield_bash', 'second_wind'],
  resistances: [],
  weaknesses: [],
  factions: ['ADVENTURERS', 'KINGDOM'],
  relationships: [],
  questIds: []
};

export const NPC_ORC_GRUNT: Agent = {
  ...MOB_TEMPLATES['mob_orc_raider'],
  id: 'npc_orc_grunt',
  name: 'Orc Vanguard'
};

export const BOSS_WARLORD: Agent = {
  id: 'boss_warlord',
  name: 'Warlord Grok',
  type: 'MONSTER',
  role: 'BOSS',
  level: 5,
  icon: 'orc_warlord.png',
  locationId: 'obsidian_gate',
  gold: 300,
  power: 55,
  stats: {
    name: 'Warlord Grok',
    class: 'Warlord',
    level: 5,
    hp: 58, maxHp: 58,
    mana: 20, maxMana: 20,
    stamina: 20, maxStamina: 20,
    concentration: 1, maxConcentration: 1,
    ac: 14,
    xp: 300, maxXp: 500,
    str: 15, dex: 12, con: 14, int: 10, wis: 12, cha: 14
  },
  inventory: [
    { itemId: 'boss_trophy', quantity: 1 },
    { itemId: 'iron_greatsword', quantity: 1 },
    { itemId: 'potion_heal', quantity: 2 }
  ],
  equipment: {
    mainHand: 'iron_greatsword',
    body: 'leather_armor'
  },
  activeBuffs: [],
  knownSpells: [],
  knownAbilities: ['heavy_blow', 'cleave'],
  resistances: ['fire', 'poison'],
  weaknesses: ['radiant'],
  factions: ['HORDE'],
  relationships: [],
  questIds: [],
  variables: {
    relation: -75,
    trust: 0,
    fear: 5,
    debt: 0,
    mood: 'hostile',
    timesMet: 0,
    respectForHero: 0,
  },
};

export const NPC_KING_ALARIC: Agent = {
  id: 'npc_king_alaric',
  name: 'High King Alaric',
  type: 'NPC',
  role: 'LEADER',
  level: 6,
  icon: 'king_alaric.png',
  locationId: 'alerion',
  gold: 800,
  power: 60,
  stats: {
    name: 'High King Alaric',
    class: 'Monarch',
    level: 6,
    hp: 75, maxHp: 75,
    mana: 30, maxMana: 30,
    stamina: 20, maxStamina: 20,
    concentration: 1, maxConcentration: 1,
    ac: 15,
    xp: 250, maxXp: 500,
    str: 15, dex: 12, con: 15, int: 14, wis: 14, cha: 18
  },
  inventory: [
    { itemId: 'potion_heal_greater', quantity: 2 },
    { itemId: 'iron_greatsword', quantity: 1 }
  ],
  equipment: {
    mainHand: 'iron_greatsword'
  },
  activeBuffs: [],
  knownSpells: [SPELLS.SHIELD_OF_FAITH],
  knownAbilities: ['heavy_blow'],
  resistances: ['radiant'],
  weaknesses: [],
  factions: ['KINGDOM'],
  relationships: [],
  questIds: [],
  variables: {
    relation: 18,
    trust: 25,
    fear: 0,
    debt: 0,
    mood: 'measured',
    timesMet: 0,
    royalFavor: 1,
  },
};

const spawnCardMob = (templateId: string, instanceId: string, locationId: string, customName?: string): Agent => {
  const base = MOB_TEMPLATES[templateId] || MOB_TEMPLATES['mob_goblin_scavenger'];
  return {
    ...base,
    id: instanceId,
    name: customName || base.name,
    locationId,
    stats: { ...base.stats, name: customName || base.name },
    inventory: base.inventory.map(i => ({ ...i })),
    equipment: { ...base.equipment },
    activeBuffs: []
  };
};

export const INITIAL_AGENTS: Record<string, Agent> = {
  'player': INITIAL_PLAYER,
  'boss_warlord': BOSS_WARLORD,
  'npc_king_alaric': NPC_KING_ALARIC,

  // --- CITIES ---
  'city_ironhold': {
    id: 'city_ironhold',
    name: 'Ironhold Citadel',
    type: 'CITY',
    role: 'LEADER',
    level: 8,
    icon: 'crest_ironhold.png',
    locationId: 'ironhold',
    gold: 1500,
    power: 90,
    stats: {
      name: 'Ironhold Citadel', class: 'Fortress', level: 8,
      hp: 250, maxHp: 250, mana: 0, maxMana: 0, stamina: 50, maxStamina: 50,
      concentration: 1, maxConcentration: 1, ac: 18, xp: 0, maxXp: 1000,
      str: 20, dex: 8, con: 20, int: 12, wis: 14, cha: 14
    },
    inventory: [
      { itemId: 'iron_ingot', quantity: 15 },
      { itemId: 'obsidian_shard', quantity: 6 },
      { itemId: 'timber_log', quantity: 6 },
      { itemId: 'dwarven_ale', quantity: 8 },
      { itemId: 'warhammer', quantity: 2 },
      { itemId: 'iron_greatsword', quantity: 2 },
      { itemId: 'wooden_shield', quantity: 4 },
      { itemId: 'leather_armor', quantity: 4 }
    ],
    equipment: {},
    activeBuffs: [],
    knownSpells: [],
    knownAbilities: [],
    resistances: ['physical'],
    weaknesses: [],
    factions: ['DWARVES', 'KINGDOM'],
    relationships: [],
    questIds: [],
    tradeConfig: { buys: ['RESOURCE', 'CONSUMABLE', 'WEAPON', 'ARMOR'], sells: ['RESOURCE', 'LUXURY', 'WEAPON', 'ARMOR'] }
  },
  'city_alerion': {
    id: 'city_alerion',
    name: 'Royal City of Alerion',
    type: 'CITY',
    role: 'LEADER',
    level: 8,
    icon: 'crest_alerion.png',
    locationId: 'alerion',
    gold: 2000,
    power: 95,
    stats: {
      name: 'Royal City of Alerion', class: 'Capital', level: 8,
      hp: 250, maxHp: 250, mana: 50, maxMana: 50, stamina: 50, maxStamina: 50,
      concentration: 1, maxConcentration: 1, ac: 17, xp: 0, maxXp: 1000,
      str: 18, dex: 12, con: 20, int: 16, wis: 16, cha: 18
    },
    inventory: [
      { itemId: 'grain', quantity: 25 },
      { itemId: 'potion_heal_minor', quantity: 8 },
      { itemId: 'potion_heal', quantity: 4 },
      { itemId: 'rusty_sword', quantity: 3 },
      { itemId: 'shortbow', quantity: 3 }
    ],
    equipment: {},
    activeBuffs: [],
    knownSpells: [],
    knownAbilities: [],
    resistances: [],
    weaknesses: [],
    factions: ['KINGDOM'],
    relationships: [],
    questIds: [],
    tradeConfig: { buys: ['RESOURCE', 'LUXURY', 'QUEST', 'WEAPON', 'ARMOR'], sells: ['CONSUMABLE', 'RESOURCE', 'WEAPON', 'ARMOR'] }
  },
  'city_eldoria': {
    id: 'city_eldoria',
    name: 'Sanctuary of Eldoria',
    type: 'CITY',
    role: 'LEADER',
    level: 8,
    icon: 'crest_eldoria.png',
    locationId: 'eldoria',
    gold: 1600,
    power: 85,
    stats: {
      name: 'Sanctuary of Eldoria', class: 'Sanctuary', level: 8,
      hp: 220, maxHp: 220, mana: 100, maxMana: 100, stamina: 40, maxStamina: 40,
      concentration: 1, maxConcentration: 1, ac: 17, xp: 0, maxXp: 1000,
      str: 14, dex: 18, con: 16, int: 20, wis: 20, cha: 18
    },
    inventory: [
      { itemId: 'elven_silk', quantity: 6 },
      { itemId: 'mana_crystal', quantity: 5 },
      { itemId: 'moon_petal', quantity: 8 },
      { itemId: 'potion_mana_minor', quantity: 8 },
      { itemId: 'potion_mana', quantity: 4 }
    ],
    equipment: {},
    activeBuffs: [],
    knownSpells: [],
    knownAbilities: [],
    resistances: ['fire', 'cold', 'lightning'],
    weaknesses: [],
    factions: ['ELVES'],
    relationships: [],
    questIds: [],
    tradeConfig: { buys: ['RESOURCE', 'LUXURY', 'CONSUMABLE'], sells: ['RESOURCE', 'LUXURY', 'CONSUMABLE'] }
  },

  // --- NPCS & MERCHANTS ---
  'npc_merchant_eldric': {
    id: 'npc_merchant_eldric',
    name: 'Merchant Eldric',
    type: 'NPC',
    role: 'MERCHANT',
    level: 3,
    icon: 'npc_eldric.png',
    locationId: 'crossroads',
    gold: 450,
    power: 18,
    stats: {
      name: 'Merchant Eldric', class: 'Trader', level: 3,
      hp: 28, maxHp: 28, mana: 10, maxMana: 10, stamina: 12, maxStamina: 12,
      concentration: 1, maxConcentration: 1, ac: 12, xp: 50, maxXp: 100,
      str: 11, dex: 12, con: 12, int: 15, wis: 12, cha: 16
    },
    inventory: [
      { itemId: 'potion_heal_minor', quantity: 6 },
      { itemId: 'potion_mana_minor', quantity: 5 },
      { itemId: 'potion_strength', quantity: 2 },
      { itemId: 'timber_log', quantity: 5 },
      { itemId: 'iron_ingot', quantity: 4 },
      { itemId: 'grain', quantity: 6 },
      { itemId: 'fresh_fish', quantity: 4 },
      { itemId: 'iron_greatsword', quantity: 1 },
      { itemId: 'warhammer', quantity: 1 },
      { itemId: 'shortbow', quantity: 2 },
      { itemId: 'leather_armor', quantity: 2 }
    ],
    equipment: { mainHand: 'dagger', body: 'leather_armor' },
    activeBuffs: [],
    knownSpells: [],
    knownAbilities: ['quick_slash'],
    resistances: [],
    weaknesses: [],
    factions: ['MERCHANTS', 'KINGDOM'],
    relationships: [],
    questIds: [],
    tradeConfig: { buys: ['RESOURCE', 'CONSUMABLE', 'WEAPON', 'ARMOR', 'QUEST', 'LUXURY'], sells: ['CONSUMABLE', 'WEAPON', 'ARMOR', 'RESOURCE'] },
    dialogues: [
      'Finest wares in the realm—care to trade?',
      'Bandits have made the Highhaven roads perilous, so steel and healing draughts are in high demand.',
      'Bring me iron ore or fresh timber and I will pay honest coin.'
    ],
    variables: {
      relation: 12,
      trust: 22,
      fear: 5,
      debt: 0,
      mood: 'eager',
      timesMet: 0,
      favorsOwed: 0,
      vipAccess: false,
    }
  },
  'npc_alchemist_elara': {
    id: 'npc_alchemist_elara',
    name: 'Alchemist Elara',
    type: 'NPC',
    role: 'ALCHEMIST',
    level: 4,
    icon: 'npc_elara.png',
    locationId: 'crossroads',
    gold: 380,
    power: 24,
    stats: {
      name: 'Alchemist Elara', class: 'Apothecary', level: 4,
      hp: 30, maxHp: 30, mana: 35, maxMana: 35, stamina: 10, maxStamina: 10,
      concentration: 1, maxConcentration: 1, ac: 12, xp: 75, maxXp: 100,
      str: 9, dex: 13, con: 12, int: 15, wis: 14, cha: 15
    },
    inventory: [
      { itemId: 'red_herb', quantity: 8 },
      { itemId: 'blue_herb', quantity: 8 },
      { itemId: 'moon_petal', quantity: 3 },
      { itemId: 'spring_water', quantity: 6 },
      { itemId: 'potion_heal', quantity: 4 },
      { itemId: 'potion_mana', quantity: 4 },
      { itemId: 'alchemist_fire', quantity: 3 },
      { itemId: 'acid_vial', quantity: 3 }
    ],
    equipment: { mainHand: 'dagger' },
    activeBuffs: [],
    knownSpells: [SPELLS.MINOR_HEAL, SPELLS.FIRE_BOLT],
    knownAbilities: [],
    resistances: ['poison', 'fire'],
    weaknesses: [],
    factions: ['MAGES', 'MERCHANTS'],
    relationships: [],
    questIds: [],
    tradeConfig: { buys: ['RESOURCE', 'CONSUMABLE'], sells: ['RESOURCE', 'CONSUMABLE'] },
    dialogues: [
      'Potions, elixirs, and rare reagents—what do you seek?',
      'Bloodroot and spring water mend flesh, while moonbell restores arcane focus.',
      'Feel free to use my alembic if you have gathered fresh herbs.'
    ],
    variables: {
      relation: 10,
      trust: 20,
      fear: 5,
      debt: 0,
      mood: 'calm',
      timesMet: 0,
      notesShared: 0,
      secretFormula: false,
    }
  },
  'npc_guard_gorim': {
    id: 'npc_guard_gorim',
    name: 'Captain Gorim',
    type: 'NPC',
    role: 'GUARD',
    level: 4,
    icon: 'npc_gorim.png',
    locationId: 'ironhold',
    gold: 110,
    power: 32,
    stats: {
      name: 'Captain Gorim', class: 'Sentinel', level: 4,
      hp: 45, maxHp: 45, mana: 0, maxMana: 0, stamina: 16, maxStamina: 16,
      concentration: 1, maxConcentration: 1, ac: 15, xp: 90, maxXp: 100,
      str: 14, dex: 11, con: 14, int: 10, wis: 12, cha: 12
    },
    inventory: [
      { itemId: 'potion_heal', quantity: 2 },
      { itemId: 'dwarven_ale', quantity: 2 }
    ],
    equipment: { mainHand: 'warhammer', offHand: 'wooden_shield', body: 'leather_armor' },
    activeBuffs: [],
    knownSpells: [],
    knownAbilities: ['heavy_blow', 'shield_bash'],
    resistances: [],
    weaknesses: [],
    factions: ['DWARVES', 'KINGDOM'],
    relationships: [],
    questIds: [],
    dialogues: [
      'Halt, traveler! State your business at the gates of Ironhold.',
      'Orc raiders from Frostwind Pass have been testing our outer patrols.',
      'Keep your blade sheathed inside the citadel walls and we will have no trouble.'
    ],
    variables: {
      relation: 5,
      trust: 15,
      fear: 0,
      debt: 0,
      mood: 'vigilant',
      timesMet: 0,
      patrolPass: false,
      bribesTaken: 0,
    }
  },
  'npc_trader_silas': {
    id: 'npc_trader_silas',
    name: 'Silas the Broker',
    type: 'NPC',
    role: 'MERCHANT',
    level: 4,
    icon: 'npc_silas.png',
    locationId: 'alerion',
    gold: 600,
    power: 22,
    stats: {
      name: 'Silas the Broker', class: 'Merchant', level: 4,
      hp: 30, maxHp: 30, mana: 15, maxMana: 15, stamina: 12, maxStamina: 12,
      concentration: 1, maxConcentration: 1, ac: 12, xp: 60, maxXp: 100,
      str: 10, dex: 13, con: 12, int: 14, wis: 12, cha: 17
    },
    inventory: [
      { itemId: 'elven_silk', quantity: 4 },
      { itemId: 'dwarven_ale', quantity: 5 },
      { itemId: 'mana_crystal', quantity: 2 },
      { itemId: 'timber_log', quantity: 4 },
      { itemId: 'potion_stoneskin', quantity: 3 },
      { itemId: 'potion_speed', quantity: 3 },
      { itemId: 'holy_water', quantity: 3 }
    ],
    equipment: { mainHand: 'dagger', body: 'leather_armor' },
    activeBuffs: [],
    knownSpells: [],
    knownAbilities: ['quick_slash'],
    resistances: [],
    weaknesses: [],
    factions: ['MERCHANTS'],
    relationships: [],
    questIds: [],
    tradeConfig: { buys: ['LUXURY', 'RESOURCE', 'QUEST', 'WEAPON', 'ARMOR'], sells: ['LUXURY', 'CONSUMABLE', 'WEAPON'] },
    dialogues: [
      'Everything in Alerion has a price—from desert silk to royal secrets.',
      'Timber is scarce under the scorching sun; bring me logs from Whispering Woods for a handsome margin.',
      'Care to inspect my private caravan stock?'
    ],
    variables: {
      relation: 8,
      trust: 15,
      fear: 5,
      debt: 0,
      mood: 'measured',
      timesMet: 0,
      favorsOwed: 0,
      blackMarketAccess: false,
    }
  },

  // --- WORLD FACILITIES & LANDMARKS ---
  'fac_temple_sun': {
    id: 'fac_temple_sun',
    name: 'Shrine of the Sun',
    type: 'NPC',
    role: 'TEMPLE',
    level: 1,
    icon: 'temple_sun.png',
    locationId: 'crossroads',
    gold: 0,
    power: 10,
    stats: {
      name: 'Shrine of the Sun', class: 'Sanctuary', level: 1,
      hp: 500, maxHp: 500, mana: 100, maxMana: 100, stamina: 0, maxStamina: 0,
      concentration: 1, maxConcentration: 1, ac: 25, xp: 0, maxXp: 100,
      str: 10, dex: 10, con: 20, int: 16, wis: 20, cha: 16
    },
    inventory: [],
    equipment: {},
    activeBuffs: [],
    knownSpells: [],
    knownAbilities: [],
    resistances: [],
    weaknesses: [],
    factions: ['KINGDOM'],
    relationships: [],
    questIds: [],
    dialogues: [
      'Warm golden light radiates from the ancient stone altar.',
      'Wayfarers who kneel here find their wounds mended and their spirits steadied.',
      'Faint sun-runes hum along the weathered pillars, warding the crossroads.'
    ]
  },
  'fac_deep_mine': {
    id: 'fac_deep_mine',
    name: 'Ironhold Deep Vein',
    type: 'RESOURCE_NPC',
    role: 'MINE',
    level: 1,
    icon: 'mine_entrance.png',
    locationId: 'miners_path',
    gold: 0,
    power: 10,
    stats: {
      name: 'Ironhold Deep Vein', class: 'Resource', level: 1,
      hp: 500, maxHp: 500, mana: 0, maxMana: 0, stamina: 0, maxStamina: 0,
      concentration: 1, maxConcentration: 1, ac: 25, xp: 0, maxXp: 100,
      str: 20, dex: 10, con: 20, int: 10, wis: 10, cha: 10
    },
    inventory: [],
    equipment: {},
    activeBuffs: [],
    knownSpells: [],
    knownAbilities: [],
    resistances: [],
    weaknesses: [],
    factions: ['DWARVES'],
    relationships: [],
    questIds: [],
    resourceConfig: {
      yieldItems: ['iron_ingot', 'obsidian_shard'],
      minAmount: 1,
      maxAmount: 3,
      cooldownTurns: 1,
      scalingStat: 'str',
      gatherLabel: 'Mine Ore'
    }
  },
  'fac_imperial_farm': {
    id: 'fac_imperial_farm',
    name: 'Golden Harveststead',
    type: 'RESOURCE_NPC',
    role: 'FARM',
    level: 1,
    icon: 'farm_barn.png',
    locationId: 'farm_fields',
    gold: 0,
    power: 10,
    stats: {
      name: 'Golden Harveststead', class: 'Resource', level: 1,
      hp: 500, maxHp: 500, mana: 0, maxMana: 0, stamina: 0, maxStamina: 0,
      concentration: 1, maxConcentration: 1, ac: 25, xp: 0, maxXp: 100,
      str: 10, dex: 10, con: 20, int: 10, wis: 14, cha: 10
    },
    inventory: [],
    equipment: {},
    activeBuffs: [],
    knownSpells: [],
    knownAbilities: [],
    resistances: [],
    weaknesses: [],
    factions: ['KINGDOM'],
    relationships: [],
    questIds: [],
    resourceConfig: {
      yieldItems: ['grain', 'red_herb', 'blue_herb'],
      minAmount: 2,
      maxAmount: 4,
      cooldownTurns: 1,
      scalingStat: 'str',
      gatherLabel: 'Harvest Crops & Herbs'
    }
  },
  'fac_woodcutting_station': {
    id: 'fac_woodcutting_station',
    name: 'Whispering Timber Camp',
    type: 'RESOURCE_NPC',
    role: 'NONE',
    level: 1,
    icon: 'woodcutting.png',
    locationId: 'whispering_woods',
    gold: 0,
    power: 10,
    stats: {
      name: 'Whispering Timber Camp', class: 'Resource', level: 1,
      hp: 500, maxHp: 500, mana: 0, maxMana: 0, stamina: 0, maxStamina: 0,
      concentration: 1, maxConcentration: 1, ac: 25, xp: 0, maxXp: 100,
      str: 14, dex: 10, con: 20, int: 10, wis: 12, cha: 10
    },
    inventory: [],
    equipment: {},
    activeBuffs: [],
    knownSpells: [],
    knownAbilities: [],
    resistances: [],
    weaknesses: [],
    factions: ['ELVES'],
    relationships: [],
    questIds: [],
    resourceConfig: {
      yieldItems: ['timber_log', 'moon_petal'],
      minAmount: 1,
      maxAmount: 3,
      cooldownTurns: 1,
      scalingStat: 'str',
      gatherLabel: 'Chop Timber'
    }
  },
  'fac_fishing_pond': {
    id: 'fac_fishing_pond',
    name: 'Silverlake Fishing Weir',
    type: 'RESOURCE_NPC',
    role: 'NONE',
    level: 1,
    icon: 'fishing.png',
    locationId: 'silverlake',
    gold: 0,
    power: 10,
    stats: {
      name: 'Silverlake Fishing Weir', class: 'Resource', level: 1,
      hp: 500, maxHp: 500, mana: 0, maxMana: 0, stamina: 0, maxStamina: 0,
      concentration: 1, maxConcentration: 1, ac: 25, xp: 0, maxXp: 100,
      str: 10, dex: 14, con: 18, int: 10, wis: 14, cha: 10
    },
    inventory: [],
    equipment: {},
    activeBuffs: [],
    knownSpells: [],
    knownAbilities: [],
    resistances: [],
    weaknesses: [],
    factions: ['NEUTRAL'],
    relationships: [],
    questIds: [],
    resourceConfig: {
      yieldItems: ['fresh_fish', 'spring_water'],
      minAmount: 1,
      maxAmount: 3,
      cooldownTurns: 1,
      scalingStat: 'str',
      gatherLabel: 'Cast Line & Catch'
    }
  },
  'fac_arcane_tower': {
    id: 'fac_arcane_tower',
    name: 'Starlight Spire',
    type: 'NPC',
    role: 'TOWER',
    level: 1,
    icon: 'tower_magic.png',
    locationId: 'eldoria',
    gold: 0,
    power: 20,
    stats: {
      name: 'Starlight Spire', class: 'Sanctum', level: 1,
      hp: 500, maxHp: 500, mana: 200, maxMana: 200, stamina: 0, maxStamina: 0,
      concentration: 1, maxConcentration: 1, ac: 25, xp: 0, maxXp: 100,
      str: 10, dex: 10, con: 20, int: 20, wis: 20, cha: 16
    },
    inventory: [],
    equipment: {},
    activeBuffs: [],
    knownSpells: [],
    knownAbilities: [],
    resistances: [],
    weaknesses: [],
    factions: ['MAGES', 'ELVES'],
    relationships: [],
    questIds: [],
    dialogues: [
      'Ancient grimoires and celestial charts hum with ley-line energy inside the spire.',
      'Those who study the star-scrolls here awaken deeper arcane mastery.',
      'Beyond the northern ridge lies the Obsidian Gate—prepare well before marching there.'
    ]
  },

  // --- SEEDED MONSTER CARDS ACROSS EVERY LOCATION ---
  'mob_crossroads_goblin': spawnCardMob('mob_goblin_scavenger', 'mob_crossroads_goblin', 'crossroads', 'Roadside Goblin Raider'),
  'mob_crossroads_bandit': spawnCardMob('mob_bandit_cutthroat', 'mob_crossroads_bandit', 'crossroads', 'Crossroads Cutthroat'),
  'mob_miners_goblin': spawnCardMob('mob_goblin_scavenger', 'mob_miners_goblin', 'miners_path', 'Mine-Shaft Goblin'),
  'mob_miners_wolf': spawnCardMob('mob_wolf', 'mob_miners_wolf', 'miners_path', 'Crag Timber Wolf'),
  'mob_farm_bandit': spawnCardMob('mob_bandit_cutthroat', 'mob_farm_bandit', 'farm_fields', 'Grain-Thief Outlaw'),
  'mob_farm_goblin': spawnCardMob('mob_goblin_scavenger', 'mob_farm_goblin', 'farm_fields', 'Field Scavenger'),
  'mob_woods_wolf': spawnCardMob('mob_wolf', 'mob_woods_wolf', 'whispering_woods', 'Alpha Dire Wolf'),
  'mob_woods_goblin': spawnCardMob('mob_goblin_scavenger', 'mob_woods_goblin', 'whispering_woods', 'Bramble Goblin'),
  'mob_lake_specter': spawnCardMob('mob_specter', 'mob_lake_specter', 'silverlake', 'Silverlake Wraith'),
  'mob_lake_bandit': spawnCardMob('mob_bandit_cutthroat', 'mob_lake_bandit', 'silverlake', 'River Marauder'),
  'mob_highpass_orc': spawnCardMob('mob_orc_raider', 'mob_highpass_orc', 'highpass', 'Highpass Orc Raider'),
  'mob_highpass_wolf': spawnCardMob('mob_wolf', 'mob_highpass_wolf', 'highpass', 'Frost-Pelt Wolf'),
  'mob_cavern_crawler_1': spawnCardMob('mob_cavern_crawler', 'mob_cavern_crawler_1', 'obsidian_gate', 'Cavern Crawler'),
  'mob_oakhaven_bandit': spawnCardMob('mob_bandit_cutthroat', 'mob_oakhaven_bandit', 'oakhaven_town', 'Alleyway Cutthroat'),
  'mob_millbrook_bandit': spawnCardMob('mob_bandit_cutthroat', 'mob_millbrook_bandit', 'millbrook_town', 'Millbrook Highwayman'),

  // --- NEW CITY & TOWN HUBS AND NPCS ---
  'city_highhaven': {
    id: 'city_highhaven',
    name: 'Highhaven Grand Bazaar',
    type: 'CITY',
    role: 'LEADER',
    level: 8,
    icon: 'crest_alerion.png',
    locationId: 'highhaven_city',
    gold: 2400,
    power: 95,
    stats: {
      name: 'Highhaven Grand Bazaar', class: 'Royal Capital', level: 8,
      hp: 260, maxHp: 260, mana: 60, maxMana: 60, stamina: 50, maxStamina: 50,
      concentration: 1, maxConcentration: 1, ac: 18, xp: 0, maxXp: 1000,
      str: 18, dex: 14, con: 20, int: 16, wis: 16, cha: 18
    },
    inventory: [
      { itemId: 'iron_greatsword', quantity: 3 },
      { itemId: 'warhammer', quantity: 3 },
      { itemId: 'leather_armor', quantity: 4 },
      { itemId: 'potion_heal', quantity: 6 },
      { itemId: 'potion_mana', quantity: 6 },
      { itemId: 'elven_silk', quantity: 4 }
    ],
    equipment: {},
    activeBuffs: [],
    knownSpells: [],
    knownAbilities: [],
    resistances: [],
    weaknesses: [],
    factions: ['KINGDOM'],
    relationships: [],
    questIds: [],
    tradeConfig: { buys: ['RESOURCE', 'LUXURY', 'QUEST', 'WEAPON', 'ARMOR'], sells: ['CONSUMABLE', 'RESOURCE', 'WEAPON', 'ARMOR', 'LUXURY'] }
  },
  'town_oakhaven': {
    id: 'town_oakhaven',
    name: 'Oakhaven Market Square',
    type: 'CITY',
    role: 'MERCHANT',
    level: 4,
    icon: 'npc_eldric.png',
    locationId: 'oakhaven_town',
    gold: 950,
    power: 45,
    stats: {
      name: 'Oakhaven Market Square', class: 'Market Town', level: 4,
      hp: 140, maxHp: 140, mana: 20, maxMana: 20, stamina: 30, maxStamina: 30,
      concentration: 1, maxConcentration: 1, ac: 15, xp: 0, maxXp: 500,
      str: 14, dex: 14, con: 16, int: 14, wis: 14, cha: 16
    },
    inventory: [
      { itemId: 'grain', quantity: 15 },
      { itemId: 'dwarven_ale', quantity: 10 },
      { itemId: 'potion_heal_minor', quantity: 8 },
      { itemId: 'shortbow', quantity: 2 },
      { itemId: 'wooden_shield', quantity: 3 }
    ],
    equipment: {},
    activeBuffs: [],
    knownSpells: [],
    knownAbilities: [],
    resistances: [],
    weaknesses: [],
    factions: ['KINGDOM', 'MERCHANTS'],
    relationships: [],
    questIds: [],
    tradeConfig: { buys: ['RESOURCE', 'CONSUMABLE', 'WEAPON', 'ARMOR'], sells: ['CONSUMABLE', 'RESOURCE', 'WEAPON', 'ARMOR'] }
  },
  'town_millbrook': {
    id: 'town_millbrook',
    name: 'Millbrook Trading Post',
    type: 'CITY',
    role: 'MERCHANT',
    level: 4,
    icon: 'farm_barn.png',
    locationId: 'millbrook_town',
    gold: 820,
    power: 40,
    stats: {
      name: 'Millbrook Trading Post', class: 'River Town', level: 4,
      hp: 130, maxHp: 130, mana: 20, maxMana: 20, stamina: 30, maxStamina: 30,
      concentration: 1, maxConcentration: 1, ac: 14, xp: 0, maxXp: 500,
      str: 13, dex: 14, con: 15, int: 14, wis: 15, cha: 15
    },
    inventory: [
      { itemId: 'grain', quantity: 20 },
      { itemId: 'red_herb', quantity: 10 },
      { itemId: 'blue_herb', quantity: 10 },
      { itemId: 'spring_water', quantity: 10 },
      { itemId: 'potion_heal_minor', quantity: 6 }
    ],
    equipment: {},
    activeBuffs: [],
    knownSpells: [],
    knownAbilities: [],
    resistances: [],
    weaknesses: [],
    factions: ['KINGDOM'],
    relationships: [],
    questIds: [],
    tradeConfig: { buys: ['RESOURCE', 'CONSUMABLE'], sells: ['RESOURCE', 'CONSUMABLE'] }
  },
  'npc_innkeeper_bram': {
    id: 'npc_innkeeper_bram',
    name: 'Innkeeper Bram',
    type: 'NPC',
    role: 'MERCHANT',
    level: 3,
    icon: 'npc_bram.png',
    locationId: 'oakhaven_town',
    gold: 400,
    power: 20,
    stats: {
      name: 'Innkeeper Bram', class: 'Tavern Keeper', level: 3,
      hp: 30, maxHp: 30, mana: 10, maxMana: 10, stamina: 14, maxStamina: 14,
      concentration: 1, maxConcentration: 1, ac: 12, xp: 50, maxXp: 100,
      str: 12, dex: 12, con: 13, int: 13, wis: 12, cha: 16
    },
    inventory: [
      { itemId: 'dwarven_ale', quantity: 12 },
      { itemId: 'potion_heal_minor', quantity: 6 },
      { itemId: 'grain', quantity: 8 },
      { itemId: 'fresh_fish', quantity: 6 },
      { itemId: 'timber_log', quantity: 4 }
    ],
    equipment: { mainHand: 'dagger' },
    activeBuffs: [],
    knownSpells: [],
    knownAbilities: ['quick_slash'],
    resistances: [],
    weaknesses: [],
    factions: ['MERCHANTS', 'KINGDOM'],
    relationships: [],
    questIds: [],
    tradeConfig: { buys: ['RESOURCE', 'CONSUMABLE', 'LUXURY'], sells: ['CONSUMABLE', 'LUXURY', 'RESOURCE'] },
    dialogues: [
      'Pull up a stool by the hearth! Cold Dwarven Ale and fresh river trout on tap.',
      'Travelers from Whispering Woods say the wolves have grown bold since the raiders stirred.',
      'If you have spare grain or fish, I am buying for the tavern kitchen.'
    ]
  },
  'npc_watch_captain_varn': {
    id: 'npc_watch_captain_varn',
    name: 'Watch Captain Varn',
    type: 'NPC',
    role: 'GUARD',
    level: 5,
    icon: 'npc_gorim.png',
    locationId: 'highhaven_city',
    gold: 180,
    power: 38,
    stats: {
      name: 'Watch Captain Varn', class: 'Royal Watch', level: 5,
      hp: 50, maxHp: 50, mana: 10, maxMana: 10, stamina: 18, maxStamina: 18,
      concentration: 1, maxConcentration: 1, ac: 15, xp: 100, maxXp: 150,
      str: 15, dex: 12, con: 14, int: 12, wis: 12, cha: 15
    },
    inventory: [
      { itemId: 'potion_heal', quantity: 3 },
      { itemId: 'iron_greatsword', quantity: 1 }
    ],
    equipment: { mainHand: 'iron_greatsword', body: 'leather_armor' },
    activeBuffs: [],
    knownSpells: [],
    knownAbilities: ['heavy_blow', 'power_strike'],
    resistances: [],
    weaknesses: [],
    factions: ['KINGDOM'],
    relationships: [],
    questIds: [],
    dialogues: [
      'Halt! The Royal Watch keeps strict order inside Highhaven Crown City.',
      'Reports from the northern border speak of Warlord Grok massing forces at the Obsidian Gate.',
      'Between Lord Vane’s profiteering and Inquisitor Cassian’s zealots, the Watch is stretched to the breaking point.'
    ]
  },

  // --- TYMERIA FLAGSHIP LEADERS & VILLAINS (BESPOKE PORTRAITS) ---
  'npc_lord_vane': {
    id: 'npc_lord_vane',
    name: 'Lord Malakor Vane',
    type: 'NPC',
    role: 'LEADER',
    level: 6,
    icon: 'lord_vane.png',
    locationId: 'highhaven_city',
    gold: 1100,
    power: 46,
    stats: {
      name: 'Lord Malakor Vane', class: 'Noble Conspirator', level: 6,
      hp: 58, maxHp: 58, mana: 24, maxMana: 24, stamina: 16, maxStamina: 16,
      concentration: 1, maxConcentration: 1, ac: 15, xp: 240, maxXp: 400,
      str: 12, dex: 15, con: 13, int: 17, wis: 14, cha: 18
    },
    inventory: [
      { itemId: 'lore_vane_ledger', quantity: 1 },
      { itemId: 'ring_vane_signet', quantity: 1 },
      { itemId: 'potion_heal_greater', quantity: 1 }
    ],
    equipment: { mainHand: 'cutlass_blackflag', ring: 'ring_vane_signet', body: 'frontier_brigandine' },
    activeBuffs: [],
    knownSpells: [SPELLS.MAGIC_MISSILE],
    knownAbilities: ['dirty_strike', 'quick_slash'],
    resistances: ['poison'],
    weaknesses: [],
    factions: ['CROWN', 'MERCHANTS'],
    relationships: [],
    questIds: ['quest_lords_retribution'],
    dialogues: [
      'Gold buys peace far more reliably than a king’s speeches, wayfarer.',
      'The granaries of Oakhaven and the barges of Millbrook are mere pieces on a board you barely see.',
      'Serve House Vane and you will outlive every idealist in Highhaven.'
    ],
    variables: { relation: -10, trust: 10, fear: 0, debt: 0, mood: 'calculating', timesMet: 0 }
  },
  'npc_inquisitor_cassian': {
    id: 'npc_inquisitor_cassian',
    name: 'Inquisitor Cassian',
    type: 'NPC',
    role: 'LEADER',
    level: 6,
    icon: 'inquisitor_cassian.png',
    locationId: 'highhaven_city',
    gold: 520,
    power: 52,
    stats: {
      name: 'Inquisitor Cassian', class: 'Sun-Crown Inquisitor', level: 6,
      hp: 66, maxHp: 66, mana: 30, maxMana: 30, stamina: 18, maxStamina: 18,
      concentration: 1, maxConcentration: 1, ac: 16, xp: 260, maxXp: 400,
      str: 15, dex: 12, con: 15, int: 14, wis: 15, cha: 16
    },
    inventory: [
      { itemId: 'lore_inquisition_edict', quantity: 1 },
      { itemId: 'blade_inquisitor', quantity: 1 },
      { itemId: 'seal_sun_crown', quantity: 1 }
    ],
    equipment: { mainHand: 'blade_inquisitor', body: 'plate_sun_crown' },
    activeBuffs: [],
    knownSpells: [SPELLS.SHIELD_OF_FAITH, SPELLS.FIRE_BOLT],
    knownAbilities: ['heavy_blow', 'power_strike'],
    resistances: ['radiant', 'fire'],
    weaknesses: ['necrotic'],
    factions: ['CROWN'],
    relationships: [],
    questIds: ['quest_oakhaven_granary_torch', 'quest_inquisitors_purge'],
    dialogues: [
      'Mercy is the rot that lets traitors open the gates from within.',
      'High King Alaric hesitates while Oakhaven smugglers hoard grain meant for our soldiers.',
      'Bring me loyalty—or prepare to be judged by the Purging Sun.'
    ],
    variables: { relation: -5, trust: 15, fear: 0, debt: 0, mood: 'stern', timesMet: 0 }
  },
  'npc_archmage_voss': {
    id: 'npc_archmage_voss',
    name: 'Archmage Lyraen Voss',
    type: 'NPC',
    role: 'LEADER',
    level: 6,
    icon: 'archmage_voss.png',
    locationId: 'eldoria',
    gold: 740,
    power: 54,
    stats: {
      name: 'Archmage Lyraen Voss', class: 'Spire Archmage', level: 6,
      hp: 52, maxHp: 52, mana: 68, maxMana: 68, stamina: 12, maxStamina: 12,
      concentration: 2, maxConcentration: 2, ac: 14, xp: 260, maxXp: 400,
      str: 9, dex: 13, con: 12, int: 19, wis: 17, cha: 15
    },
    inventory: [
      { itemId: 'lore_starlight_treatise', quantity: 1 },
      { itemId: 'shard_starlight_ley', quantity: 1 },
      { itemId: 'codex_arcane', quantity: 1 }
    ],
    equipment: { mainHand: 'staff_starlight_spire' },
    activeBuffs: [],
    knownSpells: [SPELLS.FIRE_BOLT, SPELLS.RAY_OF_FROST, SPELLS.MAGIC_MISSILE],
    knownAbilities: [],
    resistances: ['force', 'cold', 'lightning'],
    weaknesses: ['physical'],
    factions: ['ELVES', 'MAGES'],
    relationships: [],
    questIds: ['quest_starlight_ley_collapse'],
    dialogues: [
      'Can you hear the Silver Spire humming? The northern leylines are buckling under the Horde’s advance.',
      'A single inverted pulse from the Starlight Array could erase Warlord Grok’s army—at a price the timid refuse to pay.',
      'History remembers survivors, never those who kept their towers neat while the world burned.'
    ],
    variables: { relation: 5, trust: 15, fear: 0, debt: 0, mood: 'intense', timesMet: 0 }
  },
  'npc_warden_veyra': {
    id: 'npc_warden_veyra',
    name: 'High Warden Veyra',
    type: 'NPC',
    role: 'LEADER',
    level: 5,
    icon: 'warden_veyra.png',
    locationId: 'whispering_woods',
    gold: 310,
    power: 44,
    stats: {
      name: 'High Warden Veyra', class: 'Grove Warden', level: 5,
      hp: 54, maxHp: 54, mana: 42, maxMana: 42, stamina: 16, maxStamina: 16,
      concentration: 1, maxConcentration: 1, ac: 15, xp: 220, maxXp: 350,
      str: 12, dex: 16, con: 14, int: 14, wis: 18, cha: 14
    },
    inventory: [
      { itemId: 'lore_whispering_bloodrite', quantity: 1 },
      { itemId: 'bow_whispering_yew', quantity: 1 },
      { itemId: 'cloak_whispering_boughs', quantity: 1 },
      { itemId: 'moon_petal', quantity: 4 }
    ],
    equipment: { mainHand: 'bow_whispering_yew', body: 'cloak_whispering_boughs' },
    activeBuffs: [],
    knownSpells: [SPELLS.MINOR_HEAL, SPELLS.RAY_OF_FROST],
    knownAbilities: ['focus'],
    resistances: ['poison', 'cold'],
    weaknesses: ['fire'],
    factions: ['DRUIDS'],
    relationships: [],
    questIds: ['quest_whispering_reliquary', 'quest_whispering_blood_roots'],
    dialogues: [
      'Tread softly, steel-bearer. Every axe swing in this timber leaves a scar the roots remember.',
      'Eldoria’s spire drains the sap from our oldest oaks, while Highhaven’s scouts look at our boughs and see only siege lumber.',
      'Do not mistake the quiet of the Whispering Woods for surrender.'
    ],
    variables: { relation: 0, trust: 10, fear: 0, debt: 0, mood: 'wary', timesMet: 0 }
  },
  'npc_mara_blackflag': {
    id: 'npc_mara_blackflag',
    name: 'Black-Flag Mara',
    type: 'NPC',
    role: 'LEADER',
    level: 5,
    icon: 'mara_blackflag.png',
    locationId: 'millbrook_town',
    gold: 680,
    power: 42,
    stats: {
      name: 'Black-Flag Mara', class: 'Smuggler Queen', level: 5,
      hp: 48, maxHp: 48, mana: 10, maxMana: 10, stamina: 20, maxStamina: 20,
      concentration: 1, maxConcentration: 1, ac: 15, xp: 210, maxXp: 350,
      str: 13, dex: 17, con: 13, int: 14, wis: 13, cha: 16
    },
    inventory: [
      { itemId: 'cutlass_blackflag', quantity: 1 },
      { itemId: 'mark_syndicate_coin', quantity: 1 },
      { itemId: 'alchemist_fire', quantity: 3 },
      { itemId: 'distilled_alcohol', quantity: 4 }
    ],
    equipment: { mainHand: 'cutlass_blackflag', body: 'leather_armor' },
    activeBuffs: [],
    knownSpells: [],
    knownAbilities: ['quick_slash', 'dirty_strike'],
    resistances: [],
    weaknesses: [],
    factions: ['MERCHANTS', 'BANDITS'],
    relationships: [],
    questIds: ['quest_millbrook_floodgates'],
    tradeConfig: { buys: ['LUXURY', 'QUEST', 'RESOURCE', 'WEAPON'], sells: ['CONSUMABLE', 'WEAPON', 'LUXURY'] },
    dialogues: [
      'Every barge passing Millbrook pays either the Crown’s taxman or me—and I actually keep the river raiders off your hull.',
      'Lord Vane thinks he owns the Syndicate. Soon he’ll learn who really holds the lock-keys to the weir.',
      'Got coin, contraband, or a grudge against Highhaven? Pull up a crate.'
    ],
    variables: { relation: 5, trust: 12, fear: 0, debt: 0, mood: 'brazen', timesMet: 0 }
  },
  'npc_matriarch_dagna': {
    id: 'npc_matriarch_dagna',
    name: 'Forge-Matriarch Dagna',
    type: 'NPC',
    role: 'LEADER',
    level: 6,
    icon: 'matriarch_dagna.png',
    locationId: 'ironhold',
    gold: 920,
    power: 54,
    stats: {
      name: 'Forge-Matriarch Dagna', class: 'Clan Matriarch', level: 6,
      hp: 74, maxHp: 74, mana: 15, maxMana: 15, stamina: 22, maxStamina: 22,
      concentration: 1, maxConcentration: 1, ac: 17, xp: 260, maxXp: 400,
      str: 17, dex: 10, con: 18, int: 14, wis: 15, cha: 15
    },
    inventory: [
      { itemId: 'lore_ironhold_oath', quantity: 1 },
      { itemId: 'greathammer_ironhold', quantity: 1 },
      { itemId: 'rune_ironhold_anvil', quantity: 1 },
      { itemId: 'helm_ironhold_thane', quantity: 1 }
    ],
    equipment: { mainHand: 'greathammer_ironhold', head: 'helm_ironhold_thane', body: 'frontier_brigandine' },
    activeBuffs: [],
    knownSpells: [],
    knownAbilities: ['heavy_blow', 'cleave', 'second_wind'],
    resistances: ['fire', 'bludgeoning'],
    weaknesses: [],
    factions: ['DWARVES'],
    relationships: [],
    questIds: ['quest_ironhold_succession_anvil'],
    dialogues: [
      'Surface kings always remember Ironhold’s oaths the moment their own walls begin to crack.',
      'Captain Gorim wants to march our young smiths into Frostwind Pass. I remember how few came back the last time we bled for Alerion.',
      'Prove you have iron in your spine, or step away from my forge.'
    ],
    variables: { relation: 0, trust: 10, fear: 0, debt: 0, mood: 'resolute', timesMet: 0 }
  },

  // --- POPULATED TYMERIA CITIZENS, SCHOLARS, MERCHANTS & SCOUTS ---
  'npc_scribe_aldous': {
    id: 'npc_scribe_aldous',
    name: 'Royal Archivist Aldous',
    type: 'NPC',
    role: 'VILLAGER',
    level: 3,
    icon: 'scribe_aldous.png',
    locationId: 'highhaven_city',
    gold: 260,
    power: 16,
    stats: {
      name: 'Royal Archivist Aldous', class: 'Chronicler', level: 3,
      hp: 26, maxHp: 26, mana: 24, maxMana: 24, stamina: 10, maxStamina: 10,
      concentration: 1, maxConcentration: 1, ac: 11, xp: 55, maxXp: 100,
      str: 8, dex: 10, con: 10, int: 17, wis: 16, cha: 14
    },
    inventory: [
      { itemId: 'ancient_chronicle', quantity: 1 },
      { itemId: 'lore_inquisition_edict', quantity: 1 },
      { itemId: 'scroll_technique', quantity: 2 },
      { itemId: 'codex_arcane', quantity: 1 }
    ],
    equipment: {},
    activeBuffs: [],
    knownSpells: [SPELLS.MAGIC_MISSILE],
    knownAbilities: [],
    resistances: [],
    weaknesses: [],
    factions: ['CROWN'],
    relationships: [],
    questIds: [],
    tradeConfig: { buys: ['LORE', 'RESOURCE', 'LUXURY'], sells: ['LORE', 'CONSUMABLE'] },
    dialogues: [
      'Every war in Tymeria begins in the ledgers long before a single horn blows at the gate.',
      'I have preserved treaties, decrees, and training scrolls—read them before Inquisitor Cassian orders the archive purged.',
      'Speak softly if you ask about Lord Vane’s requisitions; even the stone pillars listen in Highhaven.'
    ]
  },
  'npc_quartermaster_hale': {
    id: 'npc_quartermaster_hale',
    name: 'Quartermaster Hale',
    type: 'NPC',
    role: 'MERCHANT',
    level: 4,
    icon: 'quartermaster_hale.png',
    locationId: 'highhaven_city',
    gold: 540,
    power: 28,
    stats: {
      name: 'Quartermaster Hale', class: 'Armorer', level: 4,
      hp: 38, maxHp: 38, mana: 0, maxMana: 0, stamina: 16, maxStamina: 16,
      concentration: 1, maxConcentration: 1, ac: 14, xp: 75, maxXp: 120,
      str: 14, dex: 11, con: 14, int: 12, wis: 12, cha: 13
    },
    inventory: [
      { itemId: 'frontier_brigandine', quantity: 1 },
      { itemId: 'iron_helmet', quantity: 2 },
      { itemId: 'iron_greatsword', quantity: 2 },
      { itemId: 'potion_heal', quantity: 4 },
      { itemId: 'scroll_technique', quantity: 2 }
    ],
    equipment: { mainHand: 'warhammer', body: 'frontier_brigandine' },
    activeBuffs: [],
    knownSpells: [],
    knownAbilities: ['heavy_blow'],
    resistances: [],
    weaknesses: [],
    factions: ['CROWN'],
    relationships: [],
    questIds: [],
    tradeConfig: { buys: ['WEAPON', 'ARMOR', 'RESOURCE'], sells: ['WEAPON', 'ARMOR', 'CONSUMABLE'] },
    dialogues: [
      'Half my steel racks are empty because Ironhold closed its lower caravans.',
      'I’ll trade good Sun-Crown armor for raw iron ingots or honest coin.',
      'If the Inquisition marches on Oakhaven, half the garrison won’t even have dry boots.'
    ]
  },
  'npc_envoy_celeste': {
    id: 'npc_envoy_celeste',
    name: 'Envoy Celeste of Eldoria',
    type: 'NPC',
    role: 'VILLAGER',
    level: 4,
    icon: 'envoy_celeste.png',
    locationId: 'highhaven_city',
    gold: 390,
    power: 26,
    stats: {
      name: 'Envoy Celeste of Eldoria', class: 'Diplomat', level: 4,
      hp: 32, maxHp: 32, mana: 34, maxMana: 34, stamina: 12, maxStamina: 12,
      concentration: 1, maxConcentration: 1, ac: 13, xp: 80, maxXp: 120,
      str: 9, dex: 14, con: 11, int: 16, wis: 15, cha: 17
    },
    inventory: [
      { itemId: 'elven_silk', quantity: 2 },
      { itemId: 'potion_mana', quantity: 3 },
      { itemId: 'lore_starlight_treatise', quantity: 1 }
    ],
    equipment: {},
    activeBuffs: [],
    knownSpells: [SPELLS.RAY_OF_FROST, SPELLS.MINOR_HEAL],
    knownAbilities: [],
    resistances: ['cold'],
    weaknesses: [],
    factions: ['ELVES'],
    relationships: [],
    questIds: [],
    dialogues: [
      'I was sent to Highhaven to beg for cavalry—and found a court preparing to devour itself.',
      'Archmage Voss grows desperate inside Eldoria. Someone sane must reach the Silver Spire before he tests his final calculation.',
      'Tell King Alaric that when the northern wards fail, stone walls will not save Highhaven.'
    ]
  },
  'npc_broker_tamsin': {
    id: 'npc_broker_tamsin',
    name: 'Guild Factor Tamsin',
    type: 'NPC',
    role: 'MERCHANT',
    level: 4,
    icon: 'broker_tamsin.png',
    locationId: 'oakhaven_town',
    gold: 620,
    power: 24,
    stats: {
      name: 'Guild Factor Tamsin', class: 'Syndicate Factor', level: 4,
      hp: 32, maxHp: 32, mana: 10, maxMana: 10, stamina: 14, maxStamina: 14,
      concentration: 1, maxConcentration: 1, ac: 13, xp: 70, maxXp: 120,
      str: 10, dex: 14, con: 12, int: 15, wis: 13, cha: 17
    },
    inventory: [
      { itemId: 'grain', quantity: 10 },
      { itemId: 'potion_speed', quantity: 2 },
      { itemId: 'scroll_technique', quantity: 2 },
      { itemId: 'tablet_ancients', quantity: 1 },
      { itemId: 'dagger', quantity: 2 }
    ],
    equipment: { mainHand: 'dagger', body: 'leather_armor' },
    activeBuffs: [],
    knownSpells: [],
    knownAbilities: ['quick_slash'],
    resistances: [],
    weaknesses: [],
    factions: ['MERCHANTS'],
    relationships: [],
    questIds: ['quest_oakhaven_granary_torch'],
    tradeConfig: { buys: ['RESOURCE', 'LUXURY', 'WEAPON', 'ARMOR'], sells: ['CONSUMABLE', 'RESOURCE', 'WEAPON'] },
    dialogues: [
      'Inquisitor Cassian’s riders have been counting our grain wagons at the north gate all week.',
      'Oakhaven feeds half the valley. If the Crown burns our granaries to punish the Syndicate, every farmer from here to Alerion starves.',
      'I keep a mastery tablet hidden under the floorboards for whoever has the nerve to stand between us and the torches.'
    ]
  },
  'npc_sister_maren': {
    id: 'npc_sister_maren',
    name: 'Sister Maren of the Hearth',
    type: 'NPC',
    role: 'TEMPLE',
    level: 3,
    icon: 'sister_maren.png',
    locationId: 'oakhaven_town',
    gold: 140,
    power: 20,
    stats: {
      name: 'Sister Maren of the Hearth', class: 'Healer', level: 3,
      hp: 30, maxHp: 30, mana: 34, maxMana: 34, stamina: 10, maxStamina: 10,
      concentration: 1, maxConcentration: 1, ac: 12, xp: 60, maxXp: 100,
      str: 9, dex: 10, con: 12, int: 13, wis: 17, cha: 15
    },
    inventory: [
      { itemId: 'potion_heal', quantity: 3 },
      { itemId: 'holy_water', quantity: 2 },
      { itemId: 'red_herb', quantity: 5 }
    ],
    equipment: {},
    activeBuffs: [],
    knownSpells: [SPELLS.MINOR_HEAL, SPELLS.SHIELD_OF_FAITH],
    knownAbilities: [],
    resistances: ['radiant'],
    weaknesses: [],
    factions: ['KINGDOM'],
    relationships: [],
    questIds: [],
    dialogues: [
      'The wounded arrive from Frostwind Pass and the river road alike—I ask no man his banner before binding his ribs.',
      'Pray that Inquisitor Cassian remembers the Sun-Crown was meant to warm the realm, not scorch it.',
      'Rest a moment by the chapel brazier; dark nights are coming to Oakhaven.'
    ]
  },
  'npc_deserter_corvus': {
    id: 'npc_deserter_corvus',
    name: 'Deserter Corvus',
    type: 'NPC',
    role: 'VILLAGER',
    level: 3,
    icon: 'deserter_corvus.png',
    locationId: 'oakhaven_town',
    gold: 95,
    power: 26,
    stats: {
      name: 'Deserter Corvus', class: 'Former Pike', level: 3,
      hp: 34, maxHp: 34, mana: 0, maxMana: 0, stamina: 16, maxStamina: 16,
      concentration: 1, maxConcentration: 1, ac: 13, xp: 65, maxXp: 100,
      str: 13, dex: 13, con: 13, int: 10, wis: 11, cha: 9
    },
    inventory: [
      { itemId: 'lore_horde_warhorn', quantity: 1 },
      { itemId: 'rusty_sword', quantity: 1 }
    ],
    equipment: { mainHand: 'rusty_sword', body: 'leather_armor' },
    activeBuffs: [],
    knownSpells: [],
    knownAbilities: ['quick_slash'],
    resistances: [],
    weaknesses: [],
    factions: ['NONE'],
    relationships: [],
    questIds: [],
    dialogues: [
      'I held the ridge above Frostwind Pass for six nights before Warlord Grok’s siege rams broke our line.',
      'Highhaven called us cowards and sent the Inquisition instead of rations. Let the nobles swing their own pikes.',
      'Keep your eyes open—Grok’s spies walk inside every tavern south of the pass.'
    ]
  },
  'npc_syndicate_guard_oakhaven': {
    id: 'npc_syndicate_guard_oakhaven',
    name: 'Watchman Orin',
    type: 'NPC',
    role: 'GUARD',
    level: 3,
    icon: 'guard.png',
    locationId: 'oakhaven_town',
    gold: 110,
    power: 26,
    stats: {
      name: 'Watchman Orin', class: 'Town Watch', level: 3,
      hp: 36, maxHp: 36, mana: 0, maxMana: 0, stamina: 14, maxStamina: 14,
      concentration: 1, maxConcentration: 1, ac: 14, xp: 65, maxXp: 100,
      str: 13, dex: 12, con: 13, int: 10, wis: 12, cha: 11
    },
    inventory: [{ itemId: 'potion_heal_minor', quantity: 2 }],
    equipment: { mainHand: 'rusty_sword', offHand: 'wooden_shield', body: 'leather_armor' },
    activeBuffs: [],
    knownSpells: [],
    knownAbilities: ['shield_bash'],
    resistances: [],
    weaknesses: [],
    factions: ['MERCHANTS'],
    relationships: [],
    questIds: [],
    dialogues: [
      'Keep steel sheathed near the granary square—one spark and this whole town goes up.',
      'Bram’s ale keeps the locals calm, though everyone hears the Inquisition horns on the ridge.'
    ]
  },
  'npc_ferryman_garrick': {
    id: 'npc_ferryman_garrick',
    name: 'Ferryman Garrick',
    type: 'NPC',
    role: 'VILLAGER',
    level: 3,
    icon: 'ferryman_garrick.png',
    locationId: 'millbrook_town',
    gold: 165,
    power: 20,
    stats: {
      name: 'Ferryman Garrick', class: 'Weir Keeper', level: 3,
      hp: 32, maxHp: 32, mana: 0, maxMana: 0, stamina: 15, maxStamina: 15,
      concentration: 1, maxConcentration: 1, ac: 12, xp: 55, maxXp: 100,
      str: 13, dex: 12, con: 13, int: 11, wis: 14, cha: 12
    },
    inventory: [
      { itemId: 'fresh_fish', quantity: 5 },
      { itemId: 'spring_water', quantity: 4 }
    ],
    equipment: {},
    activeBuffs: [],
    knownSpells: [],
    knownAbilities: [],
    resistances: [],
    weaknesses: [],
    factions: ['KINGDOM'],
    relationships: [],
    questIds: ['quest_millbrook_floodgates'],
    dialogues: [
      'The Millbrook weir holds back three leagues of floodwater. Tamper with the sluice chains and the whole town vanishes beneath the mud.',
      'Black-Flag Mara’s barges run at midnight with lanterns hooded. Someone paid her well to starve Highhaven.',
      'If you’re bound for Silverlake, watch for embers drifting over the reeds—wraiths have been restless.'
    ]
  },
  'npc_miller_bren': {
    id: 'npc_miller_bren',
    name: 'Grain-Master Bren',
    type: 'NPC',
    role: 'MERCHANT',
    level: 2,
    icon: 'npc_bram.png',
    locationId: 'millbrook_town',
    gold: 290,
    power: 16,
    stats: {
      name: 'Grain-Master Bren', class: 'Miller', level: 2,
      hp: 28, maxHp: 28, mana: 0, maxMana: 0, stamina: 14, maxStamina: 14,
      concentration: 1, maxConcentration: 1, ac: 11, xp: 45, maxXp: 100,
      str: 13, dex: 10, con: 13, int: 11, wis: 12, cha: 12
    },
    inventory: [
      { itemId: 'grain', quantity: 14 },
      { itemId: 'timber_log', quantity: 5 },
      { itemId: 'potion_heal_minor', quantity: 3 }
    ],
    equipment: {},
    activeBuffs: [],
    knownSpells: [],
    knownAbilities: [],
    resistances: [],
    weaknesses: [],
    factions: ['KINGDOM'],
    relationships: [],
    questIds: [],
    tradeConfig: { buys: ['RESOURCE', 'CONSUMABLE'], sells: ['RESOURCE', 'CONSUMABLE'] },
    dialogues: [
      'My waterwheel turns day and night, yet Lord Vane’s men take two sacks out of every three.',
      'Honest folk just want to survive the winter without drowning in noble schemes.'
    ]
  },
  'npc_smuggler_fen': {
    id: 'npc_smuggler_fen',
    name: 'River Fence Fen',
    type: 'NPC',
    role: 'MERCHANT',
    level: 3,
    icon: 'broker_tamsin.png',
    locationId: 'millbrook_town',
    gold: 410,
    power: 22,
    stats: {
      name: 'River Fence Fen', class: 'Black-Market Fence', level: 3,
      hp: 28, maxHp: 28, mana: 0, maxMana: 0, stamina: 14, maxStamina: 14,
      concentration: 1, maxConcentration: 1, ac: 13, xp: 60, maxXp: 100,
      str: 10, dex: 15, con: 11, int: 14, wis: 12, cha: 15
    },
    inventory: [
      { itemId: 'alchemist_fire', quantity: 3 },
      { itemId: 'acid_vial', quantity: 3 },
      { itemId: 'scroll_technique', quantity: 1 },
      { itemId: 'dagger', quantity: 2 }
    ],
    equipment: { mainHand: 'dagger' },
    activeBuffs: [],
    knownSpells: [],
    knownAbilities: ['dirty_strike'],
    resistances: [],
    weaknesses: [],
    factions: ['MERCHANTS'],
    relationships: [],
    questIds: [],
    tradeConfig: { buys: ['LUXURY', 'QUEST', 'WEAPON', 'ARMOR'], sells: ['CONSUMABLE', 'WEAPON'] },
    dialogues: [
      'Fallen off a royal wagon? I don’t ask where it came from if the silver rings true.',
      'Mara says the dam charges are already packed in waxed barrels. Me? I’m keeping a skiff untied.'
    ]
  },
  'npc_smith_torin': {
    id: 'npc_smith_torin',
    name: 'Runesmith Torin',
    type: 'NPC',
    role: 'MERCHANT',
    level: 5,
    icon: 'smith_torin.png',
    locationId: 'ironhold',
    gold: 720,
    power: 38,
    stats: {
      name: 'Runesmith Torin', class: 'Master Smith', level: 5,
      hp: 52, maxHp: 52, mana: 15, maxMana: 15, stamina: 18, maxStamina: 18,
      concentration: 1, maxConcentration: 1, ac: 16, xp: 120, maxXp: 200,
      str: 16, dex: 10, con: 16, int: 14, wis: 14, cha: 12
    },
    inventory: [
      { itemId: 'warhammer', quantity: 2 },
      { itemId: 'iron_greatsword', quantity: 2 },
      { itemId: 'helm_ironhold_thane', quantity: 1 },
      { itemId: 'iron_ingot', quantity: 10 },
      { itemId: 'tablet_ancients', quantity: 1 }
    ],
    equipment: { mainHand: 'warhammer', body: 'frontier_brigandine' },
    activeBuffs: [],
    knownSpells: [],
    knownAbilities: ['heavy_blow'],
    resistances: ['fire'],
    weaknesses: [],
    factions: ['DWARVES'],
    relationships: [],
    questIds: [],
    tradeConfig: { buys: ['RESOURCE', 'WEAPON', 'ARMOR'], sells: ['WEAPON', 'ARMOR', 'RESOURCE', 'CONSUMABLE'] },
    dialogues: [
      'A blade is only as true as the oath of the hand that wields it.',
      'Bring me obsidian shards or iron ingots—my furnace burns hot while the clan argues over war.',
      'Matriarch Dagna fears losing another generation; Gorim fears losing the sky itself.'
    ]
  },
  'npc_miner_durn': {
    id: 'npc_miner_durn',
    name: 'Deep-Delver Durn',
    type: 'NPC',
    role: 'VILLAGER',
    level: 3,
    icon: 'npc_gorim.png',
    locationId: 'ironhold',
    gold: 180,
    power: 26,
    stats: {
      name: 'Deep-Delver Durn', class: 'Miner', level: 3,
      hp: 40, maxHp: 40, mana: 0, maxMana: 0, stamina: 16, maxStamina: 16,
      concentration: 1, maxConcentration: 1, ac: 14, xp: 65, maxXp: 100,
      str: 15, dex: 9, con: 16, int: 10, wis: 12, cha: 10
    },
    inventory: [
      { itemId: 'iron_ingot', quantity: 4 },
      { itemId: 'obsidian_shard', quantity: 3 },
      { itemId: 'lore_ironhold_oath', quantity: 1 }
    ],
    equipment: { mainHand: 'warhammer' },
    activeBuffs: [],
    knownSpells: [],
    knownAbilities: ['heavy_blow'],
    resistances: [],
    weaknesses: [],
    factions: ['DWARVES'],
    relationships: [],
    questIds: [],
    dialogues: [
      'We heard drumming through the north ventilation shaft last night—Horde sappers digging under Frostwind Pass.',
      'If we seal the basalt doors without collapsing the sapper tunnel, we’re just locking ourselves in a tomb.'
    ]
  },
  'npc_brewer_helga': {
    id: 'npc_brewer_helga',
    name: 'Barrel-Master Helga',
    type: 'NPC',
    role: 'MERCHANT',
    level: 3,
    icon: 'npc_bram.png',
    locationId: 'ironhold',
    gold: 360,
    power: 22,
    stats: {
      name: 'Barrel-Master Helga', class: 'Brewer', level: 3,
      hp: 36, maxHp: 36, mana: 0, maxMana: 0, stamina: 14, maxStamina: 14,
      concentration: 1, maxConcentration: 1, ac: 13, xp: 55, maxXp: 100,
      str: 13, dex: 10, con: 15, int: 12, wis: 13, cha: 15
    },
    inventory: [
      { itemId: 'dwarven_ale', quantity: 10 },
      { itemId: 'potion_stoneskin', quantity: 3 },
      { itemId: 'potion_heal', quantity: 4 }
    ],
    equipment: {},
    activeBuffs: [],
    knownSpells: [],
    knownAbilities: [],
    resistances: ['poison'],
    weaknesses: [],
    factions: ['DWARVES'],
    relationships: [],
    questIds: [],
    tradeConfig: { buys: ['RESOURCE', 'CONSUMABLE', 'LUXURY'], sells: ['LUXURY', 'CONSUMABLE'] },
    dialogues: [
      'A tankard of Black-Anvil stout warms the marrow better than any Sun-Crown sermon.',
      'Drink deep, surface-walker—you look like someone heading toward the Obsidian Gate.'
    ]
  },
  'npc_ironhold_warden': {
    id: 'npc_ironhold_warden',
    name: 'Tunnel Sentinel Kael',
    type: 'NPC',
    role: 'GUARD',
    level: 4,
    icon: 'guard.png',
    locationId: 'ironhold',
    gold: 130,
    power: 32,
    stats: {
      name: 'Tunnel Sentinel Kael', class: 'Shield-Wall', level: 4,
      hp: 46, maxHp: 46, mana: 0, maxMana: 0, stamina: 16, maxStamina: 16,
      concentration: 1, maxConcentration: 1, ac: 16, xp: 85, maxXp: 120,
      str: 15, dex: 10, con: 16, int: 10, wis: 12, cha: 11
    },
    inventory: [{ itemId: 'potion_heal', quantity: 2 }],
    equipment: { mainHand: 'warhammer', offHand: 'wooden_shield', body: 'frontier_brigandine' },
    activeBuffs: [],
    knownSpells: [],
    knownAbilities: ['shield_bash', 'heavy_blow'],
    resistances: [],
    weaknesses: [],
    factions: ['DWARVES'],
    relationships: [],
    questIds: [],
    dialogues: [
      'The northern iron-chains are raised. None enter the deep forge without Matriarch Dagna’s word.',
      'Watch your footing on Miner’s Path—goblins and orc scouts have been picking off ore carts.'
    ]
  },
  'npc_nomad_zara': {
    id: 'npc_nomad_zara',
    name: 'Dune-Guide Zara',
    type: 'NPC',
    role: 'VILLAGER',
    level: 4,
    icon: 'nomad_zara.png',
    locationId: 'alerion',
    gold: 290,
    power: 30,
    stats: {
      name: 'Dune-Guide Zara', class: 'Desert Scout', level: 4,
      hp: 36, maxHp: 36, mana: 12, maxMana: 12, stamina: 18, maxStamina: 18,
      concentration: 1, maxConcentration: 1, ac: 14, xp: 85, maxXp: 120,
      str: 12, dex: 16, con: 13, int: 13, wis: 15, cha: 14
    },
    inventory: [
      { itemId: 'tablet_ancients', quantity: 1 },
      { itemId: 'spring_water', quantity: 6 },
      { itemId: 'potion_speed', quantity: 2 }
    ],
    equipment: { mainHand: 'shortbow', body: 'leather_armor' },
    activeBuffs: [],
    knownSpells: [],
    knownAbilities: ['focus', 'dirty_strike'],
    resistances: ['fire'],
    weaknesses: ['cold'],
    factions: ['DRUIDS', 'MERCHANTS'],
    relationships: [],
    questIds: ['quest_sunscorched_caravan_betrayal'],
    dialogues: [
      'Out on the red dunes, water is worth ten times more than gold—and Silas knows it.',
      'Someone has been poisoning the Sunscorched Outpost cisterns to force the desert clans under Crown levies.',
      'Walk with me past the mesas and I’ll show you ruins older than Highhaven.'
    ]
  },
  'npc_captain_darion': {
    id: 'npc_captain_darion',
    name: 'Sun-Guard Darion',
    type: 'NPC',
    role: 'GUARD',
    level: 5,
    icon: 'hero_vanguard.png',
    locationId: 'alerion',
    gold: 220,
    power: 40,
    stats: {
      name: 'Sun-Guard Darion', class: 'Royal Guard', level: 5,
      hp: 54, maxHp: 54, mana: 15, maxMana: 15, stamina: 18, maxStamina: 18,
      concentration: 1, maxConcentration: 1, ac: 16, xp: 110, maxXp: 180,
      str: 15, dex: 12, con: 15, int: 11, wis: 13, cha: 14
    },
    inventory: [{ itemId: 'potion_heal', quantity: 2 }, { itemId: 'holy_water', quantity: 1 }],
    equipment: { mainHand: 'iron_greatsword', body: 'frontier_brigandine' },
    activeBuffs: [],
    knownSpells: [SPELLS.SHIELD_OF_FAITH],
    knownAbilities: ['heavy_blow', 'second_wind'],
    resistances: ['radiant'],
    weaknesses: [],
    factions: ['CROWN'],
    relationships: [],
    questIds: [],
    dialogues: [
      'High King Alaric came south to Alerion to secure the grain convoys—yet whispers say Inquisitor Cassian plots in Highhaven behind his back.',
      'The Sun-Guard serves the King, not the Inquisition’s pyres.'
    ]
  },
  'npc_water_keeper_sari': {
    id: 'npc_water_keeper_sari',
    name: 'Cistern-Keeper Sari',
    type: 'NPC',
    role: 'ALCHEMIST',
    level: 3,
    icon: 'npc_elara.png',
    locationId: 'alerion',
    gold: 310,
    power: 22,
    stats: {
      name: 'Cistern-Keeper Sari', class: 'Oasis Apothecary', level: 3,
      hp: 28, maxHp: 28, mana: 28, maxMana: 28, stamina: 12, maxStamina: 12,
      concentration: 1, maxConcentration: 1, ac: 12, xp: 60, maxXp: 100,
      str: 9, dex: 12, con: 12, int: 15, wis: 15, cha: 14
    },
    inventory: [
      { itemId: 'spring_water', quantity: 8 },
      { itemId: 'potion_heal', quantity: 3 },
      { itemId: 'potion_mana', quantity: 3 },
      { itemId: 'red_herb', quantity: 5 }
    ],
    equipment: {},
    activeBuffs: [],
    knownSpells: [SPELLS.MINOR_HEAL],
    knownAbilities: [],
    resistances: ['fire'],
    weaknesses: [],
    factions: ['CROWN'],
    relationships: [],
    questIds: [],
    tradeConfig: { buys: ['RESOURCE', 'CONSUMABLE'], sells: ['RESOURCE', 'CONSUMABLE'] },
    dialogues: [
      'Alerion lives and dies by the deep oasis wells.',
      'Stock up on draughts before riding into Sunscorched Outpost; bandits wait wherever the water runs thin.'
    ]
  },
  'npc_magister_orion': {
    id: 'npc_magister_orion',
    name: 'Magister Orion',
    type: 'NPC',
    role: 'ALCHEMIST',
    level: 5,
    icon: 'magister_orion.png',
    locationId: 'eldoria',
    gold: 580,
    power: 38,
    stats: {
      name: 'Magister Orion', class: 'Ley-Scholar', level: 5,
      hp: 36, maxHp: 36, mana: 52, maxMana: 52, stamina: 10, maxStamina: 10,
      concentration: 2, maxConcentration: 2, ac: 13, xp: 130, maxXp: 200,
      str: 8, dex: 12, con: 11, int: 18, wis: 16, cha: 14
    },
    inventory: [
      { itemId: 'codex_arcane', quantity: 2 },
      { itemId: 'mana_crystal', quantity: 4 },
      { itemId: 'potion_mana', quantity: 4 },
      { itemId: 'lore_starlight_treatise', quantity: 1 }
    ],
    equipment: {},
    activeBuffs: [],
    knownSpells: [SPELLS.RAY_OF_FROST, SPELLS.MAGIC_MISSILE, SPELLS.MINOR_HEAL],
    knownAbilities: [],
    resistances: ['force', 'cold'],
    weaknesses: [],
    factions: ['ELVES', 'MAGES'],
    relationships: [],
    questIds: ['quest_starlight_ley_collapse'],
    tradeConfig: { buys: ['RESOURCE', 'LORE', 'LUXURY'], sells: ['CONSUMABLE', 'RESOURCE', 'LORE'] },
    dialogues: [
      'Archmage Voss has locked himself in the upper observatory with three live Ley-Shards.',
      'My instruments show fractures running straight down the Starlight Spire’s bedrock. If he fires the array, Eldoria will fall into ash and glass.',
      'I beg you—reason with him, or stop him before the sky splits.'
    ]
  },
  'npc_scribe_lyra': {
    id: 'npc_scribe_lyra',
    name: 'Star-Chronicler Lyra',
    type: 'NPC',
    role: 'VILLAGER',
    level: 3,
    icon: 'envoy_celeste.png',
    locationId: 'eldoria',
    gold: 240,
    power: 22,
    stats: {
      name: 'Star-Chronicler Lyra', class: 'Astronomer', level: 3,
      hp: 26, maxHp: 26, mana: 30, maxMana: 30, stamina: 10, maxStamina: 10,
      concentration: 1, maxConcentration: 1, ac: 12, xp: 60, maxXp: 100,
      str: 8, dex: 13, con: 10, int: 16, wis: 16, cha: 15
    },
    inventory: [
      { itemId: 'moon_petal', quantity: 4 },
      { itemId: 'scroll_technique', quantity: 1 },
      { itemId: 'ancient_chronicle', quantity: 1 }
    ],
    equipment: {},
    activeBuffs: [],
    knownSpells: [SPELLS.MAGIC_MISSILE],
    knownAbilities: [],
    resistances: [],
    weaknesses: [],
    factions: ['ELVES'],
    relationships: [],
    questIds: [],
    dialogues: [
      'The northern constellations dimmed the night Warlord Grok breached the Obsidian Gate.',
      'Every time Eldoria draws power from the Whispering Woods, High Warden Veyra’s circle grows colder toward us.'
    ]
  },
  'npc_spire_sentinel': {
    id: 'npc_spire_sentinel',
    name: 'Spire Warden Thalan',
    type: 'NPC',
    role: 'GUARD',
    level: 5,
    icon: 'hero_warden.png',
    locationId: 'eldoria',
    gold: 210,
    power: 38,
    stats: {
      name: 'Spire Warden Thalan', class: 'Spire Blade', level: 5,
      hp: 46, maxHp: 46, mana: 20, maxMana: 20, stamina: 16, maxStamina: 16,
      concentration: 1, maxConcentration: 1, ac: 15, xp: 110, maxXp: 160,
      str: 13, dex: 16, con: 13, int: 14, wis: 14, cha: 13
    },
    inventory: [{ itemId: 'potion_mana', quantity: 2 }, { itemId: 'potion_heal', quantity: 2 }],
    equipment: { mainHand: 'shortbow', body: 'cloak_whispering_boughs' },
    activeBuffs: [],
    knownSpells: [SPELLS.RAY_OF_FROST],
    knownAbilities: ['focus', 'dirty_strike'],
    resistances: ['cold'],
    weaknesses: [],
    factions: ['ELVES'],
    relationships: [],
    questIds: [],
    dialogues: [
      'Only those bearing Conclave business may ascend the Starlight Spire.',
      'Wraiths have begun slipping past the outer moonlight wards since the cracks appeared.'
    ]
  },
  'npc_scout_kestrel': {
    id: 'npc_scout_kestrel',
    name: 'Frontier Scout Kestrel',
    type: 'NPC',
    role: 'VILLAGER',
    level: 3,
    icon: 'scout_kestrel.png',
    locationId: 'crossroads',
    gold: 130,
    power: 24,
    stats: {
      name: 'Frontier Scout Kestrel', class: 'Outrider', level: 3,
      hp: 32, maxHp: 32, mana: 8, maxMana: 8, stamina: 16, maxStamina: 16,
      concentration: 1, maxConcentration: 1, ac: 14, xp: 65, maxXp: 100,
      str: 11, dex: 16, con: 12, int: 12, wis: 15, cha: 12
    },
    inventory: [
      { itemId: 'scroll_technique', quantity: 1 },
      { itemId: 'potion_heal_minor', quantity: 2 },
      { itemId: 'shortbow', quantity: 1 }
    ],
    equipment: { mainHand: 'shortbow', body: 'leather_armor' },
    activeBuffs: [],
    knownSpells: [],
    knownAbilities: ['focus'],
    resistances: [],
    weaknesses: [],
    factions: ['DRUIDS', 'CROWN'],
    relationships: [],
    questIds: ['quest_crossroads_war_council'],
    dialogues: [
      'Smoke rises on three horizons, friend: Inquisition riders at Oakhaven, smuggler barges at Millbrook, and Horde war-fires at Frostwind Pass.',
      'Every city in Tymeria is a powder keg waiting for someone to strike flint.',
      'Check your Lore books and Skill Tree before riding north—the old world won’t survive this war unchanged.'
    ]
  },
  'npc_herbalist_rowan': {
    id: 'npc_herbalist_rowan',
    name: 'Grove-Tender Rowan',
    type: 'NPC',
    role: 'ALCHEMIST',
    level: 3,
    icon: 'herbalist_rowan.png',
    locationId: 'whispering_woods',
    gold: 210,
    power: 22,
    stats: {
      name: 'Grove-Tender Rowan', class: 'Druid Herbalist', level: 3,
      hp: 30, maxHp: 30, mana: 30, maxMana: 30, stamina: 12, maxStamina: 12,
      concentration: 1, maxConcentration: 1, ac: 13, xp: 60, maxXp: 100,
      str: 10, dex: 13, con: 12, int: 13, wis: 16, cha: 13
    },
    inventory: [
      { itemId: 'red_herb', quantity: 6 },
      { itemId: 'blue_herb', quantity: 6 },
      { itemId: 'moon_petal', quantity: 4 },
      { itemId: 'potion_heal', quantity: 3 },
      { itemId: 'lore_whispering_bloodrite', quantity: 1 }
    ],
    equipment: {},
    activeBuffs: [],
    knownSpells: [SPELLS.MINOR_HEAL],
    knownAbilities: [],
    resistances: ['poison'],
    weaknesses: ['fire'],
    factions: ['DRUIDS'],
    relationships: [],
    questIds: [],
    tradeConfig: { buys: ['RESOURCE', 'CONSUMABLE'], sells: ['RESOURCE', 'CONSUMABLE'] },
    dialogues: [
      'High Warden Veyra meditates at the ancient reliquary stone—her patience with Highhaven is nearly spent.',
      'Gather moon petals gently, and I’ll trade draughts to keep the wolves off your cloak.'
    ]
  },
  'npc_relic_hunter_vek': {
    id: 'npc_relic_hunter_vek',
    name: 'Bog-Walker Vek',
    type: 'NPC',
    role: 'MERCHANT',
    level: 4,
    icon: 'ash_scavenger.png',
    locationId: 'silverlake',
    gold: 340,
    power: 26,
    stats: {
      name: 'Bog-Walker Vek', class: 'Relic Hunter', level: 4,
      hp: 34, maxHp: 34, mana: 12, maxMana: 12, stamina: 15, maxStamina: 15,
      concentration: 1, maxConcentration: 1, ac: 13, xp: 75, maxXp: 120,
      str: 11, dex: 15, con: 13, int: 14, wis: 13, cha: 12
    },
    inventory: [
      { itemId: 'tablet_ancients', quantity: 1 },
      { itemId: 'ectoplasm_residue', quantity: 2 },
      { itemId: 'lantern_ash_watcher', quantity: 1 },
      { itemId: 'potion_invisibility', quantity: 1 }
    ],
    equipment: { mainHand: 'dagger', body: 'leather_armor' },
    activeBuffs: [],
    knownSpells: [],
    knownAbilities: ['dirty_strike'],
    resistances: ['poison'],
    weaknesses: [],
    factions: ['NONE'],
    relationships: [],
    questIds: [],
    tradeConfig: { buys: ['RESOURCE', 'LUXURY', 'LORE'], sells: ['CONSUMABLE', 'ACCESSORY', 'RESOURCE'] },
    dialogues: [
      'Everything Tymeria tries to bury washes up in Silverlake eventually.',
      'I pulled an Ancient Mastery Tablet out of a sunken chapel yesterday—yours for the right coin.'
    ]
  },
  'npc_frost_scout_ivar': {
    id: 'npc_frost_scout_ivar',
    name: 'Frostwind Scout Ivar',
    type: 'NPC',
    role: 'GUARD',
    level: 4,
    icon: 'scout_kestrel.png',
    locationId: 'highpass',
    gold: 175,
    power: 32,
    stats: {
      name: 'Frostwind Scout Ivar', class: 'Pass Ranger', level: 4,
      hp: 42, maxHp: 42, mana: 0, maxMana: 0, stamina: 18, maxStamina: 18,
      concentration: 1, maxConcentration: 1, ac: 14, xp: 90, maxXp: 140,
      str: 13, dex: 15, con: 14, int: 11, wis: 15, cha: 11
    },
    inventory: [
      { itemId: 'potion_heal', quantity: 2 },
      { itemId: 'wolf_pelt', quantity: 3 },
      { itemId: 'lore_horde_warhorn', quantity: 1 }
    ],
    equipment: { mainHand: 'shortbow', body: 'leather_armor' },
    activeBuffs: [],
    knownSpells: [],
    knownAbilities: ['focus', 'dirty_strike'],
    resistances: ['cold'],
    weaknesses: [],
    factions: ['DWARVES', 'CROWN'],
    relationships: [],
    questIds: [],
    dialogues: [
      'Keep your torch low—Warlord Grok’s outriders patrol every ridge between here and the Obsidian Gate.',
      'If Ironhold seals its doors, nobody stops the Horde from pouring straight into Highhaven.'
    ]
  },
  'npc_outpost_warden': {
    id: 'npc_outpost_warden',
    name: 'Outpost Steward Halen',
    type: 'NPC',
    role: 'VILLAGER',
    level: 3,
    icon: 'quartermaster_hale.png',
    locationId: 'farm_fields',
    gold: 210,
    power: 22,
    stats: {
      name: 'Outpost Steward Halen', class: 'Outpost Steward', level: 3,
      hp: 32, maxHp: 32, mana: 0, maxMana: 0, stamina: 14, maxStamina: 14,
      concentration: 1, maxConcentration: 1, ac: 13, xp: 60, maxXp: 100,
      str: 12, dex: 11, con: 13, int: 12, wis: 13, cha: 12
    },
    inventory: [
      { itemId: 'grain', quantity: 8 },
      { itemId: 'spring_water', quantity: 5 },
      { itemId: 'potion_heal_minor', quantity: 2 }
    ],
    equipment: {},
    activeBuffs: [],
    knownSpells: [],
    knownAbilities: [],
    resistances: [],
    weaknesses: [],
    factions: ['CROWN'],
    relationships: [],
    questIds: ['quest_sunscorched_caravan_betrayal'],
    dialogues: [
      'Two cisterns went sour overnight and desert raiders burned our south watchtower.',
      'If Sunscorched Outpost falls, Alerion loses its last buffer against the badlands.'
    ]
  },
  'npc_miners_prospector': {
    id: 'npc_miners_prospector',
    name: 'Prospector Orla',
    type: 'NPC',
    role: 'MERCHANT',
    level: 3,
    icon: 'smith_torin.png',
    locationId: 'miners_path',
    gold: 280,
    power: 24,
    stats: {
      name: 'Prospector Orla', class: 'Ore Prospector', level: 3,
      hp: 34, maxHp: 34, mana: 0, maxMana: 0, stamina: 15, maxStamina: 15,
      concentration: 1, maxConcentration: 1, ac: 13, xp: 60, maxXp: 100,
      str: 14, dex: 10, con: 15, int: 12, wis: 12, cha: 11
    },
    inventory: [
      { itemId: 'iron_ingot', quantity: 6 },
      { itemId: 'obsidian_shard', quantity: 4 },
      { itemId: 'scroll_technique', quantity: 1 }
    ],
    equipment: { mainHand: 'warhammer' },
    activeBuffs: [],
    knownSpells: [],
    knownAbilities: ['heavy_blow'],
    resistances: [],
    weaknesses: [],
    factions: ['DWARVES'],
    relationships: [],
    questIds: [],
    tradeConfig: { buys: ['RESOURCE', 'CONSUMABLE'], sells: ['RESOURCE', 'CONSUMABLE'] },
    dialogues: [
      'The iron veins run rich up this switchback, if you can keep the cliff-wolves off your heels.',
      'Heard the Forge-Clans inside Ironhold are shouting loud enough to shake dust off the gatehouse.'
    ]
  },

  // --- ADDITIONAL SEEDED REGIONAL ENCOUNTERS ---
  'mob_alerion_raider': spawnCardMob('mob_bandit_cutthroat', 'mob_alerion_raider', 'alerion', 'Dune Caravan Raider'),
  'mob_eldoria_wraith': spawnCardMob('mob_specter', 'mob_eldoria_wraith', 'eldoria', 'Ley-Fracture Specter'),
  'mob_woods_stalker': spawnCardMob('mob_bandit_cutthroat', 'mob_woods_stalker', 'whispering_woods', 'Poacher Cutthroat'),
  'mob_desert_raider': spawnCardMob('mob_syndicate_enforcer', 'mob_desert_raider', 'farm_fields', 'Cistern Saboteur'),
  'mob_lake_cinder': spawnCardMob('mob_cinder_wraith', 'mob_lake_cinder', 'silverlake', 'Mire Cinder-Wraith'),
  'mob_miners_orc': spawnCardMob('mob_orc_raider', 'mob_miners_orc', 'miners_path', 'Crag Sapper Orc'),
  'mob_highpass_zealot': spawnCardMob('mob_inquisition_zealot', 'mob_highpass_zealot', 'highpass', 'Rogue Sun-Purge Zealot'),
  'mob_highpass_raider': spawnCardMob('mob_orc_raider', 'mob_highpass_raider', 'highpass', 'Tundra Siege-Breaker'),
  'mob_obsidian_orc': spawnCardMob('mob_orc_raider', 'mob_obsidian_orc', 'obsidian_gate', 'Obsidian Guard Brute'),
  'mob_obsidian_wraith': spawnCardMob('mob_cinder_wraith', 'mob_obsidian_wraith', 'obsidian_gate', 'Gate Ash-Wraith'),

  // --- SCORCHED RUINS AFTERMATH CAST (POPULATED WHEN A LOCATION IS DESTROYED) ---
  'npc_ruin_survivor': {
    id: 'npc_ruin_survivor',
    name: 'Charred-Ash Survivor',
    type: 'NPC',
    role: 'VILLAGER',
    level: 2,
    icon: 'ruin_survivor.png',
    locationId: 'silverlake',
    gold: 18,
    power: 10,
    stats: {
      name: 'Charred-Ash Survivor', class: 'Refugee', level: 2,
      hp: 20, maxHp: 20, mana: 0, maxMana: 0, stamina: 10, maxStamina: 10,
      concentration: 1, maxConcentration: 1, ac: 10, xp: 20, maxXp: 100,
      str: 9, dex: 10, con: 10, int: 10, wis: 12, cha: 10
    },
    inventory: [
      { itemId: 'potion_heal_minor', quantity: 1 }
    ],
    equipment: {},
    activeBuffs: [],
    knownSpells: [],
    knownAbilities: [],
    resistances: [],
    weaknesses: [],
    factions: ['NONE'],
    relationships: [],
    questIds: [],
    dialogues: [
      'Nothing left... just blackened rafters and the smell of burnt grain. Where were the banners when the fire started?',
      'Those who didn’t make the road were buried when the beams came down. Even the bells melted.',
      'Watch the cellars—ash-looters cut the throats of anyone who stays after sundown.'
    ]
  },
  'npc_ash_scavenger': {
    id: 'npc_ash_scavenger',
    name: 'Relic Scavenger Rook',
    type: 'NPC',
    role: 'MERCHANT',
    level: 4,
    icon: 'ash_scavenger.png',
    locationId: 'silverlake',
    gold: 460,
    power: 26,
    stats: {
      name: 'Relic Scavenger Rook', class: 'Ruin Salvager', level: 4,
      hp: 34, maxHp: 34, mana: 0, maxMana: 0, stamina: 16, maxStamina: 16,
      concentration: 1, maxConcentration: 1, ac: 14, xp: 80, maxXp: 120,
      str: 12, dex: 15, con: 13, int: 13, wis: 13, cha: 12
    },
    inventory: [
      { itemId: 'lantern_ash_watcher', quantity: 1 },
      { itemId: 'tablet_ancients', quantity: 1 },
      { itemId: 'scroll_technique', quantity: 2 },
      { itemId: 'alchemist_fire', quantity: 2 },
      { itemId: 'potion_heal', quantity: 3 }
    ],
    equipment: { mainHand: 'dagger', body: 'leather_armor' },
    activeBuffs: [],
    knownSpells: [],
    knownAbilities: ['dirty_strike'],
    resistances: ['fire'],
    weaknesses: [],
    factions: ['NONE'],
    relationships: [],
    questIds: [],
    tradeConfig: { buys: ['RESOURCE', 'LUXURY', 'WEAPON', 'ARMOR', 'LORE'], sells: ['CONSUMABLE', 'ACCESSORY', 'RESOURCE'] },
    dialogues: [
      'One city’s funeral is another man’s vault. Pulled these charms straight out of the cinders.',
      'Careful where you step—the stones stay hot for days after a purge, and the dead don’t rest quietly.',
      'Got coin? I’ll sell you what the old owners no longer need.'
    ]
  },
  'mob_ash_looter': spawnCardMob('mob_ash_looter', 'mob_ash_looter', '', 'Carrion Ash-Looter'),
  'mob_cinder_wraith': spawnCardMob('mob_cinder_wraith', 'mob_cinder_wraith', '', 'Cinder-Bound Wraith'),

  // --- PLAYABLE IN-WORLD PROLOGUE CAST (SHOWCASES FULL GAMEPLAY LOOP) ---
  'npc_prologue_quartermaster': {
    id: 'npc_prologue_quartermaster',
    name: 'Quartermaster Renn',
    type: 'NPC',
    role: 'MERCHANT',
    level: 2,
    icon: 'prologue_renn.png',
    locationId: 'prologue_camp',
    gold: 260,
    power: 16,
    stats: {
      name: 'Quartermaster Renn', class: 'Supply Sergeant', level: 2,
      hp: 30, maxHp: 30, mana: 0, maxMana: 0, stamina: 14, maxStamina: 14,
      concentration: 1, maxConcentration: 1, ac: 13, xp: 40, maxXp: 100,
      str: 13, dex: 11, con: 13, int: 12, wis: 12, cha: 13
    },
    inventory: [
      { itemId: 'potion_heal_minor', quantity: 4 },
      { itemId: 'potion_mana_minor', quantity: 3 },
      { itemId: 'dagger', quantity: 1 },
      { itemId: 'wooden_shield', quantity: 1 },
      { itemId: 'red_herb', quantity: 3 },
      { itemId: 'spring_water', quantity: 3 }
    ],
    equipment: { mainHand: 'rusty_sword', body: 'leather_armor' },
    activeBuffs: [],
    knownSpells: [],
    knownAbilities: [],
    resistances: [],
    weaknesses: [],
    factions: ['CROWN', 'KINGDOM'],
    relationships: [],
    questIds: ['quest_tymeria_prologue'],
    tradeConfig: { buys: ['RESOURCE', 'CONSUMABLE', 'WEAPON', 'ARMOR'], sells: ['CONSUMABLE', 'WEAPON', 'ARMOR', 'RESOURCE'] },
    dialogues: [
      'Swipe left or right to act—browse my supply crates anytime if you need tonics or steel before heading north.',
      'Southgate Watch dropped its portcullis when Red-Hand riders hit the border. Break that blockade and all of Tymeria opens up.'
    ]
  },
  'npc_prologue_herbalist': {
    id: 'npc_prologue_herbalist',
    name: 'Old Moss',
    type: 'NPC',
    role: 'ALCHEMIST',
    level: 2,
    icon: 'prologue_moss.png',
    locationId: 'prologue_grove',
    gold: 180,
    power: 15,
    stats: {
      name: 'Old Moss', class: 'Hedge Apothecary', level: 2,
      hp: 26, maxHp: 26, mana: 24, maxMana: 24, stamina: 12, maxStamina: 12,
      concentration: 1, maxConcentration: 1, ac: 11, xp: 40, maxXp: 100,
      str: 9, dex: 12, con: 12, int: 14, wis: 15, cha: 12
    },
    inventory: [
      { itemId: 'red_herb', quantity: 6 },
      { itemId: 'blue_herb', quantity: 6 },
      { itemId: 'spring_water', quantity: 6 },
      { itemId: 'potion_heal_minor', quantity: 3 },
      { itemId: 'alchemist_fire', quantity: 2 }
    ],
    equipment: {},
    activeBuffs: [],
    knownSpells: [SPELLS.MINOR_HEAL],
    knownAbilities: [],
    resistances: [],
    weaknesses: [],
    factions: ['DRUIDS'],
    relationships: [],
    questIds: ['quest_tymeria_prologue'],
    tradeConfig: { buys: ['RESOURCE', 'CONSUMABLE'], sells: ['RESOURCE', 'CONSUMABLE'] },
    dialogues: [
      'Red herb and spring water brew a healing draught in my cauldron—swipe to open Alchemy and test your hand!',
      'A borderland cutthroat has been robbing travelers by the milepost. Drive him off or outsmart him before marching to Southgate.'
    ]
  },
  'mob_prologue_scavenger': {
    ...MOB_TEMPLATES['mob_goblin_scavenger'],
    id: 'mob_prologue_scavenger',
    name: 'Borderland Cutthroat',
    icon: 'bandit.png',
    locationId: 'prologue_grove',
    gold: 24,
    power: 11,
    stats: {
      name: 'Borderland Cutthroat',
      class: 'Skirmisher',
      level: 1,
      hp: 15, maxHp: 15,
      mana: 0, maxMana: 0,
      stamina: 8, maxStamina: 8,
      concentration: 1, maxConcentration: 1,
      ac: 11,
      xp: 55, maxXp: 100,
      str: 10, dex: 12, con: 10, int: 9, wis: 9, cha: 8
    },
    dialogues: [
      'Empty your pack, fresh blood! Nobody walks up to Southgate Watch without paying the grove toll!'
    ]
  },
  'npc_prologue_gate_captain': {
    id: 'npc_prologue_gate_captain',
    name: 'Captain Orin',
    type: 'NPC',
    role: 'GUARD',
    level: 3,
    icon: 'prologue_orin.png',
    locationId: 'prologue_watchtower',
    gold: 140,
    power: 24,
    stats: {
      name: 'Captain Orin', class: 'Gate Commander', level: 3,
      hp: 38, maxHp: 38, mana: 0, maxMana: 0, stamina: 16, maxStamina: 16,
      concentration: 1, maxConcentration: 1, ac: 14, xp: 60, maxXp: 100,
      str: 14, dex: 12, con: 14, int: 12, wis: 13, cha: 13
    },
    inventory: [
      { itemId: 'potion_heal', quantity: 2 }
    ],
    equipment: { mainHand: 'rusty_sword', offHand: 'wooden_shield' },
    activeBuffs: [],
    knownSpells: [],
    knownAbilities: ['shield_bash'],
    resistances: [],
    weaknesses: [],
    factions: ['CROWN', 'KINGDOM'],
    relationships: [],
    questIds: ['quest_tymeria_prologue'],
    dialogues: [
      'Hold fast! The northern portcullis stays barred until we deal with the Red-Hand Outrider stalking the causeway.',
      'Once that iron gate lifts, every road across Tymeria—Highhaven, Oakhaven, Ironhold, and Eldoria—is yours to walk.'
    ]
  },
  'mob_prologue_raider_captain': {
    ...MOB_TEMPLATES['mob_bandit_cutthroat'],
    id: 'mob_prologue_raider_captain',
    name: 'Red-Hand Outrider',
    icon: 'prologue_outrider.png',
    locationId: 'prologue_watchtower',
    level: 1,
    gold: 42,
    power: 13,
    stats: {
      name: 'Red-Hand Outrider',
      class: 'Blockade Raider',
      level: 1,
      hp: 19, maxHp: 19,
      mana: 0, maxMana: 0,
      stamina: 10, maxStamina: 10,
      concentration: 1, maxConcentration: 1,
      ac: 11,
      xp: 75, maxXp: 100,
      str: 11, dex: 12, con: 11, int: 10, wis: 10, cha: 10
    },
    dialogues: [
      'Turn back to the border mud, wanderer! Lord Vane’s men paid us well to keep Southgate choked shut.'
    ]
  }
};
