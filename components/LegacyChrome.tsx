'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import DemoTour from '@/components/DemoTour';
import UiRoot from '@/components/app/UiRoot';
import DemoBar from '@/components/app/DemoBar';
import AppShell, { type NavKey } from '@/components/shell/AppShell';
import SiteHeader from '@/components/site/SiteHeader';
import { isDemo, enterDemo } from '@/lib/demo';
import { SAMPLE_FAMILY_NAME } from '@/lib/sampleFamily';

/** Routes built on the new design system render their own shell. */
export const NEW_SYSTEM_PREFIXES = ['/search', '/preview', '/feed', '/messages', '/family', '/create', '/me'];

export function isNewSystem(pathname: string | null) {
  if (pathname === '/') return true;
  return !!pathname && NEW_SYSTEM_PREFIXES.some((p) => pathname === p || pathname.startsWith(p + '/'));
}

/** Pages a signed-out visitor sees: public header, no app navigation. */
const PUBLIC_PREFIXES = ['/auth', '/learn'];

const SECTION: [string, NavKey][] = [
  ['/archive', 'family'], ['/tree', 'family'], ['/map', 'family'], ['/profile', 'family'], ['/collaborate', 'family'],
  ['/begin', 'create'], ['/book', 'create'], ['/future', 'create'], ['/elderly', 'create'], ['/album', 'create'],
  ['/assistant', 'create'], ['/import', 'create'], ['/values', 'create'], ['/business', 'create'], ['/legacy', 'create'],
  ['/settings', 'profile'],
];

/**
 * Wraps the pages that predate the redesign in the same app shell as the new
 * screens, so the whole product shares one navigation and one look.
 */
export default function LegacyChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [demo, setDemo] = useState(false);
  useEffect(() => setDemo(isDemo()), [pathname]);
  if (isNewSystem(pathname)) return <>{children}</>;

  if (PUBLIC_PREFIXES.some((p) => pathname?.startsWith(p))) {
    return (
      <UiRoot>
        {demo && <DemoBar />}
        <SiteHeader onDemo={() => { enterDemo(); window.location.href = '/feed'; }} />
        <div className="legacy-page legacy-public">{children}</div>
      </UiRoot>
    );
  }

  const active = SECTION.find(([p]) => pathname?.startsWith(p))?.[1] ?? 'home';
  return (
    <UiRoot>
      {demo && <DemoBar />}
      <AppShell active={active} familyName={demo ? SAMPLE_FAMILY_NAME : 'Your family'}>
        <div className="legacy-page">{children}</div>
      </AppShell>
      <DemoTour />
    </UiRoot>
  );
}
