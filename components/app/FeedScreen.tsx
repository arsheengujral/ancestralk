'use client';

import Link from 'next/link';
import { useState } from 'react';
import Icon from '@/components/ui/Icon';
import Portrait from '@/components/ui/Portrait';
import Scene, { hasScenePhoto } from '@/components/ui/Scene';
import PostCard from '@/components/connect/PostCard';
import Composer from '@/components/connect/Composer';
import ConnectFrame, { type ConnectApi } from '@/components/app/ConnectFrame';
import { TextDialog, useFeedback } from '@/components/app/Feedback';
import { feedFor, type FeedPost } from '@/lib/social/model';
import * as A from '@/lib/social/store';
import { ON_THIS_DAY, UPCOMING } from '@/lib/social/sampleContent';
import { displayName } from '@/lib/sampleFamily';

type Filter = 'all' | 'saved' | 'memories';

export default function FeedScreen() {
  return <ConnectFrame active="home">{(api) => <Feed {...api} />}</ConnectFrame>;
}

function Feed({ state, run, me, people }: ConnectApi) {
  const [filter, setFilter] = useState<Filter>('all');
  const [reporting, setReporting] = useState<FeedPost | null>(null);
  const fb = useFeedback();
  const ctx = A.contextOf(state);
  const saved = new Set(state.saved[me] ?? []);
  const isAdmin = state.admins.includes(me);
  let posts = feedFor(state.posts, me, ctx);
  if (filter === 'saved') posts = posts.filter((p) => saved.has(p.id));
  if (filter === 'memories') posts = posts.filter((p) => p.isMemory);
  const myGroups = state.groups.filter((g) => g.members.includes(me));
  const hour = new Date().getHours();
  const greet = hour < 12 ? 'Good morning' : hour < 17 ? 'Good afternoon' : 'Good evening';
  const meP = people[me];

  return (
    <div className="pv-feed">
      <div className="pv-feed-main ui-stack">
        <div className="pv-greet">
          <div className="ui-eyebrow">{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}</div>
          <h1 className="ui-display" style={{ fontSize: 'clamp(1.8em,4vw,2.6em)' }}>{greet}, {meP.name.split(' ')[0]}</h1>
        </div>
        <Composer viewer={meP} people={Object.values(people).filter((p) => p.state !== 'deceased' && p.state !== 'minor')} groups={myGroups} isAdmin={isAdmin}
          onSubmit={(d) => {
            const err = run((s) => A.addPost(s, me, d));
            if (err) throw new Error(err);
            fb.report(null, d.scheduledFor ? 'Scheduled. Only you can see it until then.' : 'Shared.');
          }} />
        <div className="ui-seg" role="tablist" aria-label="Feed filter">
          {(['all', 'saved', 'memories'] as Filter[]).map((f) => (
            <button key={f} role="tab" aria-selected={filter === f} className={filter === f ? 'on' : ''} onClick={() => setFilter(f)}>
              {f === 'all' ? 'Everything' : f === 'saved' ? `Saved (${saved.size})` : 'Memories'}
            </button>
          ))}
        </div>
        {posts.length === 0 && (
          <div className="ui-card" style={{ padding: 24, textAlign: 'center' }}>
            <p className="ui-muted">{filter === 'saved' ? 'Nothing saved yet. Use “Save” on any post to keep it here.' : filter === 'memories' ? 'No memories yet. Use “Keep as a memory” on your own posts.' : 'No posts yet. Share the first one!'}</p>
          </div>
        )}
        {posts.map((p) => {
          const id = p.id;
          const act = (fn: (s: A.SocialState) => A.SocialState, ok?: string) => fb.report(run(fn), ok);
          return (
            <PostCard key={id} post={p} viewerId={me} people={people} isAdmin={isAdmin} saved={saved.has(id)}
              groupName={state.groups.find((g) => g.id === p.groupId)?.name}
              actions={{
                onReact: (k) => act((s) => A.react(s, me, id, k)),
                onVote: (o) => act((s) => A.votePoll(s, me, id, o)),
                onComment: (body, parentId) => act((s) => A.comment(s, me, id, body, parentId)),
                onEdit: (body) => act((s) => A.editPost(s, me, id, body), 'Post updated.'),
                onDelete: () => { if (window.confirm('Delete this post for everyone?')) act((s) => A.deletePost(s, me, id), 'Post deleted.'); },
                onToggleSave: () => act((s) => A.toggleSave(s, me, id)),
                onTogglePin: isAdmin ? () => act((s) => A.togglePin(s, me, id)) : undefined,
                onMakeMemory: p.authorId === me && !p.isMemory ? () => act((s) => A.makeMemory(s, me, id), 'Kept as a permanent memory.') : undefined,
                onMuteAuthor: p.authorId !== me ? () => act((s) => A.mute(s, me, p.authorId), `You won’t see ${displayName(people[p.authorId])}’s posts in your feed. Undo in Profile → Privacy.`) : undefined,
                onBlockAuthor: p.authorId !== me ? () => {
                  if (window.confirm(`Block ${displayName(people[p.authorId])}? You won’t see each other’s posts, comments or messages. They aren’t told.`)) {
                    act((s) => A.block(s, me, p.authorId), 'Blocked. Undo any time in Profile → Privacy.');
                  }
                } : undefined,
                onReport: p.authorId !== me ? () => setReporting(p) : undefined,
                onRemoveMyTag: p.tags?.includes(me) ? () => act((s) => A.removeMyTag(s, me, id), 'Your tag was removed.') : undefined,
              }} />
          );
        })}
      </div>
      <aside className="pv-feed-side ui-stack">
        <section className="ui-card pv-side-card pv-otd">
          {hasScenePhoto(ON_THIS_DAY.scene) && <div className="pv-otd-art"><Scene kind={ON_THIS_DAY.scene} rounded={false} /></div>}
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
          <Link className="ui-btn ui-btn-primary" style={{ width: '100%', marginTop: 8 }} href="/collaborate"><Icon name="gift" size={18} />Plan a group celebration</Link>
        </section>
        <section className="ui-card pv-side-card" style={{ padding: 16 }}>
          <div className="ui-eyebrow" style={{ marginBottom: 10 }}>Your groups</div>
          {myGroups.map((g) => (
            <div key={g.id} className="ui-row" style={{ padding: '6px 0', gap: 10 }}>
              <span style={{ display: 'flex' }}>{g.members.slice(0, 3).map((m) => <span key={m} style={{ marginLeft: -6 }}><Portrait person={people[m]} size={28} /></span>)}</span>
              <span>{g.name}</span>
            </div>
          ))}
        </section>
      </aside>
      {reporting && (
        <TextDialog title="Report this post" label="What’s wrong?" confirm="Send report"
          hint="Reports go to your family admins. The author isn’t told who reported it."
          onClose={() => setReporting(null)}
          onSubmit={(t) => { const err = run((s) => A.report(s, me, 'post', reporting.id, t)); if (!err) fb.report(null, 'Thanks — your family admins will review it.'); return err; }} />
      )}
      {fb.node}
    </div>
  );
}
