'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import Icon from '@/components/ui/Icon';
import Portrait from '@/components/ui/Portrait';
import ConnectFrame, { type ConnectApi } from '@/components/app/ConnectFrame';
import { searchFamily } from '@/lib/social/search';
import { displayName } from '@/lib/sampleFamily';
import { relativeTime } from '@/lib/social/model';

export default function SearchScreen() {
  return <ConnectFrame active="home">{(api) => <Search {...api} />}</ConnectFrame>;
}

function Search({ state, me, people }: ConnectApi) {
  const params = useSearchParams();
  const router = useRouter();
  const q = params.get('q') ?? '';
  const [text, setText] = useState(q);
  const r = searchFamily(state, me, Object.values(people), q);
  const total = r.people.length + r.posts.length + r.messages.length;
  const snippet = (s: string) => (s.length > 160 ? `${s.slice(0, 157)}…` : s);
  return (
    <div className="ui-stack" style={{ maxWidth: 820 }}>
      <h1 className="ui-display" style={{ fontSize: '2em' }}>Search your family</h1>
      <form role="search" className="ui-row" style={{ gap: 8 }} onSubmit={(e) => { e.preventDefault(); router.replace(`/search?q=${encodeURIComponent(text)}`); }}>
        <label htmlFor="q" className="ui-sr">Search</label>
        <input id="q" className="ui-input" style={{ flex: 1 }} value={text} onChange={(e) => setText(e.target.value)} placeholder="Try “achaar”, “London” or “Rohan”" autoFocus />
        <button className="ui-btn ui-btn-primary" type="submit"><Icon name="search" size={18} />Search</button>
      </form>
      <p className="ui-subtle">Searches people, posts you can see and your own conversations — nothing private to others.</p>
      {q.trim().length >= 2 && <p aria-live="polite"><strong>{total}</strong> result{total === 1 ? '' : 's'} for “{q}”</p>}
      {r.people.length > 0 && (
        <section className="ui-stack"><h2 className="ui-eyebrow">People</h2>
          <div className="app-grid">{r.people.map((id) => (
            <Link key={id} href={`/family/${id}`} className="app-person"><Portrait person={people[id]} size={44} /><span><strong>{displayName(people[id])}</strong><div className="ui-subtle">{people[id].city}, {people[id].country}</div></span></Link>
          ))}</div>
        </section>
      )}
      {r.posts.length > 0 && (
        <section className="ui-stack"><h2 className="ui-eyebrow">Posts</h2>
          {r.posts.map((id) => { const p = state.posts.find((x) => x.id === id)!; return (
            <Link key={id} href="/feed" className="app-person"><Portrait person={people[p.authorId]} size={40} /><span><strong>{displayName(people[p.authorId])}</strong> · <span className="ui-subtle">{relativeTime(p.createdAt)}</span><div>{snippet(p.body)}</div></span></Link>
          ); })}
        </section>
      )}
      {r.messages.length > 0 && (
        <section className="ui-stack"><h2 className="ui-eyebrow">Messages</h2>
          {r.messages.map(({ conversationId, messageId }) => { const m = state.messages.find((x) => x.id === messageId)!; return (
            <Link key={messageId} href={`/messages?c=${conversationId}`} className="app-person"><Portrait person={people[m.authorId]} size={40} /><span><strong>{displayName(people[m.authorId])}</strong><div>{snippet(m.body)}</div></span></Link>
          ); })}
        </section>
      )}
    </div>
  );
}
