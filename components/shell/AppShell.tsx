'use client';

import Link from 'next/link';
import { useState } from 'react';
import Icon from '@/components/ui/Icon';
import { BRAND } from '@/lib/brand';

/**
 * Information architecture (spec §4). Five primary destinations everywhere —
 * Home, Family, Create, Messages, Profile — as a bottom bar on mobile and a
 * left rail on desktop. The 12 product modules live as secondary navigation
 * ("Spaces") and inside Create, so nobody faces 12 buttons at once.
 */
export type NavKey = 'home' | 'family' | 'create' | 'messages' | 'profile';

export const PRIMARY: { key: NavKey; label: string; icon: string; href: string }[] = [
  { key: 'home', label: 'Home', icon: 'home', href: '/feed' },
  { key: 'family', label: 'Family', icon: 'users', href: '/family' },
  { key: 'create', label: 'Create', icon: 'plus', href: '/create' },
  { key: 'messages', label: 'Messages', icon: 'message', href: '/messages' },
  { key: 'profile', label: 'Profile', icon: 'user', href: '/me' },
];

/** Secondary spaces map onto the 12 modules. `ready` = a working screen exists today. */
export const SPACES: { label: string; icon: string; href: string; module: string; ready: boolean }[] = [
  { label: 'How are we related?', icon: 'tree', href: '/family', module: 'Our Family · Discovery', ready: true },
  { label: 'Celebrate someone', icon: 'gift', href: '/create#celebrate', module: 'Celebrate Someone', ready: false },
  { label: 'Invite family', icon: 'users', href: '/collaborate', module: 'Our Family · Invitations', ready: true },
  { label: 'Life stories', icon: 'book', href: '/begin', module: 'Life Stories', ready: true },
  { label: 'Memory vault', icon: 'archive', href: '/album', module: 'Memory Vault', ready: true },
  { label: 'Legacy studio', icon: 'sparkle', href: '/book', module: 'Legacy Studio', ready: true },
  { label: 'Our roots', icon: 'map', href: '/map', module: 'Our Roots', ready: true },
  { label: 'Recipes & wisdom', icon: 'quote', href: '/values', module: 'Our Roots · Recipes', ready: true },
  { label: 'For future generations', icon: 'clock', href: '/future', module: 'For Future Generations', ready: true },
  { label: 'Talent & business', icon: 'briefcase', href: '/business', module: 'Family Talent & Business', ready: true },
  { label: 'Ask the archive', icon: 'search', href: '/ask', module: 'Discover & Ask', ready: true },
];

export default function AppShell({
  active, familyName, families = [], children, onNavigate, unread = 0, right,
}: {
  active: NavKey;
  familyName: string;
  families?: string[];
  children: React.ReactNode;
  /** Preview mode: intercept navigation instead of following links. */
  onNavigate?: (key: NavKey) => void;
  unread?: number;
  right?: React.ReactNode;
}) {
  const [switcher, setSwitcher] = useState(false);

  const NavItem = ({ item, variant }: { item: (typeof PRIMARY)[number]; variant: 'rail' | 'bar' }) => {
    const isActive = item.key === active;
    const content = (
      <>
        <span className={`sh-icon${item.key === 'create' ? ' sh-create' : ''}`}>
          <Icon name={item.icon} size={item.key === 'create' && variant === 'bar' ? 26 : 22} />
          {item.key === 'messages' && unread > 0 && <span className="sh-badge" aria-label={`${unread} unread`}>{unread}</span>}
        </span>
        <span className="sh-label">{item.label}</span>
      </>
    );
    const cls = `sh-item${isActive ? ' on' : ''}`;
    return onNavigate ? (
      <button className={cls} aria-current={isActive ? 'page' : undefined} onClick={() => onNavigate(item.key)}>{content}</button>
    ) : (
      <Link className={cls} href={item.href} aria-current={isActive ? 'page' : undefined}>{content}</Link>
    );
  };

  return (
    <div className="sh">
      <a href="#main" className="sh-skip">Skip to content</a>
      <aside className="sh-rail" aria-label="Main navigation">
        <div className="sh-brand ui-display">{BRAND.name}</div>
        <div style={{ position: 'relative' }}>
          <button className="sh-family" aria-expanded={switcher} aria-haspopup="listbox" onClick={() => setSwitcher((v) => !v)}>
            <span className="sh-family-dot" />{familyName}<Icon name="right" size={14} />
          </button>
          {switcher && (
            <div className="cx-menu ui-card" role="listbox" style={{ left: 0, right: 'auto' }}>
              {[familyName, ...families.filter((f) => f !== familyName)].map((f) => (
                <button key={f} role="option" aria-selected={f === familyName} onClick={() => setSwitcher(false)}>
                  {f === familyName && <Icon name="check" size={16} />}{f}
                </button>
              ))}
              <div className="ui-subtle" style={{ padding: '6px 12px' }}>Each family space is private and separate.</div>
            </div>
          )}
        </div>
        <form className="sh-search" action="/search" method="get" role="search">
          <Icon name="search" size={18} />
          <label htmlFor="sh-q" className="ui-sr">Search your family</label>
          <input id="sh-q" name="q" placeholder="Search people, memories…" autoComplete="off" />
        </form>
        <nav className="sh-primary">{PRIMARY.map((i) => <NavItem key={i.key} item={i} variant="rail" />)}</nav>
        <details className="sh-more">
          <summary className="sh-space"><Icon name="grid" size={18} />More spaces<Icon name="down" size={14} /></summary>
          <nav className="sh-spaces" aria-label="Family spaces">
            {SPACES.map((s) => (
              <Link key={s.label} href={s.href} className="sh-space"><Icon name={s.icon} size={18} />{s.label}{!s.ready && <span className="ui-chip-outline ui-chip" style={{ marginLeft: 'auto' }}>Soon</span>}</Link>
            ))}
          </nav>
        </details>
      </aside>

      <header className="sh-top">
        <div className="sh-brand ui-display">{BRAND.name}</div>
        <div className="ui-row" style={{ gap: 4 }}>
          {right}
          <Link className="ui-btn ui-btn-quiet ui-icon-btn" aria-label="Search" href="/search"><Icon name="search" /></Link>
        </div>
      </header>

      <main id="main" className="sh-main">{children}</main>

      <nav className="sh-bar" aria-label="Main navigation">
        {PRIMARY.map((i) => <NavItem key={i.key} item={i} variant="bar" />)}
      </nav>
    </div>
  );
}
