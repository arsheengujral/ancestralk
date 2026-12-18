'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Icon from '@/components/ui/Icon';
import AppShell, { type NavKey } from '@/components/shell/AppShell';
import PostCard from '@/components/connect/PostCard';
import Composer, { type ComposerDraft } from '@/components/connect/Composer';
import TreeView from '@/components/family/TreeView';
import ProfileView from '@/components/family/ProfileView';
import BookReader from '@/components/book/BookReader';
import Portrait from '@/components/ui/Portrait';
import Scene from '@/components/ui/Scene';
import { HomeAangan, HomeUtsav, HomeNoor } from '@/components/preview/Homes';
import { DIRECTIONS, getDirection } from '@/lib/design/directions';
import { SAMPLE_PEOPLE, SAMPLE_GRAPH, SAMPLE_ME, SAMPLE_FAMILY_NAME, samplePerson } from '@/lib/sampleFamily';
import { samplePosts, sampleContext, SAMPLE_GROUPS, ON_THIS_DAY, UPCOMING } from '@/lib/social/sampleContent';
import { KAMALA, APPRECIATION_BOOK } from '@/lib/social/sampleProfile';
import { feedFor, toggleReaction, vote, type FeedPost } from '@/lib/social/model';

type Screen = 'home' | 'feed' | 'profile' | 'tree' | 'book';
const SCREENS: { id: Screen; label: string }[] = [
  { id: 'home', label: 'Homepage' }, { id: 'feed', label: 'Family feed' }, { id: 'profile', label: 'Member profile' },
  { id: 'tree', label: 'Family tree' }, { id: 'book', label: 'Digital book' },
];

/**
 * Design-direction studio: the same real components rendered in three visual
 * directions so the founder can compare and approve one. Interactions work but
 * nothing here is saved (clearly labelled).
 */
export default function PreviewStudio() {
  // Sample timestamps are relative to "now" in the browser: render client-side only.
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  if (!mounted) return <div className="pv-root" aria-busy="true" />;
  return <Studio />;
}

function Studio() {
  const params = useSearchParams();
  const router = useRouter();
  const d = getDirection(params.get('d'));
  const screen = (SCREENS.find((s) => s.id === params.get('s'))?.id ?? 'home') as Screen;
  const defaultMode = d.id === 'noor' ? 'dark' : 'light';
  const [modeOverride, setMode] = useState<Record<string, 'light' | 'dark'>>({});
  const mode = modeOverride[d.id] ?? defaultMode;
  const [large, setLarge] = useState(false);
  const [posts, setPosts] = useState<FeedPost[]>(() => samplePosts());
  const ctx = useMemo(() => sampleContext(), []);
  const people = useMemo(() => Object.fromEntries(SAMPLE_PEOPLE.map((p) => [p.id, p])), []);
  const me = SAMPLE_ME;

  const set = (next: Partial<{ d: string; s: string }>) => {
    const q = new URLSearchParams(params.toString());
    Object.entries(next).forEach(([k, v]) => v && q.set(k, v));
    router.replace(`/preview?${q.toString()}`, { scroll: false });
  };
  const go = (s: Screen) => set({ s });
  const nav = (k: NavKey) => go(k === 'home' ? 'feed' : k === 'family' ? 'tree' : k === 'profile' ? 'profile' : 'feed');
  const update = (id: string, fn: (p: FeedPost) => FeedPost) => setPosts((ps) => ps.map((p) => (p.id === id ? fn(p) : p)));

  function addPost(dr: ComposerDraft) {
    const now = new Date().toISOString();
    setPosts((ps) => [{
      id: `pv-${Date.now()}`, authorId: me, kind: dr.kind, body: dr.body, audience: dr.audience, groupId: dr.groupId,
      audienceMembers: dr.audienceMembers, photos: dr.photos, createdAt: now, scheduledFor: dr.scheduledFor,
      expiresAt: dr.expiresIn24h ? new Date(Date.now() + 864e5).toISOString() : undefined, pinned: dr.pinned,
      poll: dr.poll?.map((label, i) => ({ id: `o${i}`, label, voters: [] })), reactions: {}, comments: [],
    }, ...ps]);
  }

  const tree = d.treeStyle;
  const bookTheme = d.id === 'aangan' ? 'classic' : d.id === 'utsav' ? 'magazine' : 'cinematic';

  const feed = (
    <div className="pv-feed">
      <div className="pv-feed-main ui-stack">
        <div className="pv-greet">
          <div className="ui-eyebrow">Thursday · {SAMPLE_FAMILY_NAME}</div>
          <h1 className="ui-display" style={{ fontSize: 'clamp(1.8em,4vw,2.6em)' }}>Good afternoon, Arjun</h1>
        </div>
        <div className="pv-stories" aria-label="24-hour updates">
          {['arjun', 'priya', 'kamala', 'rohan', 'anil', 'meera'].map((id, i) => (
            <div key={id} className="pv-story"><Portrait person={samplePerson(id)!} size={60} ring={i < 3} /><span>{id === me ? 'You' : samplePerson(id)!.preferredName ?? samplePerson(id)!.name.split(' ')[0]}</span></div>
          ))}
        </div>
        <Composer viewer={people[me]} people={SAMPLE_PEOPLE} groups={SAMPLE_GROUPS} isAdmin onSubmit={addPost} />
        {feedFor(posts, me, ctx).map((p) => (
          <PostCard key={p.id} post={p} viewerId={me} people={people} isAdmin
            groupName={SAMPLE_GROUPS.find((g) => g.id === p.groupId)?.name}
            actions={{
              onReact: (k) => update(p.id, (x) => toggleReaction(x, me, k)),
              onVote: (o) => update(p.id, (x) => vote(x, me, o)),
              onComment: (body, parentId) => update(p.id, (x) => ({ ...x, comments: [...x.comments, { id: `c${Date.now()}`, authorId: me, body, parentId, createdAt: new Date().toISOString() }] })),
            }} />
        ))}
      </div>
      <aside className="pv-feed-side ui-stack">
        <section className="ui-card pv-side-card pv-otd">
          <div className="pv-otd-art"><Scene kind={ON_THIS_DAY.scene} rounded={false} /></div>
          <div style={{ padding: 16 }}><div className="ui-eyebrow">On this day · {ON_THIS_DAY.year}</div><p style={{ marginTop: 6 }}>{ON_THIS_DAY.text}</p></div>
        </section>
        <section className="ui-card pv-side-card" style={{ padding: 16 }}>
          <div className="ui-eyebrow" style={{ marginBottom: 10 }}>Coming up</div>
          {UPCOMING.map((u) => (
            <div key={u.id} className="ui-row" style={{ padding: '8px 0' }}>
              <span className="pv-cal"><Icon name={u.kind === 'birthday' ? 'cake' : u.kind === 'anniversary' ? 'heart' : 'calendar'} size={18} /></span>
              <div><strong style={{ fontSize: '.95em' }}>{u.label}</strong><div className="ui-subtle">{u.when}</div></div>
            </div>
          ))}
          <button className="ui-btn ui-btn-primary" style={{ width: '100%', marginTop: 8 }} onClick={() => go('book')}><Icon name="gift" size={18} />Make Mummy a birthday book</button>
        </section>
      </aside>
    </div>
  );

  const appScreens: Record<Exclude<Screen, 'home'>, React.ReactNode> = {
    feed,
    profile: (
      <ProfileView person={samplePerson('kamala')!} extras={{ ...KAMALA, cover: 'kitchen' }} graph={SAMPLE_GRAPH} meId={me} people={people} onCelebrate={() => go('book')} />
    ),
    tree: (
      <div className="ui-stack">
        <div><div className="ui-eyebrow">Our family · {tree} style</div><h1 className="ui-display" style={{ fontSize: '2.2em' }}>The Sharma family tree</h1>
          <p className="ui-muted">Tap anyone to see exactly how you’re related — in Hindi kinship terms, with the path drawn for you.</p></div>
        <TreeView graph={SAMPLE_GRAPH} people={SAMPLE_PEOPLE} meId={me} style={tree} onOpenProfile={() => go('profile')} height={620} />
      </div>
    ),
    book: (
      <div className="pv-book">
        <div><div className="ui-eyebrow">Legacy studio · appreciation book</div><h1 className="ui-display" style={{ fontSize: '2.2em' }}>{APPRECIATION_BOOK.title}</h1>
          <p className="ui-muted">Use ← → keys, swipe, or the controls. Read-aloud uses your device’s voice.</p></div>
        <BookReader title={APPRECIATION_BOOK.title} subtitle={APPRECIATION_BOOK.subtitle} recipient={samplePerson('kamala')!}
          pages={APPRECIATION_BOOK.pages} timeline={KAMALA.timeline} theme={bookTheme} />
      </div>
    ),
  };

  return (
    <div className="pv-root">
      <div className="pv-bar" role="region" aria-label="Design preview controls">
        <div className="pv-bar-row">
          <strong className="pv-bar-title">Design directions</strong>
          <div className="pv-seg" role="radiogroup" aria-label="Direction">
            {DIRECTIONS.map((x) => (
              <button key={x.id} role="radio" aria-checked={x.id === d.id} className={x.id === d.id ? 'on' : ''} onClick={() => set({ d: x.id })}>{x.name}</button>
            ))}
          </div>
          <div className="pv-seg" role="radiogroup" aria-label="Screen">
            {SCREENS.map((s) => (
              <button key={s.id} role="radio" aria-checked={s.id === screen} className={s.id === screen ? 'on' : ''} onClick={() => go(s.id)}>{s.label}</button>
            ))}
          </div>
          <button className="pv-tog" onClick={() => setMode((m) => ({ ...m, [d.id]: mode === 'dark' ? 'light' : 'dark' }))} aria-pressed={mode === 'dark'}>
            <Icon name={mode === 'dark' ? 'sun' : 'moon'} size={16} />{mode === 'dark' ? 'Light' : 'Dark'}
          </button>
          <button className="pv-tog" onClick={() => setLarge((v) => !v)} aria-pressed={large}>A<span style={{ fontSize: '1.3em' }}>A</span> Large text</button>
        </div>
        <p className="pv-bar-note"><strong>{d.name}</strong> — {d.meaning}. {d.oneLiner} <span className="pv-sim">Preview · fictional family · changes are not saved</span></p>
      </div>

      <div className="ui pv-frame" data-direction={d.id} data-mode={mode} data-text={large ? 'large' : undefined}>
        {screen === 'home' ? (
          d.id === 'aangan' ? <HomeAangan go={go} /> : d.id === 'utsav' ? <HomeUtsav go={go} /> : <HomeNoor go={go} />
        ) : (
          <AppShell active={screen === 'tree' ? 'family' : screen === 'profile' ? 'profile' : 'home'} familyName={SAMPLE_FAMILY_NAME}
            families={[SAMPLE_FAMILY_NAME, 'Nair family (Meera’s side)']} onNavigate={nav} unread={2}>
            {appScreens[screen]}
          </AppShell>
        )}
      </div>
    </div>
  );
}
