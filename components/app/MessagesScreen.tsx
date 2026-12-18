'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import Icon from '@/components/ui/Icon';
import Portrait from '@/components/ui/Portrait';
import ConnectFrame, { type ConnectApi } from '@/components/app/ConnectFrame';
import { TextDialog, useFeedback } from '@/components/app/Feedback';
import { relativeTime } from '@/lib/social/model';
import * as A from '@/lib/social/store';
import { displayName } from '@/lib/sampleFamily';

export default function MessagesScreen() {
  return <ConnectFrame active="messages">{(api) => <Messages {...api} />}</ConnectFrame>;
}

function Messages({ state, run, me, people }: ConnectApi) {
  const params = useSearchParams();
  const router = useRouter();
  const fb = useFeedback();
  const convs = A.conversationsFor(state, me);
  const openId = params.get('c');
  const open = convs.find((c) => c.id === openId) ?? null;
  const [newChat, setNewChat] = useState(false);
  const [search, setSearch] = useState('');
  const [reporting, setReporting] = useState<string | null>(null);
  const select = (id: string | null) => router.replace(id ? `/messages?c=${id}` : '/messages', { scroll: false });

  // Opening a conversation marks it read.
  useEffect(() => {
    if (open) run((s) => A.markRead(s, me, open.id));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open?.id]);

  const title = (c: A.Conversation) => c.title ?? c.members.filter((m) => m !== me).map((m) => displayName(people[m])).join(', ');
  const unreadIn = (c: A.Conversation) => {
    const since = c.lastRead[me] ? Date.parse(c.lastRead[me]) : 0;
    return state.messages.filter((m) => m.conversationId === c.id && m.authorId !== me && !m.deletedAt && Date.parse(m.createdAt) > since).length;
  };
  const needle = search.trim().toLowerCase();
  const shown = needle
    ? convs.filter((c) => title(c).toLowerCase().includes(needle) || A.messagesIn(state, me, c.id).some((m) => m.body.toLowerCase().includes(needle)))
    : convs;

  return (
    <div className="ui-stack">
      <div className="app-page-head">
        <div><div className="ui-eyebrow">Messages</div><h1 className="ui-display">Family conversations</h1></div>
        <p className="ui-subtle" style={{ maxWidth: 420 }}>Only the people in a conversation can open it in the app. Messages are <strong>not end-to-end encrypted</strong>.</p>
      </div>
      <div className="msg" data-open={open ? '1' : '0'}>
        <div className="msg-list" aria-label="Conversations">
          <div className="msg-list-head">
            <strong>Chats</strong>
            <button className="ui-btn ui-btn-primary ui-btn-sm" onClick={() => setNewChat(true)}><Icon name="plus" size={16} />New</button>
          </div>
          <label className="sh-search" style={{ margin: 10 }}>
            <Icon name="search" size={16} /><span className="ui-sr">Search your conversations</span>
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search your chats" />
          </label>
          {shown.length === 0 && <p className="ui-subtle" style={{ padding: 16 }}>{needle ? 'No chats match.' : 'No conversations yet.'}</p>}
          {shown.map((c) => {
            const msgs = A.messagesIn(state, me, c.id);
            const last = msgs[msgs.length - 1];
            const n = unreadIn(c);
            const other = c.kind === 'direct' ? people[c.members.find((m) => m !== me)!] : undefined;
            return (
              <button key={c.id} className={`msg-item${open?.id === c.id ? ' on' : ''}`} onClick={() => select(c.id)} aria-current={open?.id === c.id}>
                {other ? <Portrait person={other} size={44} /> : <span className="app-tile-icon"><Icon name="users" size={20} /></span>}
                <span className="msg-item-text">
                  <strong>{title(c)}</strong>
                  <span>{last ? (last.deletedAt ? 'Message deleted' : `${last.authorId === me ? 'You: ' : ''}${last.body || 'Photo'}`) : 'No messages yet'}</span>
                </span>
                {c.mutedUntil[me] && Date.parse(c.mutedUntil[me]) > Date.now() && <Icon name="mute" size={16} />}
                {n > 0 && <span className="msg-unread" aria-label={`${n} unread`}>{n}</span>}
              </button>
            );
          })}
        </div>
        <div className="msg-thread">
          {open ? (
            <Thread key={open.id} c={open} api={{ state, run, me, people }} title={title(open)} onBack={() => select(null)}
              onError={(e) => fb.report(e)} onReport={(mid) => setReporting(mid)} onLeft={() => select(null)} />
          ) : (
            <div style={{ display: 'grid', placeItems: 'center', flex: 1, padding: 24 }}><p className="ui-muted">Choose a conversation, or start a new one.</p></div>
          )}
        </div>
      </div>
      {newChat && <NewChat api={{ state, run, me, people }} onClose={() => setNewChat(false)} onCreated={(id) => { setNewChat(false); select(id); }} />}
      {reporting && (
        <TextDialog title="Report this message" label="What’s wrong?" confirm="Send report" hint="Your family admins will see the report and this message only."
          onClose={() => setReporting(null)}
          onSubmit={(t) => { const err = run((s) => A.report(s, me, 'message', reporting, t)); if (!err) fb.report(null, 'Report sent.'); return err; }} />
      )}
      {fb.node}
    </div>
  );
}

function Thread({ c, api, title, onBack, onError, onReport, onLeft }: {
  c: A.Conversation; api: ConnectApi; title: string; onBack: () => void; onError: (e: string | null) => void; onReport: (id: string) => void; onLeft: () => void;
}) {
  const { state, run, me, people } = api;
  const [text, setText] = useState('');
  const [photo, setPhoto] = useState<string | undefined>();
  const [menu, setMenu] = useState(false);
  const body = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const msgs = A.messagesIn(state, me, c.id);
  useEffect(() => { body.current?.scrollTo({ top: body.current.scrollHeight }); }, [msgs.length]);
  const muted = c.mutedUntil[me] && Date.parse(c.mutedUntil[me]) > Date.now();
  const other = c.kind === 'direct' ? c.members.find((m) => m !== me) : undefined;

  const send = (e?: React.FormEvent) => {
    e?.preventDefault();
    const err = run((s) => A.sendMessage(s, me, c.id, text, photo));
    if (err) onError(err); else { setText(''); setPhoto(undefined); }
  };

  async function pickPhoto(f: File | undefined) {
    if (!f) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(f.type)) return onError('Use a JPG, PNG or WebP photo.');
    if (f.size > 5 * 1024 * 1024) return onError('Photos in messages can be up to 5 MB.');
    const url = await new Promise<string>((res) => { const r = new FileReader(); r.onload = () => res(String(r.result)); r.readAsDataURL(f); });
    const img = await new Promise<HTMLImageElement>((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
    const scale = Math.min(1, 1200 / Math.max(img.width, img.height));
    const cv = document.createElement('canvas'); cv.width = Math.round(img.width * scale); cv.height = Math.round(img.height * scale);
    cv.getContext('2d')!.drawImage(img, 0, 0, cv.width, cv.height);
    setPhoto(cv.toDataURL('image/jpeg', 0.82));
  }

  return (
    <>
      <div className="msg-thread-head">
        <button className="ui-btn ui-btn-quiet ui-icon-btn msg-back" onClick={onBack} aria-label="Back to chats"><Icon name="left" /></button>
        {other ? <Portrait person={people[other]} size={36} /> : <span className="app-tile-icon" style={{ width: 36, height: 36 }}><Icon name="users" size={18} /></span>}
        <div style={{ flex: 1, minWidth: 0 }}>
          <strong>{title}</strong>
          {c.kind === 'group' && <div className="ui-subtle">{c.members.length} members{c.admins.includes(me) ? ' · you’re an admin' : ''}</div>}
        </div>
        <div style={{ position: 'relative' }}>
          <button className="ui-btn ui-btn-quiet ui-icon-btn" aria-label="Conversation settings" aria-expanded={menu} onClick={() => setMenu((v) => !v)}><Icon name="settings" /></button>
          {menu && (
            <div className="cx-menu ui-card" role="menu">
              {muted
                ? <button role="menuitem" onClick={() => { onError(run((s) => A.setConversationMute(s, me, c.id, null))); setMenu(false); }}><Icon name="bell" size={16} />Unmute notifications</button>
                : <button role="menuitem" onClick={() => { onError(run((s) => A.setConversationMute(s, me, c.id, 24 * 7))); setMenu(false); }}><Icon name="mute" size={16} />Mute for a week</button>}
              <button role="menuitem" onClick={() => { onError(run((s) => A.setReadReceipts(s, me, c.id, !c.readReceipts[me]))); setMenu(false); }}>
                <Icon name="eye" size={16} />{c.readReceipts[me] ? 'Turn off read receipts' : 'Share read receipts'}
              </button>
              {other && <button role="menuitem" className="cx-danger" onClick={() => {
                if (window.confirm(`Block ${displayName(people[other])}? Neither of you will be able to message the other.`)) { onError(run((s) => A.block(s, me, other))); }
                setMenu(false);
              }}><Icon name="ban" size={16} />Block {displayName(people[other])}</button>}
              {c.kind === 'group' && <button role="menuitem" className="cx-danger" onClick={() => {
                if (window.confirm('Leave this group? You won’t see new messages.')) { onError(run((s) => A.leaveConversation(s, me, c.id))); onLeft(); }
                setMenu(false);
              }}><Icon name="x" size={16} />Leave group</button>}
            </div>
          )}
        </div>
      </div>
      <div className="msg-body" ref={body} aria-live="polite">
        {msgs.length === 0 && <p className="ui-subtle" style={{ textAlign: 'center' }}>Say hello 👋</p>}
        {msgs.map((m) => {
          const mine = m.authorId === me;
          const seen = mine ? A.seenBy(c, me, m) : [];
          return (
            <div key={m.id} className={`msg-bubble${mine ? ' mine' : ''}${m.deletedAt ? ' deleted' : ''}`}>
              {!mine && c.kind === 'group' && <div style={{ fontWeight: 700, fontSize: '.85em' }}>{displayName(people[m.authorId])}</div>}
              {m.deletedAt ? 'This message was deleted.' : (
                <>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {m.photo && <img src={m.photo} alt="Photo shared in the conversation" />}
                  {m.body}
                </>
              )}
              <div className="msg-meta">
                <span>{relativeTime(m.createdAt)}</span>
                {seen.length > 0 && <span>Seen by {seen.map((x) => displayName(people[x])).join(', ')}</span>}
                {mine && !m.deletedAt && <button onClick={() => { if (window.confirm('Delete this message for everyone?')) onError(run((s) => A.deleteMessage(s, me, m.id))); }}>Delete</button>}
                {!mine && !m.deletedAt && <button onClick={() => onReport(m.id)}>Report</button>}
              </div>
            </div>
          );
        })}
      </div>
      {other && A.contextOf(state).blocks.some(([a, b]) => (a === me && b === other) || (a === other && b === me)) ? (
        <div className="ui-alert ui-alert-info" style={{ margin: 12 }}>You can’t message each other while one of you has blocked the other.</div>
      ) : (
        <form className="msg-compose" onSubmit={send}>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={(e) => { pickPhoto(e.target.files?.[0]); e.target.value = ''; }} />
          <button type="button" className="ui-btn ui-btn-quiet ui-icon-btn" aria-label="Add a photo" onClick={() => fileRef.current?.click()}><Icon name="image" /></button>
          <div style={{ flex: 1, display: 'grid', gap: 6 }}>
            {photo && (
              <div className="ui-row" style={{ gap: 8 }}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={photo} alt="Photo to send" style={{ height: 56, borderRadius: 8 }} />
                <button type="button" className="ui-btn ui-btn-quiet ui-btn-sm" onClick={() => setPhoto(undefined)}>Remove</button>
              </div>
            )}
            <label htmlFor="msg-text" className="ui-sr">Message</label>
            <textarea id="msg-text" className="ui-input" rows={1} value={text} placeholder={`Message ${title}`} onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }} />
          </div>
          <button className="ui-btn ui-btn-primary ui-icon-btn" aria-label="Send" type="submit"><Icon name="send" /></button>
        </form>
      )}
    </>
  );
}

function NewChat({ api, onClose, onCreated }: { api: ConnectApi; onClose: () => void; onCreated: (id: string) => void }) {
  const { run, me, people } = api;
  const [picked, setPicked] = useState<string[]>([]);
  const [name, setName] = useState('');
  const [err, setErr] = useState<string | null>(null);
  const candidates = Object.values(people).filter((p) => p.id !== me && p.state === 'claimed');
  const create = () => {
    let id = '';
    const e = picked.length === 1
      ? run((s) => { const r = A.startDirect(s, me, picked[0]); id = r.id; return r.state; })
      : run((s) => { const r = A.createGroupChat(s, me, name, picked); id = r.id; return r.state; });
    if (e) setErr(e); else onCreated(id);
  };
  return (
    <div className="app-modal" role="presentation" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="ui-card app-modal-card ui-stack" role="dialog" aria-modal="true" aria-labelledby="nc-title">
        <h2 id="nc-title" className="ui-display" style={{ fontSize: '1.5em' }}>New conversation</h2>
        <p className="ui-muted">Pick one person for a private chat, or several for a group. Only family members who have joined can be messaged.</p>
        <div className="ui-stack" style={{ maxHeight: 280, overflowY: 'auto', gap: 4 }}>
          {candidates.map((p) => (
            <label key={p.id} className="ui-row" style={{ gap: 10, padding: '6px 4px' }}>
              <input type="checkbox" checked={picked.includes(p.id)} style={{ width: 20, height: 20 }}
                onChange={(e) => setPicked((x) => (e.target.checked ? [...x, p.id] : x.filter((y) => y !== p.id)))} />
              <Portrait person={p} size={32} />{p.name}
            </label>
          ))}
        </div>
        {picked.length > 1 && (
          <label className="app-field"><span>Group name</span>
            <input className="ui-input" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Cousins abroad" />
          </label>
        )}
        {err && <div className="ui-alert ui-alert-error" role="alert">{err}</div>}
        <div className="ui-row" style={{ justifyContent: 'flex-end', gap: 8 }}>
          <button className="ui-btn ui-btn-ghost" onClick={onClose}>Cancel</button>
          <button className="ui-btn ui-btn-primary" disabled={!picked.length} onClick={create}>{picked.length > 1 ? 'Create group' : 'Start chat'}</button>
        </div>
      </div>
    </div>
  );
}
