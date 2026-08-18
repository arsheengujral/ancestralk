'use client';

import { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { isDemo } from '@/lib/demo';

/**
 * A guided, explanatory walkthrough shown only in Demo Mode. It reads the
 * current page and explains what you're looking at plus the natural next step —
 * so a first-time reviewer is never left wondering "what do I do now?". Fully
 * dismissible; page-aware rather than element-anchored, so it never mispositions.
 */

interface Guide {
  step: number;
  title: string;
  body: string;
  ctaLabel: string;
  href: string;
}

// Ordered journey; matched by the start of the pathname.
const GUIDES: { match: string; g: Guide }[] = [
  {
    match: '/archive',
    g: {
      step: 1,
      title: 'This is a living family archive',
      body: 'Every person becomes a chapter. The glowing tree is your family — each circle is someone. Tap a circle to open their story.',
      ctaLabel: "Open Kamala's story",
      href: '/profile?id=demo-dadi',
    },
  },
  {
    match: '/profile',
    g: {
      step: 2,
      title: 'One life, told six ways',
      body: 'Short bio, full chapter, a children’s version, a legacy letter, and more — plus testimonials from family and a completion meter. Try the version tabs, or Edit details (your change sticks in the demo).',
      ctaLabel: 'Next: the AI assistant',
      href: '/assistant',
    },
  },
  {
    match: '/assistant',
    g: {
      step: 3,
      title: 'Prefer to just talk?',
      body: 'The assistant interviews you one question at a time and fills the profile as you chat — no forms. Watch the "Profile so far" panel build on the right.',
      ctaLabel: 'Next: add a member',
      href: '/begin',
    },
  },
  {
    match: '/begin',
    g: {
      step: 4,
      title: 'Adding anyone is a clear, guided flow',
      body: 'A 13-step journey with a progress rail so you always know where you are — or tap "Prefer to just talk?" to use the assistant instead. Most steps are optional; you can finish anytime.',
      ctaLabel: 'Back to the family archive',
      href: '/archive',
    },
  },
];

const OFF_KEY = 'ank-demo-tour-off';

export default function DemoTour() {
  const pathname = usePathname();
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [off, setOff] = useState(false);

  useEffect(() => {
    setReady(isDemo());
    try {
      setOff(sessionStorage.getItem(OFF_KEY) === '1');
    } catch {
      /* ignore */
    }
  }, [pathname]);

  if (!ready || off) return null;
  const entry = GUIDES.find((x) => pathname.startsWith(x.match));
  if (!entry) return null;
  const g = entry.g;

  function dismiss() {
    setOff(true);
    try {
      sessionStorage.setItem(OFF_KEY, '1');
    } catch {
      /* ignore */
    }
  }

  return (
    <div
      style={{
        position: 'fixed', left: 18, bottom: 18, zIndex: 480, width: 320, maxWidth: 'calc(100vw - 36px)',
        background: 'var(--w, #fff)', border: '1px solid var(--paper3, #E4DCCC)', borderRadius: 14,
        boxShadow: '0 10px 34px rgba(40,30,15,.18)', padding: 16, fontFamily: 'inherit',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 }}>
        <span style={{ fontSize: 11, letterSpacing: '.12em', textTransform: 'uppercase', color: 'var(--g3, #9C7A32)', fontWeight: 600 }}>
          <i className="ti ti-route" /> Demo guide · Step {g.step} of {GUIDES.length}
        </span>
        <button
          onClick={dismiss}
          aria-label="Dismiss the demo guide"
          style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--ink4, #8A7E6B)', fontSize: 16, lineHeight: 0, padding: 4 }}
        >
          <i className="ti ti-x" />
        </button>
      </div>
      <div style={{ fontFamily: 'var(--serif, Georgia), serif', fontSize: 18, marginBottom: 6, color: 'var(--ink, #241E16)' }}>
        {g.title}
      </div>
      <div style={{ fontSize: 13.5, lineHeight: 1.55, color: 'var(--ink2, #5A5040)', marginBottom: 14 }}>
        {g.body}
      </div>
      <div style={{ display: 'flex', gap: 8 }}>
        <button
          className="bp"
          style={{ flex: 1, padding: '9px 12px', fontSize: 13 }}
          onClick={() => router.push(g.href)}
        >
          {g.ctaLabel} →
        </button>
      </div>
      <button
        onClick={dismiss}
        style={{ background: 'none', border: 'none', color: 'var(--ink4, #8A7E6B)', fontSize: 12, cursor: 'pointer', marginTop: 10, fontFamily: 'inherit' }}
      >
        Don&apos;t show the guide
      </button>
    </div>
  );
}
