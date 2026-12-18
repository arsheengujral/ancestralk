'use client';

import { usePathname } from 'next/navigation';
import Nav from '@/components/Nav';
import DemoBanner from '@/components/DemoBanner';
import DemoTour from '@/components/DemoTour';
import FloatingGuide from '@/components/FloatingGuide';

/** Routes built on the new design system render their own shell. */
export const NEW_SYSTEM_PREFIXES = ['/search', '/preview', '/feed', '/messages', '/family', '/create', '/me'];

export function isNewSystem(pathname: string | null) {
  return !!pathname && NEW_SYSTEM_PREFIXES.some((p) => pathname === p || pathname.startsWith(p + '/'));
}

/** The original nav/tour/guide, kept for the existing (not yet redesigned) pages. */
export default function LegacyChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (isNewSystem(pathname)) return <>{children}</>;
  return (
    <>
      <DemoBanner />
      <Nav />
      {children}
      <DemoTour />
      <FloatingGuide />
    </>
  );
}
