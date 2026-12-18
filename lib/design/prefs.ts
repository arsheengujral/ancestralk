'use client';

import { useCallback, useSyncExternalStore } from 'react';
import { BRAND, type DirectionId } from '@/lib/brand';

/** Per-device display preferences (spec §3, §27). Stored locally, never sent anywhere. */
export interface UiPrefs {
  direction: DirectionId;
  mode: 'light' | 'dark' | 'auto';
  largeText: boolean;
  highContrast: boolean;
  reducedMotion: boolean;
  lowBandwidth: boolean;
}

const KEY = 'ank-ui-prefs';
const EVT = 'ank-ui-prefs-change';
export const DEFAULT_PREFS: UiPrefs = {
  direction: (['aangan', 'utsav', 'noor'] as const).includes(BRAND.defaultDirection as DirectionId) ? (BRAND.defaultDirection as DirectionId) : 'aangan',
  mode: 'auto', largeText: false, highContrast: false, reducedMotion: false, lowBandwidth: false,
};

let cache: UiPrefs | null = null;
let raw: string | null = null;
function read(): UiPrefs {
  const r = typeof localStorage === 'undefined' ? null : localStorage.getItem(KEY);
  if (cache && r === raw) return cache;
  raw = r;
  try { cache = { ...DEFAULT_PREFS, ...(r ? JSON.parse(r) : {}) }; } catch { cache = DEFAULT_PREFS; }
  return cache!;
}
function subscribe(cb: () => void) {
  window.addEventListener(EVT, cb);
  window.addEventListener('storage', cb);
  return () => { window.removeEventListener(EVT, cb); window.removeEventListener('storage', cb); };
}

export function useUiPrefs() {
  const prefs = useSyncExternalStore(subscribe, read, () => DEFAULT_PREFS);
  const set = useCallback((p: Partial<UiPrefs>) => {
    try { localStorage.setItem(KEY, JSON.stringify({ ...read(), ...p })); } catch { /* private mode */ }
    window.dispatchEvent(new Event(EVT));
  }, []);
  return { prefs, set };
}
