'use client';

import { Suspense, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useTranslations } from 'next-intl';
import { createClient } from '@/lib/supabase/client';
import PasswordField from '@/components/PasswordField';
import { enterDemo } from '@/lib/demo';
import OtpLogin from '@/components/OtpLogin';

/**
 * Warm account flow (Phase 3 must-have #4). Visitors can explore the product
 * without an account; here they create one — by email link or Google — when they
 * begin, so their private family data is saved and protected. Never a cold
 * signup wall: "Begin your family's legacy."
 *
 * In degraded mode (no Supabase) it explains that accounts activate once
 * configured and offers a "look around first" path, so the app stays demoable.
 */
function AuthContent() {
  const t = useTranslations('auth');
  const params = useSearchParams();
  // Only accept a same-origin relative path (leading single "/"), never an
  // absolute or protocol-relative URL — prevents post-login open redirect (M1).
  const rawNext = params.get('next') || '/archive';
  const next = /^\/(?!\/)/.test(rawNext) ? rawNext : '/archive';

  const supabase = createClient();
  const configured = Boolean(supabase);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState<'signup' | 'signin'>('signin');
  const [sent, setSent] = useState(false);
  const [useOtp, setUseOtp] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const redirectTo =
    typeof window !== 'undefined'
      ? `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`
      : undefined;

  // Baseline password strength: 8+ chars, at least one letter and one number.
  // Mirrored server-side in /api/auth/signup so it can't be bypassed.
  function passwordProblem(pw: string): string | null {
    if (pw.length < 8) return 'Password must be at least 8 characters.';
    if (!/[a-zA-Z]/.test(pw) || !/[0-9]/.test(pw)) return 'Password must include a letter and a number.';
    return null;
  }

  // Turn raw errors into something a person can act on — especially the common
  // "server unreachable" case (a paused/unreachable Supabase project).
  function friendly(msg: string): string {
    if (/fetch|network|Failed to fetch|ERR_|NXDOMAIN|load failed/i.test(msg)) {
      return "Couldn't reach the server. Your Supabase project may be paused — restore it from the Supabase dashboard, then try again.";
    }
    if (/invalid login credentials/i.test(msg)) return 'That email and password don’t match. Check them, or create an account.';
    return msg;
  }

  // Primary path: email + password (no email link needed to get started).
  async function submitPassword() {
    if (!supabase || !email.trim()) {
      setError('Enter your email and password.');
      return;
    }
    if (mode === 'signup') {
      const problem = passwordProblem(password);
      if (problem) {
        setError(problem);
        return;
      }
    } else if (!password) {
      setError('Enter your password.');
      return;
    }
    setBusy(true);
    setError('');
    try {
      if (mode === 'signup') {
        // Create an already-confirmed account server-side, then sign in.
        const res = await fetch('/api/auth/signup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: email.trim(), password }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok) {
          const m = String(data.error ?? 'Could not create your account.');
          // If the email already has an account, drop them onto the Sign In tab.
          if (/already|sign in/i.test(m)) {
            setMode('signin');
            setError('You already have an account — please sign in with your password below.');
          } else {
            setError(m);
          }
          return;
        }
      }
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) setError(friendly(error.message));
      else window.location.href = next;
    } catch (err) {
      setError(friendly(err instanceof Error ? err.message : String(err)));
    } finally {
      setBusy(false);
    }
  }

  // Secondary: passwordless magic link.
  async function emailLink() {
    if (!supabase || !email.trim()) return;
    setBusy(true);
    setError('');
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: redirectTo },
    });
    setBusy(false);
    if (error) setError(error.message);
    else setSent(true);
  }

  return (
    <div className="fw" style={{ maxWidth: 440, paddingTop: 50 }}>
      <div style={{ textAlign: 'center', marginBottom: 8 }}>
        <div style={{ fontSize: 26, color: 'var(--g)' }}>✦</div>
      </div>
      <div className="ftit serif" style={{ textAlign: 'center' }}>
        {t('title')}
      </div>
      <div className="fsub" style={{ textAlign: 'center' }}>
        {t('subtitle')}
      </div>

      {sent ? (
        <div className="swrap" style={{ padding: 28, textAlign: 'center' }}>
          <div style={{ fontSize: 28, color: 'var(--g)' }}>
            <i className="ti ti-mail-check" />
          </div>
          <div className="serif" style={{ fontSize: 22, margin: '8px 0' }}>
            {t('checkEmail')}
          </div>
          <div className="fsub">{email}</div>
        </div>
      ) : useOtp ? (
        <div>
          <div className="fey" style={{ marginBottom: 10 }}>SIGN IN WITH A ONE-TIME CODE</div>
          <OtpLogin next={next} onBack={() => setUseOtp(false)} />
        </div>
      ) : (
        <>
          {/* Sign In / Sign Up tabs — a familiar login layout. */}
          <div className="stabs" style={{ marginBottom: 18 }}>
            <button
              className={`stab${mode === 'signin' ? ' on' : ''}`}
              onClick={() => { setMode('signin'); setError(''); }}
            >
              Sign In
            </button>
            <button
              className={`stab${mode === 'signup' ? ' on' : ''}`}
              onClick={() => { setMode('signup'); setError(''); }}
            >
              Create Account
            </button>
          </div>

          <div className="field">
            <label className="fl">{t('email')}</label>
            <input
              className="fi2"
              type="email"
              autoComplete="email"
              placeholder={t('emailPlaceholder')}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={!configured}
            />
          </div>
          <div className="field">
            <label className="fl">Password</label>
            <PasswordField
              value={password}
              onChange={setPassword}
              autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
              placeholder={mode === 'signup' ? 'At least 8 characters, with a letter and a number' : 'Your password'}
              onEnter={submitPassword}
              disabled={!configured}
            />
          </div>
          <button className="bp" style={{ width: '100%' }} onClick={submitPassword} disabled={busy || !configured}>
            {busy ? '…' : mode === 'signup' ? 'Create account ✦' : 'Sign in'}
          </button>

          {error && (
            <div
              role="alert"
              style={{
                marginTop: 12, padding: '10px 12px', borderRadius: 8, fontSize: 13, lineHeight: 1.5,
                background: '#FDECEA', border: '1px solid #F5C6C0', color: '#B02A1A',
                display: 'flex', gap: 8, alignItems: 'flex-start',
              }}
            >
              <i className="ti ti-alert-triangle" style={{ marginTop: 1, flexShrink: 0 }} />
              <span>{error}</span>
            </div>
          )}

          {configured && (
            <>
              <div style={{ textAlign: 'center', color: 'var(--ink4)', fontSize: 12, margin: '16px 0 8px' }}>
                — {t('or')} —
              </div>
              <button className="bb" style={{ width: '100%', marginBottom: 8 }} onClick={() => { setUseOtp(true); setError(''); }}>
                <i className="ti ti-number" /> Sign in with a one-time code (OTP)
              </button>
              <button className="bb" style={{ width: '100%' }} onClick={emailLink} disabled={busy || !email.trim()}>
                <i className="ti ti-mail" /> Email me a sign-in link instead
              </button>
            </>
          )}

          {!configured && (
            <div className="ibox" style={{ marginTop: 16 }}>
              <i className="ti ti-info-circle" /> Accounts activate once Supabase keys are configured.
              For now, you can explore the whole product.
            </div>
          )}

          <Link
            href="/begin"
            className="bb"
            style={{ display: 'block', textAlign: 'center', marginTop: 14, textDecoration: 'none' }}
          >
            {t('preview')} →
          </Link>
        </>
      )}

      {/* Demo / Test mode — explore the whole product with a sample family. */}
      <div className="tout" style={{ marginTop: 18, padding: 16, textAlign: 'center' }}>
        <div style={{ fontSize: 13, fontWeight: 500, marginBottom: 2 }}>
          <i className="ti ti-flask" style={{ color: 'var(--g)' }} /> Just want to look around?
        </div>
        <div style={{ fontSize: 12, color: 'var(--ink3)', marginBottom: 10 }}>
          Explore the entire product with a pre-filled sample family — no account needed.
        </div>
        <button
          className="bp"
          style={{ width: '100%' }}
          onClick={() => {
            enterDemo();
            window.location.href = '/archive';
          }}
        >
          Enter demo mode →
        </button>
      </div>

      <div className="ibox" style={{ marginTop: 18 }}>
        <i className="ti ti-shield-lock" /> {t('guarantee')}
      </div>
    </div>
  );
}

export default function AuthPage() {
  return (
    <Suspense fallback={<div className="fw">…</div>}>
      <AuthContent />
    </Suspense>
  );
}
