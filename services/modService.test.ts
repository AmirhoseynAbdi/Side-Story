import test from 'node:test';
import assert from 'node:assert/strict';
import {
  mergeEntityRecord,
  mergeEventDefinitions,
  mergeFactionDefinitions,
  modService,
} from './modService';
import {
  EventDefinition,
  FactionDefinition,
  ItemDefinition,
} from '../types';

const createMemoryStorage = (): Storage => {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, String(value));
    },
  };
};

test('mergeEntityRecord merges custom additions, overrides existing entities, and removes deletedIds', () => {
  const base: Record<string, ItemDefinition> = {
    sword_1: {
      id: 'sword_1',
      name: 'Iron Sword',
      type: 'WEAPON',
      description: 'Base sword',
      stackable: false,
      value: 10,
      icon: 'sword',
      rarity: 'common',
    },
    potion_1: {
      id: 'potion_1',
      name: 'Minor Potion',
      type: 'CONSUMABLE',
      description: 'Base potion',
      stackable: true,
      value: 5,
      icon: 'potion_red',
      rarity: 'common',
    },
  };

  const custom: ItemDefinition[] = [
    {
      id: 'sword_1',
      name: 'Masterwork Iron Sword',
      type: 'WEAPON',
      description: 'Upgraded sword',
      stackable: false,
      value: 50,
      icon: 'sword',
      rarity: 'rare',
    },
    {
      id: 'ring_custom',
      name: 'Ring of Ember',
      type: 'ACCESSORY',
      description: 'New custom ring',
      stackable: false,
      value: 120,
      icon: 'ring',
      rarity: 'epic',
    },
  ];

  const merged = mergeEntityRecord(base, custom, ['potion_1']);
  assert.equal(Object.keys(merged).length, 2);
  assert.equal(merged['sword_1'].name, 'Masterwork Iron Sword');
  assert.equal(merged['ring_custom'].name, 'Ring of Ember');
  assert.equal(merged['potion_1'], undefined);
});

test('mergeEventDefinitions supports adding, editing, and deleting card events and options', () => {
  const baseEvents: EventDefinition[] = [
    {
      id: 'evt_1',
      priority: 50,
      title: 'Merchant Card',
      description: 'Trade wares',
      conditions: [],
      options: [{ id: 'opt_1', label: 'Trade', action: { id: 'act_trade' } }],
    },
    {
      id: 'evt_2',
      priority: 40,
      title: 'Ambush Card',
      description: 'Fight mob',
      conditions: [],
      options: [{ id: 'opt_2', label: 'Fight', action: { id: 'act_fight' } }],
    },
  ];

  const customEvents: EventDefinition[] = [
    {
      id: 'evt_1',
      priority: 60,
      title: 'Updated Merchant Card',
      description: 'Trade or gamble',
      conditions: [],
      options: [
        { id: 'opt_1', label: 'Trade', action: { id: 'act_trade' } },
        { id: 'opt_1b', label: 'Leave', action: { id: 'act_leave' } },
      ],
    },
    {
      id: 'evt_3',
      priority: 90,
      title: 'New Shrine Card',
      description: 'Pray at shrine',
      conditions: [],
      options: [{ id: 'opt_3', label: 'Pray', action: { id: 'act_pray' } }],
    },
  ];

  const result = mergeEventDefinitions(baseEvents, customEvents, ['evt_2']);
  assert.equal(result.length, 2);
  assert.equal(result[0].id, 'evt_3');
  assert.equal(result[1].id, 'evt_1');
  assert.equal(result[1].options.length, 2);
});

test('mergeFactionDefinitions merges overrides, additions, and deletions', () => {
  const baseFactions: FactionDefinition[] = [
    {
      id: 'CROWN',
      name: 'Crown',
      motto: 'Order',
      description: 'Base crown',
      accentColor: '#d9b664',
      startingStanding: 10,
      rivalFactionIds: ['MERCHANTS'],
    },
    {
      id: 'MERCHANTS',
      name: 'Merchants',
      motto: 'Coin',
      description: 'Base merchants',
      accentColor: '#38bdf8',
      startingStanding: 0,
      rivalFactionIds: ['CROWN'],
    },
  ];

  const mergedFactions = mergeFactionDefinitions(
    baseFactions,
    [{ ...baseFactions[0], name: 'High Crown' }],
    ['MERCHANTS']
  );
  assert.equal(mergedFactions.length, 1);
  assert.equal(mergedFactions[0].name, 'High Crown');
});

test('modService supports Faction CRUD cleanup and Mod Pack export/import round-trip', () => {
  const originalStorage = (globalThis as any).localStorage;
  (globalThis as any).localStorage = createMemoryStorage();

  try {
    const customFaction: FactionDefinition = {
      id: 'SILVER_ORDER',
      name: 'The Silver Order',
      motto: 'Vigilance Eternal',
      description: 'Custom knightly faction.',
      accentColor: '#a855f7',
      startingStanding: 20,
      rivalFactionIds: ['HORDE'],
    };
    modService.upsertFaction(customFaction);

    // Export mod pack before deleting
    const pack = modService.exportModPack('Creator Test Pack');
    assert.equal(pack.format, 'dungeon-agent-mod-pack');
    assert.equal(pack.schemaVersion, 2);

    // Deleting faction removes it cleanly
    modService.deleteFaction('SILVER_ORDER');
    assert.equal(
      modService.getMergedFactions().some((f) => f.id === 'SILVER_ORDER'),
      false
    );

    // Re-importing the exported pack restores SILVER_ORDER
    const importRes = modService.importModPack(JSON.stringify(pack));
    assert.equal(importRes.ok, true);
    assert.ok(modService.getMergedFactions().some((f) => f.id === 'SILVER_ORDER'));

    // Invalid JSON or wrong object shape fails gracefully
    const badJson = modService.importModPack('{bad-json');
    assert.equal(badJson.ok, false);
    const unknownFormat = modService.importModPack(JSON.stringify({ hello: 'world' }));
    assert.equal(unknownFormat.ok, false);
  } finally {
    modService.resetAllMods();
    if (originalStorage === undefined) {
      delete (globalThis as any).localStorage;
    } else {
      (globalThis as any).localStorage = originalStorage;
    }
  }
});
