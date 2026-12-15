import React, { useEffect } from 'react';
import { ItemDefinition, LoreFont } from '../types';
import { assetService } from '../services/assetService';
import { audioService } from '../services/audioService';
import { BookOpen, Feather, ScrollText, X } from 'lucide-react';

interface LoreModalProps {
  item: ItemDefinition | null;
  onClose: () => void;
}

export const LORE_FONT_META: Record<
  LoreFont,
  {
    label: string;
    badge: string;
    className: string;
  }
> = {
  serif: {
    label: 'Chronicle Serif',
    badge: 'Illuminated Codex',
    className: 'font-serif text-[15px] sm:text-base leading-relaxed text-[#f4ead5]',
  },
  handwritten: {
    label: 'Handwritten Script',
    badge: 'Field Notebook',
    className: 'font-handwritten text-xl sm:text-2xl leading-relaxed text-[#f5e7c6]',
  },
  runic: {
    label: 'Ancient Inscription',
    badge: 'Runic Tablet',
    className: 'font-runic text-sm sm:text-[15px] tracking-wider leading-loose text-[#e9d5ff]',
  },
  mono: {
    label: 'Scribe Ledger',
    badge: 'Archival Ledger',
    className: 'font-mono text-xs sm:text-sm leading-relaxed text-stone-200',
  },
};

export const LoreModal: React.FC<LoreModalProps> = ({ item, onClose }) => {
  useEffect(() => {
    if (item) {
      audioService.playUiSound('page_turn');
    }
  }, [item]);

  if (!item) return null;

  const resolvedFont: LoreFont = item.loreFont || 'serif';
  const fontMeta = LORE_FONT_META[resolvedFont] || LORE_FONT_META.serif;
  const resolvedDrawingUrl = assetService.getLoreImageUrl(item.loreImage);
  const bodyText = (item.loreText && item.loreText.trim()) || item.description || '';
  const paragraphs = bodyText.split(/\n\s*\n/);

  return (
    <div
      data-testid="lore-modal"
      onClick={() => {
        audioService.playUiSound('page_turn');
        onClose();
      }}
      className="fixed inset-0 z-[220] flex items-center justify-center p-3 sm:p-5 bg-black/85 backdrop-blur-md animate-fade-in"
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-2xl rpg-modal-frame flex flex-col max-h-[88vh] overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 px-5 py-4 rpg-modal-header shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rpg-slot flex items-center justify-center shrink-0">
              <img
                src={assetService.getItemUrl(item.icon)}
                alt={item.name}
                className="w-8 h-8 object-contain"
              />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2
                  data-testid="lore-modal-title"
                  className="text-base sm:text-lg font-serif font-bold text-[#f4ead5] truncate"
                >
                  {item.name}
                </h2>
                <span className="inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-mono uppercase tracking-wider bg-[#120f0c] text-[#dfb563] border border-[#dfb563]/40">
                  <Feather size={11} />
                  {fontMeta.badge}
                </span>
              </div>
              <p className="text-xs text-[#b6a68d] truncate mt-0.5">{item.description}</p>
            </div>
          </div>

          <button
            type="button"
            data-testid="lore-modal-close"
            onClick={() => {
              audioService.playUiSound('click');
              onClose();
            }}
            aria-label="Close Lore Entry"
            className="p-2 rpg-btn-iron text-[#b6a68d] hover:text-[#f4ead5] transition-colors cursor-pointer shrink-0"
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Manuscript / Drawing Body */}
        <div
          data-testid="lore-modal-scroll-container"
          className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-5 bg-[#120f0c]"
        >
          {/* Optional Attached Drawing / Photo */}
          {resolvedDrawingUrl && (
            <figure
              data-testid="lore-modal-image-frame"
              className="overflow-hidden rpg-plaque"
            >
              <div className="max-h-64 sm:max-h-72 w-full flex items-center justify-center bg-[#0c0a08] overflow-hidden">
                <img
                  data-testid="lore-modal-image"
                  src={resolvedDrawingUrl}
                  alt={`${item.name} illustration`}
                  className="w-full h-full max-h-64 sm:max-h-72 object-contain"
                />
              </div>
              <figcaption className="px-3.5 py-2 text-[11px] font-mono text-[#b6a68d] border-t border-[#dfb563]/20 flex items-center justify-between bg-[#16120e]">
                <span className="flex items-center gap-1.5 text-[#dfb563]">
                  <BookOpen size={12} /> Attached Illustration / Sketch
                </span>
                <span className="uppercase tracking-wider text-[10px] text-[#8f806b]">
                  {fontMeta.label}
                </span>
              </figcaption>
            </figure>
          )}

          {/* Scrollable Text Passage */}
          {bodyText && (
            <div
              data-testid="lore-modal-text"
              data-lore-font={resolvedFont}
              className={`rpg-plaque p-5 sm:p-6 space-y-4 ${fontMeta.className}`}
            >
              {paragraphs.map((para, idx) => (
                <p key={idx} className="whitespace-pre-line">
                  {para}
                </p>
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-[#dfb563]/25 bg-[#1b1510] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-2 text-[11px] text-[#b6a68d] font-mono">
            <ScrollText size={13} className="text-[#dfb563]" />
            <span>Script: {fontMeta.label}</span>
          </div>
          <button
            type="button"
            onClick={() => {
              audioService.playUiSound('click');
              onClose();
            }}
            className="px-4 py-1.5 text-xs font-serif font-bold uppercase tracking-wider rpg-btn-gold transition-colors cursor-pointer"
          >
            Close Tome
          </button>
        </div>
      </div>
    </div>
  );
};
