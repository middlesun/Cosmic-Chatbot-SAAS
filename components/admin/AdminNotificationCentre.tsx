import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Bell,
  CheckCircle2,
  Eye,
  History,
  Mail,
  Palette,
  RefreshCw,
  Send,
  ShieldCheck,
  SlidersHorizontal,
} from 'lucide-react';
import {
  AppButton,
  FieldGroup,
  FilterChip,
  InputSurface,
  SegmentedControl,
  SurfaceCard,
} from '../app/ui/primitives';
import CustomSelect from '../app/CustomSelect';
import CustomDatePicker from '../app/CustomDatePicker';
import type {
  NotificationBrandSettings,
  NotificationDeliveryStatus,
  NotificationTemplateDefinition,
} from '../../lib/notifications';

type NotificationCentreTab = 'templates' | 'rules' | 'logs' | 'brand';

interface DeliveryLogItem {
  id: string;
  event_key: string;
  user_id: string | null;
  recipient_email_masked: string;
  dedupe_key: string | null;
  template_version: number | null;
  idempotency_key: string;
  status: NotificationDeliveryStatus;
  provider_message_id: string | null;
  attempt_count: number;
  max_attempts: number;
  next_retry_at: string | null;
  last_error: string | null;
  created_at: string;
  sent_at: string | null;
}

interface PreviewPayload {
  subject: string;
  wrappedHtml: string;
  bodyText: string;
  ctaLabel: string | null;
  ctaUrl: string | null;
  fromHeader: string;
  replyTo: string | null;
}

interface AdminNotificationCentreProps {
  getAccessToken: () => Promise<string | null>;
}

const STATUS_BADGE_STYLES: Record<NotificationDeliveryStatus, string> = {
  sent: 'bg-[#2D6A4F]/12 text-[#2D6A4F] border-[#2D6A4F]/25',
  pending: 'bg-[#B8965A]/15 text-[#785E2B] border-[#B8965A]/30',
  skipped_unconfigured: 'bg-[#8B8275]/15 text-[#5C5449] border-[#8B8275]/25',
  failed_retryable: 'bg-[#B8965A]/18 text-[#7A3E36] border-[#B8965A]/35',
  failed_terminal: 'bg-[#7A3E36]/12 text-[#7A3E36] border-[#7A3E36]/25',
  bounced: 'bg-[#7A3E36]/15 text-[#7A3E36] border-[#7A3E36]/30',
};

const AdminNotificationCentre: React.FC<AdminNotificationCentreProps> = ({ getAccessToken }) => {
  const [activeTab, setActiveTab] = useState<NotificationCentreTab>('templates');
  const [isLoading, setIsLoading] = useState(true);
  const [resendConfigured, setResendConfigured] = useState(false);
  const [migrationApplied, setMigrationApplied] = useState(true);
  const [senderFrom, setSenderFrom] = useState('');
  const [idempotencyNote, setIdempotencyNote] = useState('');
  const [supabaseAuthNote, setSupabaseAuthNote] = useState('');

  const [templates, setTemplates] = useState<NotificationTemplateDefinition[]>([]);
  const [selectedEventKey, setSelectedEventKey] = useState<string>('consultation.published');

  // Draft fields for selected template
  const [draftSubject, setDraftSubject] = useState('');
  const [draftHtml, setDraftHtml] = useState('');
  const [draftText, setDraftText] = useState('');
  const [draftCtaLabel, setDraftCtaLabel] = useState('');
  const [draftCtaRoute, setDraftCtaRoute] = useState('');
  const [draftEnabled, setDraftEnabled] = useState(true);
  const [draftEmailEnabled, setDraftEmailEnabled] = useState(true);
  const [draftInboxEnabled, setDraftInboxEnabled] = useState(true);
  const [draftMomentEnabled, setDraftMomentEnabled] = useState(false);
  const [draftSenderNameOverride, setDraftSenderNameOverride] = useState('');
  const [draftSenderEmailOverride, setDraftSenderEmailOverride] = useState('');
  const [draftReplyToOverride, setDraftReplyToOverride] = useState('');

  const [savingTemplate, setSavingTemplate] = useState(false);
  const [togglingKey, setTogglingKey] = useState<string | null>(null);
  const [preview, setPreview] = useState<PreviewPayload | null>(null);
  const [loadingPreview, setLoadingPreview] = useState(false);
  const [sendingTest, setSendingTest] = useState(false);

  // Delivery logs
  const [logs, setLogs] = useState<DeliveryLogItem[]>([]);
  const [logsLoading, setLogsLoading] = useState(false);
  const [logStatusFilter, setLogStatusFilter] = useState<string>('all');
  const [logEventFilter, setLogEventFilter] = useState<string>('all');
  const [logFromDate, setLogFromDate] = useState<string>('');
  const [logToDate, setLogToDate] = useState<string>('');

  // Brand settings
  const [brand, setBrand] = useState<NotificationBrandSettings>({
    id: 'default',
    sender_name: 'CosmicCouncil',
    sender_email: 'concierge@cosmiccouncil.chat',
    reply_to_email: 'support@cosmiccouncil.chat',
    support_email: 'support@cosmiccouncil.chat',
    footer_text: 'CosmicCouncil Observatory · Ancient Wisdom. Modern Intelligence.',
  });
  const [savingBrand, setSavingBrand] = useState(false);

  const [banner, setBanner] = useState<{ kind: 'success' | 'error'; text: string } | null>(null);

  const selectedTemplate = useMemo(
    () => templates.find((t) => t.event_key === selectedEventKey) || templates[0] || null,
    [templates, selectedEventKey]
  );

  const hydrateDraft = useCallback((tpl: NotificationTemplateDefinition) => {
    setDraftSubject(tpl.subject_template || '');
    setDraftHtml(tpl.body_html_template || '');
    setDraftText(tpl.body_text_template || '');
    setDraftCtaLabel(tpl.cta_label || '');
    setDraftCtaRoute(tpl.cta_route_template || '');
    setDraftEnabled(Boolean(tpl.is_enabled));
    setDraftEmailEnabled(Boolean(tpl.email_enabled));
    setDraftInboxEnabled(Boolean(tpl.inbox_enabled));
    setDraftMomentEnabled(Boolean(tpl.moment_enabled));
    setDraftSenderNameOverride(tpl.sender_name_override || '');
    setDraftSenderEmailOverride(tpl.sender_email_override || '');
    setDraftReplyToOverride(tpl.reply_to_override || '');
  }, []);

  const loadAll = useCallback(async () => {
    setIsLoading(true);
    try {
      const token = await getAccessToken();
      if (!token) return;
      const headers = { Authorization: `Bearer ${token}` };

      const [statusRes, tplRes, brandRes] = await Promise.all([
        fetch('/api/admin/notifications/status', { headers }),
        fetch('/api/admin/notifications/templates', { headers }),
        fetch('/api/admin/notifications/brand-settings', { headers }),
      ]);

      if (statusRes.ok) {
        const s = await statusRes.json();
        setResendConfigured(Boolean(s.resendConfigured));
        setMigrationApplied(Boolean(s.migrationApplied));
        setSenderFrom(String(s.senderFrom || ''));
        setIdempotencyNote(String(s.idempotencyNote || ''));
        setSupabaseAuthNote(String(s.supabaseAuthNote || ''));
      }

      if (tplRes.ok) {
        const t = await tplRes.json();
        const rows = Array.isArray(t.templates) ? (t.templates as NotificationTemplateDefinition[]) : [];
        setTemplates(rows);
        if (typeof t.migrationApplied === 'boolean') {
          setMigrationApplied(t.migrationApplied);
        }
        const match =
          rows.find((r) => r.event_key === selectedEventKey) || rows[0] || null;
        if (match) {
          setSelectedEventKey(match.event_key);
          hydrateDraft(match);
        }
      }

      if (brandRes.ok) {
        const b = await brandRes.json();
        if (b.settings) setBrand(b.settings);
      }
    } catch (err) {
      setBanner({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Unable to load Notification Centre.',
      });
    } finally {
      setIsLoading(false);
    }
  }, [getAccessToken, hydrateDraft, selectedEventKey]);

  const loadLogs = useCallback(async () => {
    setLogsLoading(true);
    try {
      const token = await getAccessToken();
      if (!token) return;
      const qs = new URLSearchParams();
      if (logStatusFilter !== 'all') qs.set('status', logStatusFilter);
      if (logEventFilter !== 'all') qs.set('eventKey', logEventFilter);
      if (logFromDate) qs.set('fromDate', logFromDate);
      if (logToDate) qs.set('toDate', logToDate);
      qs.set('limit', '100');

      const res = await fetch(`/api/admin/notifications/logs?${qs.toString()}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to load logs');
      setLogs(Array.isArray(data.logs) ? data.logs : []);
    } catch (err) {
      setBanner({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Unable to load delivery logs.',
      });
    } finally {
      setLogsLoading(false);
    }
  }, [getAccessToken, logEventFilter, logFromDate, logStatusFilter, logToDate]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    if (activeTab === 'logs') {
      void loadLogs();
    }
  }, [activeTab, loadLogs]);

  const handleSelectTemplate = (eventKey: string) => {
    setSelectedEventKey(eventKey);
    setPreview(null);
    const tpl = templates.find((t) => t.event_key === eventKey);
    if (tpl) hydrateDraft(tpl);
  };

  const handleSaveTemplate = async () => {
    if (!selectedTemplate) return;
    setSavingTemplate(true);
    setBanner(null);
    try {
      const token = await getAccessToken();
      if (!token) return;

      const res = await fetch(
        `/api/admin/notifications/templates/${encodeURIComponent(selectedTemplate.event_key)}`,
        {
          method: 'PUT',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            subject_template: draftSubject,
            body_html_template: draftHtml,
            body_text_template: draftText,
            cta_label: draftCtaLabel || null,
            cta_route_template: draftCtaRoute || null,
            sender_name_override: draftSenderNameOverride || null,
            sender_email_override: draftSenderEmailOverride || null,
            reply_to_override: draftReplyToOverride || null,
            is_enabled: draftEnabled,
            email_enabled: draftEmailEnabled,
            inbox_enabled: draftInboxEnabled,
            moment_enabled: draftMomentEnabled,
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save template');
      const saved = data.template as NotificationTemplateDefinition;
      setTemplates((prev) => prev.map((t) => (t.event_key === saved.event_key ? saved : t)));
      hydrateDraft(saved);
      setBanner({
        kind: 'success',
        text: `Saved ${saved.display_name} (v${saved.version}).`,
      });
    } catch (err) {
      setBanner({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Unable to save template.',
      });
    } finally {
      setSavingTemplate(false);
    }
  };

  const handleToggleRule = async (
    tpl: NotificationTemplateDefinition,
    field: 'is_enabled' | 'email_enabled' | 'inbox_enabled' | 'moment_enabled'
  ) => {
    setTogglingKey(`${tpl.event_key}:${field}`);
    setBanner(null);
    try {
      const token = await getAccessToken();
      if (!token) return;
      const nextVal = !tpl[field];
      const res = await fetch(
        `/api/admin/notifications/templates/${encodeURIComponent(tpl.event_key)}`,
        {
          method: 'PUT',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ [field]: nextVal }),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update event rule');
      const saved = data.template as NotificationTemplateDefinition;
      setTemplates((prev) => prev.map((t) => (t.event_key === saved.event_key ? saved : t)));
      if (selectedEventKey === saved.event_key) hydrateDraft(saved);
    } catch (err) {
      setBanner({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Unable to update rule.',
      });
    } finally {
      setTogglingKey(null);
    }
  };

  const handlePreview = async () => {
    if (!selectedTemplate) return;
    setLoadingPreview(true);
    setBanner(null);
    try {
      const token = await getAccessToken();
      if (!token) return;
      const res = await fetch(
        `/api/admin/notifications/templates/${encodeURIComponent(selectedTemplate.event_key)}/preview`,
        {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            draft: {
              subject_template: draftSubject,
              body_html_template: draftHtml,
              body_text_template: draftText,
              cta_label: draftCtaLabel || null,
              cta_route_template: draftCtaRoute || null,
            },
          }),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to generate preview');
      setPreview(data.preview as PreviewPayload);
    } catch (err) {
      setBanner({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Unable to render preview.',
      });
    } finally {
      setLoadingPreview(false);
    }
  };

  const handleTestSend = async () => {
    if (!selectedTemplate) return;
    setSendingTest(true);
    setBanner(null);
    try {
      const token = await getAccessToken();
      if (!token) return;
      const res = await fetch(
        `/api/admin/notifications/templates/${encodeURIComponent(selectedTemplate.event_key)}/test-send`,
        {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Test send failed');
      if (data.preview) setPreview(data.preview);
      if (data.status === 'skipped_unconfigured') {
        setBanner({
          kind: 'error',
          text: 'RESEND_API_KEY is not configured — test email was skipped honestly (logged as skipped_unconfigured).',
        });
      } else if (data.ok) {
        setBanner({
          kind: 'success',
          text: `Test preview sent only to your admin email (${data.recipientMasked}).`,
        });
      } else {
        setBanner({
          kind: 'error',
          text: `Test send status: ${data.status}${data.reason ? ` — ${data.reason}` : ''}`,
        });
      }
    } catch (err) {
      setBanner({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Test send failed.',
      });
    } finally {
      setSendingTest(false);
    }
  };

  const handleSaveBrand = async () => {
    setSavingBrand(true);
    setBanner(null);
    try {
      const token = await getAccessToken();
      if (!token) return;
      const res = await fetch('/api/admin/notifications/brand-settings', {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(brand),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save brand settings');
      if (data.settings) setBrand(data.settings);
      setBanner({ kind: 'success', text: 'Notification brand settings saved.' });
    } catch (err) {
      setBanner({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Unable to save brand settings.',
      });
    } finally {
      setSavingBrand(false);
    }
  };

  const templateSelectOptions = useMemo(
    () =>
      templates.map((t) => ({
        value: t.event_key,
        label: `${t.display_name} (${t.event_key})`,
        description: `${t.category} · v${t.version}${t.is_enabled ? '' : ' · Disabled'}`,
      })),
    [templates]
  );

  const statusFilterOptions = [
    { value: 'all', label: 'All statuses' },
    { value: 'sent', label: 'Sent' },
    { value: 'skipped_unconfigured', label: 'Skipped (unconfigured)' },
    { value: 'failed_retryable', label: 'Failed (retryable)' },
    { value: 'failed_terminal', label: 'Failed (terminal)' },
    { value: 'bounced', label: 'Bounced' },
    { value: 'pending', label: 'Pending' },
  ];

  return (
    <div className="space-y-5">
      {/* Honest Email Provider & Migration Readiness Banner */}
      <SurfaceCard level="immersive" radius="xl" padding="md">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1.5 min-w-0">
            <div className="flex items-center gap-2">
              <Bell className="h-4 w-4 text-[#B8965A]" />
              <span className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#B8965A]">
                Lifecycle Event Bus · Phase 06
              </span>
            </div>
            <h2 className="text-lg font-bold text-[#F4EFE6] tracking-[-0.015em]">
              Notification Centre &amp; Durable Emails
            </h2>
            <p className="text-xs text-[#C8C0B4] leading-relaxed max-w-2xl">
              Single authoritative event bus powering Resend transactional emails, the in-app bell inbox, and Phase 11 Moments.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border ${
                resendConfigured
                  ? 'bg-[#2D6A4F]/25 text-[#A7E0C3] border-[#2D6A4F]/50'
                  : 'bg-[#7A3E36]/30 text-[#F2C3BD] border-[#A94438]/45'
              }`}
            >
              {resendConfigured ? (
                <CheckCircle2 className="h-3.5 w-3.5" />
              ) : (
                <AlertCircle className="h-3.5 w-3.5" />
              )}
              {resendConfigured ? 'Resend API Key Configured' : 'RESEND_API_KEY Missing'}
            </span>
            <AppButton
              variant="secondary"
              tone="dark"
              size="sm"
              leadingIcon={<RefreshCw className="h-3.5 w-3.5" />}
              onClick={() => void loadAll()}
              loading={isLoading}
            >
              Refresh
            </AppButton>
          </div>
        </div>
        {!migrationApplied && (
          <div className="mt-4 rounded-[12px] border border-[#B8965A]/40 bg-[#B8965A]/12 px-3.5 py-2.5 text-xs text-[#F4EFE6]">
            Migration <strong>054_lifecycle_events_and_notifications.sql</strong> has not been applied to this database yet. Defaults are shown read-only until Migration 054 is run.
          </div>
        )}
      </SurfaceCard>

      {/* 4 Tabs */}
      <SegmentedControl<NotificationCentreTab>
        ariaLabel="Notification Centre sections"
        value={activeTab}
        onChange={setActiveTab}
        options={[
          { value: 'templates', label: 'Templates', icon: <Mail className="h-3.5 w-3.5" /> },
          {
            value: 'rules',
            label: 'Event Rules',
            icon: <SlidersHorizontal className="h-3.5 w-3.5" />,
          },
          { value: 'logs', label: 'Delivery Logs', icon: <History className="h-3.5 w-3.5" /> },
          { value: 'brand', label: 'Brand Settings', icon: <Palette className="h-3.5 w-3.5" /> },
        ]}
      />

      {banner && (
        <div
          role="alert"
          className={`flex items-start gap-2.5 rounded-[14px] border px-4 py-3 text-xs font-medium ${
            banner.kind === 'success'
              ? 'bg-[#EEF5F0] border-[#2D6A4F]/25 text-[#2D6A4F]'
              : 'bg-[#FBF2F0] border-[#7A3E36]/25 text-[#7A3E36]'
          }`}
        >
          {banner.kind === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          )}
          <span className="leading-relaxed">{banner.text}</span>
        </div>
      )}

      {/* TAB 1: TEMPLATES */}
      {activeTab === 'templates' && selectedTemplate && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
          <SurfaceCard level="elevated" radius="xl" padding="lg" className="xl:col-span-7 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div className="flex-1 min-w-0">
                <FieldGroup label="Select lifecycle event">
                  <CustomSelect
                    value={selectedEventKey}
                    onChange={handleSelectTemplate}
                    options={templateSelectOptions}
                    ariaLabel="Select notification template"
                    surface="elevated"
                  />
                </FieldGroup>
              </div>
              <div className="text-xs text-[#6E665B] shrink-0 pb-2">
                Version <strong className="text-[#3D3830] tabular-nums">v{selectedTemplate.version}</strong>
              </div>
            </div>

            <p className="text-xs text-[#6E665B] leading-relaxed">{selectedTemplate.description}</p>

            {/* Allowed Dynamic Variables */}
            <div className="space-y-1.5">
              <p className="text-[11px] font-bold uppercase tracking-[0.1em] text-[#6E665B]">
                Allowed Variables (HTML-escaped automatically)
              </p>
              <div className="flex flex-wrap gap-1.5">
                {selectedTemplate.allowed_variables.map((v) => (
                  <button
                    key={v}
                    type="button"
                    onClick={() => setDraftHtml((prev) => `${prev} {{${v}}}`)}
                    className="px-2.5 py-1 rounded-md border border-[rgba(61,56,48,0.14)] bg-[#FAF7F2] text-[11px] font-mono text-[#3D3830] hover:border-[#B8965A] cursor-pointer"
                  >
                    {`{{${v}}}`}
                  </button>
                ))}
              </div>
            </div>

            <FieldGroup label="Subject line">
              <InputSurface>
                <input
                  type="text"
                  value={draftSubject}
                  onChange={(e) => setDraftSubject(e.target.value)}
                  className="w-full bg-transparent outline-none text-sm text-[#3D3830]"
                />
              </InputSurface>
            </FieldGroup>

            <FieldGroup
              label="Body HTML template"
              hint="Variables are strictly escaped before rendering. Keep markup simple and calm."
            >
              <textarea
                rows={7}
                value={draftHtml}
                onChange={(e) => setDraftHtml(e.target.value)}
                className="w-full rounded-[12px] border border-[rgba(61,56,48,0.14)] bg-[#FFFFFF] px-3.5 py-2.5 text-xs font-mono text-[#3D3830] outline-none focus:border-[#8B7355] focus:ring-2 focus:ring-[#B8965A]/25"
              />
            </FieldGroup>

            <FieldGroup label="Plain-text fallback body">
              <textarea
                rows={3}
                value={draftText}
                onChange={(e) => setDraftText(e.target.value)}
                className="w-full rounded-[12px] border border-[rgba(61,56,48,0.14)] bg-[#FFFFFF] px-3.5 py-2 text-xs text-[#3D3830] outline-none focus:border-[#8B7355] focus:ring-2 focus:ring-[#B8965A]/25"
              />
            </FieldGroup>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FieldGroup label="CTA button label">
                <InputSurface>
                  <input
                    type="text"
                    value={draftCtaLabel}
                    onChange={(e) => setDraftCtaLabel(e.target.value)}
                    placeholder="Optional"
                    className="w-full bg-transparent outline-none text-sm text-[#3D3830]"
                  />
                </InputSurface>
              </FieldGroup>
              <FieldGroup label="CTA route template" hint="Relative path like /app/reports/{{orderId}}">
                <InputSurface>
                  <input
                    type="text"
                    value={draftCtaRoute}
                    onChange={(e) => setDraftCtaRoute(e.target.value)}
                    placeholder="/app/reports/{{orderId}}"
                    className="w-full bg-transparent outline-none text-sm text-[#3D3830]"
                  />
                </InputSurface>
              </FieldGroup>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <FieldGroup label="Sender name override">
                <InputSurface size="sm">
                  <input
                    type="text"
                    value={draftSenderNameOverride}
                    onChange={(e) => setDraftSenderNameOverride(e.target.value)}
                    placeholder="Brand default"
                    className="w-full bg-transparent outline-none text-xs text-[#3D3830]"
                  />
                </InputSurface>
              </FieldGroup>
              <FieldGroup label="Sender email override">
                <InputSurface size="sm">
                  <input
                    type="email"
                    value={draftSenderEmailOverride}
                    onChange={(e) => setDraftSenderEmailOverride(e.target.value)}
                    placeholder="Brand default"
                    className="w-full bg-transparent outline-none text-xs text-[#3D3830]"
                  />
                </InputSurface>
              </FieldGroup>
              <FieldGroup label="Reply-to override">
                <InputSurface size="sm">
                  <input
                    type="email"
                    value={draftReplyToOverride}
                    onChange={(e) => setDraftReplyToOverride(e.target.value)}
                    placeholder="Brand default"
                    className="w-full bg-transparent outline-none text-xs text-[#3D3830]"
                  />
                </InputSurface>
              </FieldGroup>
            </div>

            {/* Channel toggles */}
            <div className="flex flex-wrap gap-2 pt-1">
              <FilterChip
                selected={draftEnabled}
                onClick={() => setDraftEnabled((v) => !v)}
              >
                {draftEnabled ? 'Event Enabled' : 'Event Disabled'}
              </FilterChip>
              <FilterChip
                selected={draftEmailEnabled}
                onClick={() => setDraftEmailEnabled((v) => !v)}
              >
                Email: {draftEmailEnabled ? 'On' : 'Off'}
              </FilterChip>
              <FilterChip
                selected={draftInboxEnabled}
                onClick={() => setDraftInboxEnabled((v) => !v)}
              >
                In-App Bell: {draftInboxEnabled ? 'On' : 'Off'}
              </FilterChip>
              <FilterChip
                selected={draftMomentEnabled}
                onClick={() => setDraftMomentEnabled((v) => !v)}
              >
                Phase 11 Moment: {draftMomentEnabled ? 'On' : 'Off'}
              </FilterChip>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-[rgba(61,56,48,0.08)]">
              <AppButton
                variant="primary"
                onClick={() => void handleSaveTemplate()}
                loading={savingTemplate}
                disabled={!migrationApplied}
              >
                Save Template
              </AppButton>
              <AppButton
                variant="secondary"
                leadingIcon={<Eye className="h-3.5 w-3.5" />}
                onClick={() => void handlePreview()}
                loading={loadingPreview}
              >
                Preview Escaped Email
              </AppButton>
              <AppButton
                variant="premium"
                leadingIcon={<Send className="h-3.5 w-3.5" />}
                onClick={() => void handleTestSend()}
                loading={sendingTest}
              >
                Test-Send to My Admin Email
              </AppButton>
            </div>
          </SurfaceCard>

          {/* Right column: Sandboxed Preview + Version History */}
          <div className="xl:col-span-5 space-y-5">
            <SurfaceCard level="structural" radius="xl" padding="md" className="space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-[#3D3830]">Sandboxed Email Preview</h3>
                <span className="text-[11px] text-[#6E665B]">Scripts disabled</span>
              </div>
              {preview ? (
                <div className="space-y-2.5">
                  <div className="rounded-[10px] border border-[rgba(61,56,48,0.10)] bg-[#FFFFFF] px-3 py-2 text-xs space-y-1">
                    <div>
                      <strong className="text-[#3D3830]">From:</strong>{' '}
                      <span className="text-[#5C5449]">{preview.fromHeader}</span>
                    </div>
                    {preview.replyTo && (
                      <div>
                        <strong className="text-[#3D3830]">Reply-To:</strong>{' '}
                        <span className="text-[#5C5449]">{preview.replyTo}</span>
                      </div>
                    )}
                    <div>
                      <strong className="text-[#3D3830]">Subject:</strong>{' '}
                      <span className="text-[#5C5449]">{preview.subject}</span>
                    </div>
                  </div>
                  <iframe
                    title="Escaped email template preview"
                    sandbox=""
                    srcDoc={preview.wrappedHtml}
                    className="w-full h-[380px] rounded-[12px] border border-[rgba(61,56,48,0.12)] bg-[#FAF7F2]"
                  />
                </div>
              ) : (
                <div className="rounded-[12px] border border-dashed border-[rgba(61,56,48,0.18)] p-6 text-center text-xs text-[#6E665B]">
                  Click <strong>Preview Escaped Email</strong> to inspect rendered output with sample variables.
                </div>
              )}
            </SurfaceCard>

            <SurfaceCard level="elevated" radius="xl" padding="md" className="space-y-3">
              <h3 className="text-sm font-bold text-[#3D3830]">Version History</h3>
              {Array.isArray(selectedTemplate.version_history_json) &&
              selectedTemplate.version_history_json.length > 0 ? (
                <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                  {selectedTemplate.version_history_json.map((entry) => (
                    <div
                      key={`${entry.version}-${entry.saved_at}`}
                      className="rounded-[10px] border border-[rgba(61,56,48,0.10)] bg-[#FAF7F2] px-3 py-2 text-xs space-y-0.5"
                    >
                      <div className="flex items-center justify-between">
                        <strong className="text-[#3D3830] tabular-nums">v{entry.version}</strong>
                        <span className="text-[11px] text-[#6E665B]">
                          {new Date(entry.saved_at).toLocaleString()}
                        </span>
                      </div>
                      <div className="text-[#5C5449] truncate">{entry.subject_template}</div>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-[#6E665B]">
                  No prior edits yet. Saving changes snapshots the previous version automatically.
                </p>
              )}
            </SurfaceCard>
          </div>
        </div>
      )}

      {/* TAB 2: EVENT RULES */}
      {activeTab === 'rules' && (
        <SurfaceCard level="elevated" radius="xl" padding="none" className="overflow-hidden">
          <div className="px-5 py-4 border-b border-[rgba(61,56,48,0.08)] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-[#3D3830]">16 Lifecycle Event Rules</h3>
              <p className="text-xs text-[#6E665B]">
                Control which channels fire for each event. <code>referral.reward.granted</code> stays off by default until enabled.
              </p>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs min-w-[680px]">
              <thead className="bg-[#EFEAE0]/70 text-[#5C5449] uppercase tracking-[0.06em] text-[10.5px]">
                <tr>
                  <th className="px-5 py-3 font-bold">Event</th>
                  <th className="px-3 py-3 font-bold">Category</th>
                  <th className="px-3 py-3 font-bold">Master</th>
                  <th className="px-3 py-3 font-bold">Email</th>
                  <th className="px-3 py-3 font-bold">In-App Bell</th>
                  <th className="px-3 py-3 font-bold">Moment</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[rgba(61,56,48,0.08)]">
                {templates.map((tpl) => (
                  <tr key={tpl.event_key} className="hover:bg-[#FAF7F2]/60">
                    <td className="px-5 py-3">
                      <div className="font-bold text-[#3D3830]">{tpl.display_name}</div>
                      <div className="text-[11px] font-mono text-[#6E665B]">{tpl.event_key}</div>
                    </td>
                    <td className="px-3 py-3 capitalize text-[#5C5449]">{tpl.category}</td>
                    {(['is_enabled', 'email_enabled', 'inbox_enabled', 'moment_enabled'] as const).map(
                      (field) => (
                        <td key={field} className="px-3 py-3">
                          <FilterChip
                            selected={Boolean(tpl[field])}
                            disabled={!migrationApplied || togglingKey === `${tpl.event_key}:${field}`}
                            onClick={() => void handleToggleRule(tpl, field)}
                          >
                            {tpl[field] ? 'On' : 'Off'}
                          </FilterChip>
                        </td>
                      )
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </SurfaceCard>
      )}

      {/* TAB 3: DELIVERY LOGS */}
      {activeTab === 'logs' && (
        <div className="space-y-4">
          <SurfaceCard level="structural" radius="xl" padding="md">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-end">
              <FieldGroup label="Status">
                <CustomSelect
                  value={logStatusFilter}
                  onChange={setLogStatusFilter}
                  options={statusFilterOptions}
                  ariaLabel="Filter by delivery status"
                  surface="elevated"
                />
              </FieldGroup>
              <FieldGroup label="Event key">
                <CustomSelect
                  value={logEventFilter}
                  onChange={setLogEventFilter}
                  options={[
                    { value: 'all', label: 'All events' },
                    ...templates.map((t) => ({ value: t.event_key, label: t.event_key })),
                  ]}
                  ariaLabel="Filter by event key"
                  surface="elevated"
                />
              </FieldGroup>
              <FieldGroup label="From date">
                <CustomDatePicker
                  value={logFromDate}
                  onChange={setLogFromDate}
                  placeholder="Start date"
                  surface="elevated"
                  showClear
                />
              </FieldGroup>
              <FieldGroup label="To date">
                <CustomDatePicker
                  value={logToDate}
                  onChange={setLogToDate}
                  placeholder="End date"
                  surface="elevated"
                  showClear
                />
              </FieldGroup>
            </div>
            <div className="mt-3 flex justify-end">
              <AppButton
                variant="secondary"
                size="sm"
                leadingIcon={<RefreshCw className="h-3.5 w-3.5" />}
                onClick={() => void loadLogs()}
                loading={logsLoading}
              >
                Apply Filters
              </AppButton>
            </div>
          </SurfaceCard>

          <SurfaceCard level="elevated" radius="xl" padding="none" className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs min-w-[760px]">
                <thead className="bg-[#EFEAE0]/70 text-[#5C5449] uppercase tracking-[0.06em] text-[10.5px]">
                  <tr>
                    <th className="px-4 py-3 font-bold">Time</th>
                    <th className="px-3 py-3 font-bold">Event</th>
                    <th className="px-3 py-3 font-bold">Recipient</th>
                    <th className="px-3 py-3 font-bold">Status</th>
                    <th className="px-3 py-3 font-bold">Ver / Attempts</th>
                    <th className="px-4 py-3 font-bold">Idempotency Key / Error</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[rgba(61,56,48,0.08)]">
                  {logs.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-5 py-10 text-center text-[#6E665B]">
                        {logsLoading ? 'Loading delivery logs…' : 'No delivery attempts match these filters.'}
                      </td>
                    </tr>
                  ) : (
                    logs.map((row) => (
                      <tr key={row.id} className="hover:bg-[#FAF7F2]/60 align-top">
                        <td className="px-4 py-3 whitespace-nowrap text-[#5C5449] tabular-nums">
                          {new Date(row.created_at).toLocaleString()}
                        </td>
                        <td className="px-3 py-3 font-mono text-[11px] text-[#3D3830]">
                          {row.event_key}
                        </td>
                        <td className="px-3 py-3 font-mono text-[11px] text-[#5C5449]">
                          {row.recipient_email_masked}
                        </td>
                        <td className="px-3 py-3">
                          <span
                            className={`inline-flex px-2 py-0.5 rounded-full border text-[11px] font-semibold ${
                              STATUS_BADGE_STYLES[row.status] || STATUS_BADGE_STYLES.pending
                            }`}
                          >
                            {row.status}
                          </span>
                        </td>
                        <td className="px-3 py-3 tabular-nums text-[#5C5449]">
                          v{row.template_version ?? '—'} · {row.attempt_count}/{row.max_attempts}
                        </td>
                        <td className="px-4 py-3 max-w-[260px]">
                          <div className="font-mono text-[10.5px] text-[#6E665B] break-all">
                            {row.idempotency_key}
                          </div>
                          {row.last_error && (
                            <div className="mt-1 text-[11px] text-[#7A3E36]">{row.last_error}</div>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </SurfaceCard>
        </div>
      )}

      {/* TAB 4: BRAND SETTINGS */}
      {activeTab === 'brand' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <SurfaceCard level="elevated" radius="xl" padding="lg" className="lg:col-span-7 space-y-4">
            <h3 className="text-sm font-bold text-[#3D3830]">Sender Identity &amp; Footer</h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <FieldGroup label="Sender name">
                <InputSurface>
                  <input
                    type="text"
                    value={brand.sender_name}
                    onChange={(e) => setBrand((b) => ({ ...b, sender_name: e.target.value }))}
                    className="w-full bg-transparent outline-none text-sm text-[#3D3830]"
                  />
                </InputSurface>
              </FieldGroup>
              <FieldGroup label="Sender email">
                <InputSurface>
                  <input
                    type="email"
                    value={brand.sender_email}
                    onChange={(e) => setBrand((b) => ({ ...b, sender_email: e.target.value }))}
                    className="w-full bg-transparent outline-none text-sm text-[#3D3830]"
                  />
                </InputSurface>
              </FieldGroup>
              <FieldGroup label="Reply-to email">
                <InputSurface>
                  <input
                    type="email"
                    value={brand.reply_to_email || ''}
                    onChange={(e) => setBrand((b) => ({ ...b, reply_to_email: e.target.value }))}
                    className="w-full bg-transparent outline-none text-sm text-[#3D3830]"
                  />
                </InputSurface>
              </FieldGroup>
              <FieldGroup label="Support email">
                <InputSurface>
                  <input
                    type="email"
                    value={brand.support_email}
                    onChange={(e) => setBrand((b) => ({ ...b, support_email: e.target.value }))}
                    className="w-full bg-transparent outline-none text-sm text-[#3D3830]"
                  />
                </InputSurface>
              </FieldGroup>
            </div>

            <FieldGroup label="Email footer line">
              <InputSurface>
                <input
                  type="text"
                  value={brand.footer_text}
                  onChange={(e) => setBrand((b) => ({ ...b, footer_text: e.target.value }))}
                  className="w-full bg-transparent outline-none text-sm text-[#3D3830]"
                />
              </InputSurface>
            </FieldGroup>

            <div className="pt-2 flex flex-wrap gap-2.5">
              <AppButton
                variant="primary"
                onClick={() => void handleSaveBrand()}
                loading={savingBrand}
                disabled={!migrationApplied}
              >
                Save Brand Settings
              </AppButton>
              <AppButton
                variant="secondary"
                leadingIcon={<Send className="h-3.5 w-3.5" />}
                onClick={() => void handleTestSend()}
                loading={sendingTest}
              >
                Send Safe Test Preview to Me
              </AppButton>
            </div>
          </SurfaceCard>

          <SurfaceCard level="feature" radius="xl" padding="lg" className="lg:col-span-5 space-y-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#B8965A]" />
              <h3 className="text-sm font-bold text-[#3D3830]">Delivery &amp; Trust Disclosures</h3>
            </div>
            <div className="space-y-3 text-xs text-[#5C5449] leading-relaxed">
              <div>
                <strong className="text-[#3D3830]">Active Env Sender:</strong>{' '}
                <span className="font-mono">{senderFrom || 'concierge@cosmiccouncil.chat'}</span>
              </div>
              <div>
                <strong className="text-[#3D3830]">Idempotency vs. Delivery Ledger:</strong>{' '}
                {idempotencyNote ||
                  'Resend Idempotency-Key deduplicates identical retries within Resend’s retention window. Durable delivery state is tracked in notification_delivery_logs without claiming external exactly-once delivery.'}
              </div>
              <div>
                <strong className="text-[#3D3830]">Supabase Auth Emails:</strong>{' '}
                {supabaseAuthNote ||
                  'Magic links, password resets, and email confirmations remain inside Supabase Auth. Coordinate sender domain and branding directly inside Supabase.'}
              </div>
            </div>
          </SurfaceCard>
        </div>
      )}
    </div>
  );
};

export default AdminNotificationCentre;
