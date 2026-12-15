import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Compass,
  Crown,
  Dices,
  Film,
  Layers,
  Map as MapIcon,
  MessageSquareText,
  Package,
  ScrollText,
  Search,
  Shield,
  Swords,
  Users,
  Wand2,
  X,
} from 'lucide-react';
import {
  buildStudioSearchIndex,
  filterStudioSearchItems,
  StudioEntityKind,
  StudioSearchItem,
} from '../../services/studioSearchService';
import { assetService } from '../../services/assetService';

interface StudioCommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
  onSelect: (editorCategory: string, targetId: string | null) => void;
  refreshKey?: number;
}

const FILTER_TABS: { id: StudioEntityKind | 'all'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'quest', label: 'Quests' },
  { id: 'agent', label: 'NPCs & Mobs' },
  { id: 'location', label: 'Locations' },
  { id: 'item', label: 'Items' },
  { id: 'faction', label: 'Factions' },
  { id: 'module', label: 'Modules' },
];

const renderKindIcon = (kind: StudioEntityKind) => {
  switch (kind) {
    case 'quest':
      return <ScrollText size={15} className="text-[#dfb563]" />;
    case 'agent':
      return <Users size={15} className="text-[#e8ce9e]" />;
    case 'location':
      return <MapIcon size={15} className="text-[#6c9be8]" />;
    case 'faction':
      return <Shield size={15} className="text-[#59a976]" />;
    case 'item':
      return <Package size={15} className="text-[#dfb563]" />;
    case 'event':
      return <MessageSquareText size={15} className="text-[#b6a68d]" />;
    case 'action':
      return <Dices size={15} className="text-[#a78bfa]" />;
    case 'narrative':
      return <Film size={15} className="text-[#dfb563]" />;
    case 'spell':
      return <Wand2 size={15} className="text-[#6c9be8]" />;
    case 'skill':
      return <Swords size={15} className="text-[#cf564e]" />;
    case 'class':
      return <Crown size={15} className="text-[#dfb563]" />;
    default:
      return <Compass size={15} className="text-[#a6967f]" />;
  }
};

export const StudioCommandPalette: React.FC<StudioCommandPaletteProps> = ({
  isOpen,
  onClose,
  onSelect,
  refreshKey = 0,
}) => {
  const [query, setQuery] = useState('');
  const [kindFilter, setKindFilter] = useState<StudioEntityKind | 'all'>('all');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const index = useMemo(() => {
    if (!isOpen) return [];
    return buildStudioSearchIndex();
  }, [isOpen, refreshKey]);

  const results = useMemo(
    () => filterStudioSearchItems(index, query, kindFilter, 28),
    [index, query, kindFilter]
  );

  useEffect(() => {
    if (isOpen) {
      setQuery('');
      setKindFilter('all');
      setActiveIndex(0);
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [isOpen]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query, kindFilter]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (results.length > 0 ? (prev + 1) % results.length : 0));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) =>
          results.length > 0 ? (prev - 1 + results.length) % results.length : 0
        );
      } else if (e.key === 'Enter' && results[activeIndex]) {
        e.preventDefault();
        const chosen = results[activeIndex];
        onSelect(chosen.editorCategory, chosen.id || null);
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, results, activeIndex, onClose, onSelect]);

  if (!isOpen) return null;

  const handleChoose = (item: StudioSearchItem) => {
    onSelect(item.editorCategory, item.id || null);
    onClose();
  };

  return (
    <div
      data-testid="studio-command-palette"
      className="fixed inset-0 z-[90] flex items-start justify-center pt-[10vh] px-4 bg-black/70 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-[#191512] border border-[#e8ce9e]/20 rounded-xl shadow-2xl overflow-hidden flex flex-col max-h-[72vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Search Header */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#e8ce9e]/12 bg-[#14110e]">
          <Search size={17} className="text-[#dfb563] shrink-0" />
          <input
            ref={inputRef}
            data-testid="studio-command-input"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Jump to any quest, NPC, location, item, faction, or editor..."
            className="flex-1 bg-transparent text-sm text-[#f3ead8] placeholder-[#7f715d] outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quick jump"
            className="p-1.5 rounded-lg text-[#a6967f] hover:text-[#f3ead8] hover:bg-[#221c17] transition-colors cursor-pointer"
          >
            <X size={15} />
          </button>
        </div>

        {/* Category Filter Tabs */}
        <div className="flex items-center gap-1 px-3 py-2 border-b border-[#e8ce9e]/10 bg-[#15120f] overflow-x-auto no-scrollbar">
          {FILTER_TABS.map((tab) => {
            const active = kindFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setKindFilter(tab.id)}
                className={`px-2.5 py-1 rounded-md text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#2b241d] text-[#dfb563]'
                    : 'text-[#a6967f] hover:text-[#f3ead8] hover:bg-[#221c17]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Results */}
        <div className="flex-1 overflow-y-auto divide-y divide-[#e8ce9e]/8">
          {results.length === 0 ? (
            <div className="px-6 py-12 text-center">
              <Layers size={22} className="mx-auto text-[#7f715d] mb-2" />
              <p className="text-sm font-medium text-[#f3ead8]">No matching entities found</p>
              <p className="text-xs text-[#a6967f] mt-1">
                Try searching by title, ID, location name, or switch category filters.
              </p>
            </div>
          ) : (
            results.map((item, idx) => {
              const isSelected = idx === activeIndex;
              return (
                <button
                  key={item.key}
                  type="button"
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => handleChoose(item)}
                  className={`w-full px-4 py-2.5 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                    isSelected ? 'bg-[#261f18]' : 'hover:bg-[#1e1915]'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {item.icon ? (
                      <img
                        src={assetService.getAvatarUrl(item.icon)}
                        alt={item.title}
                        referrerPolicy="no-referrer"
                        className="w-8 h-8 rounded-md object-cover bg-[#100d0b] border border-[#e8ce9e]/15 shrink-0"
                      />
                    ) : (
                      <div className="w-8 h-8 rounded-md bg-[#120f0c] border border-[#e8ce9e]/12 flex items-center justify-center shrink-0">
                        {renderKindIcon(item.kind)}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="text-sm font-medium text-[#f3ead8] truncate">
                        {item.title}
                      </div>
                      <div className="text-xs text-[#a6967f] truncate">{item.subtitle}</div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 text-xs text-[#a6967f] whitespace-nowrap shrink-0">
                    <span className={isSelected ? 'text-[#dfb563]' : ''}>
                      {item.categoryLabel}
                    </span>
                    {item.id && (
                      <>
                        <span className="text-[#5e5242]" aria-hidden="true">·</span>
                        <span className="font-mono text-[11px] text-[#7f715d] max-w-[140px] truncate">
                          {item.id}
                        </span>
                      </>
                    )}
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Footer Keyboard Hints */}
        <div className="px-4 py-2 border-t border-[#e8ce9e]/10 bg-[#14110e] flex items-center justify-between text-[11px] text-[#8d7e69]">
          <div className="flex items-center gap-3">
            <span>↑↓ Navigate</span>
            <span aria-hidden="true">·</span>
            <span>Enter Open</span>
            <span aria-hidden="true">·</span>
            <span>Esc Dismiss</span>
          </div>
          <span className="font-mono tabular-nums">{results.length} shown</span>
        </div>
      </div>
    </div>
  );
};
