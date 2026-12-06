import { useEffect, useRef, useState, type RefObject } from 'react';

export type ContainerTier = 'compact' | 'narrow' | 'medium' | 'wide' | 'expanded';

export const CONTAINER_TIER_THRESHOLDS = {
  narrow: 360,
  medium: 520,
  wide: 768,
  expanded: 1024,
} as const;

const TIER_ORDER: Record<ContainerTier, number> = {
  compact: 0,
  narrow: 1,
  medium: 2,
  wide: 3,
  expanded: 4,
};

export function resolveContainerTier(width: number): ContainerTier {
  if (!Number.isFinite(width) || width <= 0) return 'wide';
  if (width < CONTAINER_TIER_THRESHOLDS.narrow) return 'compact';
  if (width < CONTAINER_TIER_THRESHOLDS.medium) return 'narrow';
  if (width < CONTAINER_TIER_THRESHOLDS.wide) return 'medium';
  if (width < CONTAINER_TIER_THRESHOLDS.expanded) return 'wide';
  return 'expanded';
}

export function isTierAtLeast(tier: ContainerTier, minTier: ContainerTier): boolean {
  return TIER_ORDER[tier] >= TIER_ORDER[minTier];
}

type ResizeCallback = (width: number) => void;
const observedCallbacks = new Map<Element, Set<ResizeCallback>>();
const pendingWidths = new Map<Element, number>();
let sharedObserver: ResizeObserver | null = null;
let pendingRafId: number | null = null;

function flushPendingMeasurements() {
  pendingRafId = null;
  const entries = Array.from(pendingWidths.entries());
  pendingWidths.clear();
  for (const [el, width] of entries) {
    const callbacks = observedCallbacks.get(el);
    if (!callbacks) continue;
    for (const cb of callbacks) {
      cb(width);
    }
  }
}

function getSharedResizeObserver(): ResizeObserver | null {
  if (typeof ResizeObserver === 'undefined') return null;
  if (!sharedObserver) {
    sharedObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const inlineSize =
          Array.isArray(entry.contentBoxSize) && entry.contentBoxSize.length > 0
            ? entry.contentBoxSize[0].inlineSize
            : entry.contentRect.width;
        pendingWidths.set(entry.target, inlineSize);
      }
      if (pendingRafId === null && typeof window !== 'undefined') {
        pendingRafId = window.requestAnimationFrame(flushPendingMeasurements);
      }
    });
  }
  return sharedObserver;
}

function subscribeElementWidth(el: Element, cb: ResizeCallback): () => void {
  const observer = getSharedResizeObserver();
  let set = observedCallbacks.get(el);
  if (!set) {
    set = new Set();
    observedCallbacks.set(el, set);
    observer?.observe(el);
  }
  set.add(cb);

  return () => {
    const currentSet = observedCallbacks.get(el);
    if (!currentSet) return;
    currentSet.delete(cb);
    if (currentSet.size === 0) {
      observedCallbacks.delete(el);
      pendingWidths.delete(el);
      observer?.unobserve(el);
      if (observedCallbacks.size === 0) {
        if (pendingRafId !== null && typeof window !== 'undefined') {
          window.cancelAnimationFrame(pendingRafId);
          pendingRafId = null;
        }
        if (sharedObserver) {
          sharedObserver.disconnect();
          sharedObserver = null;
        }
      }
    }
  };
}

export interface UseContainerBreakpointOptions {
  defaultTier?: ContainerTier;
  /** Enable pixel-rounded container width reporting for custom dual-mode breakpoints (e.g. 560/580/620px). */
  trackWidth?: boolean;
}

export interface UseContainerBreakpointResult<T extends HTMLElement = HTMLDivElement> {
  ref: RefObject<T | null>;
  tier: ContainerTier;
  /** Rounded inline width in px (accurate when trackWidth: true, otherwise tier threshold estimate). */
  width: number;
  isCompact: boolean;
  isNarrowOrBelow: boolean;
  isAtLeast: (minTier: ContainerTier) => boolean;
}

const DEFAULT_TIER_WIDTH: Record<ContainerTier, number> = {
  compact: 320,
  narrow: 440,
  medium: 640,
  wide: 880,
  expanded: 1120,
};

export function useContainerBreakpoint<T extends HTMLElement = HTMLDivElement>(
  externalRef?: RefObject<T | null>,
  options?: UseContainerBreakpointOptions
): UseContainerBreakpointResult<T> {
  const internalRef = useRef<T | null>(null);
  const targetRef = externalRef ?? internalRef;
  const defaultTier = options?.defaultTier ?? 'wide';
  const trackWidth = Boolean(options?.trackWidth);

  const [tier, setTier] = useState<ContainerTier>(defaultTier);
  const [width, setWidth] = useState<number>(DEFAULT_TIER_WIDTH[defaultTier]);
  const lastTierRef = useRef<ContainerTier>(defaultTier);
  const lastWidthRef = useRef<number>(DEFAULT_TIER_WIDTH[defaultTier]);

  useEffect(() => {
    const el = targetRef.current;
    if (!el) return;

    const applyWidth = (nextRawWidth: number) => {
      if (!Number.isFinite(nextRawWidth) || nextRawWidth <= 0) return;
      const nextTier = resolveContainerTier(nextRawWidth);
      if (nextTier !== lastTierRef.current) {
        lastTierRef.current = nextTier;
        setTier(nextTier);
      }
      if (trackWidth) {
        const rounded = Math.round(nextRawWidth);
        if (Math.abs(rounded - lastWidthRef.current) >= 4) {
          lastWidthRef.current = rounded;
          setWidth(rounded);
        }
      }
    };

    applyWidth(el.getBoundingClientRect().width);
    return subscribeElementWidth(el, applyWidth);
  }, [targetRef, trackWidth]);

  return {
    ref: targetRef,
    tier,
    width: trackWidth ? width : DEFAULT_TIER_WIDTH[tier],
    isCompact: tier === 'compact',
    isNarrowOrBelow: tier === 'compact' || tier === 'narrow',
    isAtLeast: (minTier: ContainerTier) => isTierAtLeast(tier, minTier),
  };
}
