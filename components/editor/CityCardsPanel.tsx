import React, { useEffect, useMemo, useState } from 'react';
import {
  ActionDefinition,
  Agent,
  DamageType,
  EventDefinition,
  EventOption,
  FactionDefinition,
  NarrativeScene,
  NpcAttachedEvent,
  WorldNode,
} from '../../types';
import { INITIAL_PLAYER } from '../../static/agentData';
import { modService } from '../../services/modService';
import { assetService } from '../../services/assetService';
import { normalizeNpcAttachedEvents } from '../../services/npcEventService';
import { normalizeAgentVariables } from '../../services/variableEngine';
import { useGame } from '../../context/GameContext';
import { NpcAttachedEventsPanel } from './NpcAttachedEventsPanel';
import { StatStepper } from './shared/StatStepper';
import { TagSelector } from './shared/TagSelector';
import {
  Building2,
  Plus,
  Save,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';

interface CityCardsPanelProps {
  initialSelectedId?: string | null;
  onChanged?: () => void;
  onToast?: (msg: string) => void;
}

const DAMAGE_TYPES: DamageType[] = [
  'fire',
  'ice',
  'lightning',
  'poison',
  'necrotic',
  'radiant',
  'physical',
  'psychic',
  'force',
];

const FACTIONS = ['kingdom', 'empire', 'bandits', 'neutral', 'elves', 'dwarves'];

const createBlankCityCard = (): Agent => ({
  ...INITIAL_PLAYER,
  id: `city_${Date.now()}`,
  name: 'New City Hub',
  type: 'CITY',
  role: 'NONE',
  locationId: 'oakhaven',
  icon: 'city.png',
  level: 3,
  gold: 500,
  power: 15,
  stats: {
    ...INITIAL_PLAYER.stats,
    name: 'New City Hub',
    class: 'Settlement',
    hp: 120,
    maxHp: 120,
    mana: 0,
    maxMana: 0,
    ac: 14,
  },
  resistances: [],
  weaknesses: [],
  factions: ['neutral'],
  inventory: [],
  dialogues: [],
  variables: {
    relation: 0,
    trust: 50,
    fear: 0,
    debt: 0,
    mood: 'calm',
    timesMet: 0,
  },
});

export const CityCardsPanel: React.FC<CityCardsPanelProps> = ({
  initialSelectedId,
  onChanged,
  onToast,
}) => {
  const { actions } = useGame();
  const [citiesMap, setCitiesMap] = useState<Record<string, Agent>>({});
  const [nodesMap, setNodesMap] = useState<Record<string, WorldNode>>({});
  const [eventsList, setEventsList] = useState<EventDefinition[]>([]);
  const [actionsMap, setActionsMap] = useState<Record<string, ActionDefinition>>({});
  const [factionsList, setFactionsList] = useState<FactionDefinition[]>([]);
  const [narrativesList, setNarrativesList] = useState<NarrativeScene[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [city, setCity] = useState<Agent>(createBlankCityCard());

  const loadData = (selectId?: string | null) => {
    const mods = modService.loadMods();
    const allAgents = modService.getAllAgentsAndMobs(mods);
    const onlyCities: Record<string, Agent> = {};
    for (const [id, entry] of Object.entries(allAgents) as Array<[string, Agent]>) {
      if (entry.type === 'CITY') {
        onlyCities[id] = entry;
      }
    }
    setCitiesMap(onlyCities);
    setNodesMap(modService.getMergedWorldNodes(mods));
    setEventsList(modService.getMergedEvents(mods));
    setActionsMap(modService.getMergedActions(mods));
    setFactionsList(modService.getMergedFactions(mods));
    setNarrativesList(modService.getMergedNarratives(mods));

    if (selectId === '__NEW__') {
      const blank = createBlankCityCard();
      setSelectedId(blank.id);
      setCity(blank);
      return;
    }

    const targetId =
      selectId && onlyCities[selectId]
        ? selectId
        : Object.keys(onlyCities)[0] || null;

    if (targetId && onlyCities[targetId]) {
      setSelectedId(targetId);
      setCity(JSON.parse(JSON.stringify(onlyCities[targetId])));
    } else {
      const blank = createBlankCityCard();
      setSelectedId(blank.id);
      setCity(blank);
    }
  };

  useEffect(() => {
    loadData(initialSelectedId);
  }, [initialSelectedId]);

  const handleSelectExisting = (id: string) => {
    const target = citiesMap[id];
    if (!target) return;
    setSelectedId(id);
    setCity(JSON.parse(JSON.stringify(target)));
  };

  const handleCreateNew = () => {
    const blank = createBlankCityCard();
    setSelectedId(blank.id);
    setCity(blank);
    onToast?.('New city card ready — save when done.');
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onloadend = () => {
      setCity(prev => ({ ...prev, icon: reader.result as string }));
    };
    reader.readAsDataURL(file);
  };

  const handleSave = () => {
    if (!city.id.trim() || !city.name.trim()) {
      onToast?.('ID and Name are required.');
      return;
    }
    const normalizedAttachedEvents = normalizeNpcAttachedEvents(city.attachedEvents).filter(
      (entry) => Boolean(entry.eventId)
    );
    const normalizedAttachedOptions = Array.isArray(city.attachedOptions)
      ? city.attachedOptions
          .filter((opt) => opt && opt.label.trim().length > 0)
          .map((opt) => ({ ...opt, label: opt.label.trim() }))
      : [];

    const cleanCity: Agent = {
      ...city,
      id: city.id.trim(),
      name: city.name.trim(),
      type: 'CITY',
      variables: normalizeAgentVariables(city),
      attachedEvents: normalizedAttachedEvents.length > 0 ? normalizedAttachedEvents : undefined,
      attachedOptions: normalizedAttachedOptions.length > 0 ? normalizedAttachedOptions : undefined,
      stats: {
        ...city.stats,
        name: city.name.trim(),
        hp: city.stats.maxHp,
      },
    };
    modService.upsertAgent(cleanCity);
    actions.reloadMods();
    loadData(cleanCity.id);
    onChanged?.();
    onToast?.(`Saved city "${cleanCity.name}"`);
  };

  const handleDelete = (idToDelete: string) => {
    if (!idToDelete) return;
    const removedName = citiesMap[idToDelete]?.name || idToDelete;
    modService.deleteAgent(idToDelete);
    actions.reloadMods();
    loadData(null);
    onChanged?.();
    onToast?.(`Removed city "${removedName}"`);
  };

  const filteredCities = useMemo(() => {
    return (Object.values(citiesMap) as Agent[]).filter(
      c =>
        c.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.id.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [citiesMap, searchTerm]);

  const portraitUrl = assetService.getAvatarUrl(city.icon);

  return (
    <div className="flex-1 flex overflow-hidden" data-testid="city-cards-panel">
      {/* LEFT SIDEBAR: CITY CARDS */}
      <div className="w-64 md:w-72 bg-stone-900 border-r border-stone-800 flex flex-col shrink-0 overflow-hidden">
        <div className="p-3 border-b border-stone-800 space-y-2 bg-stone-900/90">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 flex items-center gap-1.5">
              <Building2 size={12} /> Cities ({filteredCities.length})
            </span>
            <button
              type="button"
              onClick={handleCreateNew}
              className="text-[11px] font-bold text-rpg-gold hover:underline flex items-center gap-1 cursor-pointer"
            >
              <Plus size={12} /> New
            </button>
          </div>
          <div className="relative">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-stone-500" />
            <input
              type="text"
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              placeholder="Search cities..."
              className="w-full bg-stone-950 border border-stone-800 rounded-lg pl-7 pr-2 py-1.5 text-xs text-white outline-none focus:border-rpg-gold"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-2 space-y-1">
          {filteredCities.map(item => {
            const isSelected = selectedId === item.id || city.id === item.id;
            const nodeName = item.locationId ? nodesMap[item.locationId]?.name || item.locationId : 'Global';
            return (
              <div
                key={item.id}
                onClick={() => handleSelectExisting(item.id)}
                className={`group flex items-center justify-between p-2 rounded-lg cursor-pointer transition-all border ${
                  isSelected
                    ? 'bg-stone-800 border-rpg-gold/60 text-white shadow'
                    : 'bg-stone-900/40 border-transparent text-stone-400 hover:bg-stone-800/60 hover:text-stone-200'
                }`}
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <img
                    src={assetService.getAvatarUrl(item.icon)}
                    alt={item.name}
                    className="w-9 h-9 rounded-md object-cover border border-stone-700 shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="text-xs font-bold truncate">{item.name}</div>
                    <div className="text-[10px] text-stone-500 truncate">{nodeName}</div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={e => {
                    e.stopPropagation();
                    handleDelete(item.id);
                  }}
                  className="opacity-60 group-hover:opacity-100 p-1 text-stone-500 hover:text-red-400 transition-colors cursor-pointer"
                  title="Delete city card"
                >
                  <Trash2 size={13} />
                </button>
              </div>
            );
          })}
          {filteredCities.length === 0 && (
            <div className="p-4 text-center text-xs text-stone-500">
              No city cards found.
            </div>
          )}
        </div>
      </div>

      {/* RIGHT: CITY CARD FORM */}
      <div className="flex-1 overflow-y-auto p-4 md:p-6 space-y-5 pb-20">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 bg-stone-900/60 p-3 rounded-xl border border-stone-800">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-rpg-gold">
            <Building2 size={16} />
            <span>City & Hub Card</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleCreateNew}
              className="bg-stone-800 hover:bg-stone-700 text-amber-400 border border-amber-700/50 px-3 py-1.5 rounded-lg flex items-center gap-1.5 font-bold text-xs uppercase cursor-pointer"
            >
              <Plus size={14} /> New
            </button>
            {citiesMap[city.id] && (
              <button
                type="button"
                onClick={() => handleDelete(city.id)}
                className="bg-red-950/70 hover:bg-red-900 text-red-300 border border-red-800/70 px-3 py-1.5 rounded-lg flex items-center gap-1.5 font-bold text-xs uppercase cursor-pointer"
              >
                <Trash2 size={14} /> Remove
              </button>
            )}
            <button
              type="button"
              data-testid="save-city-card-btn"
              onClick={handleSave}
              className="bg-emerald-700 hover:bg-emerald-600 text-white px-4 py-1.5 rounded-lg flex items-center gap-1.5 font-bold text-xs uppercase cursor-pointer"
            >
              <Save size={14} /> Save City
            </button>
          </div>
        </div>

        {/* Identity */}
        <div className="grid grid-cols-1 lg:grid-cols-[180px_1fr] gap-5 bg-stone-900/60 p-4 md:p-5 rounded-xl border border-stone-800">
          <div className="flex flex-col gap-2.5 items-center">
            <div className="relative w-36 h-40 bg-stone-950 border-2 border-stone-700 rounded-xl flex flex-col items-center justify-center overflow-hidden hover:border-rpg-gold transition-colors group cursor-pointer shadow-lg">
              <img src={portraitUrl} className="w-full h-full object-cover" alt={city.name} />
              <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex flex-col items-center justify-center transition-opacity text-rpg-gold">
                <Upload size={22} className="mb-1" />
                <span className="text-[10px] uppercase font-bold">Upload</span>
              </div>
              <input
                type="file"
                accept="image/*"
                onChange={handleImageUpload}
                className="absolute inset-0 opacity-0 cursor-pointer"
              />
            </div>
            <select
              value={city.icon}
              onChange={e => setCity({ ...city, icon: e.target.value })}
              className="w-full bg-stone-950 border border-stone-700 rounded p-2 text-xs text-stone-300"
            >
              {assetService.getPresetPortraits().map(p => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 content-start">
            <div>
              <label className="block text-[10px] font-bold text-stone-500 uppercase mb-1">
                City ID
              </label>
              <input
                type="text"
                value={city.id}
                onChange={e => setCity({ ...city, id: e.target.value })}
                placeholder="city_highhaven"
                className="w-full bg-stone-950 border border-stone-700 rounded p-2.5 text-sm text-white font-mono focus:border-rpg-gold outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-stone-500 uppercase mb-1">
                Display Name
              </label>
              <input
                type="text"
                value={city.name}
                onChange={e =>
                  setCity({
                    ...city,
                    name: e.target.value,
                    stats: { ...city.stats, name: e.target.value },
                  })
                }
                placeholder="Highhaven Grand Bazaar"
                className="w-full bg-stone-950 border border-stone-700 rounded p-2.5 text-sm text-white font-bold focus:border-rpg-gold outline-none"
              />
            </div>

            <div>
              <label className="block text-[10px] font-bold text-stone-500 uppercase mb-1">
                Map Node
              </label>
              <select
                value={city.locationId || ''}
                onChange={e => setCity({ ...city, locationId: e.target.value })}
                className="w-full bg-stone-950 border border-stone-700 rounded p-2.5 text-sm text-amber-300 focus:border-rpg-gold outline-none"
              >
                <option value="">Global Pool</option>
                {(Object.values(nodesMap) as WorldNode[]).map(node => (
                  <option key={node.id} value={node.id}>
                    {node.name} ({node.id})
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[10px] font-bold text-stone-500 uppercase mb-1">
                  Tier
                </label>
                <input
                  type="number"
                  value={city.level}
                  onChange={e => setCity({ ...city, level: parseInt(e.target.value, 10) || 1 })}
                  className="w-full bg-stone-950 border border-stone-700 rounded p-2.5 text-sm text-white font-mono"
                />
              </div>
              <div>
                <label className="block text-[10px] font-bold text-stone-500 uppercase mb-1">
                  Treasury
                </label>
                <input
                  type="number"
                  value={city.gold}
                  onChange={e => setCity({ ...city, gold: parseInt(e.target.value, 10) || 0 })}
                  className="w-full bg-stone-950 border border-stone-700 rounded p-2.5 text-sm text-rpg-gold font-mono"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Attached Events & Direct Actions */}
        <NpcAttachedEventsPanel
          attachedEvents={city.attachedEvents || []}
          attachedOptions={city.attachedOptions || []}
          onChangeAttachedEvents={(nextEvents: NpcAttachedEvent[]) =>
            setCity(prev => ({ ...prev, attachedEvents: nextEvents }))
          }
          onChangeAttachedOptions={(nextOptions: EventOption[]) =>
            setCity(prev => ({ ...prev, attachedOptions: nextOptions }))
          }
          eventsList={eventsList}
          actionsMap={actionsMap}
          factions={factionsList}
          narratives={narrativesList}
          subjectLabel="City"
        />

        {/* Greeting Lines */}
        <div className="bg-stone-900/60 p-4 rounded-xl border border-stone-800 space-y-2.5">
          <div className="flex items-center justify-between border-b border-stone-800 pb-2">
            <h3 className="text-rpg-gold font-serif font-bold tracking-wider text-sm">
              City Lines
            </h3>
            <span className="text-[11px] font-mono text-stone-400">
              {(city.dialogues || []).filter(Boolean).length} lines
            </span>
          </div>
          <textarea
            rows={2}
            value={(city.dialogues || []).join('\n')}
            onChange={e => setCity({ ...city, dialogues: e.target.value.split('\n') })}
            placeholder="One line per row..."
            className="w-full bg-stone-950 border border-stone-700 rounded-lg p-2.5 text-xs text-stone-100 focus:border-rpg-gold outline-none font-serif"
          />
        </div>

        {/* Defenses & Factions */}
        <div className="bg-stone-900/60 p-4 rounded-xl border border-stone-800 space-y-4">
          <h3 className="text-rpg-gold font-serif font-bold tracking-wider text-sm border-b border-stone-800 pb-2">
            Defenses
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            <StatStepper label="STR" value={city.stats.str} onChange={v => setCity({ ...city, stats: { ...city.stats, str: v } })} />
            <StatStepper label="DEX" value={city.stats.dex} onChange={v => setCity({ ...city, stats: { ...city.stats, dex: v } })} />
            <StatStepper label="CON" value={city.stats.con} onChange={v => setCity({ ...city, stats: { ...city.stats, con: v } })} />
            <StatStepper label="INT" value={city.stats.int} onChange={v => setCity({ ...city, stats: { ...city.stats, int: v } })} />
            <StatStepper label="WIS" value={city.stats.wis} onChange={v => setCity({ ...city, stats: { ...city.stats, wis: v } })} />
            <StatStepper label="CHA" value={city.stats.cha} onChange={v => setCity({ ...city, stats: { ...city.stats, cha: v } })} />
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className="block text-[10px] font-bold text-red-400 uppercase mb-1">Max HP</label>
              <input
                type="number"
                value={city.stats.maxHp}
                onChange={e => {
                  const val = parseInt(e.target.value, 10) || 1;
                  setCity({ ...city, stats: { ...city.stats, maxHp: val, hp: val } });
                }}
                className="w-full bg-stone-950 border border-stone-700 rounded p-2 text-center font-bold text-sm"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-blue-400 uppercase mb-1">Max Mana</label>
              <input
                type="number"
                value={city.stats.maxMana}
                onChange={e => {
                  const val = parseInt(e.target.value, 10) || 0;
                  setCity({ ...city, stats: { ...city.stats, maxMana: val, mana: val } });
                }}
                className="w-full bg-stone-950 border border-stone-700 rounded p-2 text-center font-bold text-sm"
              />
            </div>
            <div>
              <label className="block text-[10px] font-bold text-stone-400 uppercase mb-1">AC</label>
              <input
                type="number"
                value={city.stats.ac}
                onChange={e => setCity({ ...city, stats: { ...city.stats, ac: parseInt(e.target.value, 10) || 10 } })}
                className="w-full bg-stone-950 border border-stone-700 rounded p-2 text-center font-bold text-sm"
              />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-stone-900/60 p-4 rounded-xl border border-stone-800">
            <TagSelector
              label="Resistances"
              options={DAMAGE_TYPES}
              selected={city.resistances}
              onChange={tags => setCity({ ...city, resistances: tags as DamageType[] })}
              color="green"
            />
          </div>
          <div className="bg-stone-900/60 p-4 rounded-xl border border-stone-800">
            <TagSelector
              label="Weaknesses"
              options={DAMAGE_TYPES}
              selected={city.weaknesses}
              onChange={tags => setCity({ ...city, weaknesses: tags as DamageType[] })}
              color="red"
            />
          </div>
          <div className="bg-stone-900/60 p-4 rounded-xl border border-stone-800">
            <TagSelector
              label="Factions"
              options={FACTIONS}
              selected={city.factions}
              onChange={tags => setCity({ ...city, factions: tags as any })}
              color="purple"
            />
          </div>
        </div>
      </div>
    </div>
  );
};
