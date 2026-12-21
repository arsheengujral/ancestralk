'use client';

import Link from 'next/link';
import { useState } from 'react';
import Icon from '@/components/ui/Icon';
import { BRAND } from '@/lib/brand';

export default function SiteHeader({ onDemo }: { onDemo: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <header className="site-header">
      <div className="site-wrap site-header-row">
        <Link href="/" className="site-brand">{BRAND.name}</Link>
        <nav className={`site-nav${open ? ' open' : ''}`} aria-label="Main">
          <a href="/#how" onClick={() => setOpen(false)}>How it works</a>
          <a href="/#pricing" onClick={() => setOpen(false)}>Plans</a>
          <button onClick={onDemo}>Sample family</button>
          <Link href="/auth">Sign in</Link>
        </nav>
        <Link href="/auth" className="ui-btn ui-btn-primary site-header-cta">Get started</Link>
        <button className="ui-btn ui-btn-quiet ui-icon-btn site-menu" aria-label="Menu" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
          <Icon name={open ? 'x' : 'more'} />
        </button>
      </div>
    </header>
  );
}
