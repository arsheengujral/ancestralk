'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import Icon from '@/components/ui/Icon';
import ProfileView, { type ProfileExtras } from '@/components/family/ProfileView';
import ConnectFrame, { type ConnectApi } from '@/components/app/ConnectFrame';
import { useFeedback } from '@/components/app/Feedback';
import { SAMPLE_GRAPH, displayName } from '@/lib/sampleFamily';
import { KAMALA } from '@/lib/social/sampleProfile';
import { isBlockedBetween } from '@/lib/social/model';
import * as A from '@/lib/social/store';
import type { SceneKind } from '@/components/ui/Scene';

const COVERS: SceneKind[] = ['chai', 'kitchen', 'diya', 'kite', 'garden'];

export function extrasFor(id: string): ProfileExtras {
  if (id === 'kamala') return { ...KAMALA, cover: 'kitchen' };
  const n = [...id].reduce((s, c) => s + c.charCodeAt(0), 0);
  return { cover: COVERS[n % COVERS.length] };
}

export default function ProfileScreen({ id, active = 'family' }: { id: string; active?: 'family' | 'profile' }) {
  return <ConnectFrame active={active}>{(api) => <Profile api={api} id={id} />}</ConnectFrame>;
}

function Profile({ api, id }: { api: ConnectApi; id: string }) {
  const { state, run, me, people } = api;
  const router = useRouter();
  const fb = useFeedback();
  const person = people[id];
  if (!person) {
    return (
      <div className="ui-card ui-stack" style={{ padding: 24 }}>
        <h1 className="ui-display">We couldn’t find that person</h1>
        <p className="ui-muted">They may have been removed from this family space, or the link is wrong.</p>
        <Link className="ui-btn ui-btn-primary" href="/family?tab=directory">Back to the family directory</Link>
      </div>
    );
  }
  const blocked = isBlockedBetween(A.contextOf(state), me, id);
  const canMessage = id !== me && person.state !== 'deceased' && person.state !== 'minor' && person.state !== 'unclaimed' && !blocked;
  return (
    <div className="ui-stack">
      <div className="ui-row" style={{ justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
        <Link href="/family?tab=directory" className="ui-btn ui-btn-quiet"><Icon name="left" size={18} />Family</Link>
        <div className="ui-row" style={{ gap: 8 }}>
          {canMessage && (
            <button className="ui-btn ui-btn-ghost" onClick={() => {
              let cid = '';
              const err = run((s) => { const r = A.startDirect(s, me, id); cid = r.id; return r.state; });
              if (err) fb.report(err); else router.push(`/messages?c=${cid}`);
            }}><Icon name="message" size={18} />Message {displayName(person)}</button>
          )}
          {blocked && id !== me && (
            <button className="ui-btn ui-btn-ghost" onClick={() => fb.report(run((s) => A.unblock(s, me, id)), 'Unblocked.')}>Unblock</button>
          )}
        </div>
      </div>
      {person.state === 'unclaimed' && (
        <div className="ui-alert ui-alert-info">This profile was added by a relative and hasn’t been claimed by {displayName(person)} yet. They’ll be able to correct or remove anything here once they join.</div>
      )}
      {person.state === 'minor' && (
        <div className="ui-alert ui-alert-info">{displayName(person)} is a child. Their profile is managed by a parent and is visible only inside this family space.</div>
      )}
      <ProfileView person={person} extras={extrasFor(id)} graph={SAMPLE_GRAPH} meId={me} people={people}
        onCelebrate={person.state !== 'deceased' ? () => router.push('/collaborate') : undefined} />
      {fb.node}
    </div>
  );
}
