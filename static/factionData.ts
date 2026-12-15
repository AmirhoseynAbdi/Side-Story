import { FactionDefinition } from '../types';

export const INITIAL_FACTIONS: FactionDefinition[] = [
  {
    id: 'CROWN',
    name: 'Crown of Alerion',
    motto: 'Order Through Steel & Banner',
    description:
      'High King Alaric’s royal banners and Inquisitor Cassian’s zealots—torn between noble duty and brutal martial law as war engulfs Tymeria.',
    accentColor: '#d9b664',
    leaderAgentId: 'npc_king_alaric',
    homeLocationId: 'highhaven_city',
    rivalFactionIds: ['HORDE', 'MERCHANTS'],
    startingStanding: 15,
  },
  {
    id: 'MERCHANTS',
    name: 'Oakhaven Syndicate',
    motto: 'Coin Moves Faster Than Armies',
    description:
      'Guild factors, river-smugglers under Black-Flag Mara, and free traders who control Tymeria’s grain and black-market lifelines.',
    accentColor: '#34d399',
    leaderAgentId: 'npc_merchant_eldric',
    homeLocationId: 'oakhaven_town',
    rivalFactionIds: ['CROWN', 'HORDE'],
    startingStanding: 10,
  },
  {
    id: 'DWARVES',
    name: 'Ironhold Forge-Clans',
    motto: 'Deep Stone, Unbroken Anvil',
    description:
      'Forge-Matriarch Dagna’s subterranean clans and Captain Gorim’s sentinels—divided between sealing their mountain halls or marching to war.',
    accentColor: '#f59e0b',
    leaderAgentId: 'npc_matriarch_dagna',
    homeLocationId: 'ironhold',
    rivalFactionIds: ['HORDE'],
    startingStanding: 5,
  },
  {
    id: 'ELVES',
    name: 'Silver-Spire Conclave',
    motto: 'Starlight Pierces Every Veil',
    description:
      'Archmage Lyraen Voss and the arcane scholars of Eldoria, guarding unstable leyline wards—and tempted to turn the Spire into a cataclysmic weapon.',
    accentColor: '#60a5fa',
    leaderAgentId: 'npc_archmage_voss',
    homeLocationId: 'eldoria',
    rivalFactionIds: ['HORDE', 'DRUIDS'],
    startingStanding: 5,
  },
  {
    id: 'DRUIDS',
    name: 'Circle of Whispering Boughs',
    motto: 'Roots Outlast Every Empire',
    description:
      'High Warden Veyra’s forest circle watching the ancient groves—prepared to awaken the deadly Blood-Root should human wars trespass further.',
    accentColor: '#46b978',
    leaderAgentId: 'npc_warden_veyra',
    homeLocationId: 'whispering_woods',
    rivalFactionIds: ['HORDE', 'ELVES'],
    startingStanding: 0,
  },
  {
    id: 'HORDE',
    name: 'Iron Horde',
    motto: 'Iron Takes What Steel Cannot Hold',
    description:
      'Warlord Grok’s northern warbands, siege-breakers, and ash-raiders surging from the Obsidian Cavern Gate to reduce Tymeria to cinders.',
    accentColor: '#e05252',
    leaderAgentId: 'boss_warlord',
    homeLocationId: 'obsidian_gate',
    rivalFactionIds: ['CROWN', 'MERCHANTS', 'DWARVES', 'ELVES', 'DRUIDS'],
    startingStanding: -65,
  },
];
