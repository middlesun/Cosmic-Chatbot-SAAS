import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, RotateCcw, SlidersHorizontal, X } from 'lucide-react';
import {
  BRAND_TYPOGRAPHY_CHANGE_EVENT,
  DEFAULT_DISPLAY_PRESET_ID,
  getActiveBrandTypography,
  LEGACY_SERIF_PRESET,
  resetBrandTypographyToDefault,
  saveBrandPresetSelection,
  TYPOGRAPHY_PRESETS,
} from '../../lib/typographyPresets';

const SHORT_NAMES: Record<string, string> = {
  plus_jakarta_sans: 'Jakarta Sans',
  space_grotesk: 'Space Grotesk',
  ibm_plex_sans: 'IBM Plex',
  manrope: 'Manrope',
  sora: 'Sora',
  instrument_sans: 'Instrument',
  dm_sans: 'DM Sans',
  outfit: 'Outfit',
  bricolage_grotesque: 'Bricolage',
};

const TypographySwitcherDock: React.FC = () => {
  const [collapsed, setCollapsed] = useState(false);
  const [activeId, setActiveId] = useState<string>(() => getActiveBrandTypography().presetId);

  useEffect(() => {
    const sync = () => setActiveId(getActiveBrandTypography().presetId);
    window.addEventListener(BRAND_TYPOGRAPHY_CHANGE_EVENT, sync);
    window.addEventListener('storage', sync);
    return () => {
      window.removeEventListener(BRAND_TYPOGRAPHY_CHANGE_EVENT, sync);
      window.removeEventListener('storage', sync);
    };
  }, []);

  const handleSelect = (presetId: string) => {
    setActiveId(presetId);
    saveBrandPresetSelection(presetId);
  };

  const handleResetDefault = () => {
    setActiveId(DEFAULT_DISPLAY_PRESET_ID);
    resetBrandTypographyToDefault();
  };

  if (collapsed) {
    return (
      <div className="fixed bottom-4 left-4 z-40 hidden sm:flex items-center gap-2">
        <button
          type="button"
          onClick={() => setCollapsed(false)}
          className="inline-flex items-center gap-2 rounded-full border border-[#3D3830]/18 bg-[#FDFBF7]/95 backdrop-blur-md px-3.5 py-2 text-xs font-medium text-[#3D3830] shadow-lg hover:bg-[#F1ECE3] transition-colors cursor-pointer"
        >
          <SlidersHorizontal className="h-3.5 w-3.5 text-[#725C3F]" />
          <span>Brand Typography ({TYPOGRAPHY_PRESETS.length})</span>
        </button>
      </div>
    );
  }

  return (
    <aside
      aria-label="Live brand typography switcher"
      className="fixed bottom-4 left-4 z-40 hidden md:flex flex-col gap-2.5 max-w-[580px] rounded-2xl border border-[#3D3830]/16 bg-[#FDFBF7]/95 backdrop-blur-md p-3.5 shadow-[0_18px_40px_-14px_rgba(61,56,48,0.28)]"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <SlidersHorizontal className="h-3.5 w-3.5 text-[#725C3F]" aria-hidden="true" />
          <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#725C3F]">
            Brand Typography · Live Across Site &amp; App
          </span>
        </div>

        <div className="flex items-center gap-2">
          {activeId !== DEFAULT_DISPLAY_PRESET_ID && (
            <button
              type="button"
              onClick={handleResetDefault}
              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-[11px] font-medium text-[#5C5449] hover:bg-[#F1ECE3] hover:text-[#3D3830] cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Default</span>
            </button>
          )}
          <Link
            to="/font-lab"
            className="inline-flex items-center gap-1 rounded-md bg-[#4A453D] px-2.5 py-1 text-[11px] font-medium text-[#FAF7F2] hover:bg-[#38342E] transition-colors"
          >
            <span>Open Font Control Center</span>
            <ArrowUpRight className="h-3 w-3" />
          </Link>
          <button
            type="button"
            aria-label="Minimize font preview bar"
            onClick={() => setCollapsed(true)}
            className="inline-flex h-6 w-6 items-center justify-center rounded-md text-[#5C5449] hover:bg-[#F1ECE3] hover:text-[#3D3830] cursor-pointer"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1.5">
        {TYPOGRAPHY_PRESETS.slice(0, 6).map((preset) => {
          const isSelected = activeId === preset.id;
          return (
            <button
              key={preset.id}
              type="button"
              onClick={() => handleSelect(preset.id)}
              style={{ fontFamily: preset.displayFontFamily }}
              className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                isSelected
                  ? 'border-[#4A453D] bg-[#4A453D] text-[#FAF7F2]'
                  : 'border-[#3D3830]/14 bg-[#FAF7F2] text-[#3D3830] hover:border-[#3D3830]/35 hover:bg-[#F1ECE3]'
              }`}
            >
              {SHORT_NAMES[preset.id] || preset.name}
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => handleSelect(LEGACY_SERIF_PRESET.id)}
          style={{ fontFamily: LEGACY_SERIF_PRESET.displayFontFamily }}
          className={`rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
            activeId === LEGACY_SERIF_PRESET.id
              ? 'border-[#7A3E36] bg-[#7A3E36] text-[#FAF7F2]'
              : 'border-[#3D3830]/14 bg-[#FAF7F2] text-[#8B8275] hover:border-[#3D3830]/35 hover:text-[#3D3830]'
          }`}
        >
          Legacy Serif
        </button>
      </div>
    </aside>
  );
};

export default TypographySwitcherDock;
