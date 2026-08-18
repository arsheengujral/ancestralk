'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { isDemo, resetDemo, exitDemo } from '@/lib/demo';

/**
 * A persistent, unmissable banner shown while Demo / Test Mode is active, with
 * Reset (restore the sample family) and Exit controls. Makes it impossible to
 * mistake demo data for a real account.
 */
export default function DemoBanner() {
  const router = useRouter();
  const [on, setOn] = useState(false);

  useEffect(() => {
    setOn(isDemo());
  }, []);

  if (!on) return null;

  return (
    <div
      style={{
        position: 'sticky', top: 0, zIndex: 500,
        background: '#4A3B2A', color: '#F7EFE3',
        display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 14,
        padding: '7px 14px', fontSize: 12.5, flexWrap: 'wrap',
      }}
    >
      <span>
        <i className="ti ti-flask" /> <b>Demo Mode</b> — sample family, nothing is saved to a real account.
      </span>
      <button
        onClick={() => { resetDemo(); router.refresh(); if (typeof window !== 'undefined') window.location.reload(); }}
        style={{ background: 'rgba(255,255,255,0.14)', color: '#F7EFE3', border: 'none', borderRadius: 6, padding: '3px 10px', cursor: 'pointer', fontSize: 12, fontFamily: 'inherit' }}
      >
        <i className="ti ti-refresh" /> Reset demo data
      </button>
      <button
        onClick={() => { exitDemo(); window.location.href = '/'; }}
        style={{ background: 'transparent', color: '#F7EFE3', border: '1px solid rgba(255,255,255,0.35)', borderRadius: 6, padding: '3px 10px', cursor: 'pointer', fontSize: 12, fontFamily: 'inherit' }}
      >
        Exit demo
      </button>
    </div>
  );
}
