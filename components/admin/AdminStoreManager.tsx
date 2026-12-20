import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Check,
  Edit3,
  Eye,
  EyeOff,
  Loader2,
  RefreshCw,
  Save,
  Star,
} from 'lucide-react';

type StoreCategory = 'reports' | 'downloads' | 'upgrades' | 'credits' | 'plans';

interface AdminStoreItem {
  id: string;
  skuRef: string;
  category: StoreCategory;
  title: string;
  shortDescription: string;
  coverImageUrl?: string | null;
  priceLabel?: string | null;
  creditCost?: number | null;
  enabled: boolean;
  featured: boolean;
  sortOrder: number;
  targetRoute: string;
  actionKind: string;
  sourceKey?: string;
  isCustom?: boolean;
}

interface StoreSourceStats {
  reports: number;
  downloads: number;
  credits: number;
  plans: number;
  total: number;
}

interface AdminStoreManagerProps {
  getAccessToken: () => Promise<string | null>;
}

const CATEGORY_TABS: Array<{ key: 'all' | StoreCategory; label: string }> = [
  { key: 'all', label: 'All' },
  { key: 'reports', label: 'Reports' },
  { key: 'downloads', label: 'Downloads' },
  { key: 'upgrades', label: 'Upgrades' },
  { key: 'credits', label: 'Credits' },
  { key: 'plans', label: 'Plans' },
];

const CATEGORY_LABELS: Record<StoreCategory, string> = {
  reports: 'Report',
  downloads: 'Download',
  upgrades: 'Upgrade',
  credits: 'Credit Pack',
  plans: 'Plan',
};

const AdminStoreManager: React.FC<AdminStoreManagerProps> = ({ getAccessToken }) => {
  const [items, setItems] = useState<AdminStoreItem[]>([]);
  const [stats, setStats] = useState<StoreSourceStats | null>(null);
  const [filterCat, setFilterCat] = useState<'all' | StoreCategory>('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isDirty, setIsDirty] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadCatalog = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error('Authentication required');
      const res = await fetch('/api/admin/store/catalog', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not load Store catalog');
      setItems(Array.isArray(data.items) ? data.items : []);
      setStats(data.sourceStats || null);
      setIsDirty(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Load failed');
    } finally {
      setIsLoading(false);
    }
  }, [getAccessToken]);

  useEffect(() => {
    void loadCatalog();
  }, [loadCatalog]);

  const updateItem = (id: string, patch: Partial<AdminStoreItem>) => {
    setItems((prev) => prev.map((item) => (item.id === id ? { ...item, ...patch } : item)));
    setIsDirty(true);
    setMessage(null);
  };

  const moveItem = (id: string, direction: -1 | 1) => {
    setItems((prev) => {
      const idx = prev.findIndex((i) => i.id === id);
      const target = idx + direction;
      if (idx < 0 || target < 0 || target >= prev.length) return prev;
      const next = [...prev];
      const [moved] = next.splice(idx, 1);
      next.splice(target, 0, moved);
      return next.map((item, i) => ({ ...item, sortOrder: (i + 1) * 10 }));
    });
    setIsDirty(true);
    setMessage(null);
  };

  const handleSave = async () => {
    setIsSaving(true);
    setError(null);
    setMessage(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error('Authentication required');
      const res = await fetch('/api/admin/store/catalog', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ items }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Failed to save Store settings');
      setItems(Array.isArray(data.items) ? data.items : items);
      setStats(data.sourceStats || stats);
      setIsDirty(false);
      setMessage('Store merchandising saved and live cache refreshed.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setIsSaving(false);
    }
  };

  const handleSyncNew = async () => {
    setIsSyncing(true);
    setError(null);
    setMessage(null);
    try {
      const token = await getAccessToken();
      if (!token) throw new Error('Authentication required');
      const res = await fetch('/api/admin/store/catalog/reseed', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Could not sync new items');
      setItems(Array.isArray(data.items) ? data.items : items);
      setStats(data.sourceStats || stats);
      setIsDirty(false);
      setMessage('Synced latest Reports, Credit Packs, Plans, and Portable CI Pack without erasing your overrides.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Sync failed');
    } finally {
      setIsSyncing(false);
    }
  };

  const filteredItems = useMemo(() => {
    if (filterCat === 'all') return items;
    return items.filter((item) => item.category === filterCat);
  }, [filterCat, items]);

  if (isLoading) {
    return (
      <div className="py-12 flex items-center gap-2 text-sm text-[#5C5449]">
        <Loader2 className="h-4 w-4 animate-spin text-[#B8965A]" />
        <span>Loading Store merchandising catalog…</span>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Toolbar */}
      <section className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/12 p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="font-cc-display text-2xl font-semibold text-[#3D3830]">
            Store Merchandising
          </h2>
          <p className="text-xs text-[#5C5449] max-w-2xl">
            Items auto-seed directly from live Reports, Portable Chart Pack, Credit Packs, and Subscription Plans. Enable/disable, reorder, feature, or customize cover copy and artwork URLs without duplicating billing SKUs.
          </p>
          {stats && (
            <p className="text-[11px] text-[#8B8275] pt-1">
              {stats.total} items · {stats.reports} reports · {stats.downloads} downloads · {stats.credits} credit packs · {stats.plans} plans
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            disabled={isSyncing}
            onClick={() => void handleSyncNew()}
            className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/18 bg-[#FAF7F2] px-4 py-2 text-xs font-medium text-[#3D3830] hover:bg-[#F1ECE3] disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
            <span>{isSyncing ? 'Syncing…' : 'Sync New Items'}</span>
          </button>

          <button
            type="button"
            disabled={isSaving || !isDirty}
            onClick={() => void handleSave()}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-5 py-2 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] disabled:opacity-45 cursor-pointer"
          >
            {isSaving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
            <span>{isSaving ? 'Saving…' : isDirty ? 'Save Changes' : 'Saved'}</span>
          </button>
        </div>
      </section>

      {message && (
        <div className="flex items-center gap-2 rounded-2xl bg-[#F1ECE3] border border-[#2D6A4F]/25 px-4 py-3 text-xs text-[#3D3830]">
          <Check className="h-4 w-4 text-[#2D6A4F] shrink-0" />
          <span>{message}</span>
        </div>
      )}

      {error && (
        <div className="rounded-2xl bg-[#7A3E36]/10 border border-[#7A3E36]/25 px-4 py-3 text-xs text-[#7A3E36]">
          {error}
        </div>
      )}

      {/* Category Filter Tabs */}
      <div className="flex flex-wrap items-center gap-1.5">
        {CATEGORY_TABS.map((tab) => {
          const active = filterCat === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilterCat(tab.key)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                active
                  ? 'bg-[#4A453D] text-[#FAF7F2]'
                  : 'bg-[#F1ECE3] text-[#5C5449] hover:text-[#3D3830]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Store Items List */}
      {filteredItems.length === 0 ? (
        <div className="rounded-2xl border border-[#3D3830]/10 bg-[#FDFBF7] px-6 py-10 text-center text-xs text-[#8B8275]">
          No items in this category yet.
        </div>
      ) : (
        <div className="space-y-3">
          {filteredItems.map((item) => {
            const globalIdx = items.findIndex((x) => x.id === item.id);
            const isEditing = editingId === item.id;
            return (
              <div
                key={item.id}
                className={`rounded-2xl border p-4 sm:p-5 transition-colors ${
                  item.enabled
                    ? 'bg-[#FDFBF7] border-[#3D3830]/12'
                    : 'bg-[#F1ECE3]/65 border-[#3D3830]/8 opacity-75'
                }`}
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    {item.coverImageUrl ? (
                      <img
                        src={item.coverImageUrl}
                        alt={item.title}
                        className="h-12 w-12 rounded-xl object-cover border border-[#3D3830]/12 shrink-0"
                      />
                    ) : (
                      <div className="h-12 w-12 rounded-xl border border-[#3D3830]/10 bg-[#F1ECE3] flex items-center justify-center text-[10px] font-medium text-[#8B8275] shrink-0">
                        {CATEGORY_LABELS[item.category].slice(0, 3).toUpperCase()}
                      </div>
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-[#3D3830] truncate">
                          {item.title}
                        </span>
                        <span className="text-[10px] font-medium text-[#8B8275] bg-[#F1ECE3] px-2 py-0.5 rounded-full">
                          {CATEGORY_LABELS[item.category]}
                        </span>
                        {item.featured && (
                          <span className="text-[10px] font-medium text-[#8B7355]">
                            Featured
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-[#5C5449] mt-0.5 line-clamp-2">
                        {item.shortDescription || 'No description'}
                      </p>
                      <p className="text-[11px] text-[#8B8275] mt-1 font-mono tabular-nums">
                        {item.priceLabel || 'Custom'} · {item.targetRoute}
                      </p>
                    </div>
                  </div>

                  {/* Mobile-friendly Controls */}
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      disabled={globalIdx <= 0}
                      onClick={() => moveItem(item.id, -1)}
                      aria-label={`Move ${item.title} up`}
                      className="rounded-lg border border-[#3D3830]/15 bg-[#FAF7F2] p-2 text-[#5C5449] hover:text-[#3D3830] disabled:opacity-35 cursor-pointer"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={globalIdx < 0 || globalIdx >= items.length - 1}
                      onClick={() => moveItem(item.id, 1)}
                      aria-label={`Move ${item.title} down`}
                      className="rounded-lg border border-[#3D3830]/15 bg-[#FAF7F2] p-2 text-[#5C5449] hover:text-[#3D3830] disabled:opacity-35 cursor-pointer"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => updateItem(item.id, { featured: !item.featured })}
                      className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-[11px] font-medium transition-colors cursor-pointer ${
                        item.featured
                          ? 'border-[#B8965A]/55 bg-[#B8965A]/15 text-[#3D3830]'
                          : 'border-[#3D3830]/15 bg-[#FAF7F2] text-[#5C5449] hover:text-[#3D3830]'
                      }`}
                    >
                      <Star className={`h-3 w-3 ${item.featured ? 'fill-[#B8965A] text-[#B8965A]' : ''}`} />
                      <span>{item.featured ? 'Featured' : 'Feature'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => updateItem(item.id, { enabled: !item.enabled })}
                      className={`inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-[11px] font-medium transition-colors cursor-pointer ${
                        item.enabled
                          ? 'border-[#2D6A4F]/35 bg-[#2D6A4F]/10 text-[#2D6A4F]'
                          : 'border-[#3D3830]/15 bg-[#FAF7F2] text-[#8B8275]'
                      }`}
                    >
                      {item.enabled ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                      <span>{item.enabled ? 'Visible' : 'Hidden'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setEditingId(isEditing ? null : item.id)}
                      className="inline-flex items-center gap-1 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-1.5 text-[11px] font-medium text-[#3D3830] hover:bg-[#F1ECE3] cursor-pointer"
                    >
                      <Edit3 className="h-3 w-3" />
                      <span>{isEditing ? 'Done' : 'Edit'}</span>
                    </button>
                  </div>
                </div>

                {isEditing && (
                  <div className="mt-4 pt-4 border-t border-[#3D3830]/10 grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    <div>
                      <label className="block text-[11px] font-medium text-[#5C5449] mb-1">
                        Title
                      </label>
                      <input
                        type="text"
                        value={item.title}
                        onChange={(e) => updateItem(item.id, { title: e.target.value })}
                        className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 text-xs text-[#3D3830] focus:outline-none focus:border-[#3D3830]/40"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-medium text-[#5C5449] mb-1">
                        Cover Artwork URL (optional)
                      </label>
                      <input
                        type="url"
                        value={item.coverImageUrl || ''}
                        onChange={(e) =>
                          updateItem(item.id, {
                            coverImageUrl: e.target.value.trim() ? e.target.value : null,
                          })
                        }
                        placeholder="https://… (leave blank for editorial card)"
                        className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 text-xs text-[#3D3830] focus:outline-none focus:border-[#3D3830]/40"
                      />
                    </div>
                    <div className="md:col-span-2">
                      <label className="block text-[11px] font-medium text-[#5C5449] mb-1">
                        Short Description
                      </label>
                      <textarea
                        rows={2}
                        value={item.shortDescription}
                        onChange={(e) =>
                          updateItem(item.id, { shortDescription: e.target.value })
                        }
                        className="w-full rounded-xl border border-[#3D3830]/15 bg-[#FAF7F2] px-3 py-2 text-xs text-[#3D3830] focus:outline-none focus:border-[#3D3830]/40 resize-none"
                      />
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default AdminStoreManager;
