import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Image as ImageIcon,
  Lock,
  Palette,
  Plus,
  RotateCcw,
  Sparkles,
  Tag,
  Trash2,
  Upload,
} from 'lucide-react';
import CustomSelect from '../../app/CustomSelect';
import {
  ACTIVE_COMPANION_GROUP_OPTIONS,
  COMPANION_GROUP_OPTIONS,
  type CompanionCategoryTag,
  type CompanionGroup,
  type CompanionMonogramPalette,
} from '../../app/chatTypes';
import {
  CONSULTANTS_ONLY_MODE,
  normalizePersonalityV2,
  type CompanionSpecializationTag,
} from '../../../lib/companionV2Schema';
import {
  DEFAULT_WALLPAPER_BLUR,
  DEFAULT_WALLPAPER_DIM,
  DEFAULT_WALLPAPER_OPACITY,
  buildExperienceAmbientGradient,
  buildExperienceThemeStyle,
  buildExperienceWallpaperLayer,
  extractPaletteFromImageUrlClientSide,
  normalizeHexColor,
  resolveEffectiveBackdropMode,
  validateSafeWallpaperUrl,
  type ExperienceAppearanceConfig,
  type ExperienceBackdropMode,
  type ExperienceColourThemeMode,
  type ExperienceScrimTone,
  type ExperienceThemePalette,
} from '../../../lib/experienceTheme';
import {
  ACTIVE_CATEGORY_OPTIONS,
  CATEGORY_OPTIONS,
  SEX_OPTIONS,
  slugifyName,
  type AdminCompanionRecord,
  type PortraitGalleryItem,
} from './companionStudioTypes';

interface CompanionPublicProfileTabProps {
  draft: AdminCompanionRecord;
  setDraft: React.Dispatch<React.SetStateAction<AdminCompanionRecord | null>>;
  isCreating: boolean;
  coreIdentityLocked: boolean;
  secondaryText: string;
  setSecondaryText: React.Dispatch<React.SetStateAction<string>>;
  situationTagsText: string;
  setSituationTagsText: React.Dispatch<React.SetStateAction<string>>;
  specializations: CompanionSpecializationTag[];
  availablePortraits: PortraitGalleryItem[];
  monogramPalettes: Record<string, CompanionMonogramPalette>;
  getAccessToken: () => Promise<string | null>;
  onFeedback: (msg: string) => void;
}

const CompanionPublicProfileTab: React.FC<CompanionPublicProfileTabProps> = ({
  draft,
  setDraft,
  isCreating,
  coreIdentityLocked,
  secondaryText,
  setSecondaryText,
  situationTagsText,
  setSituationTagsText,
  specializations,
  availablePortraits,
  monogramPalettes,
  getAccessToken,
  onFeedback,
}) => {
  const [uploadingDp, setUploadingDp] = useState(false);
  const [dpUploadError, setDpUploadError] = useState<string | null>(null);
  const dpFileInputRef = useRef<HTMLInputElement | null>(null);
  const [extractingPalette, setExtractingPalette] = useState(false);
  const [extractNotice, setExtractNotice] = useState<{
    tone: 'ok' | 'warn' | 'error';
    message: string;
  } | null>(null);

  const appearance = draft.personality_v2_json?.appearance || null;
  const wallpaperUrl = appearance?.wallpaper?.url || '';
  const wallpaperOpacity =
    typeof appearance?.wallpaper?.opacity === 'number'
      ? appearance.wallpaper.opacity
      : DEFAULT_WALLPAPER_OPACITY;
  const wallpaperDim =
    typeof appearance?.wallpaper?.dim === 'number'
      ? appearance.wallpaper.dim
      : DEFAULT_WALLPAPER_DIM;
  const wallpaperBlur =
    typeof appearance?.wallpaper?.blur === 'number'
      ? appearance.wallpaper.blur
      : DEFAULT_WALLPAPER_BLUR;
  const wallpaperBackdropMode: ExperienceBackdropMode =
    resolveEffectiveBackdropMode(appearance, 'on');
  const wallpaperScrimTone: ExperienceScrimTone =
    appearance?.wallpaper?.scrim_tone || 'auto';
  const wallpaperLuminance = appearance?.wallpaper?.luminance;
  const colorThemeMode: ExperienceColourThemeMode =
    appearance?.color_theme?.mode || 'default';
  const themePalette: ExperienceThemePalette = appearance?.color_theme?.palette || {};

  const wallpaperValidation = useMemo(
    () => validateSafeWallpaperUrl(wallpaperUrl),
    [wallpaperUrl]
  );

  const previewThemeStyle = useMemo(
    () => buildExperienceThemeStyle(appearance, draft.monogram_palette, 'dark_obsidian'),
    [appearance, draft.monogram_palette]
  );
  const previewWallpaperLayer = useMemo(
    () => buildExperienceWallpaperLayer(appearance),
    [appearance]
  );
  const previewAmbientGradient = useMemo(
    () => buildExperienceAmbientGradient(appearance, draft.monogram_palette),
    [appearance, draft.monogram_palette]
  );

  const updateAppearance = (
    updater: (prev: ExperienceAppearanceConfig | null) => ExperienceAppearanceConfig | null
  ) => {
    setDraft((prev) => {
      if (!prev) return prev;
      const baseV2 = normalizePersonalityV2(prev.personality_v2_json);
      const nextAppearance = updater(baseV2.appearance || null);
      return {
        ...prev,
        personality_v2_json: {
          ...baseV2,
          appearance: nextAppearance,
        },
      };
    });
  };

  const handleExtractPalette = async () => {
    setExtractNotice(null);
    const check = validateSafeWallpaperUrl(wallpaperUrl);
    if (!check.valid || !check.url) {
      setExtractNotice({
        tone: 'error',
        message: check.error || 'Enter a valid https:// or /... wallpaper URL first.',
      });
      return;
    }
    setExtractingPalette(true);
    try {
      const result = await extractPaletteFromImageUrlClientSide(check.url);
      if (!result.ok) {
        setExtractNotice({
          tone: result.reason === 'cors_blocked' ? 'warn' : 'error',
          message: result.message,
        });
        return;
      }
      updateAppearance((prev) => ({
        wallpaper: {
          url: prev?.wallpaper?.url || check.url,
          opacity: typeof prev?.wallpaper?.opacity === 'number' ? prev.wallpaper.opacity : wallpaperOpacity,
          dim: typeof prev?.wallpaper?.dim === 'number' ? prev.wallpaper.dim : wallpaperDim,
          blur: typeof prev?.wallpaper?.blur === 'number' ? prev.wallpaper.blur : wallpaperBlur,
          backdrop_mode: prev?.wallpaper?.backdrop_mode || (result.avgLuminance < 0.35 ? 'observatory' : 'framed'),
          scrim_tone: prev?.wallpaper?.scrim_tone || 'auto',
          luminance: result.avgLuminance,
        },
        color_theme: {
          mode: 'auto',
          palette: result.palette,
        },
      }));
      setExtractNotice({
        tone: 'ok',
        message: `Extracted harmonious swatches from ${result.sampledPixels} sampled pixels. Save draft or publish to apply — customers incur zero runtime extraction cost.`,
      });
    } finally {
      setExtractingPalette(false);
    }
  };

  const handleResetAppearance = () => {
    setExtractNotice(null);
    updateAppearance(() => null);
  };

  const selectedSpecs = Array.isArray(draft.specialization_slugs)
    ? draft.specialization_slugs
    : [];

  const toggleSpecialization = (slug: string) => {
    setDraft((prev) => {
      if (!prev) return prev;
      const current = Array.isArray(prev.specialization_slugs)
        ? prev.specialization_slugs
        : [];
      const exists = current.includes(slug);
      const next = exists
        ? current.filter((s) => s !== slug)
        : current.length < 10
        ? [...current, slug]
        : current;
      return { ...prev, specialization_slugs: next };
    });
  };

  const handleUploadPortraitFile = async (file: File) => {
    setDpUploadError(null);
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setDpUploadError('Please upload a PNG, JPEG, or WebP portrait image.');
      return;
    }

    setUploadingDp(true);
    try {
      const objectUrl = URL.createObjectURL(file);
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const img = new Image();
        img.onload = () => {
          try {
            const size = 320;
            const canvas = document.createElement('canvas');
            canvas.width = size;
            canvas.height = size;
            const ctx = canvas.getContext('2d');
            if (!ctx) {
              reject(new Error('Canvas context unavailable'));
              return;
            }
            const minSide = Math.min(img.width, img.height);
            const sx = Math.max(0, (img.width - minSide) / 2);
            const sy = Math.max(0, (img.height - minSide) / 2);
            ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
            let encoded = canvas.toDataURL('image/webp', 0.86);
            if (!encoded.startsWith('data:image/webp')) {
              encoded = canvas.toDataURL('image/jpeg', 0.88);
            }
            resolve(encoded);
          } catch (err) {
            reject(err);
          } finally {
            URL.revokeObjectURL(objectUrl);
          }
        };
        img.onerror = () => {
          URL.revokeObjectURL(objectUrl);
          reject(new Error('Could not decode selected image.'));
        };
        img.src = objectUrl;
      });

      const token = await getAccessToken();
      if (!token) {
        throw new Error('Admin session required.');
      }

      const res = await fetch('/api/admin/companions/upload-dp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ dataUrl }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.avatar_url) {
        throw new Error(data.error || 'Failed to upload portrait image.');
      }
      setDraft((prev) => (prev ? { ...prev, avatar_url: data.avatar_url } : prev));
      onFeedback('Portrait image cropped (320×320) and attached — save draft or publish to apply.');
    } catch (err) {
      setDpUploadError(err instanceof Error ? err.message : 'Portrait upload failed.');
    } finally {
      setUploadingDp(false);
    }
  };

  return (
    <div className="space-y-5">
      {!isCreating && coreIdentityLocked && (
        <div className="rounded-2xl border border-[#B8965A]/35 bg-[#B8965A]/8 px-3.5 py-2.5 text-xs text-[#5C5449] flex items-center gap-2">
          <Lock className="h-3.5 w-3.5 text-[#8B7355] shrink-0" />
          <span>
            Core identity protection is enabled. Name, slug, and gender are protected unless you unlock Core Identity in the Core Identity &amp; Voice tab.
          </span>
        </div>
      )}

      {/* Basic Identity */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        <label className="block space-y-1.5 sm:col-span-2">
          <span className="text-xs font-medium text-[#5C5449]">Display Name</span>
          <input
            type="text"
            value={draft.name}
            onChange={(e) => {
              const nextName = e.target.value;
              setDraft((prev) =>
                prev
                  ? {
                      ...prev,
                      name: nextName,
                      slug:
                        isCreating && (!prev.slug || prev.slug === slugifyName(prev.name))
                          ? slugifyName(nextName)
                          : prev.slug,
                    }
                  : prev
              );
            }}
            placeholder="e.g. Soul Mira"
            className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none"
          />
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-[#5C5449]">Slug ID</span>
          <input
            type="text"
            value={draft.slug}
            onChange={(e) =>
              setDraft((prev) =>
                prev
                  ? {
                      ...prev,
                      slug: e.target.value.toLowerCase().replace(/[^a-z0-9_-]/g, ''),
                    }
                  : prev
              )
            }
            placeholder="mira"
            className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-2.5 font-mono text-xs text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none"
          />
        </label>

        <div className="grid grid-cols-2 gap-2">
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-[#5C5449]">Age</span>
            <input
              type="number"
              min={18}
              max={95}
              value={draft.age}
              onChange={(e) =>
                setDraft((prev) =>
                  prev ? { ...prev, age: Number(e.target.value) || 30 } : prev
                )
              }
              className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2.5 font-mono text-xs tabular-nums text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none"
            />
          </label>
          <div className="space-y-1.5">
            <span className="text-xs font-medium text-[#5C5449]">Sex</span>
            <CustomSelect
              value={draft.sex}
              onChange={(val) =>
                setDraft((prev) =>
                  prev
                    ? {
                        ...prev,
                        sex: val === 'M' ? 'M' : val === 'NB' ? 'NB' : 'F',
                      }
                    : prev
                )
              }
              ariaLabel="Companion sex"
              surface="canvas"
              className="w-full"
              options={SEX_OPTIONS}
            />
          </div>
          <label className="col-span-2 flex items-center justify-between gap-3 rounded-xl border border-[#3D3830]/12 bg-[#FAF7F2] px-3.5 py-2.5 cursor-pointer">
            <div className="min-w-0">
              <div className="text-xs font-medium text-[#3D3830]">Display Age Publicly</div>
              <div className="text-[11px] text-[#8B8275]">
                Turn off to hide numeric age on cards, headers, roster rows, and previews. Age stays saved internally for persona calibration.
              </div>
            </div>
            <input
              type="checkbox"
              checked={draft.personality_v2_json?.display_age_publicly !== false}
              onChange={(e) => {
                const checked = e.target.checked;
                setDraft((prev) => {
                  if (!prev) return prev;
                  const baseV2 = prev.personality_v2_json;
                  return {
                    ...prev,
                    personality_v2_json: baseV2
                      ? { ...baseV2, display_age_publicly: checked }
                      : undefined,
                  };
                });
              }}
              className="h-4 w-4 accent-[#3D3830] shrink-0"
            />
          </label>
        </div>
      </div>

      {/* Classification & Hub Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div className="space-y-1.5">
          <span className="text-xs font-medium text-[#5C5449]">Companion Pillar Group</span>
          <CustomSelect
            value={draft.companion_group || 'spiritual_guides'}
            onChange={(val) =>
              setDraft((prev) =>
                prev ? { ...prev, companion_group: val as CompanionGroup } : prev
              )
            }
            ariaLabel="Companion pillar group"
            surface="canvas"
            className="w-full"
            options={(() => {
              const base = ACTIVE_COMPANION_GROUP_OPTIONS;
              const current = draft.companion_group;
              if (current && !base.some((g) => g.value === current)) {
                const legacy = COMPANION_GROUP_OPTIONS.find((g) => g.value === current);
                if (legacy) return [...base, legacy];
              }
              return base;
            })().map((g) => ({
              value: g.value,
              label: g.label,
              description: g.description,
            }))}
          />
        </div>

        <div className="space-y-1.5">
          <span className="text-xs font-medium text-[#5C5449]">Database Category</span>
          <CustomSelect
            value={draft.category_tag}
            onChange={(val) =>
              setDraft((prev) =>
                prev ? { ...prev, category_tag: val as CompanionCategoryTag } : prev
              )
            }
            ariaLabel="Companion hub category"
            surface="canvas"
            className="w-full"
            options={(() => {
              const base = ACTIVE_CATEGORY_OPTIONS;
              const current = draft.category_tag;
              if (current && !base.some((c) => c.value === current)) {
                const legacy = CATEGORY_OPTIONS.find((c) => c.value === current);
                if (legacy) return [...base, legacy];
              }
              return base;
            })()}
          />
        </div>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-[#5C5449]">Primary Expertise / Role</span>
          <input
            type="text"
            value={draft.primary_expertise}
            onChange={(e) =>
              setDraft((prev) =>
                prev ? { ...prev, primary_expertise: e.target.value } : prev
              )
            }
            placeholder="e.g. Deep Listener"
            className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none"
          />
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-[#5C5449]">
            Card Subtitle (Mini Card Role Line)
          </span>
          <input
            type="text"
            value={draft.card_subtitle || ''}
            onChange={(e) =>
              setDraft((prev) =>
                prev ? { ...prev, card_subtitle: e.target.value } : prev
              )
            }
            placeholder="e.g. Vedic Astrology · Life & Wisdom"
            className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-2.5 text-xs text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none"
          />
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-[#5C5449]">
            Secondary Strengths (comma-separated)
          </span>
          <input
            type="text"
            value={secondaryText}
            onChange={(e) => setSecondaryText(e.target.value)}
            placeholder="e.g. Grief Holding, Late-Night Company, Quiet Reflection"
            className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-2.5 text-xs text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none"
          />
        </label>

        <label className="block space-y-1.5">
          <span className="text-xs font-medium text-[#5C5449]">
            Discoverable Situation Tags (comma-separated)
          </span>
          <input
            type="text"
            value={situationTagsText}
            onChange={(e) => setSituationTagsText(e.target.value)}
            placeholder="e.g. heartbreak, breakup, moving-on"
            className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-2.5 text-xs text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none"
          />
        </label>

        <label className="block space-y-1.5 sm:col-span-2">
          <span className="text-xs font-medium text-[#5C5449]">
            Cultural &amp; Language Fluency
          </span>
          <input
            type="text"
            value={draft.cultural_fluency}
            onChange={(e) =>
              setDraft((prev) =>
                prev ? { ...prev, cultural_fluency: e.target.value } : prev
              )
            }
            placeholder="e.g. English & Hinglish · Warm Mumbai sensibility"
            className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-2.5 text-xs text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none"
          />
        </label>
      </div>

      {/* Specializations Multi-Select */}
      <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 space-y-3">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Tag className="h-3.5 w-3.5 text-[#8B7355]" />
            <span className="text-xs font-semibold text-[#3D3830]">
              Specializations ({selectedSpecs.length}/10)
            </span>
          </div>
          <span className="text-[11px] text-[#8B8275]">
            Used for Companion Hub filtering &amp; Matcher routing
          </span>
        </div>
        <div className="space-y-3">
          {(
            [
              { key: 'spiritual_guides', heading: 'Spiritual Guides · Specialization' },
              { key: 'everyday_companions', heading: 'Everyday Companions · Companionship Style' },
              { key: 'life_companions', heading: 'Life Companions · Area of Life' },
              { key: 'cross_cutting', heading: 'Cross-Cutting' },
            ] as const
          ).map((section) => {
            const groupSpecs = specializations.filter((s) => s.group === section.key);
            if (groupSpecs.length === 0) return null;
            const isArchivedSection =
              CONSULTANTS_ONLY_MODE &&
              (section.key === 'everyday_companions' || section.key === 'life_companions');
            const hasSelectedInSection = groupSpecs.some((s) => selectedSpecs.includes(s.slug));
            if (
              isArchivedSection &&
              draft.companion_group !== section.key &&
              !hasSelectedInSection
            ) {
              return null;
            }
            return (
              <div key={section.key} className="space-y-1.5">
                <p className="text-[11px] font-medium text-[#8B8275]">
                  {section.heading}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {groupSpecs.map((spec) => {
                    const active = selectedSpecs.includes(spec.slug);
                    return (
                      <button
                        key={spec.slug}
                        type="button"
                        onClick={() => toggleSpecialization(spec.slug)}
                        title={spec.description}
                        className={`rounded-full border px-3 py-1 text-[11px] font-medium transition-colors cursor-pointer ${
                          active
                            ? 'border-[#4A453D] bg-[#4A453D] text-[#FAF7F2]'
                            : 'border-[#3D3830]/14 bg-[#FDFBF7] text-[#5C5449] hover:border-[#3D3830]/30 hover:text-[#3D3830]'
                        } ${!spec.is_active ? 'opacity-60' : ''}`}
                      >
                        {spec.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Tagline & Bios */}
      <label className="block space-y-1.5">
        <span className="text-xs font-medium text-[#5C5449]">Tagline (Card Hook)</span>
        <input
          type="text"
          value={draft.tagline}
          onChange={(e) =>
            setDraft((prev) => (prev ? { ...prev, tagline: e.target.value } : prev))
          }
          placeholder="One warm line capturing their presence..."
          className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-2.5 text-sm text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none"
        />
      </label>

      <label className="block space-y-1.5">
        <span className="text-xs font-medium text-[#5C5449]">Short Bio (Directory Card)</span>
        <textarea
          rows={2}
          value={draft.short_bio}
          onChange={(e) =>
            setDraft((prev) => (prev ? { ...prev, short_bio: e.target.value } : prev))
          }
          className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-2.5 text-xs leading-relaxed text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none resize-y"
        />
      </label>

      <label className="block space-y-1.5">
        <span className="text-xs font-medium text-[#5C5449]">
          Full Bio (Profile Sheet &amp; Approach)
        </span>
        <textarea
          rows={4}
          value={draft.full_bio}
          onChange={(e) =>
            setDraft((prev) => (prev ? { ...prev, full_bio: e.target.value } : prev))
          }
          className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-2.5 text-xs leading-relaxed text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none resize-y"
        />
      </label>

      <label className="block space-y-1.5">
        <span className="text-xs font-medium text-[#5C5449]">
          How Conversations Feel (Expanded Profile Sheet)
        </span>
        <textarea
          rows={3}
          value={draft.how_conversations_feel || ''}
          onChange={(e) =>
            setDraft((prev) =>
              prev ? { ...prev, how_conversations_feel: e.target.value } : prev
            )
          }
          placeholder="Warm narrative describing what chatting with this companion feels like..."
          className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3.5 py-2.5 text-xs leading-relaxed text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none resize-y"
        />
      </label>

      {/* Welcome Messages */}
      <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <span className="text-xs font-semibold text-[#3D3830]">
              Opening Welcome Lines ({draft.welcome_messages.length})
            </span>
            <p className="text-[11px] text-[#8B8275]">
              Rotated naturally when a user starts a fresh conversation with {draft.name || 'this companion'}.
            </p>
          </div>
          <button
            type="button"
            onClick={() =>
              setDraft((prev) =>
                prev
                  ? {
                      ...prev,
                      welcome_messages: [...prev.welcome_messages, ''],
                    }
                  : prev
              )
            }
            className="inline-flex items-center gap-1 rounded-full border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-1.5 text-xs font-medium text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer whitespace-nowrap"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Opener</span>
          </button>
        </div>

        <div className="space-y-2">
          {draft.welcome_messages.map((msg, idx) => (
            <div key={idx} className="flex items-start gap-2">
              <span className="font-mono text-[11px] tabular-nums text-[#8B8275] pt-2.5 w-6 shrink-0">
                #{idx + 1}
              </span>
              <input
                type="text"
                value={msg}
                onChange={(e) => {
                  const val = e.target.value;
                  setDraft((prev) =>
                    prev
                      ? {
                          ...prev,
                          welcome_messages: prev.welcome_messages.map((m, i) =>
                            i === idx ? val : m
                          ),
                        }
                      : prev
                  );
                }}
                placeholder="Warm natural opener..."
                className="flex-1 rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-2 text-xs text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none"
              />
              {draft.welcome_messages.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setDraft((prev) =>
                      prev
                        ? {
                            ...prev,
                            welcome_messages: prev.welcome_messages.filter(
                              (_, i) => i !== idx
                            ),
                          }
                        : prev
                    )
                  }
                  aria-label={`Remove opener ${idx + 1}`}
                  className="p-2 rounded-lg border border-[#3D3830]/12 bg-[#FDFBF7] text-[#8B8275] hover:text-[#7A3E36] cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Portrait & Monogram Studio */}
      <div className="rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2] p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ImageIcon className="h-4 w-4 text-[#8B7355]" />
            <span className="text-xs font-semibold text-[#3D3830]">
              Editorial Portrait &amp; Monogram Palette
            </span>
          </div>
          {draft.avatar_url && (
            <button
              type="button"
              onClick={() =>
                setDraft((prev) => (prev ? { ...prev, avatar_url: null } : prev))
              }
              className="text-xs text-[#7A3E36] hover:underline cursor-pointer"
            >
              Use Monogram Only
            </button>
          )}
        </div>

        {availablePortraits.length > 0 && (
          <div className="space-y-1.5">
            <p className="text-[11px] text-[#8B8275]">
              Curated Watercolor Portraits (click to assign):
            </p>
            <div className="grid grid-cols-5 sm:grid-cols-8 md:grid-cols-10 gap-2">
              {availablePortraits.map((p) => {
                const selected = draft.avatar_url === p.url;
                return (
                  <button
                    key={p.url}
                    type="button"
                    onClick={() =>
                      setDraft((prev) =>
                        prev ? { ...prev, avatar_url: p.url } : prev
                      )
                    }
                    title={p.label}
                    className={`group flex flex-col items-center gap-1 rounded-xl p-1 border transition-colors cursor-pointer ${
                      selected
                        ? 'border-[#B8965A] bg-[#B8965A]/15'
                        : 'border-transparent hover:border-[#3D3830]/20 hover:bg-[#F1ECE3]'
                    }`}
                  >
                    <img
                      src={p.url}
                      alt={p.label}
                      className="h-10 w-10 rounded-full object-cover object-center"
                    />
                    <span className="text-[10px] text-[#5C5449] truncate w-full text-center">
                      {p.label}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-[#3D3830]/20 bg-[#FDFBF7] px-3.5 py-2.5">
          <div className="min-w-0">
            <p className="text-xs font-medium text-[#3D3830]">
              Upload Custom Display Picture (DP)
            </p>
            <p className="text-[11px] text-[#8B8275]">
              PNG, JPEG, or WebP · Auto-cropped square 320×320
            </p>
          </div>
          <div className="relative flex items-center gap-2 shrink-0">
            <input
              ref={dpFileInputRef}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              className="sr-only"
              onChange={(e) => {
                const picked = e.target.files?.[0];
                e.target.value = '';
                if (picked) void handleUploadPortraitFile(picked);
              }}
            />
            <button
              type="button"
              disabled={uploadingDp}
              onClick={() => dpFileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/18 bg-[#FAF7F2] px-3.5 py-1.5 text-xs font-medium text-[#3D3830] hover:bg-[#F1ECE3] disabled:opacity-50 transition-colors cursor-pointer"
            >
              <Upload className="h-3.5 w-3.5 text-[#8B7355]" />
              <span>{uploadingDp ? 'Processing…' : 'Upload Portrait Image'}</span>
            </button>
          </div>
        </div>
        {dpUploadError && <p className="text-xs text-[#7A3E36]">{dpUploadError}</p>}

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          <label className="block space-y-1.5">
            <span className="text-xs font-medium text-[#5C5449]">
              Custom Avatar URL (https:// or /assets/...)
            </span>
            <input
              type="text"
              value={draft.avatar_url || ''}
              onChange={(e) =>
                setDraft((prev) =>
                  prev ? { ...prev, avatar_url: e.target.value || null } : prev
                )
              }
              placeholder="/assets/companions/aira.jpg or https://..."
              className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FDFBF7] px-3 py-2 font-mono text-xs text-[#3D3830] focus:border-[#3D3830]/40 focus:outline-none"
            />
          </label>

          <div className="space-y-1.5">
            <span className="text-xs font-medium text-[#5C5449]">
              Monogram Fallback Swatches
            </span>
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              {Object.entries(monogramPalettes).map(([key, pal]) => {
                const active =
                  draft.monogram_palette.bg.toLowerCase() === pal.bg.toLowerCase();
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() =>
                      setDraft((prev) =>
                        prev ? { ...prev, monogram_palette: { ...pal } } : prev
                      )
                    }
                    title={key}
                    style={{
                      backgroundColor: pal.bg,
                      borderColor: pal.ring,
                      color: pal.ink,
                    }}
                    className={`h-8 w-8 rounded-full border-2 font-cc-display text-xs font-semibold flex items-center justify-center cursor-pointer transition-transform ${
                      active ? 'scale-110 ring-2 ring-[#3D3830]/40' : ''
                    }`}
                  >
                    {(draft.name || 'C').charAt(0).toUpperCase()}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      {/* Independent Wallpaper & Colour Theme Studio (Admin-only palette extraction) */}
      <div className="rounded-2xl border border-[rgba(61,56,48,0.12)] bg-[#FAF7F2] p-4 sm:p-5 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-2.5 min-w-0">
            <Palette className="h-4 w-4 text-[#8B7355] mt-0.5 shrink-0" />
            <div className="space-y-0.5 min-w-0">
              <h4 className="text-xs font-semibold text-[#3D3830]">
                Wallpaper &amp; Colour Theme Identity
              </h4>
              <p className="text-[11px] text-[#6E665B] leading-relaxed">
                Optional visual mood for chat chrome &amp; user bubbles. Wallpaper and colour mode are independent — never alters chart or semantic status colors.
              </p>
            </div>
          </div>
          {appearance && (
            <button
              type="button"
              onClick={handleResetAppearance}
              className="inline-flex items-center gap-1.5 rounded-full border border-[rgba(61,56,48,0.16)] bg-[#FFFFFF] px-3 py-1.5 text-[11px] font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#EFEAE0] transition-colors cursor-pointer shrink-0"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Reset to Default</span>
            </button>
          )}
        </div>

        {/* 1. Independent Wallpaper URL & Layer Controls */}
        <div className="rounded-xl border border-[rgba(61,56,48,0.10)] bg-[#FFFFFF] p-3.5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8B7355]">
              Background Wallpaper (Optional)
            </span>
            {wallpaperUrl && (
              <button
                type="button"
                onClick={() => {
                  setExtractNotice(null);
                  updateAppearance((prev) => ({
                    ...(prev || {}),
                    wallpaper: {
                      url: null,
                      opacity: wallpaperOpacity,
                      dim: wallpaperDim,
                      blur: wallpaperBlur,
                      backdrop_mode: appearance?.wallpaper?.backdrop_mode,
                      scrim_tone: wallpaperScrimTone,
                      ...(wallpaperLuminance !== undefined ? { luminance: wallpaperLuminance } : {}),
                    },
                  }));
                }}
                className="text-[11px] font-medium text-[#7A3E36] hover:underline cursor-pointer"
              >
                Clear wallpaper
              </button>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={wallpaperUrl}
              onChange={(e) => {
                const nextUrl = e.target.value;
                setExtractNotice(null);
                updateAppearance((prev) => ({
                  ...(prev || {}),
                  wallpaper: {
                    url: nextUrl.trim() ? nextUrl : null,
                    opacity: wallpaperOpacity,
                    dim: wallpaperDim,
                    blur: wallpaperBlur,
                    backdrop_mode: prev?.wallpaper?.backdrop_mode,
                    scrim_tone: wallpaperScrimTone,
                    ...(nextUrl.trim() === wallpaperUrl.trim() && wallpaperLuminance !== undefined
                      ? { luminance: wallpaperLuminance }
                      : {}),
                  },
                }));
              }}
              placeholder="https://... or /assets/wallpapers/soft-linen.jpg"
              aria-label="Wallpaper image URL"
              className={`flex-1 rounded-xl border bg-[#FAF7F2] px-3 py-2 font-mono text-xs text-[#3D3830] focus:outline-none ${
                wallpaperUrl && !wallpaperValidation.valid
                  ? 'border-[#A94438]'
                  : 'border-[rgba(61,56,48,0.15)] focus:border-[#8B7355]'
              }`}
            />
            <button
              type="button"
              disabled={extractingPalette || !wallpaperUrl.trim() || !wallpaperValidation.valid}
              onClick={() => void handleExtractPalette()}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[rgba(184,150,90,0.45)] bg-[#F7F1E5] px-3.5 py-2 text-xs font-semibold text-[#3D3830] hover:bg-[#EFE4CF] disabled:opacity-50 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#8B7355]" />
              <span>{extractingPalette ? 'Extracting…' : 'Extract palette from wallpaper'}</span>
            </button>
          </div>

          {wallpaperUrl && !wallpaperValidation.valid && (
            <p className="text-[11px] text-[#7A3E36] flex items-center gap-1.5">
              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
              <span>{wallpaperValidation.error}</span>
            </p>
          )}

          {extractNotice && (
            <div
              role="status"
              className={`rounded-xl border px-3 py-2 text-[11px] leading-relaxed flex items-start gap-2 ${
                extractNotice.tone === 'ok'
                  ? 'border-[rgba(45,106,79,0.28)] bg-[rgba(45,106,79,0.08)] text-[#24533E]'
                  : extractNotice.tone === 'warn'
                  ? 'border-[rgba(184,150,90,0.45)] bg-[#F7F1E5] text-[#5C4A2C]'
                  : 'border-[rgba(122,62,54,0.28)] bg-[#FBF3F1] text-[#7A3E36]'
              }`}
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
              <span>{extractNotice.message}</span>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <div className="space-y-1.5">
              <span className="block text-[11px] font-medium text-[#5C5449]">
                Backdrop Mode
              </span>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'monograph', label: 'Monograph' },
                    { id: 'framed', label: 'Framed' },
                    { id: 'observatory', label: 'Observatory' },
                  ] as Array<{ id: ExperienceBackdropMode; label: string }>
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() =>
                      updateAppearance((prev) => ({
                        ...(prev || {}),
                        wallpaper: {
                          url: prev?.wallpaper?.url || null,
                          opacity: wallpaperOpacity,
                          dim: wallpaperDim,
                          blur: wallpaperBlur,
                          backdrop_mode: m.id,
                          scrim_tone: wallpaperScrimTone,
                          ...(wallpaperLuminance !== undefined ? { luminance: wallpaperLuminance } : {}),
                        },
                      }))
                    }
                    className={`rounded-full px-3 py-1 text-[11px] font-semibold border transition-colors cursor-pointer ${
                      wallpaperBackdropMode === m.id
                        ? 'border-[#B8965A] bg-[#121210] text-[#ECE7DE]'
                        : 'border-[rgba(61,56,48,0.14)] bg-[#FAF7F2] text-[#5C5449] hover:text-[#3D3830]'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
              <p className="text-[10.5px] text-[#6E665B]">
                {wallpaperBackdropMode === 'observatory'
                  ? 'Full-bleed dark smoked glass with soft warm-ivory text and matte gold hairlines.'
                  : wallpaperBackdropMode === 'framed'
                    ? 'Rich wallpaper behind a crisp floating warm-ivory reading sheet.'
                    : 'Calm warm-ivory paper canvas with subtle ambient tone.'}
              </p>
            </div>

            <div className="space-y-1.5">
              <span className="block text-[11px] font-medium text-[#5C5449]">
                Scrim Polarity
              </span>
              <div className="flex flex-wrap gap-1.5">
                {(
                  [
                    { id: 'auto', label: 'Auto' },
                    { id: 'dark', label: 'Dark Smoked' },
                    { id: 'light', label: 'Light Ivory' },
                  ] as Array<{ id: ExperienceScrimTone; label: string }>
                ).map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() =>
                      updateAppearance((prev) => ({
                        ...(prev || {}),
                        wallpaper: {
                          url: prev?.wallpaper?.url || null,
                          opacity: wallpaperOpacity,
                          dim: wallpaperDim,
                          blur: wallpaperBlur,
                          backdrop_mode: wallpaperBackdropMode,
                          scrim_tone: s.id,
                          ...(wallpaperLuminance !== undefined ? { luminance: wallpaperLuminance } : {}),
                        },
                      }))
                    }
                    className={`rounded-full px-3 py-1 text-[11px] font-semibold border transition-colors cursor-pointer ${
                      wallpaperScrimTone === s.id
                        ? 'border-[#B8965A] bg-[#121210] text-[#ECE7DE]'
                        : 'border-[rgba(61,56,48,0.14)] bg-[#FAF7F2] text-[#5C5449] hover:text-[#3D3830]'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
              <p className="text-[10.5px] text-[#6E665B]">
                Auto uses dark smoked veil on moody wallpapers so colours stay rich.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            <label className="space-y-1">
              <div className="flex items-center justify-between text-[11px] text-[#5C5449]">
                <span>Opacity</span>
                <span className="font-mono tabular-nums">{Math.round(wallpaperOpacity * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={wallpaperOpacity}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  updateAppearance((prev) => ({
                    ...(prev || {}),
                    wallpaper: {
                      url: prev?.wallpaper?.url || null,
                      opacity: val,
                      dim: wallpaperDim,
                      blur: wallpaperBlur,
                      backdrop_mode: wallpaperBackdropMode,
                      scrim_tone: wallpaperScrimTone,
                      ...(wallpaperLuminance !== undefined ? { luminance: wallpaperLuminance } : {}),
                    },
                  }));
                }}
                className="w-full accent-[#8B7355]"
              />
            </label>

            <label className="space-y-1">
              <div className="flex items-center justify-between text-[11px] text-[#5C5449]">
                <span>Dim Scrim</span>
                <span className="font-mono tabular-nums">{Math.round(wallpaperDim * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={0.85}
                step={0.01}
                value={wallpaperDim}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  updateAppearance((prev) => ({
                    ...(prev || {}),
                    wallpaper: {
                      url: prev?.wallpaper?.url || null,
                      opacity: wallpaperOpacity,
                      dim: val,
                      blur: wallpaperBlur,
                      backdrop_mode: wallpaperBackdropMode,
                      scrim_tone: wallpaperScrimTone,
                      ...(wallpaperLuminance !== undefined ? { luminance: wallpaperLuminance } : {}),
                    },
                  }));
                }}
                className="w-full accent-[#8B7355]"
              />
            </label>

            <label className="space-y-1">
              <div className="flex items-center justify-between text-[11px] text-[#5C5449]">
                <span>Blur</span>
                <span className="font-mono tabular-nums">{Math.round(wallpaperBlur)}px</span>
              </div>
              <input
                type="range"
                min={0}
                max={16}
                step={1}
                value={wallpaperBlur}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  updateAppearance((prev) => ({
                    ...(prev || {}),
                    wallpaper: {
                      url: prev?.wallpaper?.url || null,
                      opacity: wallpaperOpacity,
                      dim: wallpaperDim,
                      blur: val,
                      backdrop_mode: wallpaperBackdropMode,
                      scrim_tone: wallpaperScrimTone,
                      ...(wallpaperLuminance !== undefined ? { luminance: wallpaperLuminance } : {}),
                    },
                  }));
                }}
                className="w-full accent-[#8B7355]"
              />
            </label>
          </div>
        </div>

        {/* 2. Independent Colour Theme Mode & Swatch Overrides */}
        <div className="rounded-xl border border-[rgba(61,56,48,0.10)] bg-[#FFFFFF] p-3.5 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8B7355]">
              Colour Theme Mode
            </span>
            <div
              role="radiogroup"
              aria-label="Experience colour theme mode"
              className="inline-flex items-center gap-1 rounded-full bg-[#EFEAE0] p-0.5"
            >
              {(
                [
                  { id: 'default', label: 'Default' },
                  { id: 'auto', label: 'Auto' },
                  { id: 'custom', label: 'Custom' },
                ] as const
              ).map((opt) => {
                const active = colorThemeMode === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    role="radio"
                    aria-checked={active}
                    onClick={() => {
                      updateAppearance((prev) => ({
                        ...(prev || {}),
                        color_theme: {
                          mode: opt.id,
                          palette: opt.id === 'default' ? null : prev?.color_theme?.palette || null,
                        },
                      }));
                    }}
                    className={`rounded-full px-3 py-1 text-[11px] font-semibold transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#FFFFFF] text-[#3D3830] shadow-[0_1px_2px_rgba(61,56,48,0.12)]'
                        : 'text-[#5C5449] hover:text-[#3D3830]'
                    }`}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          {colorThemeMode !== 'default' && (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
              {(
                [
                  { key: 'accent', label: 'Accent', fallback: draft.monogram_palette.ring || '#B8965A' },
                  { key: 'secondary', label: 'Secondary', fallback: draft.monogram_palette.bg || '#EAE3D7' },
                  { key: 'navBg', label: 'Nav Strip', fallback: '#1B1916' },
                  { key: 'surfaceBg', label: 'Surface', fallback: '#FAF7F2' },
                  { key: 'userBubbleBg', label: 'User Bubble', fallback: '#EAE3D7' },
                ] as const
              ).map((swatch) => {
                const currentHex = themePalette[swatch.key] || swatch.fallback;
                return (
                  <label
                    key={swatch.key}
                    className="rounded-xl border border-[rgba(61,56,48,0.12)] bg-[#FAF7F2] p-2 space-y-1.5"
                  >
                    <span className="block text-[10.5px] font-medium text-[#5C5449]">
                      {swatch.label}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <input
                        type="color"
                        value={normalizeHexColor(currentHex) || swatch.fallback}
                        onChange={(e) => {
                          const nextHex = normalizeHexColor(e.target.value) || swatch.fallback;
                          updateAppearance((prev) => ({
                            ...(prev || {}),
                            color_theme: {
                              mode: 'custom',
                              palette: {
                                ...(prev?.color_theme?.palette || {}),
                                [swatch.key]: nextHex,
                              },
                            },
                          }));
                        }}
                        className="h-7 w-7 rounded-md border border-[rgba(61,56,48,0.18)] cursor-pointer shrink-0 bg-transparent p-0"
                        aria-label={`${swatch.label} colour picker`}
                      />
                      <input
                        type="text"
                        value={themePalette[swatch.key] || ''}
                        placeholder={swatch.fallback}
                        onChange={(e) => {
                          const raw = e.target.value.trim();
                          updateAppearance((prev) => {
                            const nextPal = { ...(prev?.color_theme?.palette || {}) };
                            const normalized = normalizeHexColor(raw);
                            if (normalized) nextPal[swatch.key] = normalized;
                            else if (!raw) delete nextPal[swatch.key];
                            else return prev;
                            return {
                              ...(prev || {}),
                              color_theme: {
                                mode: 'custom',
                                palette: Object.keys(nextPal).length > 0 ? nextPal : null,
                              },
                            };
                          });
                        }}
                        className="w-full min-w-0 rounded-md border border-[rgba(61,56,48,0.12)] bg-[#FFFFFF] px-1.5 py-1 font-mono text-[10px] text-[#3D3830]"
                      />
                    </div>
                  </label>
                );
              })}
            </div>
          )}

          {/* Live Scoped Mini-Preview (Nav + Reading Surface + User Bubble + Wallpaper/Radial Fallback) */}
          <div className="space-y-1.5 pt-1">
            <span className="text-[10.5px] font-medium text-[#6E665B]">
              Live Appearance Preview (contrast-clamped)
            </span>
            <div
              style={previewThemeStyle}
              className="relative overflow-hidden rounded-2xl border border-[rgba(61,56,48,0.14)] shadow-[0_2px_10px_rgba(61,56,48,0.08)]"
            >
              {/* Nav Chrome Strip */}
              <div
                className="flex items-center justify-between px-3.5 py-2 border-b"
                style={{
                  backgroundColor: 'var(--cc-exp-nav-bg)',
                  color: 'var(--cc-exp-nav-ink)',
                  borderBottomColor: 'var(--cc-exp-accent)',
                }}
              >
                <span className="text-[11px] font-semibold truncate">
                  {draft.name || 'Experience Preview'}
                </span>
                <span
                  className="h-2 w-2 rounded-full shrink-0"
                  style={{ backgroundColor: 'var(--cc-exp-accent)' }}
                  aria-hidden="true"
                />
              </div>

              {/* Reading Surface with Optional Wallpaper or Static Radial Fallback */}
              <div
                className="relative p-4 space-y-2.5"
                style={{
                  backgroundColor: 'var(--cc-exp-surface)',
                  color: 'var(--cc-exp-surface-ink)',
                  backgroundImage: !previewWallpaperLayer && previewAmbientGradient
                    ? previewAmbientGradient
                    : undefined,
                }}
              >
                {previewWallpaperLayer && (
                  <>
                    <img
                      src={previewWallpaperLayer.url}
                      alt=""
                      aria-hidden="true"
                      className="pointer-events-none select-none absolute inset-0 h-full w-full object-cover"
                      style={{
                        opacity: previewWallpaperLayer.opacity,
                        filter:
                          previewWallpaperLayer.blur > 0
                            ? `blur(${previewWallpaperLayer.blur}px)`
                            : undefined,
                      }}
                    />
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-0"
                      style={{
                        backgroundColor: previewWallpaperLayer.scrimRgba,
                      }}
                    />
                  </>
                )}

                <div
                  className="relative z-10 space-y-2.5 rounded-xl p-3"
                  style={
                    wallpaperBackdropMode === 'framed'
                      ? {
                          backgroundColor: 'var(--cc-exp-surface-card)',
                          border: '1px solid var(--cc-exp-surface-card-border)',
                          color: 'var(--cc-exp-surface-ink)',
                        }
                      : wallpaperBackdropMode === 'observatory'
                        ? {
                            backgroundColor: 'var(--cc-exp-surface-card)',
                            border: '1px solid var(--cc-exp-hairline)',
                            color: 'var(--cc-exp-surface-ink)',
                            backdropFilter: 'blur(12px)',
                          }
                        : undefined
                  }
                >
                  <div className="flex justify-end">
                    <div
                      className="rounded-2xl rounded-br-sm border px-3 py-1.5 text-[11px] max-w-[78%]"
                      style={{
                        backgroundColor: 'var(--cc-exp-user-bubble-bg)',
                        color: 'var(--cc-exp-user-bubble-ink)',
                        borderColor: 'var(--cc-exp-user-bubble-border)',
                      }}
                    >
                      What feels strongest in my timing this month?
                    </div>
                  </div>
                  <div className="text-[11px] leading-relaxed opacity-95 max-w-[88%]">
                    A calm, readable surface preserved for long-form insight, with restrained matte antique gold hairlines around the frame.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default CompanionPublicProfileTab;
