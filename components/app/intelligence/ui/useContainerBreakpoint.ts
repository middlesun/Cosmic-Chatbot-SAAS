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
}

export interface UseContainerBreakpointResult<T extends HTMLElement = HTMLDivElement> {
  ref: RefObject<T | null>;
  tier: ContainerTier;
  isCompact: boolean;
  isNarrowOrBelow: boolean;
  isAtLeast: (minTier: ContainerTier) => boolean;
}

export function useContainerBreakpoint<T extends HTMLElement = HTMLDivElement>(
  externalRef?: RefObject<T | null>,
  options?: UseContainerBreakpointOptions
): UseContainerBreakpointResult<T> {
  const internalRef = useRef<T | null>(null);
  const targetRef = externalRef ?? internalRef;
  const defaultTier = options?.defaultTier ?? 'wide';

  const [tier, setTier] = useState<ContainerTier>(defaultTier);
  const lastTierRef = useRef<ContainerTier>(defaultTier);

  useEffect(() => {
    const el = targetRef.current;
    if (!el) return;

    const applyWidth = (width: number) => {
      if (!Number.isFinite(width) || width <= 0) return;
      const nextTier = resolveContainerTier(width);
      if (nextTier !== lastTierRef.current) {
        lastTierRef.current = nextTier;
        setTier(nextTier);
      }
    };

    applyWidth(el.getBoundingClientRect().width);
    return subscribeElementWidth(el, applyWidth);
  }, [targetRef]);

  return {
    ref: targetRef,
    tier,
    isCompact: tier === 'compact',
    isNarrowOrBelow: tier === 'compact' || tier === 'narrow',
    isAtLeast: (minTier: ContainerTier) => isTierAtLeast(tier, minTier),
  };
}
