'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Icon from '@/components/ui/Icon';
import Scene from '@/components/ui/Scene';
import Portrait from '@/components/ui/Portrait';
import type { BookPage } from '@/lib/social/sampleProfile';
import type { SamplePerson } from '@/lib/sampleFamily';

/**
 * Interactive digital book reader: page-turn animation, keyboard + swipe
 * navigation, read-aloud (browser speech synthesis, clearly labelled as a
 * device voice — not a family voice), full-screen presentation.
 */
export default function BookReader({
  title, subtitle, recipient, pages, timeline, theme = 'classic',
}: {
  title: string;
  subtitle: string;
  recipient: SamplePerson;
  pages: BookPage[];
  timeline: { year: string; title: string }[];
  theme?: 'classic' | 'magazine' | 'cinematic';
}) {
  const [i, setI] = useState(0);
  const [dir, setDir] = useState<'next' | 'prev'>('next');
  const [speaking, setSpeaking] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  const touch = useRef<number | null>(null);
  const page = pages[i];

  const go = useCallback((d: number) => {
    setDir(d > 0 ? 'next' : 'prev');
    setI((n) => Math.min(pages.length - 1, Math.max(0, n + d)));
  }, [pages.length]);

  useEffect(() => () => { if (typeof window !== 'undefined') window.speechSynthesis?.cancel(); }, []);
  useEffect(() => { window.speechSynthesis?.cancel(); setSpeaking(false); }, [i]);

  // Detected after mount so server and client render identically.
  const [canSpeak, setCanSpeak] = useState(false);
  useEffect(() => { setCanSpeak('speechSynthesis' in window); }, []);
  function readAloud() {
    if (!canSpeak) return;
    if (speaking) { window.speechSynthesis.cancel(); setSpeaking(false); return; }
    const text = [page.title, page.body, page.attribution, ...(page.items?.map((x) => `${x.who}: ${x.text}`) ?? [])].filter(Boolean).join('. ')
      || `${title}. ${subtitle}.`;
    const u = new SpeechSynthesisUtterance(text);
    u.rate = 0.92;
    u.onend = () => setSpeaking(false);
    window.speechSynthesis.speak(u);
    setSpeaking(true);
  }

  return (
    <div
      ref={ref}
      className={`bk bk-${theme}`}
      tabIndex={0}
      aria-roledescription="digital book"
      aria-label={`${title}, page ${i + 1} of ${pages.length}`}
      onKeyDown={(e) => { if (e.key === 'ArrowRight') go(1); if (e.key === 'ArrowLeft') go(-1); }}
      onTouchStart={(e) => { touch.current = e.touches[0].clientX; }}
      onTouchEnd={(e) => { if (touch.current === null) return; const dx = e.changedTouches[0].clientX - touch.current; if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1); touch.current = null; }}
    >
      <div className="bk-stage">
        <div key={i} className={`bk-page bk-turn-${dir}`} aria-live="polite">
          {page.kind === 'cover' && (
            <div className="bk-cover">
              <div className="ui-eyebrow">An appreciation book</div>
              <Portrait person={recipient} size={140} label={`Portrait of ${recipient.name}`} />
              <h3 className="ui-display bk-title">{title}</h3>
              <p className="bk-subtitle">{subtitle}</p>
              <div className="bk-rule" />
              <p className="ui-subtle">From 11 family members · 2026</p>
            </div>
          )}
          {page.kind === 'dedication' && <div className="bk-center"><p className="bk-dedication">{page.body}</p></div>}
          {page.kind === 'chapter' && (
            <div className="bk-text">
              <div className="ui-eyebrow">{page.title?.split('·')[0]}</div>
              <h3 className="ui-display" style={{ fontSize: '1.9em', margin: '6px 0 18px' }}>{page.title?.split('·')[1]?.trim()}</h3>
              {page.body?.split('\n\n').map((p, k) => <p key={k} className={k === 0 ? 'bk-dropcap' : undefined}>{p}</p>)}
            </div>
          )}
          {page.kind === 'photo' && (
            <div className="bk-photo">
              <div className="bk-photo-frame">{page.scene && <Scene kind={page.scene} rounded={false} />}</div>
              <h4 className="ui-display" style={{ fontSize: '1.35em' }}>{page.title}</h4>
              <p className="ui-muted">{page.body}</p>
            </div>
          )}
          {page.kind === 'quote' && (
            <div className="bk-center">
              <Icon name="quote" size={40} />
              <p className="ui-display bk-quote">{page.body}</p>
              <p className="ui-subtle">{page.attribution}</p>
              <div className="bk-online-only"><Icon name="volume" size={16} /> Online edition: hear Dadi say it in her own voice</div>
            </div>
          )}
          {page.kind === 'voices' && (
            <div className="bk-text">
              <h3 className="ui-display" style={{ fontSize: '1.7em', marginBottom: 16 }}>{page.title}</h3>
              <div className="ui-stack">
                {page.items?.map((x) => (
                  <blockquote key={x.who} className="bk-voice">“{x.text}”<footer>— {x.who}</footer></blockquote>
                ))}
              </div>
            </div>
          )}
          {page.kind === 'timeline' && (
            <div className="bk-text">
              <h3 className="ui-display" style={{ fontSize: '1.7em', marginBottom: 16 }}>{page.title}</h3>
              <ol className="bk-timeline">
                {timeline.map((t) => <li key={t.year}><span className="bk-year">{t.year}</span><span>{t.title}</span></li>)}
              </ol>
              <div className="bk-online-only"><Icon name="play" size={14} /> Online edition: interactive timeline with photos</div>
            </div>
          )}
          {page.kind === 'end' && (
            <div className="bk-center">
              <Icon name="sparkle" size={36} />
              <p className="bk-dedication">{page.body}</p>
            </div>
          )}
          <div className="bk-folio">{i + 1} / {pages.length}</div>
        </div>
      </div>

      <div className="bk-bar" role="toolbar" aria-label="Book controls">
        <button className="ui-btn ui-btn-ghost ui-icon-btn" onClick={() => go(-1)} disabled={i === 0} aria-label="Previous page"><Icon name="left" /></button>
        <div className="bk-progress" aria-hidden><span style={{ width: `${((i + 1) / pages.length) * 100}%` }} /></div>
        <button className="ui-btn ui-btn-ghost ui-icon-btn" onClick={() => go(1)} disabled={i === pages.length - 1} aria-label="Next page"><Icon name="right" /></button>
        {canSpeak && (
          <button className="ui-btn ui-btn-ghost" onClick={readAloud} aria-pressed={speaking} title="Reads with your device’s built-in voice">
            <Icon name={speaking ? 'pause' : 'volume'} size={18} />{speaking ? 'Stop' : 'Read aloud'}
          </button>
        )}
        <button className="ui-btn ui-btn-ghost ui-icon-btn" aria-label="Full screen" onClick={() => ref.current?.requestFullscreen?.()}><Icon name="expand" /></button>
      </div>
    </div>
  );
}
