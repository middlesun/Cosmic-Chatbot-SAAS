import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  Check,
  Clock,
  Copy,
  Heart,
  Loader2,
  MessageSquare,
  RefreshCw,
  RotateCcw,
  Sparkles,
  UserPlus,
  X,
} from 'lucide-react';
import { useAuth } from './AuthContext';
import { useOptionalActiveProfile } from './ActiveProfileContext';
import { useOptionalWorkspaceActivity } from './WorkspaceActivityContext';
import { useOptionalWorkspaceDirectory } from './WorkspaceDirectoryContext';
import { makeExperienceKey } from '../../lib/experienceDirectory';
import { useSidebarTheme } from '../../lib/sidebarTheme';
import {
  READER_ATMOSPHERE_STORAGE_KEY,
  buildExperienceAmbientGradient,
  buildExperienceThemeStyle,
  buildExperienceWallpaperLayer,
  hasExperienceAtmosphere,
  resolveEffectiveBackdropMode,
  type ReaderAtmospherePreference,
} from '../../lib/experienceTheme';
import { readScopedString, writeScopedString } from '../../lib/scopedStorage';
import AstrologyModeToggle from './AstrologyModeToggle';
import CustomSelect from './CustomSelect';
import CustomDatePicker from './CustomDatePicker';
import { AppIntelligenceInspector } from './AppIntelligenceInspector';
import { SurfaceCard } from './ui/primitives';
import {
  CLIENT_BREAKDOWN_DOMAINS,
  CLIENT_MINI_APPS,
  CLIENT_PLANET_QUIZ_PREVIEW,
  buildPreviewAppResult,
  renderMiniAppIcon,
} from './miniAppsClientData';
import type {
  BreakdownDomain,
  MiniAppDefinition,
  MiniAppPastReading,
  MiniAppRunResponse,
  PlanetStrengthQuestion,
} from './miniAppsTypes';
import { PREVIEW_PROFILES } from './previewFixtures';

interface ProfileOption {
  id: string;
  name: string;
  short_name?: string | null;
  is_default?: boolean;
  is_activated?: boolean;
  birth_date?: string;
}

const PLANET_LIST = ['Sun', 'Moon', 'Mars', 'Mercury', 'Jupiter', 'Venus', 'Saturn'] as const;

const DREAM_EXAMPLES = [
  'I was walking through a quiet library where the floor slowly turned into shallow clear water.',
  'I kept missing a train at a sunlit station even though I had my ticket in my hand.',
];

const AFFIRMATION_EXAMPLES = [
  'Stepping into a bigger leadership role while dealing with quiet self-doubt.',
  'Rebuilding emotional calm and healthy boundaries after a draining season.',
];

const OFFER_EXAMPLES = [
  'Senior Product Lead offer at $155k base (target is $172k + equity). Strong interview feedback, 5 days to respond.',
];

const RELATIONSHIP_INTENT_OPTIONS = [
  { value: 'Long-term partnership / marriage', label: 'Long-term partnership / marriage' },
  { value: 'Serious dating & future alignment', label: 'Serious dating & future alignment' },
  { value: 'Deepening an existing marriage', label: 'Deepening an existing marriage' },
  { value: 'Understanding early chemistry', label: 'Understanding early chemistry' },
];

const BREAKUP_TIMEFRAME_OPTIONS = [
  { value: 'Within the last few weeks', label: 'Within the last few weeks' },
  { value: '1 to 3 months ago', label: '1 to 3 months ago' },
  { value: '3 to 12 months ago', label: '3 to 12 months ago' },
  { value: 'Over a year ago (still seeking closure)', label: 'Over a year ago (still seeking closure)' },
];

const PET_SPECIES_OPTIONS = [
  { value: 'Dog', label: 'Dog' },
  { value: 'Cat', label: 'Cat' },
  { value: 'Bird', label: 'Bird' },
  { value: 'Rabbit / Small Companion', label: 'Rabbit / Small Companion' },
  { value: 'Horse / Other Companion', label: 'Horse / Other Companion' },
];

const PATTERN_EXAMPLES = [
  'I keep attracting emotionally unavailable partners where I carry most of the communication.',
  'My relationships begin warmly but stall around commitment or long-term expectations.',
];

const FAVORITES_STORAGE_KEY = 'cc_favorite_apps_v1';

const BUILTIN_FORM_SLUGS = new Set([
  'love-compatibility',
  'dream-interpreter',
  'affirmations-generator',
  'salary-negotiator',
  'birth-chart-matching',
  'breakup-clarity',
  'relationship-patterns',
  'pet-bond',
]);

const MiniAppRunner: React.FC = () => {
  const { appSlug } = useParams<{ appSlug: string }>();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { appUser, isPreviewMode, getAccessToken, astrologyMode, setAstrologyMode } = useAuth();
  const activeProfileCtx = useOptionalActiveProfile();
  const workspaceActivity = useOptionalWorkspaceActivity();
  const workspaceDir = useOptionalWorkspaceDirectory();
  const hasSharedProfilesCtx = Boolean(activeProfileCtx);
  const hasSharedDirectoryCtx = Boolean(workspaceDir);

  const [dynamicApps, setDynamicApps] = useState<MiniAppDefinition[]>(CLIENT_MINI_APPS);
  const [catalogLoaded, setCatalogLoaded] = useState<boolean>(isPreviewMode || hasSharedDirectoryCtx);

  const effectiveAppsCatalog = useMemo(
    () =>
      hasSharedDirectoryCtx && workspaceDir && workspaceDir.miniApps.length > 0
        ? workspaceDir.miniApps
        : dynamicApps,
    [hasSharedDirectoryCtx, workspaceDir, dynamicApps]
  );

  const appDef = useMemo(
    () =>
      effectiveAppsCatalog.find((a) => a.slug === appSlug) ||
      (!catalogLoaded ? CLIENT_MINI_APPS.find((a) => a.slug === appSlug) || null : null),
    [effectiveAppsCatalog, appSlug, catalogLoaded]
  );

  const [profiles, setProfiles] = useState<ProfileOption[]>(() =>
    hasSharedProfilesCtx
      ? (activeProfileCtx?.profiles || []).map((p) => ({
          id: p.id,
          name: p.name,
          short_name: p.short_name,
          is_default: p.is_default,
          is_activated: p.is_activated,
          birth_date: p.birth_date || undefined,
        }))
      : isPreviewMode
      ? PREVIEW_PROFILES.map((p) => ({
          id: p.id,
          name: p.name,
          short_name: p.short_name,
          is_default: p.is_default,
          is_activated: p.is_activated,
          birth_date: p.birth_date,
        }))
      : []
  );
  const [profilesLoaded, setProfilesLoaded] = useState<boolean>(
    hasSharedProfilesCtx ? !activeProfileCtx?.isLoading : isPreviewMode
  );
  const queryProfileId = searchParams.get('profileId');
  const queryPartnerProfileId = searchParams.get('partnerProfileId');
  const [selectedProfileId, setSelectedProfileId] = useState<string>(
    () =>
      queryProfileId ||
      activeProfileCtx?.activeProfileId ||
      (isPreviewMode ? PREVIEW_PROFILES[0]?.id || '' : '')
  );
  const prevCtxProfileIdRef = useRef<string>(activeProfileCtx?.activeProfileId || '');
  const selectedProfileIdRef = useRef<string>(selectedProfileId);
  selectedProfileIdRef.current = selectedProfileId;

  const [isFavorite, setIsFavorite] = useState<boolean>(() => {
    if (workspaceDir && appSlug) {
      return workspaceDir.isFavorite(makeExperienceKey('app', appSlug));
    }
    try {
      const raw = localStorage.getItem(FAVORITES_STORAGE_KEY);
      if (raw && appSlug) return (JSON.parse(raw) as string[]).includes(appSlug);
    } catch {
      // Ignore
    }
    return false;
  });

  useEffect(() => {
    if (!workspaceDir || !appSlug) return;
    setIsFavorite(workspaceDir.isFavorite(makeExperienceKey('app', appSlug)));
  }, [workspaceDir, appSlug]);

  // Shared run result state
  const [isLoading, setIsLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [insufficientCredits, setInsufficientCredits] = useState(false);
  const [selectedOutputFormat, setSelectedOutputFormat] = useState<'narrative' | 'structured_dossier'>('narrative');
  const [result, setResult] = useState<MiniAppRunResponse | null>(null);
  const [showInspector, setShowInspector] = useState(false);
  const [copied, setCopied] = useState(false);
  const [pastReadings, setPastReadings] = useState<MiniAppPastReading[]>([]);
  const [isLoadingReadings, setIsLoadingReadings] = useState(false);
  const [savingToNotes, setSavingToNotes] = useState(false);
  const [savedToNotes, setSavedToNotes] = useState(false);
  const [saveNoteError, setSaveNoteError] = useState<string | null>(null);

  const appTradition = appDef?.tradition || 'both';
  const isTraditionLocked =
    appTradition === 'vedic' || appTradition === 'western' || appTradition === 'universal';
  const effectiveAstrologyMode: 'vedic' | 'western' =
    appTradition === 'western'
      ? 'western'
      : appTradition === 'vedic'
      ? 'vedic'
      : astrologyMode;
  const appCreditCost =
    typeof appDef?.creditCost === 'number' && appDef.creditCost > 0 ? appDef.creditCost : 0;
  const modeDisplayLabel =
    appTradition === 'universal'
      ? 'Universal'
      : effectiveAstrologyMode === 'western'
      ? 'Western Tropical'
      : 'Vedic Sidereal';
  const shortModeLabel = (mode?: string | null) =>
    appTradition === 'universal'
      ? 'Universal'
      : (mode || effectiveAstrologyMode) === 'western'
      ? 'Western'
      : 'Vedic';

  // Template B: Birth Chart Breakdown state
  const [breakdownDomains] = useState<BreakdownDomain[]>(CLIENT_BREAKDOWN_DOMAINS);
  const [activeDomainId, setActiveDomainId] = useState<string>(CLIENT_BREAKDOWN_DOMAINS[0].id);
  const [activeTopicId, setActiveTopicId] = useState<string | null>(null);
  const [breakdownLocalCache, setBreakdownLocalCache] = useState<Record<string, MiniAppRunResponse>>({});

  // Template C: Form-Input Reading states
  const [partnerMode, setPartnerMode] = useState<'manual' | 'saved'>(() =>
    queryPartnerProfileId ? 'saved' : 'manual'
  );
  const [partnerProfileId, setPartnerProfileId] = useState<string>(
    () => queryPartnerProfileId || ''
  );
  const [partnerName, setPartnerName] = useState('');
  const [partnerDob, setPartnerDob] = useState('');
  const [partnerBirthTime, setPartnerBirthTime] = useState('');
  const [partnerBirthPlace, setPartnerBirthPlace] = useState('');
  const [relationshipIntent, setRelationshipIntent] = useState('Long-term partnership / marriage');
  const [dreamText, setDreamText] = useState('');
  const [situationText, setSituationText] = useState('');
  const [offerContext, setOfferContext] = useState('');
  const [breakupTimeframe, setBreakupTimeframe] = useState('1 to 3 months ago');
  const [breakupContext, setBreakupContext] = useState('');
  const [patternFocus, setPatternFocus] = useState('');
  const [petName, setPetName] = useState('');
  const [petSpecies, setPetSpecies] = useState('Dog');
  const [petDate, setPetDate] = useState('');
  const [petQuirks, setPetQuirks] = useState('');
  const [customFormInput, setCustomFormInput] = useState('');

  // Template D: Planet Strength Tester Quiz states
  const [selectedPlanet, setSelectedPlanet] = useState<string | null>(null);
  const [quizStep, setQuizStep] = useState<'select' | 'quiz' | 'result'>('select');
  const [quizQuestions, setQuizQuestions] = useState<PlanetStrengthQuestion[]>([]);
  const [quizAnswers, setQuizAnswers] = useState<Array<{ question: string; answer: string; score: number }>>([]);
  const [planetNatalMeta, setPlanetNatalMeta] = useState<MiniAppRunResponse['planetNatalContext']>(null);

  // Sync profiles from shared ActiveProfileContext (skipping redundant /api/profiles)
  useEffect(() => {
    if (!activeProfileCtx) return;
    const mapped: ProfileOption[] = activeProfileCtx.profiles.map((p) => ({
      id: p.id,
      name: p.name,
      short_name: p.short_name,
      is_default: p.is_default,
      is_activated: p.is_activated,
      birth_date: p.birth_date || undefined,
    }));
    setProfiles(mapped);
    setProfilesLoaded(!activeProfileCtx.isLoading);

    const ctxId = activeProfileCtx.activeProfileId;
    const ctxChangedExternally = Boolean(ctxId && ctxId !== prevCtxProfileIdRef.current);
    if (ctxChangedExternally) {
      prevCtxProfileIdRef.current = ctxId;
      if (ctxId !== selectedProfileIdRef.current) {
        setSelectedProfileId(ctxId);
        setResult(null);
        setSavedToNotes(false);
        setBreakdownLocalCache({});
        setActiveTopicId(null);
      }
      if (queryProfileId && queryProfileId !== ctxId) {
        const nextParams = new URLSearchParams(searchParams);
        nextParams.delete('profileId');
        setSearchParams(nextParams, { replace: true });
      }
      return;
    }

    if (queryProfileId && mapped.some((p) => p.id === queryProfileId)) {
      if (selectedProfileIdRef.current !== queryProfileId) {
        setSelectedProfileId(queryProfileId);
      }
      return;
    }

    if (!selectedProfileIdRef.current && mapped.length > 0) {
      const preferred =
        (ctxId && mapped.some((p) => p.id === ctxId) && ctxId) ||
        mapped.find((p) => p.is_default)?.id ||
        mapped.find((p) => p.is_activated)?.id ||
        mapped[0]?.id ||
        '';
      if (preferred) {
        setSelectedProfileId(preferred);
      }
    }
  }, [
    activeProfileCtx,
    activeProfileCtx?.activeProfileId,
    activeProfileCtx?.isLoading,
    activeProfileCtx?.profiles,
    queryProfileId,
    searchParams,
    setSearchParams,
  ]);

  // Load dynamic catalog only as fallback when WorkspaceDirectoryContext is absent
  useEffect(() => {
    if (hasSharedDirectoryCtx) {
      setCatalogLoaded(!workspaceDir?.isLoadingCatalog || (workspaceDir?.miniApps.length || 0) > 0);
    }
    if (isPreviewMode || (hasSharedDirectoryCtx && hasSharedProfilesCtx)) {
      if (!hasSharedProfilesCtx) setProfilesLoaded(true);
      setCatalogLoaded(true);
      return;
    }

    let cancelled = false;
    (async () => {
      const token = await getAccessToken();
      if (!token) {
        if (!cancelled) {
          if (!hasSharedProfilesCtx) setProfilesLoaded(true);
          setCatalogLoaded(true);
        }
        return;
      }
      const [catRes, profRes] = await Promise.all([
        hasSharedDirectoryCtx
          ? Promise.resolve(null)
          : fetch('/api/apps/catalog', { headers: { Authorization: `Bearer ${token}` } }).catch(
              () => null
            ),
        hasSharedProfilesCtx
          ? Promise.resolve(null)
          : fetch('/api/profiles', { headers: { Authorization: `Bearer ${token}` } }).catch(
              () => null
            ),
      ]);
      if (catRes && catRes.ok && !cancelled) {
        const cData = await catRes.json();
        if (Array.isArray(cData.apps)) {
          setDynamicApps(cData.apps as MiniAppDefinition[]);
        }
        if (Array.isArray(cData.favoriteSlugs) && appSlug) {
          setIsFavorite((cData.favoriteSlugs as string[]).includes(appSlug));
        }
      }
      if (!cancelled) setCatalogLoaded(true);

      if (profRes && profRes.ok && !cancelled) {
        const data = await profRes.json();
        const list = (data.profiles || []) as ProfileOption[];
        setProfiles(list);
        const queryPid = searchParams.get('profileId');
        const validQueryPid = queryPid && list.some((p) => p.id === queryPid) ? queryPid : '';
        const preferred =
          validQueryPid ||
          list.find((p) => p.is_default)?.id ||
          list.find((p) => p.is_activated)?.id ||
          list[0]?.id ||
          '';
        setSelectedProfileId(preferred);
      }
      if (!cancelled && !hasSharedProfilesCtx) setProfilesLoaded(true);
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [appSlug, getAccessToken, hasSharedDirectoryCtx, hasSharedProfilesCtx, isPreviewMode]);

  const loadPastReadings = useCallback(async () => {
    if (!appDef || isPreviewMode) {
      setPastReadings([]);
      return;
    }
    const token = await getAccessToken();
    if (!token) return;
    setIsLoadingReadings(true);
    try {
      const qs = new URLSearchParams();
      if (selectedProfileId) qs.set('profileId', selectedProfileId);
      const res = await fetch(
        `/api/apps/${encodeURIComponent(appDef.slug)}/readings${qs.toString() ? `?${qs.toString()}` : ''}`,
        { headers: { Authorization: `Bearer ${token}` } }
      );
      if (res.ok) {
        const data = await res.json();
        setPastReadings(Array.isArray(data.readings) ? data.readings : []);
      }
    } catch {
      // Ignore fetch errors
    } finally {
      setIsLoadingReadings(false);
    }
  }, [appDef, getAccessToken, isPreviewMode, selectedProfileId]);

  useEffect(() => {
    void loadPastReadings();
  }, [loadPastReadings]);

  // Reset transient state when switching app slug
  useEffect(() => {
    setResult(null);
    setErrorMsg(null);
    setInsufficientCredits(false);
    setCopied(false);
    setSavedToNotes(false);
    setSaveNoteError(null);
    setActiveTopicId(null);
    setQuizStep('select');
    setSelectedPlanet(null);
    setQuizQuestions([]);
    setQuizAnswers([]);
    setPlanetNatalMeta(null);
    setPartnerProfileId(queryPartnerProfileId || '');
    setPartnerMode(queryPartnerProfileId ? 'saved' : 'manual');
  }, [appSlug, queryPartnerProfileId]);

  // Keep selectedOutputFormat synced to app definition default
  useEffect(() => {
    if (!appDef) return;
    setSelectedOutputFormat(
      appDef.outputFormat === 'structured_dossier' ? 'structured_dossier' : 'narrative'
    );
  }, [appDef?.slug, appDef?.outputFormat]);

  // Recover in-flight or completed background run for the active app/profile/partner/mode/format (zero regeneration or double charge)
  useEffect(() => {
    if (!appDef || !workspaceActivity || isPreviewMode) return;
    const effectivePartnerId =
      partnerMode === 'saved' ? partnerProfileId || null : null;
    const bgRun = workspaceActivity.getRunForContext(
      appDef.slug,
      selectedProfileId || null,
      effectiveAstrologyMode,
      selectedOutputFormat,
      effectivePartnerId
    );
    if (!bgRun) return;
    if (bgRun.status === 'running') {
      setIsLoading(true);
      setErrorMsg(null);
      return;
    }
    if (bgRun.status === 'ready' && bgRun.result) {
      setIsLoading(false);
      setErrorMsg(null);
      setInsufficientCredits(false);
      setResult((prev) => {
        if (prev?.readingId && bgRun.result?.readingId && prev.readingId === bgRun.result.readingId) {
          return prev;
        }
        return bgRun.result;
      });
      if (!bgRun.viewed) {
        workspaceActivity.markAppRunViewed(bgRun.runKey);
        if (!bgRun.result.cacheHit) {
          void loadPastReadings();
        }
      }
      return;
    }
    if (bgRun.status === 'error' && !bgRun.viewed) {
      setIsLoading(false);
      setInsufficientCredits(bgRun.insufficientCredits);
      setErrorMsg(bgRun.errorMsg || 'Could not generate this reading right now.');
      workspaceActivity.markAppRunViewed(bgRun.runKey);
    }
  }, [
    appDef,
    effectiveAstrologyMode,
    isPreviewMode,
    loadPastReadings,
    partnerMode,
    partnerProfileId,
    selectedOutputFormat,
    selectedProfileId,
    workspaceActivity,
  ]);

  const executeMiniApp = useCallback(
    async (opts?: {
      forceRefresh?: boolean;
      inputs?: Record<string, unknown>;
      partnerProfileId?: string | null;
      action?: 'run' | 'generate_quiz';
      overrideMode?: 'vedic' | 'western';
      overrideOutputFormat?: 'narrative' | 'structured_dossier';
    }): Promise<MiniAppRunResponse | null> => {
      if (!appDef) return null;
      const effectiveMode =
        opts?.overrideMode ||
        (appDef.tradition === 'western'
          ? 'western'
          : appDef.tradition === 'vedic'
          ? 'vedic'
          : astrologyMode);
      const effectiveFormat = opts?.overrideOutputFormat || selectedOutputFormat;
      setErrorMsg(null);
      setInsufficientCredits(false);
      setSaveNoteError(null);
      setIsLoading(true);

      try {
        if (isPreviewMode) {
          await new Promise((r) => setTimeout(r, 380));
          if (appDef.slug === 'planet-strength-tester' && opts?.action === 'generate_quiz') {
            const planet = String(opts.inputs?.planet || 'Sun');
            const previewRes: MiniAppRunResponse = {
              slug: appDef.slug,
              markdown: '',
              structured: null,
              cacheHit: false,
              cachedAt: new Date().toISOString(),
              astrologyMode: effectiveMode,
              outputFormat: effectiveFormat,
              questions: CLIENT_PLANET_QUIZ_PREVIEW.Sun,
              planetNatalContext: {
                planet,
                sign: planet === 'Moon' ? 'Virgo' : planet === 'Saturn' ? 'Capricorn' : 'Leo',
                house: planet === 'Moon' ? 1 : planet === 'Saturn' ? 5 : 12,
                nakshatra: planet === 'Moon' ? 'Hasta' : 'Magha',
                dignity: planet === 'Saturn' ? 'Own Sign' : 'Neutral',
              },
            };
            return previewRes;
          }
          const mock = {
            ...buildPreviewAppResult(appDef.slug, opts?.inputs, effectiveMode),
            outputFormat: effectiveFormat,
          };
          setResult(mock);
          setSavedToNotes(false);
          return mock;
        }

        // For standard readings, execute via WorkspaceActivityContext so navigating away never loses the completed result
        if (workspaceActivity && opts?.action !== 'generate_quiz') {
          const runRecord = await workspaceActivity.startMiniAppRun({
            appSlug: appDef.slug,
            appTitle: appDef.title,
            profileId: selectedProfileId || null,
            partnerProfileId: opts?.partnerProfileId || null,
            forceRefresh: Boolean(opts?.forceRefresh),
            astrologyMode: effectiveMode,
            outputFormat: effectiveFormat,
            inputs: opts?.inputs || {},
            creditCost: appCreditCost,
          });
          if (runRecord.status === 'ready' && runRecord.result) {
            setResult(runRecord.result);
            setSavedToNotes(false);
            workspaceActivity.markAppRunViewed(runRecord.runKey);
            if (!runRecord.result.cacheHit) {
              void loadPastReadings();
            }
            return runRecord.result;
          }
          setInsufficientCredits(runRecord.insufficientCredits);
          setErrorMsg(runRecord.errorMsg || 'Could not generate this reading right now.');
          workspaceActivity.markAppRunViewed(runRecord.runKey);
          return null;
        }

        const token = await getAccessToken();
        if (!token) {
          setErrorMsg('Please sign in to run this app.');
          return null;
        }

        const res = await fetch(`/api/apps/${encodeURIComponent(appDef.slug)}/run`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            profileId: selectedProfileId || null,
            partnerProfileId: opts?.partnerProfileId || null,
            forceRefresh: Boolean(opts?.forceRefresh),
            astrologyMode: effectiveMode,
            outputFormat: effectiveFormat,
            action: opts?.action || 'run',
            inputs: opts?.inputs || {},
          }),
        });

        const data = await res.json();
        if (!res.ok) {
          if (res.status === 402 || data.code === 'INSUFFICIENT_CREDITS') {
            setInsufficientCredits(true);
            setErrorMsg(
              data.error ||
                `You need ${appCreditCost} credits to generate a fresh reading for this app.`
            );
          } else {
            setErrorMsg(data.error || 'Could not generate this reading right now.');
          }
          return null;
        }

        const typed = data as MiniAppRunResponse;
        if (opts?.action !== 'generate_quiz') {
          setResult(typed);
          setSavedToNotes(false);
          if (!typed.cacheHit) {
            void loadPastReadings();
          }
        }
        return typed;
      } catch {
        setErrorMsg('Connection interrupted. Please try again.');
        return null;
      } finally {
        setIsLoading(false);
      }
    },
    [
      appCreditCost,
      appDef,
      astrologyMode,
      getAccessToken,
      isPreviewMode,
      loadPastReadings,
      selectedOutputFormat,
      selectedProfileId,
      workspaceActivity,
    ]
  );

  const handleProfileChange = (nextPid: string) => {
    prevCtxProfileIdRef.current = nextPid;
    setSelectedProfileId(nextPid);
    activeProfileCtx?.setActiveProfileId(nextPid);
    setResult(null);
    setSavedToNotes(false);
    setBreakdownLocalCache({});
    setActiveTopicId(null);
    const nextParams = new URLSearchParams(searchParams);
    if (nextPid) nextParams.set('profileId', nextPid);
    else nextParams.delete('profileId');
    setSearchParams(nextParams, { replace: true });
  };

  const handleModeSwitch = (nextMode: 'vedic' | 'western') => {
    if (nextMode === astrologyMode) return;
    void setAstrologyMode(nextMode);
    setResult(null);
    setSavedToNotes(false);
    setSaveNoteError(null);
    setActiveTopicId(null);
  };

  const handleToggleFavorite = async () => {
    if (!appDef) return;
    const next = !isFavorite;
    setIsFavorite(next);

    if (workspaceDir) {
      const dirEntry = workspaceDir.appEntries.find((e) => e.slug === appDef.slug);
      if (dirEntry && workspaceDir.isFavorite(dirEntry.id) !== next) {
        workspaceDir.toggleFavorite(dirEntry);
      }
    } else {
      try {
        const raw = localStorage.getItem(FAVORITES_STORAGE_KEY);
        const current = raw ? (JSON.parse(raw) as string[]) : [];
        const updated = next
          ? Array.from(new Set([...current, appDef.slug]))
          : current.filter((s) => s !== appDef.slug);
        localStorage.setItem(FAVORITES_STORAGE_KEY, JSON.stringify(updated));
      } catch {
        // Ignore
      }
    }

    if (isPreviewMode) return;
    const token = await getAccessToken();
    if (!token) return;
    await fetch('/api/apps/favorites/toggle', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ appSlug: appDef.slug, desired: next }),
    }).catch(() => {});
  };

  const handleCopyMarkdown = () => {
    if (!result?.markdown) return;
    void navigator.clipboard.writeText(result.markdown);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const handleSaveToNotes = async () => {
    if (!appDef || !result?.markdown || savingToNotes) return;
    setSaveNoteError(null);

    if (isPreviewMode) {
      setSavedToNotes(true);
      return;
    }

    const token = await getAccessToken();
    if (!token) {
      setSaveNoteError('Please sign in to save notes.');
      return;
    }

    setSavingToNotes(true);
    try {
      const modeUsed = result.astrologyMode || astrologyMode;
      const modeTag = modeUsed === 'western' ? 'Western' : 'Vedic';
      const title =
        appDef.slug === 'birth-chart-breakdown' && activeTopic?.label
          ? `${appDef.title}: ${activeTopic.label} (${modeTag})`
          : appDef.slug === 'planet-strength-tester' && selectedPlanet
          ? `${appDef.title}: ${selectedPlanet} (${modeTag})`
          : `${appDef.title} (${modeTag})`;

      const res = await fetch('/api/notes', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title,
          content: result.markdown,
          source_type: 'apps',
          source_ref_id: result.readingId || `${appDef.slug}:${result.cachedAt}`,
          profile_id: selectedProfileId || null,
          astrology_mode: modeUsed,
        }),
      });
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        throw new Error(d.error || 'Could not save note');
      }
      setSavedToNotes(true);
    } catch (err) {
      setSaveNoteError(err instanceof Error ? err.message : 'Could not save to Notes');
    } finally {
      setSavingToNotes(false);
    }
  };

  const handleOpenPastReading = (reading: MiniAppPastReading) => {
    setErrorMsg(null);
    setInsufficientCredits(false);
    setSaveNoteError(null);
    setSavedToNotes(false);
    const savedFormat =
      (reading.inputs_json as { outputFormat?: string } | null)?.outputFormat ===
      'structured_dossier'
        ? 'structured_dossier'
        : appDef?.outputFormat === 'structured_dossier'
        ? 'structured_dossier'
        : 'narrative';
    setSelectedOutputFormat(savedFormat);
    setResult({
      slug: reading.app_slug,
      markdown: reading.markdown,
      structured: reading.structured_json,
      cacheHit: true,
      cachedAt: reading.created_at,
      astrologyMode: reading.astrology_mode,
      outputFormat: savedFormat,
      readingId: reading.id,
      profileUsed: reading.profile_name
        ? { id: reading.profile_id || '', name: reading.profile_name }
        : null,
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDiscussInChat = () => {
    if (!appDef) return;
    const params = new URLSearchParams();
    params.set('pillar', 'council');
    params.set('system', result?.astrologyMode || effectiveAstrologyMode);
    if (selectedProfileId) params.set('profileId', selectedProfileId);
    if (result?.readingId) params.set('appReadingId', result.readingId);
    const seed =
      appDef.slug === 'birth-chart-breakdown' && activeTopicId
        ? `Let’s explore "${activeDomain?.title} — ${activeTopic?.label}" from my Birth Chart Breakdown in deeper technical detail.`
        : appDef.slug === 'planet-strength-tester' && selectedPlanet
        ? `Let’s examine my natal ${selectedPlanet} placement and practical ways to harmonize it.`
        : appDef.chatSeedPrompt;
    params.set('prompt', seed);
    navigate(`/app/chat?${params.toString()}`);
  };

  // Template B: Birth Chart Breakdown topic runner
  const activeDomain = useMemo(
    () => breakdownDomains.find((d) => d.id === activeDomainId) || breakdownDomains[0],
    [breakdownDomains, activeDomainId]
  );
  const activeTopic = useMemo(
    () => activeDomain.topics.find((t) => t.id === activeTopicId) || null,
    [activeDomain, activeTopicId]
  );

  const handleSelectBreakdownTopic = async (
    domainId: string,
    topicId: string,
    topicLabel: string,
    forceRefresh = false
  ) => {
    setActiveTopicId(topicId);
    const localKey = `${selectedProfileId}:${astrologyMode}:${domainId}:${topicId}`;
    if (!forceRefresh && breakdownLocalCache[localKey]) {
      setResult(breakdownLocalCache[localKey]);
      setSavedToNotes(false);
      return;
    }
    const res = await executeMiniApp({
      forceRefresh,
      inputs: { domainId, topicId, topicLabel },
    });
    if (res) {
      setBreakdownLocalCache((prev) => ({ ...prev, [localKey]: res }));
    }
  };

  // Template D: Planet Strength Tester handlers
  const handleStartPlanetQuiz = async (planet: string) => {
    setSelectedPlanet(planet);
    setQuizAnswers([]);
    setResult(null);
    const res = await executeMiniApp({
      action: 'generate_quiz',
      inputs: { planet },
    });
    if (res?.questions && res.questions.length > 0) {
      setQuizQuestions(res.questions);
      setPlanetNatalMeta(res.planetNatalContext || null);
      setQuizStep('quiz');
    }
  };

  const handleAnswerPlanetQuestion = async (optionText: string, score: number) => {
    const q = quizQuestions[quizAnswers.length];
    if (!q || !selectedPlanet) return;
    const nextAnswers = [...quizAnswers, { question: q.question, answer: optionText, score }];
    setQuizAnswers(nextAnswers);

    if (nextAnswers.length >= quizQuestions.length) {
      const totalScore = nextAnswers.reduce((sum, item) => sum + item.score, 0);
      const evalRes = await executeMiniApp({
        action: 'run',
        inputs: {
          planet: selectedPlanet,
          totalScore,
          answersSummary: nextAnswers,
        },
      });
      if (evalRes) {
        setQuizStep('result');
      }
    }
  };

  const selectedProfileLabel = useMemo(() => {
    const found = profiles.find((p) => p.id === selectedProfileId);
    if (!found) return null;
    if (found.is_default) return found.short_name ? `You (${found.short_name})` : 'You';
    return found.short_name?.trim() || found.name;
  }, [profiles, selectedProfileId]);

  const appSidebarTheme = useSidebarTheme();
  const appScopeKey = workspaceActivity?.scopeKey || (isPreviewMode ? 'preview' : 'anon');
  const [readerAtmosphere, setReaderAtmosphere] = useState<ReaderAtmospherePreference>(() => {
    const saved = readScopedString(READER_ATMOSPHERE_STORAGE_KEY, appScopeKey);
    return saved === 'calm' ? 'calm' : 'on';
  });
  useEffect(() => {
    const saved = readScopedString(READER_ATMOSPHERE_STORAGE_KEY, appScopeKey);
    setReaderAtmosphere(saved === 'calm' ? 'calm' : 'on');
  }, [appScopeKey]);
  const handleToggleReaderAtmosphere = useCallback(() => {
    setReaderAtmosphere((prev) => {
      const next: ReaderAtmospherePreference = prev === 'calm' ? 'on' : 'calm';
      writeScopedString(READER_ATMOSPHERE_STORAGE_KEY, appScopeKey, next);
      return next;
    });
  }, [appScopeKey]);

  const appAppearance = appDef?.appearance || null;
  const appHasAtmosphere = hasExperienceAtmosphere(appAppearance);
  const effectiveAppBackdropMode = resolveEffectiveBackdropMode(appAppearance, readerAtmosphere);
  const hasCustomAppTheme =
    readerAtmosphere === 'on' &&
    Boolean(appAppearance?.color_theme) &&
    appAppearance?.color_theme?.mode !== 'default' &&
    Boolean(appAppearance?.color_theme?.palette);
  const appThemeStyle = useMemo(
    () => buildExperienceThemeStyle(appAppearance, null, appSidebarTheme, readerAtmosphere),
    [appAppearance, appSidebarTheme, readerAtmosphere]
  );
  const appWallpaperLayer = useMemo(
    () => buildExperienceWallpaperLayer(appAppearance, readerAtmosphere),
    [appAppearance, readerAtmosphere]
  );
  const appAmbientGradient = useMemo(
    () => buildExperienceAmbientGradient(appAppearance, null, readerAtmosphere),
    [appAppearance, readerAtmosphere]
  );

  // Sync subtle active experience tint to WorkspaceSidebar (equality-guarded, zero loops)
  const setActiveExperienceNav = workspaceActivity?.setActiveExperienceNav;
  const appNavBgVar = (appThemeStyle as Record<string, string>)?.['--cc-exp-nav-bg'] || '';
  const appNavInkVar = (appThemeStyle as Record<string, string>)?.['--cc-exp-nav-ink'] || '';
  const appAccentVar = (appThemeStyle as Record<string, string>)?.['--cc-exp-accent'] || '';
  useEffect(() => {
    if (!setActiveExperienceNav) return;
    if (hasCustomAppTheme && appNavBgVar) {
      setActiveExperienceNav({ navBg: appNavBgVar, navInk: appNavInkVar, accent: appAccentVar });
    } else {
      setActiveExperienceNav(null);
    }
  }, [hasCustomAppTheme, appNavBgVar, appNavInkVar, appAccentVar, setActiveExperienceNav]);

  if (!appDef && !catalogLoaded) {
    return (
      <SurfaceCard level="elevated" radius="2xl" padding="lg" className="text-center space-y-3">
        <Loader2 className="h-5 w-5 animate-spin text-[#8B7355] mx-auto" />
        <p className="text-xs text-[#6E665B]">Loading app...</p>
      </SurfaceCard>
    );
  }

  if (!appDef) {
    return (
      <SurfaceCard level="elevated" radius="2xl" padding="lg" className="text-center space-y-4">
        <h1 className="font-cc-display text-3xl font-bold text-[#3D3830]">App not found</h1>
        <p className="text-sm text-[#5C5449]">
          This tool is either unavailable or its link has changed.
        </p>
        <Link
          to="/app/apps"
          className="inline-flex items-center gap-2 rounded-xl bg-[#4A453D] px-5 py-2.5 text-xs font-bold text-[#FAF7F2] hover:bg-[#38342E] shadow-[var(--cc-shadow-sm)] transition-colors"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Apps</span>
        </Link>
      </SurfaceCard>
    );
  }

  const profileOptions = profiles.map((p) => ({
    value: p.id,
    label: p.is_default
      ? p.short_name
        ? `You (${p.short_name})`
        : 'You'
      : p.short_name?.trim() || p.name,
  }));

  const otherPartnerProfiles = profiles.filter((p) => p.id !== selectedProfileId);
  const partnerProfileOptions = otherPartnerProfiles.map((p) => ({
    value: p.id,
    label: p.short_name?.trim() || p.name,
  }));
  const needsProfileWall = appDef.requiresProfile && profilesLoaded && profiles.length === 0;

  return (
    <div
      data-experience-themed={hasCustomAppTheme ? 'custom' : 'default'}
      data-backdrop-mode={effectiveAppBackdropMode}
      style={{
        ...appThemeStyle,
        backgroundColor:
          hasCustomAppTheme || effectiveAppBackdropMode === 'observatory'
            ? 'var(--cc-exp-surface, #FAF7F2)'
            : undefined,
        backgroundImage:
          !appWallpaperLayer && appAmbientGradient && (hasCustomAppTheme || effectiveAppBackdropMode === 'observatory')
            ? appAmbientGradient
            : undefined,
      }}
      className={`relative isolate max-w-4xl mx-auto pb-12 rounded-3xl ${
        hasCustomAppTheme || appWallpaperLayer || effectiveAppBackdropMode === 'observatory'
          ? 'p-3 sm:p-5 md:p-6'
          : ''
      }`}
    >
      {appWallpaperLayer && (
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-0 -z-10 overflow-hidden rounded-3xl"
        >
          <img
            src={appWallpaperLayer.url}
            alt=""
            aria-hidden="true"
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover"
            style={{
              opacity: appWallpaperLayer.opacity,
              filter:
                appWallpaperLayer.blur > 0
                  ? `blur(${appWallpaperLayer.blur}px)`
                  : undefined,
            }}
          />
          <div
            className="absolute inset-0"
            style={{
              backgroundColor: appWallpaperLayer.scrimRgba,
            }}
          />
        </div>
      )}

      <div
        className={`cc-exp-app-surface space-y-7 ${
          effectiveAppBackdropMode === 'framed'
            ? 'cc-exp-reading-sheet rounded-2xl p-4 sm:p-6'
            : ''
        }`}
      >
      {/* Calm Top Navigation & Context Bar */}
      <header
        className="cc-exp-header-bar relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[rgba(61,56,48,0.10)] pb-5 rounded-t-xl px-1"
        style={{
          borderBottomColor:
            hasCustomAppTheme || effectiveAppBackdropMode === 'observatory'
              ? 'var(--cc-exp-hairline, rgba(184, 150, 90, 0.28))'
              : undefined,
        }}
      >
        <div className="flex items-start gap-3.5 min-w-0">
          <Link
            to="/app/apps"
            aria-label="Back to Apps"
            className="mt-0.5 h-10 w-10 rounded-xl border border-[#3D3830]/12 bg-[#FFFFFF] shadow-[var(--cc-shadow-xs)] flex items-center justify-center text-[#5C5449] hover:text-[#3D3830] hover:bg-[#EFEAE0]/70 transition-colors shrink-0"
          >
            <ArrowLeft className="h-4 w-4" />
          </Link>
          <div className="min-w-0">
            <p className="text-xs text-[#6E665B]">
              {appDef.categoryLabel} · {appDef.tagline}
            </p>
            <h1 className="font-cc-display text-3xl md:text-4xl font-bold text-[#3D3830] tracking-[-0.025em]">
              {appDef.title}
            </h1>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {isTraditionLocked ? (
            <span className="inline-flex h-10 items-center rounded-xl border border-[#3D3830]/12 bg-[#F1ECE3]/80 px-3.5 text-xs font-medium text-[#5C5449]">
              {modeDisplayLabel}
            </span>
          ) : (
            <AstrologyModeToggle
              value={astrologyMode}
              onChange={handleModeSwitch}
              size="sm"
            />
          )}
          {profiles.length > 0 && (
            <div className="w-44">
              <CustomSelect
                value={selectedProfileId}
                onChange={handleProfileChange}
                options={profileOptions}
                ariaLabel="Switch birth profile"
                size="sm"
                surface="elevated"
              />
            </div>
          )}
          {appHasAtmosphere && (
            <button
              type="button"
              onClick={handleToggleReaderAtmosphere}
              title={
                readerAtmosphere === 'calm'
                  ? 'Show wallpaper & smoked glass atmosphere'
                  : 'Switch to Calm Paper ivory reading'
              }
              aria-label={
                readerAtmosphere === 'calm'
                  ? 'Enable backdrop atmosphere'
                  : 'Switch to Calm Paper mode'
              }
              className={`h-10 inline-flex items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold shadow-[var(--cc-shadow-xs)] transition-colors cursor-pointer shrink-0 ${
                readerAtmosphere === 'on'
                  ? 'border-[#B8965A]/55 bg-[#121210] text-[#ECE7DE]'
                  : 'border-[#3D3830]/12 bg-[#FFFFFF] text-[#5C5449] hover:text-[#3D3830] hover:bg-[#EFEAE0]/70'
              }`}
            >
              <Sparkles className="h-3.5 w-3.5 text-[#B8965A]" />
              <span className="hidden sm:inline">
                {readerAtmosphere === 'on' ? 'Atmosphere' : 'Calm Paper'}
              </span>
            </button>
          )}
          <button
            type="button"
            onClick={() => void handleToggleFavorite()}
            aria-label={isFavorite ? 'Remove from saved apps' : 'Save app'}
            className={`h-10 w-10 rounded-xl border flex items-center justify-center shadow-[var(--cc-shadow-xs)] transition-colors cursor-pointer shrink-0 ${
              isFavorite
                ? 'border-[#B8965A]/45 bg-[#F7F1E5] text-[#B8965A]'
                : 'border-[#3D3830]/12 bg-[#FFFFFF] text-[#6E665B] hover:text-[#3D3830] hover:bg-[#EFEAE0]/70'
            }`}
          >
            <Heart className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} />
          </button>
        </div>
      </header>

      {/* Profile Required Gate */}
      {needsProfileWall ? (
        <section className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/10 p-8 md:p-12 text-center space-y-4">
          <div
            className="relative mx-auto h-12 w-12 rounded-2xl overflow-hidden bg-[#F1ECE3] flex items-center justify-center text-[#8B7355]"
            style={{
              backgroundImage: appDef.iconUrl
                ? undefined
                : 'linear-gradient(145deg, rgba(255,252,245,0.68) 0%, rgba(255,252,245,0) 52%, rgba(61,56,48,0.10) 100%)',
              boxShadow:
                '0 3px 8px rgba(61,56,48,0.14), 0 1px 2px rgba(61,56,48,0.10), inset 0 1px 0 rgba(255,252,245,0.75), inset 0 -2px 3px rgba(61,56,48,0.10), inset 0 0 0 1px rgba(184,150,90,0.28)',
            }}
          >
            {appDef.iconUrl ? (
              <img
                src={appDef.iconUrl}
                alt={`${appDef.title} icon`}
                className="h-full w-full object-cover"
              />
            ) : (
              renderMiniAppIcon(appDef.iconKey, 'h-5 w-5')
            )}
          </div>
          <h2 className="font-cc-display text-2xl md:text-3xl font-medium text-[#3D3830]">
            Add Birth Details to Personalize {appDef.title}
          </h2>
          <p className="text-sm text-[#5C5449] max-w-md mx-auto leading-relaxed">
            Cosmic Council grounds every reading in your exact planetary degrees, houses, and active timing cycles — never generic sun-sign summaries.
          </p>
          <div className="pt-2">
            <Link
              to="/app/profiles"
              className="min-h-[44px] inline-flex items-center gap-2 rounded-full bg-[#4A453D] px-6 py-3 text-sm font-medium text-[#FAF7F2] hover:bg-[#38342E] transition-colors"
            >
              <UserPlus className="h-4 w-4" />
              <span>Add Your Birth Profile</span>
            </Link>
          </div>
        </section>
      ) : (
        <>
          {/* TEMPLATE A: PRE-ANALYSIS LANDING CARD */}
          {appDef.template === 'auto_brief' && !result && !isLoading && (
            <section className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/10 p-6 md:p-9 space-y-6">
              <div className="flex items-start gap-4">
                <div
                  className="relative h-12 w-12 rounded-2xl overflow-hidden bg-[#F1ECE3] flex items-center justify-center text-[#8B7355] shrink-0"
                  style={{
                    backgroundImage: appDef.iconUrl
                      ? undefined
                      : 'linear-gradient(145deg, rgba(255,252,245,0.68) 0%, rgba(255,252,245,0) 52%, rgba(61,56,48,0.10) 100%)',
                    boxShadow:
                      '0 3px 8px rgba(61,56,48,0.14), 0 1px 2px rgba(61,56,48,0.10), inset 0 1px 0 rgba(255,252,245,0.75), inset 0 -2px 3px rgba(61,56,48,0.10), inset 0 0 0 1px rgba(184,150,90,0.28)',
                  }}
                >
                  {appDef.iconUrl ? (
                    <img
                      src={appDef.iconUrl}
                      alt={`${appDef.title} icon`}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    renderMiniAppIcon(appDef.iconKey, 'h-5 w-5')
                  )}
                </div>
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#8B8275]">
                    <span>{appDef.categoryLabel}</span>
                    <span>·</span>
                    <span className="font-medium text-[#3D3830]">
                      ({modeDisplayLabel})
                    </span>
                    {selectedProfileLabel && (
                      <>
                        <span>·</span>
                        <span>Profile: {selectedProfileLabel}</span>
                      </>
                    )}
                    {appCreditCost > 0 && (
                      <>
                        <span>·</span>
                        <span className="font-mono tabular-nums text-[#5C5449]">
                          {appCreditCost} credits per fresh reading
                        </span>
                      </>
                    )}
                  </div>
                  <h2 className="font-cc-display text-2xl md:text-3xl font-medium text-[#3D3830]">
                    Ready to generate your {appDef.title}
                  </h2>
                  <p className="text-sm text-[#5C5449] leading-relaxed max-w-2xl">
                    {appDef.description}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => void executeMiniApp({ forceRefresh: false })}
                  className="min-h-[46px] inline-flex items-center gap-2 rounded-full bg-[#4A453D] px-6 py-3 text-sm font-medium text-[#FAF7F2] hover:bg-[#38342E] transition-colors cursor-pointer"
                >
                  <Sparkles className="h-4 w-4 text-[#B8965A]" />
                  <span>
                    Generate Analysis{appCreditCost > 0 ? ` · ${appCreditCost} cr` : ''}
                  </span>
                  <ArrowRight className="h-4 w-4" />
                </button>

                {appDef.allowUserFormatToggle && (
                  <div
                    role="group"
                    aria-label="Output format"
                    className="inline-flex items-center p-1 rounded-full bg-[#F1ECE3] border border-[#3D3830]/10"
                  >
                    <button
                      type="button"
                      onClick={() => setSelectedOutputFormat('narrative')}
                      className={`px-3.5 py-2 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                        selectedOutputFormat === 'narrative'
                          ? 'bg-[#FDFBF7] text-[#3D3830] shadow-xs'
                          : 'text-[#5C5449] hover:text-[#3D3830]'
                      }`}
                    >
                      Narrative
                    </button>
                    <button
                      type="button"
                      onClick={() => setSelectedOutputFormat('structured_dossier')}
                      className={`px-3.5 py-2 rounded-full text-xs font-medium transition-colors cursor-pointer ${
                        selectedOutputFormat === 'structured_dossier'
                          ? 'bg-[#FDFBF7] text-[#3D3830] shadow-xs'
                          : 'text-[#5C5449] hover:text-[#3D3830]'
                      }`}
                    >
                      Structured Dossier
                    </button>
                  </div>
                )}
              </div>
            </section>
          )}

          {/* TEMPLATE B: BIRTH CHART BREAKDOWN EXPLORER */}
          {appDef.template === 'domain_explorer' && (
            <section className="space-y-5">
              {/* Domain Tabs */}
              <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar pb-1">
                {breakdownDomains.map((dom) => {
                  const isActive = dom.id === activeDomainId;
                  return (
                    <button
                      key={dom.id}
                      type="button"
                      onClick={() => {
                        setActiveDomainId(dom.id);
                        setActiveTopicId(null);
                        setResult(null);
                      }}
                      className={`px-4 py-2 rounded-full text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isActive
                          ? 'bg-[#4A453D] text-[#FAF7F2]'
                          : 'bg-[#F1ECE3] text-[#5C5449] hover:text-[#3D3830] hover:bg-[#EAE3D7]'
                      }`}
                    >
                      {dom.title}
                    </button>
                  );
                })}
              </div>

              {/* Focused Sub-Topic Cards */}
              <div className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/10 p-6 space-y-4">
                <div>
                  <h2 className="font-cc-display text-2xl font-medium text-[#3D3830]">
                    {activeDomain.title}
                  </h2>
                  <p className="text-xs text-[#5C5449] mt-0.5">{activeDomain.subtitle}</p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {activeDomain.topics.map((topic) => {
                    const isSelected = activeTopicId === topic.id;
                    return (
                      <button
                        key={topic.id}
                        type="button"
                        disabled={isLoading}
                        onClick={() =>
                          void handleSelectBreakdownTopic(activeDomain.id, topic.id, topic.label)
                        }
                        className={`rounded-2xl p-4 text-left border transition-colors cursor-pointer disabled:opacity-60 ${
                          isSelected
                            ? 'bg-[#4A453D] text-[#FAF7F2] border-[#4A453D]'
                            : 'bg-[#FAF7F2] text-[#3D3830] border-[#3D3830]/10 hover:bg-[#F1ECE3]'
                        }`}
                      >
                        <p className="text-sm font-medium">{topic.label}</p>
                        <p
                          className={`mt-1 text-[11px] leading-relaxed ${
                            isSelected ? 'text-[#FAF7F2]/80' : 'text-[#8B8275]'
                          }`}
                        >
                          {topic.summary}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>
          )}

          {/* TEMPLATE C: FORM-INPUT READINGS */}
          {appDef.template === 'form_reading' && (
            <section className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/10 p-6 md:p-7 space-y-5">
              {appDef.slug === 'love-compatibility' && (
                <div className="space-y-5">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="font-cc-display text-2xl font-medium text-[#3D3830]">
                        Who would you like to compare with?
                      </h2>
                      <p className="text-xs text-[#5C5449] mt-0.5">
                        Choose a saved birth profile for full dual-chart synastry, or enter a partner’s name and birth date.
                      </p>
                    </div>
                    {otherPartnerProfiles.length > 0 && (
                      <div className="inline-flex items-center p-1 rounded-xl bg-[#F1ECE3] border border-[#3D3830]/10">
                        <button
                          type="button"
                          onClick={() => setPartnerMode('saved')}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                            partnerMode === 'saved'
                              ? 'bg-[#4A453D] text-[#FAF7F2]'
                              : 'text-[#5C5449] hover:text-[#3D3830]'
                          }`}
                        >
                          Saved Profile
                        </button>
                        <button
                          type="button"
                          onClick={() => setPartnerMode('manual')}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer ${
                            partnerMode === 'manual'
                              ? 'bg-[#4A453D] text-[#FAF7F2]'
                              : 'text-[#5C5449] hover:text-[#3D3830]'
                          }`}
                        >
                          Enter Birth Date
                        </button>
                      </div>
                    )}
                  </div>

                  {partnerMode === 'saved' && otherPartnerProfiles.length > 0 ? (
                    <div className="max-w-md">
                      <label className="block text-xs font-medium text-[#5C5449] mb-1.5">
                        Second Profile
                      </label>
                      <CustomSelect
                        value={partnerProfileId}
                        onChange={setPartnerProfileId}
                        placeholder="Select a saved profile..."
                        options={otherPartnerProfiles.map((p) => ({
                          value: p.id,
                          label: p.short_name?.trim() || p.name,
                        }))}
                        ariaLabel="Select partner birth profile"
                        surface="canvas"
                      />
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-[#5C5449] mb-1.5">
                          Partner’s Name
                        </label>
                        <input
                          type="text"
                          value={partnerName}
                          onChange={(e) => setPartnerName(e.target.value)}
                          placeholder="e.g., Maya"
                          className="w-full rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/12 px-4 py-3 text-sm text-[#3D3830] placeholder:text-[#8B8275] focus:outline-none focus:border-[#3D3830]/35"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#5C5449] mb-1.5">
                          Partner’s Birth Date
                        </label>
                        <CustomDatePicker
                          value={partnerDob}
                          onChange={setPartnerDob}
                          placeholder="Select birth date"
                          ariaLabel="Partner birth date"
                        />
                      </div>
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={
                      isLoading ||
                      (partnerMode === 'saved'
                        ? !partnerProfileId
                        : !partnerDob.trim())
                    }
                    onClick={() =>
                      void executeMiniApp({
                        partnerProfileId: partnerMode === 'saved' ? partnerProfileId : null,
                        inputs:
                          partnerMode === 'saved'
                            ? {}
                            : { partnerName: partnerName.trim() || 'Partner', partnerDob },
                      })
                    }
                    className="min-h-[44px] inline-flex items-center gap-2 rounded-full bg-[#4A453D] px-6 py-3 text-sm font-medium text-[#FAF7F2] hover:bg-[#38342E] transition-colors disabled:opacity-45 cursor-pointer"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Comparing charts & rhythm...</span>
                      </>
                    ) : (
                      <>
                        <span>Explore Compatibility</span>
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>
                </div>
              )}

              {appDef.slug === 'dream-interpreter' && (
                <div className="space-y-4">
                  <div>
                    <h2 className="font-cc-display text-2xl font-medium text-[#3D3830]">
                      Describe the dream while it is fresh
                    </h2>
                    <p className="text-xs text-[#5C5449] mt-0.5">
                      Include key images, settings, people, or the strongest feeling you woke up with.
                    </p>
                  </div>
                  <textarea
                    rows={4}
                    value={dreamText}
                    onChange={(e) => setDreamText(e.target.value)}
                    placeholder="I was standing on a balcony overlooking a quiet sea at dusk..."
                    className="w-full rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/12 px-4 py-3.5 text-sm text-[#3D3830] placeholder:text-[#8B8275] focus:outline-none focus:border-[#3D3830]/35 leading-relaxed"
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] text-[#8B8275]">Sample prompts:</span>
                    {DREAM_EXAMPLES.map((ex, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setDreamText(ex)}
                        className="text-left text-[11px] text-[#5C5449] underline underline-offset-4 hover:text-[#3D3830] cursor-pointer"
                      >
                        Example {i + 1}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    disabled={isLoading || !dreamText.trim()}
                    onClick={() => void executeMiniApp({ inputs: { dreamText: dreamText.trim() } })}
                    className="min-h-[44px] inline-flex items-center gap-2 rounded-full bg-[#4A453D] px-6 py-3 text-sm font-medium text-[#FAF7F2] hover:bg-[#38342E] transition-colors disabled:opacity-45 cursor-pointer"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Unpacking symbols...</span>
                      </>
                    ) : (
                      <>
                        <span>Interpret Dream</span>
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>
                </div>
              )}

              {appDef.slug === 'affirmations-generator' && (
                <div className="space-y-4">
                  <div>
                    <h2 className="font-cc-display text-2xl font-medium text-[#3D3830]">
                      What are you navigating right now?
                    </h2>
                    <p className="text-xs text-[#5C5449] mt-0.5">
                      Share a current intention, transition, or quiet tension to tailor affirmations to your chart.
                    </p>
                  </div>
                  <textarea
                    rows={3}
                    value={situationText}
                    onChange={(e) => setSituationText(e.target.value)}
                    placeholder="e.g., Preparing for a career change and wanting steadier self-trust..."
                    className="w-full rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/12 px-4 py-3.5 text-sm text-[#3D3830] placeholder:text-[#8B8275] focus:outline-none focus:border-[#3D3830]/35 leading-relaxed"
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] text-[#8B8275]">Try:</span>
                    {AFFIRMATION_EXAMPLES.map((ex, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setSituationText(ex)}
                        className="text-left text-[11px] text-[#5C5449] underline underline-offset-4 hover:text-[#3D3830] cursor-pointer"
                      >
                        Prompt {i + 1}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    disabled={isLoading || !situationText.trim()}
                    onClick={() =>
                      void executeMiniApp({ inputs: { situation: situationText.trim() } })
                    }
                    className="min-h-[44px] inline-flex items-center gap-2 rounded-full bg-[#4A453D] px-6 py-3 text-sm font-medium text-[#FAF7F2] hover:bg-[#38342E] transition-colors disabled:opacity-45 cursor-pointer"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Crafting affirmations...</span>
                      </>
                    ) : (
                      <>
                        <span>Generate Affirmations</span>
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>
                </div>
              )}

              {appDef.slug === 'salary-negotiator' && (
                <div className="space-y-4">
                  <div>
                    <h2 className="font-cc-display text-2xl font-medium text-[#3D3830]">
                      Share your offer or compensation goal
                    </h2>
                    <p className="text-xs text-[#5C5449] mt-0.5">
                      Include role level, offered package, target range, and timeline for three tailored scripts.
                    </p>
                  </div>
                  <textarea
                    rows={4}
                    value={offerContext}
                    onChange={(e) => setOfferContext(e.target.value)}
                    placeholder="e.g., Offered ₹36L base for Principal Designer, targeting ₹42L or stronger ESOP allocation..."
                    className="w-full rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/12 px-4 py-3.5 text-sm text-[#3D3830] placeholder:text-[#8B8275] focus:outline-none focus:border-[#3D3830]/35 leading-relaxed"
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setOfferContext(OFFER_EXAMPLES[0])}
                      className="text-[11px] text-[#5C5449] underline underline-offset-4 hover:text-[#3D3830] cursor-pointer"
                    >
                      Use sample offer scenario
                    </button>
                  </div>
                  <button
                    type="button"
                    disabled={isLoading || !offerContext.trim()}
                    onClick={() =>
                      void executeMiniApp({ inputs: { offerContext: offerContext.trim() } })
                    }
                    className="min-h-[44px] inline-flex items-center gap-2 rounded-full bg-[#4A453D] px-6 py-3 text-sm font-medium text-[#FAF7F2] hover:bg-[#38342E] transition-colors disabled:opacity-45 cursor-pointer"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Drafting negotiation scripts...</span>
                      </>
                    ) : (
                      <>
                        <span>Draft Negotiation Scripts</span>
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>
                </div>
              )}

              {appDef.slug === 'birth-chart-matching' && (
                <div className="space-y-5">
                  <div>
                    <h2 className="font-cc-display text-2xl font-medium text-[#3D3830]">
                      Compare two birth charts
                    </h2>
                    <p className="text-xs text-[#5C5449] mt-0.5">
                      {effectiveAstrologyMode === 'western'
                        ? 'Pick a saved partner profile for full Sun, Moon, Rising & Placidus synastry, or enter partner birth details below.'
                        : 'Pick a saved partner profile for full Moon, Nakshatra & Navamsa matching, or enter partner birth details below.'}
                    </p>
                  </div>

                  {partnerProfileOptions.length > 0 && (
                    <div className="flex items-center gap-1 p-1 rounded-xl bg-[#F1ECE3] border border-[#3D3830]/10 w-fit">
                      <button
                        type="button"
                        onClick={() => setPartnerMode('saved')}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                          partnerMode === 'saved'
                            ? 'bg-[#FDFBF7] text-[#3D3830] shadow-xs'
                            : 'text-[#5C5449] hover:text-[#3D3830]'
                        }`}
                      >
                        Saved Profile
                      </button>
                      <button
                        type="button"
                        onClick={() => setPartnerMode('manual')}
                        className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                          partnerMode === 'manual'
                            ? 'bg-[#FDFBF7] text-[#3D3830] shadow-xs'
                            : 'text-[#5C5449] hover:text-[#3D3830]'
                        }`}
                      >
                        Enter Partner Details
                      </button>
                    </div>
                  )}

                  {partnerMode === 'saved' && partnerProfileOptions.length > 0 ? (
                    <div className="max-w-sm">
                      <label className="block text-xs font-medium text-[#5C5449] mb-1.5">
                        Partner’s Saved Profile
                      </label>
                      <CustomSelect
                        value={partnerProfileId}
                        onChange={setPartnerProfileId}
                        options={partnerProfileOptions}
                        placeholder="Select saved profile..."
                        ariaLabel="Select partner birth profile for chart matching"
                        surface="canvas"
                      />
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-medium text-[#5C5449] mb-1.5">
                          Partner’s Name
                        </label>
                        <input
                          type="text"
                          value={partnerName}
                          onChange={(e) => setPartnerName(e.target.value)}
                          placeholder="e.g., Meera"
                          className="w-full min-h-[44px] rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/12 px-4 text-sm text-[#3D3830] placeholder:text-[#8B8275] focus:outline-none focus:border-[#3D3830]/35"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#5C5449] mb-1.5">
                          Partner’s Birth Date
                        </label>
                        <CustomDatePicker
                          value={partnerDob}
                          onChange={setPartnerDob}
                          placeholder="Select birth date"
                          ariaLabel="Partner birth date for chart matching"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#5C5449] mb-1.5">
                          Birth Time <span className="text-[#8B8275] font-normal">(optional)</span>
                        </label>
                        <input
                          type="text"
                          value={partnerBirthTime}
                          onChange={(e) => setPartnerBirthTime(e.target.value)}
                          placeholder="e.g., 08:45 AM"
                          className="w-full min-h-[44px] rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/12 px-4 text-sm text-[#3D3830] placeholder:text-[#8B8275] focus:outline-none focus:border-[#3D3830]/35"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-[#5C5449] mb-1.5">
                          Birth City <span className="text-[#8B8275] font-normal">(optional)</span>
                        </label>
                        <input
                          type="text"
                          value={partnerBirthPlace}
                          onChange={(e) => setPartnerBirthPlace(e.target.value)}
                          placeholder="e.g., Bengaluru, India"
                          className="w-full min-h-[44px] rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/12 px-4 text-sm text-[#3D3830] placeholder:text-[#8B8275] focus:outline-none focus:border-[#3D3830]/35"
                        />
                      </div>
                    </div>
                  )}

                  <div className="max-w-sm">
                    <label className="block text-xs font-medium text-[#5C5449] mb-1.5">
                      Relationship Context
                    </label>
                    <CustomSelect
                      value={relationshipIntent}
                      onChange={setRelationshipIntent}
                      options={RELATIONSHIP_INTENT_OPTIONS}
                      ariaLabel="Select relationship matching focus"
                      surface="canvas"
                    />
                  </div>

                  <button
                    type="button"
                    disabled={
                      isLoading ||
                      (partnerMode === 'saved' ? !partnerProfileId : !partnerDob.trim())
                    }
                    onClick={() =>
                      void executeMiniApp({
                        partnerProfileId: partnerMode === 'saved' ? partnerProfileId : null,
                        inputs:
                          partnerMode === 'saved'
                            ? { relationshipIntent }
                            : {
                                partnerName: partnerName.trim() || 'Partner',
                                partnerDob,
                                partnerBirthTime: partnerBirthTime.trim(),
                                partnerBirthPlace: partnerBirthPlace.trim(),
                                relationshipIntent,
                              },
                      })
                    }
                    className="min-h-[44px] inline-flex items-center gap-2 rounded-full bg-[#4A453D] px-6 py-3 text-sm font-medium text-[#FAF7F2] hover:bg-[#38342E] transition-colors disabled:opacity-45 cursor-pointer"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Synthesizing Ashtakoot &amp; synastry...</span>
                      </>
                    ) : (
                      <>
                        <span>Match Birth Charts</span>
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>
                </div>
              )}

              {appDef.slug === 'breakup-clarity' && (
                <div className="space-y-4">
                  <div>
                    <h2 className="font-cc-display text-2xl font-medium text-[#3D3830]">
                      Reflect calmly on what shifted
                    </h2>
                    <p className="text-xs text-[#5C5449] mt-0.5">
                      Share as much or as little as feels comfortable — we will map the timing lesson and emotional healing rhythm ahead.
                    </p>
                  </div>
                  <div className="max-w-sm">
                    <label className="block text-xs font-medium text-[#5C5449] mb-1.5">
                      When did this parting happen?
                    </label>
                    <CustomSelect
                      value={breakupTimeframe}
                      onChange={setBreakupTimeframe}
                      options={BREAKUP_TIMEFRAME_OPTIONS}
                      ariaLabel="Breakup timeline"
                      surface="canvas"
                    />
                  </div>
                  <textarea
                    rows={4}
                    value={breakupContext}
                    onChange={(e) => setBreakupContext(e.target.value)}
                    placeholder="e.g., We ended a 2-year relationship quietly because our life timelines diverged, and I am struggling to find emotional footing..."
                    className="w-full rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/12 px-4 py-3.5 text-sm text-[#3D3830] placeholder:text-[#8B8275] focus:outline-none focus:border-[#3D3830]/35 leading-relaxed"
                  />
                  <button
                    type="button"
                    disabled={isLoading || !breakupContext.trim()}
                    onClick={() =>
                      void executeMiniApp({
                        inputs: {
                          timeframe: breakupTimeframe,
                          breakupContext: breakupContext.trim(),
                        },
                      })
                    }
                    className="min-h-[44px] inline-flex items-center gap-2 rounded-full bg-[#4A453D] px-6 py-3 text-sm font-medium text-[#FAF7F2] hover:bg-[#38342E] transition-colors disabled:opacity-45 cursor-pointer"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Reading your healing timing...</span>
                      </>
                    ) : (
                      <>
                        <span>Explore Clarity &amp; Closure</span>
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>
                </div>
              )}

              {appDef.slug === 'relationship-patterns' && (
                <div className="space-y-4">
                  <div>
                    <h2 className="font-cc-display text-2xl font-medium text-[#3D3830]">
                      What pattern keeps showing up in love?
                    </h2>
                    <p className="text-xs text-[#5C5449] mt-0.5">
                      Describe a recurring relational dynamic (or leave a brief note) to examine it through your 7th house, Venus, and Rahu–Ketu axis.
                    </p>
                  </div>
                  <textarea
                    rows={4}
                    value={patternFocus}
                    onChange={(e) => setPatternFocus(e.target.value)}
                    placeholder="e.g., I notice I either hold back my feelings too long or invest heavily before checking mutual readiness..."
                    className="w-full rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/12 px-4 py-3.5 text-sm text-[#3D3830] placeholder:text-[#8B8275] focus:outline-none focus:border-[#3D3830]/35 leading-relaxed"
                  />
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] text-[#8B8275]">Sample reflections:</span>
                    {PATTERN_EXAMPLES.map((ex, i) => (
                      <button
                        key={i}
                        type="button"
                        onClick={() => setPatternFocus(ex)}
                        className="text-left text-[11px] text-[#5C5449] underline underline-offset-4 hover:text-[#3D3830] cursor-pointer"
                      >
                        Example {i + 1}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    disabled={isLoading}
                    onClick={() =>
                      void executeMiniApp({
                        inputs: { patternFocus: patternFocus.trim() },
                      })
                    }
                    className="min-h-[44px] inline-flex items-center gap-2 rounded-full bg-[#4A453D] px-6 py-3 text-sm font-medium text-[#FAF7F2] hover:bg-[#38342E] transition-colors disabled:opacity-45 cursor-pointer"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Decoding relational themes...</span>
                      </>
                    ) : (
                      <>
                        <span>Decode My Pattern</span>
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>
                </div>
              )}

              {appDef.slug === 'pet-bond' && (
                <div className="space-y-4">
                  <div>
                    <h2 className="font-cc-display text-2xl font-medium text-[#3D3830]">
                      Tell us about your companion animal
                    </h2>
                    <p className="text-xs text-[#5C5449] mt-0.5">
                      Share their name, species, and personality quirks for a warm temperament portrait and household bond reading.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-xs font-medium text-[#5C5449] mb-1.5">
                        Pet’s Name
                      </label>
                      <input
                        type="text"
                        value={petName}
                        onChange={(e) => setPetName(e.target.value)}
                        placeholder="e.g., Milo"
                        className="w-full min-h-[44px] rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/12 px-4 text-sm text-[#3D3830] placeholder:text-[#8B8275] focus:outline-none focus:border-[#3D3830]/35"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#5C5449] mb-1.5">
                        Species
                      </label>
                      <CustomSelect
                        value={petSpecies}
                        onChange={setPetSpecies}
                        options={PET_SPECIES_OPTIONS}
                        ariaLabel="Select pet species"
                        surface="canvas"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-[#5C5449] mb-1.5">
                        Birth or Adoption Date <span className="text-[#8B8275] font-normal">(optional)</span>
                      </label>
                      <CustomDatePicker
                        value={petDate}
                        onChange={setPetDate}
                        placeholder="Select date"
                        ariaLabel="Pet birth or adoption date"
                      />
                    </div>
                  </div>
                  <textarea
                    rows={3}
                    value={petQuirks}
                    onChange={(e) => setPetQuirks(e.target.value)}
                    placeholder="e.g., Golden Retriever who greets everyone at the door, sleeps by my desk during work calls, and gets dramatically excited about walks..."
                    className="w-full rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/12 px-4 py-3.5 text-sm text-[#3D3830] placeholder:text-[#8B8275] focus:outline-none focus:border-[#3D3830]/35 leading-relaxed"
                  />
                  <button
                    type="button"
                    disabled={isLoading || !petName.trim()}
                    onClick={() =>
                      void executeMiniApp({
                        inputs: {
                          petName: petName.trim(),
                          petSpecies,
                          petDate: petDate.trim(),
                          petQuirks: petQuirks.trim(),
                        },
                      })
                    }
                    className="min-h-[44px] inline-flex items-center gap-2 rounded-full bg-[#4A453D] px-6 py-3 text-sm font-medium text-[#FAF7F2] hover:bg-[#38342E] transition-colors disabled:opacity-45 cursor-pointer"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Reading bond &amp; temperament...</span>
                      </>
                    ) : (
                      <>
                        <span>Explore Pet Bond</span>
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>
                </div>
              )}

              {!BUILTIN_FORM_SLUGS.has(appDef.slug) && (
                <div className="space-y-4">
                  <div>
                    <h2 className="font-cc-display text-2xl font-medium text-[#3D3830]">
                      {appDef.inputLabel || 'Share your question or context'}
                    </h2>
                    <p className="text-xs text-[#5C5449] mt-0.5">
                      {appDef.description}
                    </p>
                  </div>
                  <textarea
                    rows={4}
                    value={customFormInput}
                    onChange={(e) => setCustomFormInput(e.target.value)}
                    placeholder={
                      appDef.inputPlaceholder ||
                      'Share the focus, question, or context you would like examined through your chart...'
                    }
                    className="w-full rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/12 px-4 py-3.5 text-sm text-[#3D3830] placeholder:text-[#8B8275] focus:outline-none focus:border-[#3D3830]/35 leading-relaxed"
                  />
                  <button
                    type="button"
                    disabled={isLoading || !customFormInput.trim()}
                    onClick={() =>
                      void executeMiniApp({
                        inputs: { userInput: customFormInput.trim() },
                      })
                    }
                    className="min-h-[44px] inline-flex items-center gap-2 rounded-full bg-[#4A453D] px-6 py-3 text-sm font-medium text-[#FAF7F2] hover:bg-[#38342E] transition-colors disabled:opacity-45 cursor-pointer"
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Generating reading...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4 text-[#B8965A]" />
                        <span>Generate Reading</span>
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </button>
                </div>
              )}
            </section>
          )}

          {/* TEMPLATE D: GUIDED QUIZ (PLANET STRENGTH TESTER) */}
          {appDef.template === 'guided_quiz' && (
            <section className="space-y-5">
              {quizStep === 'select' && (
                <div className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/10 p-6 md:p-8 space-y-5">
                  <div>
                    <h2 className="font-cc-display text-2xl font-medium text-[#3D3830]">
                      Choose a planet to assess
                    </h2>
                    <p className="text-xs text-[#5C5449] mt-1">
                      Answer 5 real-world behavioral questions to compare lived experience against your natal placement.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    {PLANET_LIST.map((planet) => (
                      <button
                        key={planet}
                        type="button"
                        disabled={isLoading}
                        onClick={() => void handleStartPlanetQuiz(planet)}
                        className="rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/12 px-4 py-5 text-center hover:bg-[#F1ECE3] hover:border-[#3D3830]/25 transition-colors cursor-pointer disabled:opacity-55"
                      >
                        <p className="font-cc-display text-xl font-medium text-[#3D3830]">{planet}</p>
                        <p className="mt-1 text-[11px] text-[#8B8275]">5 questions</p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {quizStep === 'quiz' && quizQuestions[quizAnswers.length] && (
                <div className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/10 p-6 md:p-8 space-y-6">
                  <div className="flex items-center justify-between text-xs text-[#8B8275]">
                    <span>
                      Assessing <strong className="font-medium text-[#3D3830]">{selectedPlanet}</strong>
                      {planetNatalMeta?.sign
                        ? ` · Natal ${planetNatalMeta.sign} (House ${planetNatalMeta.house})`
                        : ''}
                    </span>
                    <span className="font-mono tabular-nums">
                      {quizAnswers.length + 1} / {quizQuestions.length}
                    </span>
                  </div>

                  <div className="h-1.5 w-full rounded-full bg-[#F1ECE3] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-[#B8965A] transition-all"
                      style={{
                        width: `${Math.round(((quizAnswers.length + 1) / quizQuestions.length) * 100)}%`,
                      }}
                    />
                  </div>

                  <h3 className="font-cc-display text-2xl font-medium text-[#3D3830] leading-snug">
                    {quizQuestions[quizAnswers.length].question}
                  </h3>

                  <div className="space-y-2.5">
                    {quizQuestions[quizAnswers.length].options.map((opt, idx) => (
                      <button
                        key={idx}
                        type="button"
                        disabled={isLoading}
                        onClick={() => void handleAnswerPlanetQuestion(opt, idx + 1)}
                        className="w-full rounded-2xl bg-[#FAF7F2] border border-[#3D3830]/12 px-5 py-3.5 text-left text-sm text-[#3D3830] hover:bg-[#4A453D] hover:text-[#FAF7F2] hover:border-[#4A453D] transition-colors cursor-pointer disabled:opacity-50"
                      >
                        {opt}
                      </button>
                    ))}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setQuizStep('select');
                      setQuizAnswers([]);
                      setSelectedPlanet(null);
                    }}
                    className="inline-flex items-center gap-1.5 text-xs text-[#8B8275] hover:text-[#3D3830] cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Pick a different planet</span>
                  </button>
                </div>
              )}
            </section>
          )}

          {/* Error Banner */}
          {errorMsg && (
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-[#7A3E36]/8 border border-[#7A3E36]/20 px-5 py-4 text-sm text-[#7A3E36]">
              <span>{errorMsg}</span>
              {insufficientCredits && (
                <Link
                  to="/app/billing"
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#4A453D] px-4 py-1.5 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] transition-colors shrink-0"
                >
                  <span>Top up credits</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>
          )}

          {/* Loading Skeleton */}
          {isLoading && (
            <section className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/10 p-8 md:p-10 flex flex-col items-center justify-center gap-3 text-center">
              <Loader2 className="h-6 w-6 text-[#B8965A] animate-spin" />
              <p className="font-cc-display text-xl text-[#3D3830]">
                {appDef.slug === 'current-transits'
                  ? `Mapping current ${effectiveAstrologyMode === 'western' ? 'Tropical' : 'Sidereal'} sky positions...`
                  : appDef.slug === 'numerology' || appTradition === 'universal'
                  ? 'Calculating verified Pythagorean matrix...'
                  : 'Preparing your reading...'}
              </p>
              <p className="text-xs text-[#8B8275]">
                Grounding insight directly in your chart placements and active timing cycles.
              </p>
            </section>
          )}

          {/* DETERMINISTIC STRUCTURED HEADER (Transits Table / Dasha Ladder / Numerology Grid) */}
          {!isLoading && result?.structured && (
            <section className="rounded-3xl bg-gradient-to-br from-[#1F2229] to-[#292D36] p-6 md:p-7 text-[#F4EFE6] space-y-5">
              <div>
                {result.structured.eyebrow && (
                  <p className="text-xs text-[#F4EFE6]/65">{result.structured.eyebrow}</p>
                )}
                {result.structured.headline && (
                  <h2 className="mt-1 font-cc-display text-2xl md:text-3xl font-medium text-[#F4EFE6]">
                    {result.structured.headline}
                  </h2>
                )}
              </div>

              {result.structured.metrics && result.structured.metrics.length > 0 && (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
                  {result.structured.metrics.map((m, idx) => (
                    <div
                      key={idx}
                      className="rounded-2xl bg-[#F4EFE6]/6 border border-[#F4EFE6]/10 px-4 py-3.5"
                    >
                      <p className="text-[11px] text-[#F4EFE6]/60">{m.label}</p>
                      <p className="mt-1 font-mono tabular-nums text-base md:text-lg font-medium text-[#F4EFE6]">
                        {m.value}
                      </p>
                      {m.hint && (
                        <p className="mt-0.5 text-[11px] text-[#B8965A] font-mono tabular-nums">
                          {m.hint}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {result.structured.table && result.structured.table.rows.length > 0 && (
                <div className="overflow-x-auto rounded-2xl border border-[#F4EFE6]/10 bg-[#1F2229]/60">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="border-b border-[#F4EFE6]/12 text-[#F4EFE6]/65">
                        {result.structured.table.columns.map((col, idx) => (
                          <th key={idx} className="py-2.5 px-3.5 font-medium whitespace-nowrap">
                            {col}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#F4EFE6]/8 font-mono tabular-nums">
                      {result.structured.table.rows.map((row, rIdx) => (
                        <tr key={rIdx} className="hover:bg-[#F4EFE6]/5 transition-colors">
                          {row.map((cell, cIdx) => (
                            <td
                              key={cIdx}
                              className={`py-2.5 px-3.5 whitespace-nowrap ${
                                cIdx === 0
                                  ? 'font-sans font-medium text-[#F4EFE6]'
                                  : cIdx === row.length - 1
                                  ? 'text-[#B8965A]'
                                  : 'text-[#F4EFE6]/80'
                              }`}
                            >
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {/* EDITORIAL MARKDOWN OUTPUT CARD */}
          {!isLoading && result?.markdown && (() => {
            const activeFormat = result.outputFormat || selectedOutputFormat;
            const isDossierView = activeFormat === 'structured_dossier';
            return (
            <article
              className={`rounded-3xl border p-6 md:p-9 space-y-6 ${
                isDossierView
                  ? 'bg-[#FFFFFF] border-[#B8965A]/30 border-t-2 border-t-[#B8965A] shadow-[var(--cc-shadow-sm)]'
                  : 'bg-[#FDFBF7] border-[#3D3830]/10'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#3D3830]/8 text-xs text-[#8B8275]">
                <div className="flex flex-wrap items-center gap-2">
                  <span>
                    {result.profileUsed ? `${result.profileUsed.short_name || result.profileUsed.name} · ` : ''}
                    {result.cacheHit ? 'Loaded from saved reading' : 'Freshly synthesized'}
                    {result.cachedAt ? ` · ${new Date(result.cachedAt).toLocaleDateString()}` : ''}
                  </span>
                  <span className="font-medium text-[#3D3830]">
                    ({shortModeLabel(result.astrologyMode)})
                  </span>
                  {isDossierView && (
                    <span className="text-[11px] font-medium tracking-wide uppercase text-[#8B7355]">
                      · Structured Dossier
                    </span>
                  )}
                  {typeof result.creditsCharged === 'number' && result.creditsCharged > 0 && (
                    <span className="font-mono tabular-nums text-[#5C5449]">
                      · {result.creditsCharged} cr used
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {appDef.allowUserFormatToggle && (
                    <div
                      role="group"
                      aria-label="Switch reading format"
                      className="inline-flex items-center p-0.5 rounded-full bg-[#F1ECE3] border border-[#3D3830]/10"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedOutputFormat('narrative');
                          if (activeFormat !== 'narrative' && appDef.template === 'auto_brief') {
                            void executeMiniApp({
                              forceRefresh: false,
                              overrideOutputFormat: 'narrative',
                            });
                          }
                        }}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors cursor-pointer ${
                          activeFormat === 'narrative'
                            ? 'bg-[#FDFBF7] text-[#3D3830] shadow-xs'
                            : 'text-[#5C5449] hover:text-[#3D3830]'
                        }`}
                      >
                        Narrative
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedOutputFormat('structured_dossier');
                          if (
                            activeFormat !== 'structured_dossier' &&
                            appDef.template === 'auto_brief'
                          ) {
                            void executeMiniApp({
                              forceRefresh: false,
                              overrideOutputFormat: 'structured_dossier',
                            });
                          }
                        }}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors cursor-pointer ${
                          activeFormat === 'structured_dossier'
                            ? 'bg-[#FDFBF7] text-[#3D3830] shadow-xs'
                            : 'text-[#5C5449] hover:text-[#3D3830]'
                        }`}
                      >
                        Dossier
                      </button>
                    </div>
                  )}
                  {appDef.template === 'auto_brief' && (
                    <button
                      type="button"
                      onClick={() => void executeMiniApp({ forceRefresh: true })}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/12 bg-[#FAF7F2] px-3 py-1.5 text-xs font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>
                        Analyse again{appCreditCost > 0 ? ` · ${appCreditCost} cr` : ''}
                      </span>
                    </button>
                  )}
                  {appDef.template === 'domain_explorer' && activeTopic && (
                    <button
                      type="button"
                      onClick={() =>
                        void handleSelectBreakdownTopic(
                          activeDomain.id,
                          activeTopic.id,
                          activeTopic.label,
                          true
                        )
                      }
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/12 bg-[#FAF7F2] px-3 py-1.5 text-xs font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>
                        Analyse again{appCreditCost > 0 ? ` · ${appCreditCost} cr` : ''}
                      </span>
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={savingToNotes}
                    onClick={() => void handleSaveToNotes()}
                    className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer disabled:opacity-55 ${
                      savedToNotes
                        ? 'border-[#2D6A4F]/30 bg-[#2D6A4F]/10 text-[#2D6A4F]'
                        : 'border-[#3D3830]/12 bg-[#FAF7F2] text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3]'
                    }`}
                  >
                    {savedToNotes ? (
                      <>
                        <Check className="h-3.5 w-3.5" />
                        <span>Saved to Notes</span>
                      </>
                    ) : (
                      <>
                        <Bookmark className="h-3.5 w-3.5" />
                        <span>{savingToNotes ? 'Saving...' : 'Save to Notes'}</span>
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={handleCopyMarkdown}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[#3D3830]/12 bg-[#FAF7F2] px-3 py-1.5 text-xs font-medium text-[#5C5449] hover:text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer"
                  >
                    {copied ? (
                      <>
                        <Check className="h-3.5 w-3.5 text-[#2D6A4F]" />
                        <span className="text-[#2D6A4F]">Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3.5 w-3.5" />
                        <span>Copy</span>
                      </>
                    )}
                  </button>
                  {appUser?.is_admin && result.inspectorTrace && (
                    <button
                      type="button"
                      onClick={() => setShowInspector(true)}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[#7E6549]/35 bg-[#F8F3EB] px-3 py-1.5 text-xs font-medium text-[#5A4632] hover:bg-[#EFE7DA] transition-colors cursor-pointer"
                    >
                      <Activity className="h-3.5 w-3.5" />
                      <span>Inspect</span>
                    </button>
                  )}
                </div>
              </div>

              {showInspector && appUser?.is_admin && result.inspectorTrace && (
                <div
                  className="fixed inset-0 z-50 flex items-center justify-center bg-[#2F2821]/45 p-4 backdrop-blur-[2px]"
                  onClick={() => setShowInspector(false)}
                >
                  <div
                    className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-[#E5DCCB] bg-[#FAF7F2] p-5 shadow-2xl"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="mb-4 flex items-center justify-between gap-3 border-b border-[#E5DCCB] pb-3">
                      <div>
                        <h3 className="text-base font-semibold text-[#2F2821]">
                          App Intelligence Inspector
                        </h3>
                        <p className="text-xs text-[#7B6E60]">
                          Admin-only runtime provenance (zero raw prompt bodies)
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => setShowInspector(false)}
                        aria-label="Close inspector"
                        className="rounded-lg border border-[#E5DCCB] bg-white p-1.5 text-[#5A4D41] hover:bg-[#F3EEE5]"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    </div>
                    <AppIntelligenceInspector trace={result.inspectorTrace} />
                  </div>
                </div>
              )}

              {saveNoteError && (
                <div className="rounded-2xl bg-[#7A3E36]/8 border border-[#7A3E36]/20 px-4 py-2.5 text-xs text-[#7A3E36]">
                  {saveNoteError}
                </div>
              )}

              <div className={isDossierView ? 'space-y-4 rounded-2xl bg-[#FAF7F2]/65 p-4 md:p-6 border border-[#3D3830]/8' : 'space-y-4'}>
                <ReactMarkdown
                  remarkPlugins={[remarkGfm]}
                  components={{
                    h1: ({ children }) => (
                      <h2 className="font-cc-display text-3xl font-medium text-[#3D3830] pt-2 pb-1 border-b border-[#3D3830]/10">
                        {children}
                      </h2>
                    ),
                    h2: ({ children }) => (
                      <h2
                        className={
                          isDossierView
                            ? 'font-cc-display text-xl md:text-2xl font-semibold text-[#3D3830] pt-5 pb-2 border-b border-[#B8965A]/30 first:pt-1'
                            : 'font-cc-display text-2xl md:text-3xl font-medium text-[#3D3830] pt-3'
                        }
                      >
                        {children}
                      </h2>
                    ),
                    h3: ({ children }) => (
                      <h3
                        className={
                          isDossierView
                            ? 'font-cc-display text-lg md:text-xl font-semibold text-[#3D3830] mt-5 mb-1.5 pl-3 border-l-2 border-[#B8965A] py-0.5'
                            : 'font-cc-display text-2xl font-medium text-[#3D3830] pt-4'
                        }
                      >
                        {children}
                      </h3>
                    ),
                    h4: ({ children }) => (
                      <h4 className="font-cc-display text-lg font-medium text-[#3D3830] pt-2">
                        {children}
                      </h4>
                    ),
                    p: ({ children }) => (
                      <p className="text-sm md:text-[15px] text-[#5C5449] leading-[1.78]">
                        {children}
                      </p>
                    ),
                    ul: ({ children }) => (
                      <ul className="list-disc pl-5 space-y-1.5 text-sm md:text-[15px] text-[#5C5449] marker:text-[#B8965A]">
                        {children}
                      </ul>
                    ),
                    ol: ({ children }) => (
                      <ol className="list-decimal pl-5 space-y-1.5 text-sm md:text-[15px] text-[#5C5449] marker:text-[#B8965A]">
                        {children}
                      </ol>
                    ),
                    li: ({ children }) => <li className="leading-[1.7]">{children}</li>,
                    strong: ({ children }) => (
                      <strong className="font-semibold text-[#3D3830]">{children}</strong>
                    ),
                    em: ({ children }) => (
                      <em className="italic text-[#5C5449]">{children}</em>
                    ),
                    blockquote: ({ children }) => (
                      <blockquote className="border-l-2 border-[#B8965A]/55 bg-[#FAF7F2] rounded-2xl py-3 px-5 text-sm text-[#5C5449]">
                        {children}
                      </blockquote>
                    ),
                    hr: () => <hr className="border-[#3D3830]/10 my-5" />,
                    table: ({ children }) => (
                      <div className="overflow-x-auto my-4 rounded-2xl border border-[#3D3830]/12 bg-[#FAF7F2]">
                        <table className="w-full text-xs text-left border-collapse">
                          {children}
                        </table>
                      </div>
                    ),
                    thead: ({ children }) => (
                      <thead className="bg-[#F1ECE3] text-[#3D3830]">{children}</thead>
                    ),
                    th: ({ children }) => (
                      <th className="px-4 py-2.5 font-medium border-b border-[#3D3830]/12">
                        {children}
                      </th>
                    ),
                    td: ({ children }) => (
                      <td className="px-4 py-2.5 border-b border-[#3D3830]/8 text-[#5C5449]">
                        {children}
                      </td>
                    ),
                    code: ({ children }) => (
                      <code className="font-mono text-xs bg-[#F1ECE3] px-1.5 py-0.5 rounded text-[#3D3830]">
                        {children}
                      </code>
                    ),
                  }}
                >
                  {result.markdown}
                </ReactMarkdown>
              </div>

              {/* Seamless Handoff to Chat + Reset for Quiz */}
              <div className="pt-5 border-t border-[#3D3830]/10 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={handleDiscussInChat}
                    className="min-h-[42px] inline-flex items-center gap-2 rounded-full bg-[#4A453D] px-5 py-2.5 text-xs font-medium text-[#FAF7F2] hover:bg-[#38342E] transition-colors cursor-pointer"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    <span>Explore Deeper in Chat</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </button>

                  {appDef.template === 'guided_quiz' && (
                    <button
                      type="button"
                      onClick={() => {
                        setQuizStep('select');
                        setSelectedPlanet(null);
                        setQuizAnswers([]);
                        setResult(null);
                      }}
                      className="min-h-[42px] inline-flex items-center gap-2 rounded-full border border-[#3D3830]/15 bg-[#FAF7F2] px-5 py-2.5 text-xs font-medium text-[#3D3830] hover:bg-[#F1ECE3] transition-colors cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      <span>Test Another Planet</span>
                    </button>
                  )}
                </div>

                <Link
                  to="/app/apps"
                  className="text-xs font-medium text-[#5C5449] hover:text-[#3D3830] underline underline-offset-4"
                >
                  Back to Apps
                </Link>
              </div>
            </article>
            );
          })()}

          {/* PAST READINGS HISTORY */}
          {!isLoading && (isLoadingReadings || pastReadings.length > 0) && (
            <section className="rounded-3xl bg-[#FDFBF7] border border-[#3D3830]/10 p-6 md:p-7 space-y-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-[#8B7355]" />
                  <h3 className="font-cc-display text-xl font-medium text-[#3D3830]">
                    Past Readings
                  </h3>
                </div>
                {pastReadings.length > 0 && (
                  <span className="font-mono text-xs text-[#8B8275] tabular-nums">
                    {pastReadings.length} saved
                  </span>
                )}
              </div>

              {isLoadingReadings && pastReadings.length === 0 ? (
                <p className="text-xs text-[#8B8275]">Loading past readings...</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {pastReadings.map((reading) => {
                    const isOpen = result?.readingId === reading.id;
                    return (
                      <button
                        key={reading.id}
                        type="button"
                        onClick={() => handleOpenPastReading(reading)}
                        className={`rounded-2xl border p-4 text-left transition-colors cursor-pointer flex items-center justify-between gap-3 ${
                          isOpen
                            ? 'bg-[#F1ECE3] border-[#3D3830]/28'
                            : 'bg-[#FAF7F2] border-[#3D3830]/10 hover:bg-[#F1ECE3]/70'
                        }`}
                      >
                        <div className="min-w-0 space-y-1">
                          <p className="text-sm font-medium text-[#3D3830] truncate">
                            {reading.title}
                          </p>
                          <p className="text-[11px] text-[#8B8275] truncate">
                            {reading.profile_name ? `${reading.profile_name} · ` : ''}
                            {reading.astrology_mode === 'western' ? 'Western' : 'Vedic'} ·{' '}
                            {new Date(reading.created_at).toLocaleDateString()}
                          </p>
                        </div>
                        <ArrowRight className="h-4 w-4 text-[#8B7355] shrink-0" />
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          )}
        </>
      )}
      </div>
    </div>
  );
};

export default MiniAppRunner;
