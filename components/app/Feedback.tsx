'use client';

import { useEffect, useRef, useState } from 'react';

/** Shows the result of an action: errors stay until dismissed, confirmations fade. */
export function useFeedback() {
  const [msg, setMsg] = useState<{ kind: 'error' | 'ok'; text: string } | null>(null);
  useEffect(() => {
    if (msg?.kind !== 'ok') return;
    const t = setTimeout(() => setMsg(null), 3500);
    return () => clearTimeout(t);
  }, [msg]);
  const node = msg ? (
    <div className={`app-toast ${msg.kind === 'error' ? 'ui-alert ui-alert-error' : 'ui-alert ui-alert-success'}`} role={msg.kind === 'error' ? 'alert' : 'status'}>
      <span>{msg.text}</span>
      <button className="ui-btn ui-btn-quiet ui-btn-sm" onClick={() => setMsg(null)} aria-label="Dismiss">✕</button>
    </div>
  ) : null;
  return {
    node,
    /** Pass the result of run(): null = success. */
    report: (err: string | null, okText?: string) => setMsg(err ? { kind: 'error', text: err } : okText ? { kind: 'ok', text: okText } : null),
  };
}

/** Accessible modal asking for a short reason (report) or other single text input. */
export function TextDialog({
  title, label, confirm, onSubmit, onClose, initial = '', hint,
}: {
  title: string; label: string; confirm: string; initial?: string; hint?: string;
  onSubmit: (text: string) => string | null; onClose: () => void;
}) {
  const [text, setText] = useState(initial);
  const [err, setErr] = useState<string | null>(null);
  const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    ref.current?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);
  return (
    <div className="app-modal" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <form className="ui-card app-modal-card ui-stack" role="dialog" aria-modal="true" aria-labelledby="dlg-title"
        onSubmit={(e) => { e.preventDefault(); const r = onSubmit(text); if (r) setErr(r); else onClose(); }}>
        <h2 id="dlg-title" className="ui-display" style={{ fontSize: '1.5em' }}>{title}</h2>
        {hint && <p className="ui-muted">{hint}</p>}
        <label className="app-field"><span>{label}</span>
          <textarea ref={ref} className="ui-input" rows={4} value={text} onChange={(e) => setText(e.target.value)} />
        </label>
        {err && <div className="ui-alert ui-alert-error" role="alert">{err}</div>}
        <div className="ui-row" style={{ justifyContent: 'flex-end', gap: 8 }}>
          <button type="button" className="ui-btn ui-btn-ghost" onClick={onClose}>Cancel</button>
          <button type="submit" className="ui-btn ui-btn-primary">{confirm}</button>
        </div>
      </form>
    </div>
  );
}
