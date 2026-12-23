import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Check, Plus, Save, Star, Trash2 } from 'lucide-react';
import CustomSelect from '../../app/CustomSelect';
import {
  EDITORIAL_COLOR_PALETTE,
  EDITORIAL_COLOR_TOKENS,
  resolveTopicPalette,
  type EditorialColorToken,
} from '../../../lib/instantClaritySchema';
import type { AdminInstantClarityProduct, AdminInstantClarityTopic } from './types';

interface TopicsManagerTabProps {
  topics: AdminInstantClarityTopic[];
  products: AdminInstantClarityProduct[];
  getAccessToken: () => Promise<string | null>;
  onTopicsChanged: () => Promise<void>;
}

const TopicsManagerTab: React.FC<TopicsManagerTabProps> = ({
  topics,
  products,
  getAccessToken,
  onTopicsChanged,
}) => {
  const [selectedId, setSelectedId] = useState<string | null>(topics[0]?.id || null);
  const [isCreating, setIsCreating] = useState(false);

  const [name, setName] = useState('');
  const [slug, setSlug] = useState('');
  const [shortDesc, setShortDesc] = useState('');
  const [colorToken, setColorToken] = useState<EditorialColorToken>('slate_blue');
  const [accentHex, setAccentHex] = useState('');
  const [tintBgHex, setTintBgHex] = useState('');
  const [isActive, setIsActive] = useState(true);
  const [isDefault, setIsDefault] = useState(false);
  const [defaultProductSlug, setDefaultProductSlug] = useState('');
  const [maxVisible, setMaxVisible] = useState(8);

  const [saving, setSaving] = useState(false);
  const [reordering, setReordering] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deleteWarning, setDeleteWarning] = useState<{ count: number; message: string } | null>(null);

  const selectedTopic = useMemo(
    () => topics.find((t) => t.id === selectedId) || null,
    [topics, selectedId]
  );

  const loadIntoForm = (topic: AdminInstantClarityTopic) => {
    setIsCreating(false);
    setSelectedId(topic.id);
    setName(topic.name);
    setSlug(topic.slug);
    setShortDesc(topic.short_description || '');
    setColorToken(topic.color_token || 'slate_blue');
    setAccentHex(topic.accent_hex || '');
    setTintBgHex(topic.tint_bg_hex || '');
    setIsActive(topic.is_active !== false);
    setIsDefault(topic.is_default === true);
    setDefaultProductSlug(topic.default_product_slug || '');
    setMaxVisible(topic.max_visible_questions || 8);
    setDeleteWarning(null);
    setFeedback(null);
    setError(null);
  };

  const startCreate = () => {
    setIsCreating(true);
    setSelectedId(null);
    setName('');
    setSlug('');
    setShortDesc('');
    setColorToken('slate_blue');
    setAccentHex('');
    setTintBgHex('');
    setIsActive(true);
    setIsDefault(false);
    setDefaultProductSlug('');
    setMaxVisible(8);
    setDeleteWarning(null);
    setFeedback(null);
    setError(null);
  };

  React.useEffect(() => {
    if (!isCreating && !selectedTopic && topics.length > 0) {
      loadIntoForm(topics[0]);
    }
  }, [topics.length, isCreating]);

  const previewPalette = resolveTopicPalette({
    color_token: colorToken,
    accent_hex: accentHex || null,
    tint_bg_hex: tintBgHex || null,
  });

  const colorOptions = useMemo(
    () =>
      EDITORIAL_COLOR_TOKENS.map((tok) => ({
        value: tok,
        label: EDITORIAL_COLOR_PALETTE[tok].label,
        hint: EDITORIAL_COLOR_PALETTE[tok].accentHex,
      })),
    []
  );

  const defaultProductOptions = useMemo(() => {
    const activeProds = products.filter((p) => p.is_active && !p.is_custom_order_template);
    const preferred = selectedTopic
      ? activeProds.filter((p) => p.topic_id === selectedTopic.id)
      : activeProds;
    const list = preferred.length > 0 ? preferred : activeProds;
    return [
      { value: '', label: 'None (first active consultation in topic)' },
      ...list.map((p) => ({ value: p.slug, label: p.name, hint: p.slug })),
    ];
  }, [products, selectedTopic?.id]);

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    setFeedback(null);
    try {
      const token = await getAccessToken();
      const payload = {
        name: name.trim(),
        slug: slug.trim() || undefined,
        short_description: shortDesc.trim() || null,
        color_token: colorToken,
        accent_hex: accentHex.trim() || null,
        tint_bg_hex: tintBgHex.trim() || null,
        sort_order: isCreating ? topics.length + 1 : selectedTopic?.sort_order ?? topics.length + 1,
        is_active: isActive,
        is_default: isDefault,
        default_product_slug: defaultProductSlug || null,
        max_visible_questions: Math.max(1, Math.min(50, Number(maxVisible) || 8)),
      };
      const url = isCreating
        ? '/api/admin/instant-clarity/topics'
        : `/api/admin/instant-clarity/topics/${selectedTopic?.id}`;
      const res = await fetch(url, {
        method: isCreating ? 'POST' : 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save topic');
      await onTopicsChanged();
      if (data.topic?.id) loadIntoForm(data.topic);
      setFeedback(isCreating ? `Created topic "${data.topic?.name}".` : `Saved topic "${data.topic?.name}".`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  const handleReorder = async (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= topics.length) return;
    setReordering(true);
    setError(null);
    try {
      const next = [...topics];
      [next[index], next[target]] = [next[target], next[index]];
      const token = await getAccessToken();
      const res = await fetch('/api/admin/instant-clarity/topics/reorder', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ orderedIds: next.map((t) => t.id) }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Reorder failed');
      await onTopicsChanged();
      setFeedback('Topic order updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Reorder failed');
    } finally {
      setReordering(false);
    }
  };

  const handleDelete = async (forceUnassign = false) => {
    if (!selectedTopic) return;
    setSaving(true);
    setError(null);
    try {
      const token = await getAccessToken();
      const url = `/api/admin/instant-clarity/topics/${selectedTopic.id}${forceUnassign ? '?forceUnassign=true' : ''}`;
      const res = await fetch(url, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (res.status === 409 && data.code === 'TOPIC_HAS_ACTIVE_PRODUCTS') {
        setDeleteWarning({
          count: Number(data.activeProductCount || 0),
          message: data.error,
        });
        return;
      }
      if (!res.ok) throw new Error(data.error || 'Delete failed');
      setDeleteWarning(null);
      setSelectedId(null);
      await onTopicsChanged();
      setFeedback('Topic deleted and storefront cache refreshed.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Delete failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-xs text-[#5C5449]">
          Control topic order, muted mineral colours, default landing selection, and visible question caps without deploying code.
        </p>
        <button
          type="button"
          onClick={startCreate}
          className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-4 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          New Topic
        </button>
      </div>

      {error && (
        <div className="rounded-2xl border border-[#7A3E36]/25 bg-[#7A3E36]/8 px-4 py-3 text-xs text-[#7A3E36]">
          {error}
        </div>
      )}
      {feedback && (
        <div className="rounded-2xl border border-[#2D6A4F]/25 bg-[#2D6A4F]/8 px-4 py-3 text-xs text-[#2D6A4F] flex items-center gap-2">
          <Check className="h-4 w-4 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[320px_1fr] gap-5 items-start">
        <div className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/12 overflow-hidden divide-y divide-[#3D3830]/8">
          {topics.length === 0 ? (
            <div className="p-8 text-center text-xs text-[#8B8275]">No topics configured yet.</div>
          ) : (
            topics.map((t, idx) => {
              const pal = resolveTopicPalette(t);
              const active = !isCreating && t.id === selectedId;
              return (
                <div
                  key={t.id}
                  className={`flex items-center gap-2 px-3 py-3 transition-colors ${
                    active ? 'bg-[#EAE3D7]/70' : 'hover:bg-[#FAF7F2]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => loadIntoForm(t)}
                    className="flex-1 text-left min-w-0 cursor-pointer"
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="h-2.5 w-2.5 rounded-full shrink-0 border border-[#3D3830]/10"
                        style={{ backgroundColor: pal.accentHex }}
                      />
                      <span className="text-xs font-semibold text-[#3D3830] truncate">{t.name}</span>
                      {t.is_default && (
                        <span className="inline-flex items-center gap-0.5 text-[10px] font-medium text-[#9A7C44]">
                          <Star className="h-2.5 w-2.5 fill-current" />
                          Default
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 text-[11px] text-[#8B8275] flex items-center gap-2">
                      <span className="font-mono text-[10px]">{t.slug}</span>
                      <span>· {t.active_product_count ?? 0} active</span>
                      {!t.is_active && <span className="text-[#7A3E36]">· Hidden</span>}
                    </div>
                  </button>
                  <div className="flex items-center gap-0.5 shrink-0">
                    <button
                      type="button"
                      disabled={idx === 0 || reordering}
                      onClick={() => void handleReorder(idx, -1)}
                      className="rounded-lg p-1 text-[#5C5449] hover:bg-[#EAE3D7] disabled:opacity-30 cursor-pointer"
                      aria-label={`Move ${t.name} up`}
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === topics.length - 1 || reordering}
                      onClick={() => void handleReorder(idx, 1)}
                      className="rounded-lg p-1 text-[#5C5449] hover:bg-[#EAE3D7] disabled:opacity-30 cursor-pointer"
                      aria-label={`Move ${t.name} down`}
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <div className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/12 p-5 sm:p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#3D3830]/10 pb-4">
            <div>
              <h3 className="font-cc-display text-xl font-medium text-[#3D3830]">
                {isCreating ? 'New Topic' : name || 'Edit Topic'}
              </h3>
              <div className="mt-2 flex items-center gap-2">
                <span className="text-[11px] text-[#8B8275]">Live pill preview:</span>
                <span
                  className="inline-flex items-center rounded-full border px-3 py-1 text-xs font-medium"
                  style={{
                    backgroundColor: previewPalette.tintBgHex,
                    borderColor: previewPalette.accentHex,
                    color: previewPalette.textHex,
                  }}
                >
                  {name.trim() || 'Topic label'}
                </span>
              </div>
            </div>
            <button
              type="button"
              disabled={saving || !name.trim()}
              onClick={() => void handleSave()}
              className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-5 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-50 cursor-pointer"
            >
              <Save className="h-3.5 w-3.5" />
              {saving ? 'Saving...' : isCreating ? 'Create Topic' : 'Save Topic'}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#3D3830]">Topic Name</label>
              <p className="text-[11.5px] text-[#8B8275] mt-0.5 mb-1.5">Short editorial theme displayed on storefront topic tabs.</p>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Marriage"
                className="w-full rounded-xl border border-[#3D3830]/14 bg-[#FAF7F2] px-3 py-2 text-xs text-[#3D3830] focus:border-[#4A453D] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#3D3830]">Slug</label>
              <p className="text-[11.5px] text-[#8B8275] mt-0.5 mb-1.5">Portable identifier used for JSON imports and filtering.</p>
              <input
                type="text"
                value={slug}
                onChange={(e) => setSlug(e.target.value)}
                placeholder="auto-generated-from-name"
                className="w-full rounded-xl border border-[#3D3830]/14 bg-[#FAF7F2] px-3 py-2 font-mono text-xs text-[#5C5449] focus:border-[#4A453D] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#3D3830]">Short Description</label>
            <p className="text-[11.5px] text-[#8B8275] mt-0.5 mb-1.5">One quiet sentence explaining what this topic covers.</p>
            <input
              type="text"
              value={shortDesc}
              onChange={(e) => setShortDesc(e.target.value)}
              placeholder="One quiet sentence explaining this theme."
              className="w-full rounded-xl border border-[#3D3830]/14 bg-[#FAF7F2] px-3 py-2 text-xs text-[#3D3830] focus:border-[#4A453D] focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#3D3830]">Mineral Colour Token</label>
              <p className="text-[11.5px] text-[#8B8275] mt-0.5 mb-1.5">Muted observatory palette token.</p>
              <CustomSelect
                value={colorToken}
                onChange={(val) => setColorToken(val as EditorialColorToken)}
                options={colorOptions}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#3D3830]">Accent Hex Override</label>
              <p className="text-[11.5px] text-[#8B8275] mt-0.5 mb-1.5">Optional custom border &amp; dot hex.</p>
              <input
                type="text"
                value={accentHex}
                onChange={(e) => setAccentHex(e.target.value)}
                placeholder={EDITORIAL_COLOR_PALETTE[colorToken].accentHex}
                className="w-full rounded-xl border border-[#3D3830]/14 bg-[#FAF7F2] px-3 py-2 font-mono text-xs text-[#3D3830] focus:border-[#4A453D] focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#3D3830]">Tint Fill Hex Override</label>
              <p className="text-[11.5px] text-[#8B8275] mt-0.5 mb-1.5">Optional soft pill background hex.</p>
              <input
                type="text"
                value={tintBgHex}
                onChange={(e) => setTintBgHex(e.target.value)}
                placeholder={EDITORIAL_COLOR_PALETTE[colorToken].tintBgHex}
                className="w-full rounded-xl border border-[#3D3830]/14 bg-[#FAF7F2] px-3 py-2 font-mono text-xs text-[#3D3830] focus:border-[#4A453D] focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#3D3830]">Default Selected Product</label>
              <p className="text-[11.5px] text-[#8B8275] mt-0.5 mb-1.5">Pre-selected consultation when opening this topic.</p>
              <CustomSelect
                value={defaultProductSlug}
                onChange={setDefaultProductSlug}
                options={defaultProductOptions}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#3D3830]">Max Visible Questions</label>
              <p className="text-[11.5px] text-[#8B8275] mt-0.5 mb-1.5">Cap before progressive disclosure (1–50).</p>
              <input
                type="number"
                min={1}
                max={50}
                value={maxVisible}
                onChange={(e) => setMaxVisible(Math.max(1, Math.min(50, Number(e.target.value) || 8)))}
                className="w-full rounded-xl border border-[#3D3830]/14 bg-[#FAF7F2] px-3 py-2 font-mono text-xs tabular-nums text-[#3D3830] focus:border-[#4A453D] focus:outline-none"
              />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-6 pt-1">
            <label className="inline-flex items-center gap-2 text-xs font-medium text-[#3D3830] cursor-pointer">
              <input
                type="checkbox"
                checked={isActive}
                onChange={(e) => setIsActive(e.target.checked)}
                className="accent-[#4A453D]"
              />
              Visible on storefront
            </label>
            <label className="inline-flex items-center gap-2 text-xs font-medium text-[#3D3830] cursor-pointer">
              <input
                type="checkbox"
                checked={isDefault}
                onChange={(e) => setIsDefault(e.target.checked)}
                className="accent-[#9A7C44]"
              />
              Default landing topic (only one topic may be default)
            </label>
          </div>

          {!isCreating && selectedTopic && (
            <div className="border-t border-[#3D3830]/10 pt-4 space-y-2">
              {deleteWarning ? (
                <div className="rounded-2xl border border-[#7A3E36]/30 bg-[#7A3E36]/8 p-3 text-xs text-[#7A3E36] space-y-2">
                  <p>{deleteWarning.message}</p>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => void handleDelete(true)}
                      className="rounded-full bg-[#7A3E36] px-3.5 py-1.5 text-[11px] font-medium text-[#FAF7F2] cursor-pointer"
                    >
                      Unassign {deleteWarning.count} product(s) & Delete
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteWarning(null)}
                      className="rounded-full border border-[#3D3830]/15 px-3.5 py-1.5 text-[11px] text-[#5C5449] cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex justify-end">
                  <button
                    type="button"
                    onClick={() => void handleDelete(false)}
                    className="inline-flex items-center gap-1 text-xs text-[#7A3E36] hover:underline cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete Topic
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TopicsManagerTab;
