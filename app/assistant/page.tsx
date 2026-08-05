'use client';

import { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { useFlow } from '@/components/FlowProvider';
import { QUESTIONS, QUICK_QUESTIONS } from '@/lib/questions';
import type { AssistantExtract, AssistantTurn } from '@/lib/assistant';

/**
 * #21 — the AI profile assistant. A natural conversation that interviews the
 * user, extracts structured profile data as it goes (shown live in a side
 * panel), and hands the collected profile off to the existing review/save flow.
 */

const LABELS: Record<string, string> = {
  ...Object.fromEntries(QUESTIONS.map((q) => [q.id, q.label])),
  ...Object.fromEntries(QUICK_QUESTIONS.map((q) => [q.id, q.label])),
};

export default function AssistantPage() {
  const router = useRouter();
  const { hydrate } = useFlow();

  const [messages, setMessages] = useState<AssistantTurn[]>([]);
  const [profile, setProfile] = useState<AssistantExtract>({});
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const endRef = useRef<HTMLDivElement>(null);
  const started = useRef(false);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, busy]);

  // Merge a turn's extraction into the running profile.
  function mergeExtract(e: AssistantExtract) {
    setProfile((p) => ({
      ...p,
      ...e,
      answers: { ...p.answers, ...(e.answers ?? {}) },
      socials: { ...p.socials, ...(e.socials ?? {}) },
      milestones: e.milestones?.length ? e.milestones : p.milestones,
    }));
  }

  async function send(history: AssistantTurn[]) {
    setBusy(true);
    try {
      const res = await fetch('/api/assistant', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages: history }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessages((m) => [...m, { role: 'assistant', content: data.error || 'Please sign in to use the assistant.' }]);
        return;
      }
      if (data.extract) mergeExtract(data.extract);
      if (data.done) setDone(true);
      setMessages((m) => [...m, { role: 'assistant', content: data.reply as string }]);
    } catch {
      setMessages((m) => [...m, { role: 'assistant', content: 'Sorry — I lost connection. Please try again.' }]);
    } finally {
      setBusy(false);
    }
  }

  // Kick off the conversation on mount.
  useEffect(() => {
    if (started.current) return;
    started.current = true;
    void send([]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function submit() {
    const text = input.trim();
    if (!text || busy) return;
    const next: AssistantTurn[] = [...messages, { role: 'user', content: text }];
    setMessages(next);
    setInput('');
    void send(next);
  }

  function finish() {
    // Push everything collected into the flow, then jump to the review step.
    hydrate({
      name: profile.name,
      year: profile.year,
      town: profile.town,
      known: profile.known,
      relationshipStatus: profile.relationshipStatus,
      who: profile.who,
      answers: profile.answers,
      socials: profile.socials,
      milestones: profile.milestones,
    });
    try {
      sessionStorage.setItem('ank-begin-step', 'review');
    } catch {
      /* ignore */
    }
    router.push('/begin');
  }

  // Build the "profile so far" summary rows.
  const rows: [string, string][] = [];
  if (profile.who) rows.push(['For', profile.who.replace(/_/g, ' ')]);
  if (profile.name) rows.push(['Name', profile.name]);
  if (profile.year) rows.push(['Born', profile.year]);
  if (profile.town) rows.push(['From', profile.town]);
  if (profile.known) rows.push(['Known for', profile.known]);
  if (profile.relationshipStatus) rows.push(['Status', profile.relationshipStatus]);
  for (const [id, v] of Object.entries(profile.answers ?? {})) {
    if (v) rows.push([LABELS[id] ?? id, v]);
  }
  for (const [k, v] of Object.entries(profile.socials ?? {})) {
    if (v) rows.push([k, v]);
  }
  (profile.milestones ?? []).forEach((m) => rows.push([m.year || m.type, `${m.type}${m.detail ? ` · ${m.detail}` : ''}`]));

  const canFinish = Boolean(profile.name) && rows.length >= 3;

  return (
    <div className="fw" style={{ maxWidth: 900 }}>
      <button className="bb" style={{ marginBottom: 14 }} onClick={() => router.push('/begin')}>
        ← Use the step-by-step form instead
      </button>
      <div className="fey">GUIDED BY AI</div>
      <div className="ftit serif">Just tell me about them</div>
      <div className="fsub">
        Answer in your own words — I&apos;ll ask one thing at a time and build the profile as we talk.
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1.4fr) minmax(0,1fr)', gap: 16, alignItems: 'start' }}>
        {/* Chat column */}
        <div className="tout" style={{ padding: 16, display: 'flex', flexDirection: 'column', minHeight: 460 }}>
          <div style={{ flex: 1, overflowY: 'auto', maxHeight: 520, display: 'flex', flexDirection: 'column', gap: 10 }}>
            {messages.map((m, i) => (
              <div
                key={i}
                style={{
                  alignSelf: m.role === 'user' ? 'flex-end' : 'flex-start',
                  maxWidth: '85%',
                  background: m.role === 'user' ? 'var(--g)' : 'var(--paper2)',
                  color: m.role === 'user' ? 'var(--w)' : 'var(--ink2)',
                  padding: '10px 14px', borderRadius: 14, fontSize: 14, lineHeight: 1.5,
                  whiteSpace: 'pre-wrap',
                }}
              >
                {m.content}
              </div>
            ))}
            {busy && (
              <div style={{ alignSelf: 'flex-start', color: 'var(--ink4)', fontSize: 13, padding: '4px 8px' }}>
                <i className="ti ti-dots" /> typing…
              </div>
            )}
            <div ref={endRef} />
          </div>

          <div style={{ display: 'flex', gap: 8, marginTop: 12 }}>
            <input
              className="fi2"
              style={{ flex: 1 }}
              placeholder="Type your answer…"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && submit()}
              disabled={busy}
            />
            <button className="bp" onClick={submit} disabled={busy || !input.trim()}>
              Send
            </button>
          </div>
        </div>

        {/* Live profile panel */}
        <div className="tout" style={{ padding: 16, position: 'sticky', top: 16 }}>
          <div className="slbl" style={{ marginTop: 0 }}>Profile so far</div>
          {rows.length === 0 ? (
            <div className="fsub">As we chat, what you share will appear here.</div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {rows.map(([k, v], i) => (
                <div key={i} style={{ fontSize: 13 }}>
                  <span style={{ color: 'var(--ink4)', textTransform: 'capitalize' }}>{k}: </span>
                  <span style={{ color: 'var(--ink2)' }}>{v}</span>
                </div>
              ))}
            </div>
          )}
          <button
            className="bp"
            style={{ width: '100%', marginTop: 16 }}
            disabled={!canFinish}
            onClick={finish}
          >
            {done ? 'Finish & review ✦' : 'Finish & review'}
          </button>
          {!canFinish && (
            <div style={{ fontSize: 11, color: 'var(--ink4)', marginTop: 8, textAlign: 'center' }}>
              Keep chatting — you can finish once there&apos;s enough to write a chapter.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
