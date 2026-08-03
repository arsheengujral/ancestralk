'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useTranslations } from 'next-intl';
import { LANGUAGES } from '@/lib/languages';
import { useUser } from '@/lib/useUser';

const THEMES = [
  { value: 'heritage', label: '🟡 Heritage' },
  { value: 'emerald', label: '🟢 Emerald' },
  { value: 'royal', label: '🔵 Royal' },
  { value: 'rose', label: '🌸 Rose' },
  { value: 'midnight', label: '🌙 Midnight' },
];

export default function Nav() {
  const t = useTranslations('nav');
  const router = useRouter();
  const { user, configured, signOut } = useUser();
  const [theme, setThemeState] = useState('heritage');
  const [open, setOpen] = useState(false); // mobile menu
  const [acct, setAcct] = useState(false); // account dropdown

  // Close the account menu when clicking anywhere else.
  useEffect(() => {
    if (!acct) return;
    const close = () => setAcct(false);
    document.addEventListener('click', close);
    return () => document.removeEventListener('click', close);
  }, [acct]);

  useEffect(() => {
    try {
      setThemeState(localStorage.getItem('ank-theme') || 'heritage');
    } catch {
      /* ignore */
    }
  }, []);

  function setTheme(value: string) {
    setThemeState(value);
    if (value === 'heritage') document.body.removeAttribute('data-theme');
    else document.body.setAttribute('data-theme', value);
    try {
      localStorage.setItem('ank-theme', value);
    } catch {
      /* ignore */
    }
  }

  function setLang(value: string) {
    document.cookie = `NEXT_LOCALE=${value}; path=/; max-age=31536000`;
    router.refresh();
  }

  const links = (
    <>
      <Link href="/" className="nb ghost" onClick={() => setOpen(false)}>
        {t('home')}
      </Link>
      <Link href="/archive" className="nb ghost" onClick={() => setOpen(false)}>
        {t('family')}
      </Link>
      <Link href="/settings" className="nb ghost" onClick={() => setOpen(false)} aria-label={t('settings')}>
        <i className="ti ti-settings" />
        <span className="nav-settings-label"> {t('settings')}</span>
      </Link>
      {configured && user ? (
        <div style={{ position: 'relative' }}>
          <button
            className="nb ghost"
            onClick={(e) => {
              e.stopPropagation();
              setAcct((v) => !v);
            }}
            title={user.email}
            aria-haspopup="menu"
            aria-expanded={acct}
          >
            <i className="ti ti-user-circle" /> {user.email?.split('@')[0] ?? 'Account'}
          </button>
          {acct && (
            <div
              role="menu"
              onClick={(e) => e.stopPropagation()}
              style={{
                position: 'absolute', right: 0, top: 'calc(100% + 6px)', zIndex: 400,
                background: 'var(--w)', border: '1px solid var(--paper3)', borderRadius: 10,
                boxShadow: 'var(--sh2)', minWidth: 200, padding: 6,
              }}
            >
              <div style={{ padding: '8px 10px', fontSize: 11, color: 'var(--ink3)', borderBottom: '1px solid var(--paper3)', marginBottom: 4, wordBreak: 'break-all' }}>
                {user.email}
              </div>
              <Link href="/archive" className="nb ghost" style={{ display: 'block', textAlign: 'left', border: 'none', width: '100%' }} onClick={() => { setAcct(false); setOpen(false); }}>
                <i className="ti ti-home" /> My archive
              </Link>
              <Link href="/settings" className="nb ghost" style={{ display: 'block', textAlign: 'left', border: 'none', width: '100%' }} onClick={() => { setAcct(false); setOpen(false); }}>
                <i className="ti ti-settings" /> Account &amp; settings
              </Link>
              <button
                className="nb ghost"
                style={{ display: 'block', textAlign: 'left', border: 'none', width: '100%', color: '#C0392B' }}
                onClick={() => { setAcct(false); setOpen(false); signOut(); }}
              >
                <i className="ti ti-logout" /> Sign out
              </button>
            </div>
          )}
        </div>
      ) : (
        <Link href="/auth" className="nb ghost" onClick={() => setOpen(false)}>
          {t('signin')}
        </Link>
      )}
      <Link href="/begin" className="nb gold" onClick={() => setOpen(false)}>
        {t('begin')}
      </Link>
    </>
  );

  const selectors = (
    <>
      <select className="lang-sel" aria-label="Theme" value={theme} onChange={(e) => setTheme(e.target.value)}>
        {THEMES.map((th) => (
          <option key={th.value} value={th.value}>
            {th.label}
          </option>
        ))}
      </select>
      <select className="lang-sel" aria-label="Language" defaultValue="en" onChange={(e) => setLang(e.target.value)}>
        {LANGUAGES.map((l) => (
          <option key={l.code} value={l.code}>
            {l.native}
          </option>
        ))}
      </select>
    </>
  );

  return (
    <nav className="nav">
      <Link href="/" className="logo">
        <span className="logo-mark">✦</span> ANCESTRALK
      </Link>

      {/* Desktop */}
      <div className="nav-r nav-desktop">
        {selectors}
        {links}
      </div>

      {/* Mobile hamburger */}
      <button className="nav-burger" aria-label={t('menu')} aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        <i className={`ti ${open ? 'ti-x' : 'ti-menu-2'}`} />
      </button>

      {open && (
        <div className="nav-mobile">
          <div className="nav-mobile-row">{selectors}</div>
          <div className="nav-mobile-links">{links}</div>
        </div>
      )}
    </nav>
  );
}
