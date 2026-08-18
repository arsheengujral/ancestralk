'use client';

import { useEffect, useRef, useState } from 'react';
import { createClient } from '@/lib/supabase/client';

/**
 * Email OTP sign-in (#5). Enter email → receive a 6-digit code → verify → in.
 * This sidesteps magic-link redirects entirely (a code is typed, nothing
 * redirects), so it is robust even when the Supabase Site URL is misconfigured.
 *
 * IMPORTANT (honesty, per the request): Supabase only emails a numeric CODE if
 * the project's "Magic Link"/email template includes the {{ .Token }} variable.
 * By default it sends a link, not a code. Until that template is set, the code
 * won't arrive — the UI says so rather than pretending a code was sent.
 */

const RESEND_SECONDS = 45;
const MAX_ATTEMPTS = 5;

export default function OtpLogin({ next, onBack }: { next: string; onBack: () => void }) {
  const supabase = createClient();
  const [phase, setPhase] = useState<'email' | 'code'>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [resendIn, setResendIn] = useState(0);
  const [attempts, setAttempts] = useState(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => () => { if (timer.current) clearInterval(timer.current); }, []);

  function startCountdown() {
    setResendIn(RESEND_SECONDS);
    if (timer.current) clearInterval(timer.current);
    timer.current = setInterval(() => {
      setResendIn((s) => {
        if (s <= 1 && timer.current) clearInterval(timer.current);
        return s - 1;
      });
    }, 1000);
  }

  function friendly(msg: string): string {
    if (/fetch|network|Failed to fetch|load failed/i.test(msg)) {
      return "Couldn't reach the server. Your Supabase project may be paused — restore it and try again.";
    }
    return msg;
  }

  async function sendCode(isResend = false) {
    if (!supabase) { setError('Sign-in is not configured on this server yet.'); return; }
    if (!/.+@.+\..+/.test(email.trim())) { setError('Please enter a valid email.'); return; }
    setBusy(true); setError(''); setNotice('');
    try {
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim(),
        options: { shouldCreateUser: true },
      });
      if (error) { setError(friendly(error.message)); return; }
      setPhase('code');
      setAttempts(0);
      startCountdown();
      setNotice(isResend ? 'A new code was sent (if email delivery is configured).' : 'We sent a 6-digit code to your email (if email delivery is configured).');
    } catch (err) {
      setError(friendly(err instanceof Error ? err.message : String(err)));
    } finally {
      setBusy(false);
    }
  }

  async function verify() {
    if (!supabase) return;
    if (code.trim().length !== 6) { setError('Enter the 6-digit code.'); return; }
    if (attempts >= MAX_ATTEMPTS) { setError('Too many attempts. Please request a new code.'); return; }
    setBusy(true); setError(''); setNotice('');
    try {
      const { error } = await supabase.auth.verifyOtp({
        email: email.trim(),
        token: code.trim(),
        type: 'email',
      });
      if (error) {
        const left = MAX_ATTEMPTS - (attempts + 1);
        setAttempts((a) => a + 1);
        setError(
          /expired/i.test(error.message)
            ? 'That code has expired. Please request a new one.'
            : `Invalid code.${left > 0 ? ` ${left} attempt${left === 1 ? '' : 's'} left.` : ' No attempts left — request a new code.'}`,
        );
        return;
      }
      window.location.href = next; // success
    } catch (err) {
      setError(friendly(err instanceof Error ? err.message : String(err)));
    } finally {
      setBusy(false);
    }
  }

  const alert = (text: string, kind: 'error' | 'notice') => (
    <div
      role="alert"
      style={{
        marginTop: 12, padding: '10px 12px', borderRadius: 8, fontSize: 13, lineHeight: 1.5,
        display: 'flex', gap: 8, alignItems: 'flex-start',
        ...(kind === 'error'
          ? { background: '#FDECEA', border: '1px solid #F5C6C0', color: '#B02A1A' }
          : { background: '#EAF5EE', border: '1px solid #BFE3CC', color: '#1A6B38' }),
      }}
    >
      <i className={`ti ${kind === 'error' ? 'ti-alert-triangle' : 'ti-mail-check'}`} style={{ marginTop: 1, flexShrink: 0 }} />
      <span>{text}</span>
    </div>
  );

  return (
    <div>
      {phase === 'email' ? (
        <>
          <div className="field">
            <label className="fl">Email</label>
            <input
              className="fi2"
              type="email"
              autoComplete="email"
              placeholder="you@family.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && sendCode()}
            />
          </div>
          <button className="bp" style={{ width: '100%' }} onClick={() => sendCode()} disabled={busy}>
            {busy ? 'Sending…' : 'Send me a code'}
          </button>
        </>
      ) : (
        <>
          <div className="field">
            <label className="fl">Enter the 6-digit code sent to {email}</label>
            <input
              className="fi2"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="••••••"
              style={{ textAlign: 'center', letterSpacing: '0.5em', fontSize: 20 }}
              value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              onKeyDown={(e) => e.key === 'Enter' && verify()}
            />
          </div>
          <button className="bp" style={{ width: '100%' }} onClick={verify} disabled={busy || code.length !== 6}>
            {busy ? 'Verifying…' : 'Verify & continue'}
          </button>
          <div style={{ textAlign: 'center', marginTop: 10, fontSize: 12, color: 'var(--ink3)' }}>
            {resendIn > 0 ? (
              <>Resend code in {resendIn}s</>
            ) : (
              <button
                onClick={() => sendCode(true)}
                disabled={busy}
                style={{ background: 'none', border: 'none', color: 'var(--g3)', cursor: 'pointer', fontFamily: 'inherit', fontSize: 12, fontWeight: 500 }}
              >
                Resend code
              </button>
            )}
          </div>
        </>
      )}

      {error && alert(error, 'error')}
      {notice && !error && alert(notice, 'notice')}

      <button
        onClick={onBack}
        style={{ background: 'none', border: 'none', color: 'var(--ink3)', cursor: 'pointer', fontFamily: 'inherit', fontSize: 12, marginTop: 14 }}
      >
        ← Back to password sign-in
      </button>
    </div>
  );
}
