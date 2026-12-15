import React, { useMemo, useState } from 'react';
import { ChevronDown, ChevronRight, Image as ImageIcon, Search } from 'lucide-react';
import { Agent, CustomBackgroundAsset } from '../../../types';
import { assetService, BACKGROUND_TEMPLATE_LIST } from '../../../services/assetService';

const BUILTIN_PORTRAITS = [
  'elder.png',
  'guard.png',
  'merchant.png',
  'alchemist.png',
  'bandit.png',
  'wolf.png',
  'goblin.png',
  'skeleton.png',
  'dragon.png',
];

interface PortraitGalleryPickerProps {
  value: string;
  onChange: (nextIcon: string) => void;
  npcList: Agent[];
  label?: string;
}

export const PortraitGalleryPicker: React.FC<PortraitGalleryPickerProps> = ({
  value,
  onChange,
  npcList,
  label = 'Portrait Artwork',
}) => {
  const [open, setOpen] = useState(false);
  const [filter, setFilter] = useState('');

  const portraitOptions = useMemo(() => {
    const seen = new Set<string>();
    const list: { token: string; label: string }[] = [];

    const add = (token: string, lbl: string) => {
      const clean = (token || '').trim();
      if (!clean || seen.has(clean)) return;
      seen.add(clean);
      list.push({ token: clean, label: lbl });
    };

    npcList.forEach((a) => {
      if (a.icon) add(a.icon, a.name);
    });
    BUILTIN_PORTRAITS.forEach((p) => add(p, p.replace(/\.png$/i, '')));
    return list;
  }, [npcList]);

  const filtered = useMemo(() => {
    const q = filter.trim().toLowerCase();
    if (!q) return portraitOptions;
    return portraitOptions.filter(
      (o) => o.label.toLowerCase().includes(q) || o.token.toLowerCase().includes(q)
    );
  }, [portraitOptions, filter]);

  return (
    <div className="relative">
      <label className="block text-xs font-medium text-[#a6967f] mb-1.5">{label}</label>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full px-2.5 py-1.5 rounded-lg bg-[#14110e] border border-[#e8ce9e]/14 hover:border-[#dfb563]/45 flex items-center justify-between gap-2.5 text-left transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <img
            src={assetService.getAvatarUrl(value)}
            alt={value}
            referrerPolicy="no-referrer"
            className="w-7 h-7 rounded-md object-cover bg-[#100d0b] border border-[#e8ce9e]/16 shrink-0"
          />
          <span className="text-xs text-[#f3ead8] truncate font-mono">{value || 'elder.png'}</span>
        </div>
        <ChevronDown size={14} className="text-[#8d7e69] shrink-0" />
      </button>

      {open && (
        <div className="mt-1.5 p-3 rounded-xl bg-[#1a1612] border border-[#e8ce9e]/20 shadow-xl space-y-2.5 z-30">
          <div className="relative">
            <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-[#7f715d]" />
            <input
              type="text"
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              placeholder="Filter portraits or NPC artwork..."
              className="w-full pl-8 pr-2.5 py-1.5 rounded-lg bg-[#110e0c] border border-[#e8ce9e]/12 text-xs text-[#f3ead8] outline-none focus:border-[#dfb563]"
            />
          </div>

          <div className="grid grid-cols-4 sm:grid-cols-5 gap-2 max-h-44 overflow-y-auto pr-1">
            {filtered.map((opt) => {
              const active = opt.token === value;
              return (
                <button
                  key={opt.token}
                  type="button"
                  onClick={() => {
                    onChange(opt.token);
                    setOpen(false);
                  }}
                  title={opt.label}
                  className={`p-1.5 rounded-lg border flex flex-col items-center gap-1 transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#2a2219] border-[#dfb563]'
                      : 'bg-[#120f0c] border-[#e8ce9e]/10 hover:border-[#dfb563]/45'
                  }`}
                >
                  <img
                    src={assetService.getAvatarUrl(opt.token)}
                    alt={opt.label}
                    referrerPolicy="no-referrer"
                    className="w-10 h-10 rounded object-cover"
                  />
                  <span className="text-[10px] text-[#c8b9a3] truncate w-full text-center">
                    {opt.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

interface BackdropVisualPickerProps {
  value: string;
  previewHintText: string;
  customBackgrounds: CustomBackgroundAsset[];
  onChange: (nextBg: string | undefined) => void;
}

export const BackdropVisualPicker: React.FC<BackdropVisualPickerProps> = ({
  value,
  previewHintText,
  customBackgrounds,
  onChange,
}) => {
  const [open, setOpen] = useState(false);
  const resolved = assetService.resolveStageBackground(value, previewHintText, customBackgrounds);

  return (
    <div className="space-y-1.5">
      <label className="block text-xs font-medium text-[#a6967f]">Scene Backdrop</label>
      <div className="flex items-center gap-2.5">
        <img
          src={resolved.imageUrl}
          alt="Scene backdrop preview"
          referrerPolicy="no-referrer"
          className="w-16 h-10 rounded-lg object-cover border border-[#e8ce9e]/16 shrink-0 bg-[#100d0b]"
        />
        <select
          value={value}
          onChange={(e) => onChange(e.target.value || undefined)}
          className="flex-1 bg-[#14110e] border border-[#e8ce9e]/14 rounded-lg px-2.5 py-2 text-xs text-[#f3ead8] outline-none focus:border-[#dfb563]"
        >
          <option value="">Auto (Match Chapter Setting)</option>
          <optgroup label="Built-In Templates">
            {BACKGROUND_TEMPLATE_LIST.map((tpl) => (
              <option key={tpl.id} value={tpl.token}>
                Template: {tpl.name}
              </option>
            ))}
          </optgroup>
          {customBackgrounds.length > 0 && (
            <optgroup label="Custom Uploaded">
              {customBackgrounds.map((cb) => (
                <option key={cb.id} value={cb.id}>
                  Custom: {cb.name}
                </option>
              ))}
            </optgroup>
          )}
        </select>

        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          title="Browse backdrops visually"
          className="p-2 rounded-lg bg-[#14110e] border border-[#e8ce9e]/14 hover:border-[#dfb563]/45 text-[#a6967f] hover:text-[#dfb563] transition-colors cursor-pointer shrink-0"
        >
          <ImageIcon size={14} />
        </button>
      </div>

      {open && (
        <div className="p-2.5 rounded-xl bg-[#1a1612] border border-[#e8ce9e]/18 grid grid-cols-3 gap-2 max-h-44 overflow-y-auto">
          <button
            type="button"
            onClick={() => {
              onChange(undefined);
              setOpen(false);
            }}
            className={`p-2 rounded-lg border text-xs text-center cursor-pointer ${
              !value
                ? 'bg-[#282018] border-[#dfb563] text-[#dfb563]'
                : 'bg-[#120f0c] border-[#e8ce9e]/10 text-[#a6967f] hover:border-[#dfb563]/45'
            }`}
          >
            Auto Match
          </button>
          {BACKGROUND_TEMPLATE_LIST.map((tpl) => {
            const url = assetService.resolveStageBackground(tpl.token, '', customBackgrounds).imageUrl;
            const active = value === tpl.token;
            return (
              <button
                key={tpl.id}
                type="button"
                onClick={() => {
                  onChange(tpl.token);
                  setOpen(false);
                }}
                className={`rounded-lg overflow-hidden border text-left cursor-pointer ${
                  active ? 'border-[#dfb563]' : 'border-[#e8ce9e]/10 hover:border-[#dfb563]/45'
                }`}
              >
                <img
                  src={url}
                  alt={tpl.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-11 object-cover"
                />
                <div className="px-1.5 py-1 text-[10px] text-[#d9cbb4] truncate bg-[#120f0c]">
                  {tpl.name}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};

interface DisclosureDrawerProps {
  title: string;
  summary?: string;
  activeBadgeText?: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}

export const DisclosureDrawer: React.FC<DisclosureDrawerProps> = ({
  title,
  summary,
  activeBadgeText,
  defaultOpen = false,
  children,
}) => {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div className="border-t border-[#e8ce9e]/10 pt-3">
      <button
        type="button"
        onClick={() => setIsOpen((v) => !v)}
        className="w-full flex items-center justify-between gap-3 py-1 text-left group cursor-pointer"
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[#8d7e69] group-hover:text-[#dfb563] transition-colors shrink-0">
            {isOpen ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
          </span>
          <span className="text-xs font-semibold text-[#f3ead8] group-hover:text-[#dfb563] transition-colors truncate">
            {title}
          </span>
        </div>
        <div className="flex items-center gap-2 text-[11px] shrink-0">
          {activeBadgeText ? (
            <span className="font-mono text-[#dfb563]">{activeBadgeText}</span>
          ) : (
            summary && <span className="text-[#7f715d] hidden sm:inline">{summary}</span>
          )}
        </div>
      </button>

      {isOpen && <div className="pt-3 space-y-3">{children}</div>}
    </div>
  );
};
