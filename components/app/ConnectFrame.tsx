'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import Icon from '@/components/ui/Icon';
import AppShell, { type NavKey } from '@/components/shell/AppShell';
import UiRoot from '@/components/app/UiRoot';
import { BRAND } from '@/lib/brand';
import { enterDemo, exitDemo, isDemo, resetDemo } from '@/lib/demo';
import { resetSocialDemo, useSocialDemo } from '@/lib/social/demoClient';
import { unreadCount, type SocialState } from '@/lib/social/store';
import { SAMPLE_FAMILY_NAME, SAMPLE_ME, SAMPLE_PEOPLE, type SamplePerson } from '@/lib/sampleFamily';

export interface ConnectApi {
  state: SocialState;
  run: (fn: (s: SocialState) => SocialState) => string | null;
  me: string;
  people: Record<string, SamplePerson>;
}

/**
 * Frame for the new Family Connect screens. In demo mode it runs on the
 * fictional Sharma family stored in this browser. Outside demo mode it says
 * plainly that real family spaces are not connected to these screens yet,
 * rather than showing fake data or a false success.
 */
export default function ConnectFrame({ active, children }: { active: NavKey; children: (api: ConnectApi) => React.ReactNode }) {
  const [demo, setDemo] = useState<boolean | null>(null);
  useEffect(() => setDemo(isDemo()), []);
  return (
    <UiRoot>
      {demo === null ? <div className="sh-loading" aria-busy="true" /> : demo ? <DemoFrame active={active}>{children}</DemoFrame> : <NotConnected />}
    </UiRoot>
  );
}

function DemoFrame({ active, children }: { active: NavKey; children: (api: ConnectApi) => React.ReactNode }) {
  const { state, run } = useSocialDemo();
  const people = useMemo(() => Object.fromEntries(SAMPLE_PEOPLE.map((p) => [p.id, p])), []);
  const [confirmReset, setConfirmReset] = useState(false);
  if (!state) return <div className="sh-loading" aria-busy="true" />;
  const banner = (
    <div className="app-demo" role="region" aria-label="Demo mode">
      <span className="ui-badge-sim">Demo</span>
      <span>Fictional Sharma family · changes are saved only in this browser</span>
      <span className="app-demo-actions">
        {confirmReset ? (
          <>
            <span>Reset all demo changes?</span>
            <button className="ui-btn ui-btn-quiet ui-btn-sm" onClick={() => { resetSocialDemo(); resetDemo(); setConfirmReset(false); }}>Yes, reset</button>
            <button className="ui-btn ui-btn-quiet ui-btn-sm" onClick={() => setConfirmReset(false)}>Cancel</button>
          </>
        ) : (
          <button className="ui-btn ui-btn-quiet ui-btn-sm" onClick={() => setConfirmReset(true)}>Reset demo</button>
        )}
        <button className="ui-btn ui-btn-quiet ui-btn-sm" onClick={() => { exitDemo(); window.location.href = '/'; }}>Exit demo</button>
      </span>
    </div>
  );
  return (
    <>
      {banner}
      <AppShell active={active} familyName={SAMPLE_FAMILY_NAME} unread={unreadCount(state, SAMPLE_ME)}>
        {children({ state, run, me: SAMPLE_ME, people })}
      </AppShell>
    </>
  );
}

function NotConnected() {
  return (
    <main id="main" className="app-gate">
      <div className="ui-card app-gate-card ui-stack">
        <div className="ui-display app-gate-brand">{BRAND.name}</div>
        <h1 className="ui-display">Family Connect is in early access</h1>
        <p className="ui-muted">
          The new family feed, messages and relationship explorer currently run on a fictional demo family.
          Connecting them to real family spaces (with the privacy rules already built into the database) is the next build step,
          so nothing here would be saved to your family yet.
        </p>
        <div className="ui-row" style={{ flexWrap: 'wrap', gap: 12 }}>
          <button className="ui-btn ui-btn-primary" onClick={() => { enterDemo(); window.location.reload(); }}>
            <Icon name="sparkle" size={18} />Explore the Sharma family demo
          </button>
          <Link className="ui-btn ui-btn-ghost" href="/">Back to home</Link>
        </div>
        <p className="ui-subtle">The demo never reads or writes real accounts. You can reset or exit it at any time.</p>
      </div>
    </main>
  );
}
