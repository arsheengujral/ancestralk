'use client';

import { useState } from 'react';
import Icon from '@/components/ui/Icon';
import Portrait from '@/components/ui/Portrait';
import Scene, { hasScenePhoto, type SceneKind } from '@/components/ui/Scene';
import { relate, type KinGraph, type TermLocale } from '@/lib/kinship';
import type { SamplePerson } from '@/lib/sampleFamily';

export interface ProfileExtras {
  headline?: string;
  favourites?: { label: string; value: string }[];
  threeWords?: string[];
  dreams?: string[];
  timeline?: { year: string; title: string; note?: string }[];
  testimonials?: { from: string; text: string }[];
  voiceNotes?: { title: string; seconds: number; language: string }[];
  cover?: SceneKind;
}

const TABS = ['About', 'Life story', 'Voices', 'Appreciation'] as const;

/** Member profile — celebratory, not memorial. Works for every profile state. */
export default function ProfileView({
  person, extras, graph, meId, people, locale = 'hi', onCelebrate, onAddMemory,
}: {
  person: SamplePerson;
  extras: ProfileExtras;
  graph: KinGraph;
  meId: string;
  people: Record<string, SamplePerson>;
  locale?: TermLocale;
  onCelebrate?: () => void;
  onAddMemory?: () => void;
}) {
  const [tab, setTab] = useState<(typeof TABS)[number]>('About');
  const rel = person.id !== meId ? relate(graph, meId, person.id, { locale }) : null;
  const age = person.birthYear ? 2026 - person.birthYear : null;

  return (
    <div className="ui-profile">
      {hasScenePhoto(extras.cover ?? 'chai')
        ? <div className="pf-cover"><Scene kind={extras.cover ?? 'chai'} rounded={false} /></div>
        : <div className="pf-cover pf-cover-plain" aria-hidden="true" />}
      <div className="pf-head">
        <Portrait person={person} size={128} ring label={`Portrait of ${person.name}`} />
        <div className="pf-id">
          <div className="ui-row" style={{ gap: 8, flexWrap: 'wrap' }}>
            {rel && <span className="ui-chip ui-chip-accent">Your {rel.term}</span>}
            {person.state === 'unclaimed' && <span className="ui-chip ui-chip-outline">Not yet claimed · invite them</span>}
            {person.state === 'minor' && <span className="ui-chip ui-chip-outline"><Icon name="shield" size={12} />Managed by parents</span>}
            {person.state === 'deceased' && <span className="ui-chip ui-chip-outline">In loving memory</span>}
          </div>
          <h2 className="ui-display pf-name">{person.name}</h2>
          {extras.headline && <p className="pf-headline">{extras.headline}</p>}
          <div className="pf-facts ui-muted">
            {person.profession && <span><Icon name="briefcase" size={16} />{person.profession}</span>}
            <span><Icon name="map" size={16} />{person.city}, {person.country}</span>
            {age !== null && person.state !== 'deceased' && <span><Icon name="cake" size={16} />{age} years young</span>}
            <span><Icon name="globe" size={16} />{person.languages.join(', ')}</span>
          </div>
        </div>
        <div className="pf-cta">
          {onCelebrate && person.state !== 'deceased' && (
            <button className="ui-btn ui-btn-primary" onClick={onCelebrate}><Icon name="gift" size={18} />Celebrate {person.name.split(' ')[0]}</button>
          )}
          {onAddMemory && <button className="ui-btn ui-btn-ghost" onClick={onAddMemory}><Icon name="plus" size={18} />Add a memory</button>}
        </div>
      </div>

      <div className="pf-tabs" role="tablist" aria-label="Profile sections">
        {TABS.map((t) => (
          <button key={t} role="tab" aria-selected={tab === t} className={tab === t ? 'on' : ''} onClick={() => setTab(t)}>{t}</button>
        ))}
      </div>

      <div className="pf-body" role="tabpanel" aria-label={tab}>
        {tab === 'About' && (
          <div className="pf-grid">
            <section className="ui-card pf-sec">
              <h3 className="pf-h">In three words</h3>
              <div className="ui-row" style={{ flexWrap: 'wrap', gap: 8 }}>
                {extras.threeWords?.map((w) => <span key={w} className="pf-word ui-display">{w}</span>)}
              </div>
              <p className="ui-muted" style={{ marginTop: 12 }}>{person.bio}</p>
            </section>
            <section className="ui-card pf-sec">
              <h3 className="pf-h">Favourite things</h3>
              <dl className="pf-favs">
                {extras.favourites?.map((f) => (<div key={f.label}><dt>{f.label}</dt><dd>{f.value}</dd></div>))}
              </dl>
            </section>
            <section className="ui-card pf-sec pf-dreams">
              <h3 className="pf-h"><Icon name="sparkle" size={18} />Dreams still to come</h3>
              <ul>{extras.dreams?.map((d) => <li key={d}>{d}</li>)}</ul>
            </section>
            <section className="ui-card pf-sec">
              <h3 className="pf-h">Interests</h3>
              <div className="ui-row" style={{ flexWrap: 'wrap', gap: 6 }}>{person.interests.map((i) => <span key={i} className="ui-chip">{i}</span>)}</div>
            </section>
          </div>
        )}
        {tab === 'Life story' && (
          <ol className="pf-timeline">
            {extras.timeline?.map((t) => (
              <li key={t.year} className="ui-card">
                <span className="pf-year ui-display">{t.year}</span>
                <div><strong>{t.title}</strong>{t.note && <p className="ui-muted">{t.note}</p>}</div>
              </li>
            ))}
          </ol>
        )}
        {tab === 'Voices' && (
          <div className="ui-stack">
            <p className="ui-alert ui-alert-info"><Icon name="mic" size={18} />Sample recordings — in a real family space these play the person’s own voice, with the original transcript kept alongside.</p>
            {extras.voiceNotes?.map((v) => (
              <div key={v.title} className="ui-card pf-voice">
                <span className="cx-voice-icon"><Icon name="mic" size={18} /></span>
                <div style={{ flex: 1 }}><strong>{v.title}</strong><div className="ui-subtle">{Math.floor(v.seconds / 60)}:{String(v.seconds % 60).padStart(2, '0')} · {v.language}</div></div>
                <span className="ui-badge-sim">Sample</span>
              </div>
            ))}
          </div>
        )}
        {tab === 'Appreciation' && (
          <div className="pf-grid">
            {extras.testimonials?.map((t) => {
              const from = people[t.from];
              return (
                <figure key={t.from} className="ui-card pf-sec pf-testimonial">
                  <Icon name="quote" size={26} />
                  <blockquote className="ui-display">{t.text}</blockquote>
                  <figcaption className="ui-row">{from && <Portrait person={from} size={32} />}<span>{from?.name}</span></figcaption>
                </figure>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
