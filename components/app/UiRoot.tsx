'use client';

import { useEffect, useState } from 'react';
import { useUiPrefs } from '@/lib/design/prefs';

/** Applies the chosen design direction and accessibility preferences as data attributes. */
export default function UiRoot({ children }: { children: React.ReactNode }) {
  const { prefs } = useUiPrefs();
  const [systemDark, setSystemDark] = useState(false);
  const [systemReduced, setSystemReduced] = useState(false);
  useEffect(() => {
    const d = window.matchMedia('(prefers-color-scheme: dark)');
    const r = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => { setSystemDark(d.matches); setSystemReduced(r.matches); };
    sync();
    d.addEventListener('change', sync); r.addEventListener('change', sync);
    return () => { d.removeEventListener('change', sync); r.removeEventListener('change', sync); };
  }, []);
  const mode = prefs.mode === 'auto' ? (prefs.direction === 'noor' || systemDark ? 'dark' : 'light') : prefs.mode;
  return (
    <div className="ui ui-app" data-direction={prefs.direction} data-mode={mode}
      data-text={prefs.largeText ? 'large' : undefined} data-contrast={prefs.highContrast ? 'high' : undefined}
      data-motion={prefs.reducedMotion || systemReduced ? 'reduced' : undefined} data-bandwidth={prefs.lowBandwidth ? 'low' : undefined}>
      {children}
    </div>
  );
}
