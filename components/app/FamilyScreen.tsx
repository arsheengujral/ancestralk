'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useMemo, useState } from 'react';
import Icon from '@/components/ui/Icon';
import Portrait from '@/components/ui/Portrait';
import TreeView, { type TreeStyle } from '@/components/family/TreeView';
import ConnectFrame, { type ConnectApi } from '@/components/app/ConnectFrame';
import { relate, type TermLocale } from '@/lib/kinship';
import { SAMPLE_GRAPH, SAMPLE_PEOPLE, displayName } from '@/lib/sampleFamily';
import { getDirection } from '@/lib/design/directions';
import { useUiPrefs } from '@/lib/design/prefs';

type Tab = 'tree' | 'directory' | 'relate';
const LOCALES: { id: TermLocale; label: string }[] = [
  { id: 'hi', label: 'Hindi' }, { id: 'pa', label: 'Punjabi' }, { id: 'ta', label: 'Tamil' }, { id: 'en', label: 'English' },
];
const STYLES: { id: TreeStyle; label: string }[] = [
  { id: 'botanical', label: 'Botanical' }, { id: 'radial', label: 'Radial' }, { id: 'generations', label: 'Generations' },
];

export default function FamilyScreen() {
  return <ConnectFrame active="family">{(api) => <Family {...api} />}</ConnectFrame>;
}

function Family({ me }: ConnectApi) {
  const params = useSearchParams();
  const router = useRouter();
  const tab = (['tree', 'directory', 'relate'].includes(params.get('tab') ?? '') ? params.get('tab') : 'tree') as Tab;
  const { prefs } = useUiPrefs();
  const [style, setStyle] = useState<TreeStyle | null>(null);
  const [locale, setLocale] = useState<TermLocale>('hi');
  const treeStyle = style ?? getDirection(prefs.direction).treeStyle;
  const setTab = (t: Tab) => router.replace(`/family?tab=${t}`, { scroll: false });

  return (
    <div className="ui-stack">
      <div className="app-page-head">
        <div><div className="ui-eyebrow">Our family</div><h1 className="ui-display">The Sharma family</h1>
          <p className="ui-muted">{SAMPLE_PEOPLE.length} people across {new Set(SAMPLE_PEOPLE.map((p) => p.country)).size} countries · 4 generations</p></div>
        <label className="app-field" style={{ minWidth: 160 }}><span>Relationship terms</span>
          <select className="ui-input" value={locale} onChange={(e) => setLocale(e.target.value as TermLocale)}>
            {LOCALES.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
          </select>
        </label>
      </div>
      <div className="ui-seg" role="tablist" aria-label="Family views">
        {([['tree', 'Family tree'], ['directory', 'Directory'], ['relate', 'How are we related?']] as [Tab, string][]).map(([id, label]) => (
          <button key={id} role="tab" aria-selected={tab === id} className={tab === id ? 'on' : ''} onClick={() => setTab(id)}>{label}</button>
        ))}
      </div>
      {tab === 'tree' && (
        <>
          <div className="ui-row" style={{ gap: 8, flexWrap: 'wrap' }}>
            <span className="ui-subtle">Style:</span>
            {STYLES.map((s) => (
              <button key={s.id} className={`ui-btn ui-btn-sm ${treeStyle === s.id ? 'ui-btn-primary' : 'ui-btn-ghost'}`} aria-pressed={treeStyle === s.id} onClick={() => setStyle(s.id)}>{s.label}</button>
            ))}
          </div>
          <TreeView graph={SAMPLE_GRAPH} people={SAMPLE_PEOPLE} meId={me} style={treeStyle} locale={locale}
            onOpenProfile={(id) => router.push(`/family/${id}`)} height={620} />
        </>
      )}
      {tab === 'directory' && <Directory me={me} locale={locale} />}
      {tab === 'relate' && <Relate me={me} locale={locale} />}
    </div>
  );
}

function Directory({ me, locale }: { me: string; locale: TermLocale }) {
  const [q, setQ] = useState('');
  const [abroad, setAbroad] = useState(false);
  const rows = useMemo(() => {
    const term = (id: string) => (id === me ? 'You' : relate(SAMPLE_GRAPH, me, id, { locale })?.term ?? '');
    const needle = q.trim().toLowerCase();
    return SAMPLE_PEOPLE
      .filter((p) => !abroad || p.country !== 'India')
      .filter((p) => !needle || [p.name, p.preferredName, p.city, p.country, p.profession, ...p.interests, ...p.languages].filter(Boolean).join(' ').toLowerCase().includes(needle))
      .map((p) => ({ p, term: term(p.id) }));
  }, [q, abroad, me, locale]);
  return (
    <div className="ui-stack">
      <div className="ui-row" style={{ gap: 12, flexWrap: 'wrap' }}>
        <label className="app-field" style={{ flex: 1, minWidth: 220 }}><span>Find someone</span>
          <input className="ui-input" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, city, profession, interest…" />
        </label>
        <label className="ui-row" style={{ gap: 8, alignSelf: 'end', minHeight: 48 }}>
          <input type="checkbox" checked={abroad} onChange={(e) => setAbroad(e.target.checked)} style={{ width: 20, height: 20 }} /> Living outside India
        </label>
      </div>
      <p className="ui-subtle" aria-live="polite">{rows.length} {rows.length === 1 ? 'person' : 'people'}</p>
      <div className="app-grid">
        {rows.map(({ p, term }) => (
          <Link key={p.id} href={`/family/${p.id}`} className="app-person">
            <Portrait person={p} size={52} />
            <div style={{ minWidth: 0 }}>
              <strong>{displayName(p)}</strong>{p.state === 'deceased' && <span className="ui-subtle"> · {p.birthYear}–{p.deathYear}</span>}
              <div className="ui-subtle">{term}{p.city ? ` · ${p.city}, ${p.country}` : ''}</div>
              {p.state === 'unclaimed' && <div className="ui-subtle">Profile not yet claimed</div>}
              {p.state === 'minor' && <div className="ui-subtle">Managed by a parent</div>}
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}

function Relate({ me, locale }: { me: string; locale: TermLocale }) {
  const [a, setA] = useState(me);
  const [b, setB] = useState('anil');
  const r = a !== b ? relate(SAMPLE_GRAPH, a, b, { locale }) : null;
  const name = (id: string) => SAMPLE_PEOPLE.find((p) => p.id === id)!.name.split(' ')[0];
  return (
    <div className="ui-stack">
      <div className="ui-row" style={{ gap: 12, flexWrap: 'wrap', alignItems: 'end' }}>
        {[['From', a, setA], ['To', b, setB]].map(([label, val, set]) => (
          <label key={label as string} className="app-field" style={{ flex: 1, minWidth: 200 }}><span>{label as string}</span>
            <select className="ui-input" value={val as string} onChange={(e) => (set as (v: string) => void)(e.target.value)}>
              {SAMPLE_PEOPLE.map((p) => <option key={p.id} value={p.id}>{p.id === me ? `${p.name} (you)` : p.name}</option>)}
            </select>
          </label>
        ))}
        <button className="ui-btn ui-btn-ghost" onClick={() => { setA(b); setB(a); }} aria-label="Swap people"><Icon name="layers" size={18} />Swap</button>
      </div>
      {a === b ? (
        <p className="ui-muted">Choose two different people.</p>
      ) : !r ? (
        <div className="ui-alert ui-alert-info" role="status">We couldn’t find a confirmed connection between them in this family space.</div>
      ) : (
        <section className="ui-card ui-stack" style={{ padding: 24 }} aria-live="polite">
          <div className="ui-eyebrow">{name(b)} is {name(a)}’s</div>
          <div className="ui-display" style={{ fontSize: 'clamp(2em,6vw,3.2em)', lineHeight: 1 }}>{r.term}</div>
          <p className="ui-muted">{r.explanation}</p>
          <ol className="app-path" aria-label="Relationship path">
            {r.path.flatMap((id, i) => {
              const p = SAMPLE_PEOPLE.find((x) => x.id === id)!;
              const item = <li key={id}><Portrait person={p} size={44} /><span>{p.name.split(' ')[0]}</span></li>;
              return i ? [<li key={`${id}-sep`} aria-hidden="true" className="app-path-sep">→</li>, item] : [item];
            })}
          </ol>
          {r.commonAncestors.length > 0 && <p className="ui-subtle">Closest common ancestor{r.commonAncestors.length > 1 ? 's' : ''}: {r.commonAncestors.map(name).join(' & ')}</p>}
          {r.includesUnverified && <p className="ui-subtle">This path includes a relationship nobody has confirmed yet.</p>}
          <p className="ui-subtle">Terms vary by region and family. Calculated only from relationships your family recorded — never guessed from surnames or places.</p>
        </section>
      )}
    </div>
  );
}
