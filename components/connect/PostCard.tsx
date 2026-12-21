'use client';

import { useState } from 'react';
import Icon from '@/components/ui/Icon';
import Portrait from '@/components/ui/Portrait';
import Scene, { hasScenePhoto } from '@/components/ui/Scene';
import {
  REACTIONS, reactionSummary, threadComments, relativeTime,
  type FeedPost, type ReactionKind,
} from '@/lib/social/model';

export interface Person {
  id: string;
  name: string;
  preferredName?: string;
  gender?: 'female' | 'male' | 'nonbinary';
  birthYear?: number;
  hue?: number;
  photoUrl?: string | null;
}

export interface PostActions {
  onReact?: (kind: ReactionKind) => void;
  onComment?: (body: string, parentId?: string) => void;
  onVote?: (optionId: string) => void;
  onEdit?: (body: string) => void;
  onDelete?: () => void;
  onToggleSave?: () => void;
  onTogglePin?: () => void;
  onMakeMemory?: () => void;
  onMuteAuthor?: () => void;
  onBlockAuthor?: () => void;
  onReport?: () => void;
  onRemoveMyTag?: () => void;
}

export function PersonAvatar({ person, size = 44 }: { person?: Person; size?: number }) {
  if (!person) return <span className="ui-avatar" style={{ width: size, height: size }} />;
  if (person.photoUrl) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={person.photoUrl} alt="" width={size} height={size} className="ui-avatar" style={{ objectFit: 'cover' }} />;
  }
  return <Portrait person={person} size={size} label={`Portrait of ${person.name}`} />;
}

const KIND_LABEL: Partial<Record<FeedPost['kind'], { icon: string; text: string }>> = {
  announcement: { icon: 'pin', text: 'Announcement' },
  achievement: { icon: 'sparkle', text: 'Achievement' },
  milestone: { icon: 'cake', text: 'Milestone' },
  voice: { icon: 'mic', text: 'Voice note' },
  poll: { icon: 'poll', text: 'Poll' },
  update24h: { icon: 'clock', text: '24-hour update' },
};

export default function PostCard({
  post, viewerId, people, groupName, saved, isAdmin, actions = {}, now = Date.now(),
}: {
  post: FeedPost;
  viewerId: string;
  people: Record<string, Person>;
  groupName?: string;
  saved?: boolean;
  isAdmin?: boolean;
  actions?: PostActions;
  now?: number;
}) {
  const author = people[post.authorId];
  const [showPicker, setShowPicker] = useState(false);
  const [menu, setMenu] = useState(false);
  const [commentText, setCommentText] = useState('');
  const [replyTo, setReplyTo] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const [editText, setEditText] = useState(post.body);
  const [showTranslation, setShowTranslation] = useState(false);
  const [open, setOpen] = useState(false);
  const threads = threadComments(post.comments);
  const visibleThreads = open ? threads : threads.slice(-1);
  const photoScenes = (post.scenes ?? []).filter(hasScenePhoto);
  const mine = post.reactions[viewerId];
  const summary = reactionSummary(post);
  const total = Object.keys(post.reactions).length;
  const label = KIND_LABEL[post.kind];
  const totalVotes = post.poll?.reduce((n, o) => n + o.voters.length, 0) ?? 0;
  const isAuthor = post.authorId === viewerId;
  const taggedMe = post.tags?.some((t) => t === viewerId) && !post.removedTags?.includes(viewerId);

  function submitComment(e: React.FormEvent) {
    e.preventDefault();
    const body = commentText.trim();
    if (!body || !actions.onComment) return;
    actions.onComment(body, replyTo ?? undefined);
    setCommentText('');
    setReplyTo(null);
  }

  const audienceText =
    post.audience === 'family' ? 'Whole family'
      : post.audience === 'group' ? (groupName ?? 'Group')
        : post.audience === 'members' ? 'Selected people' : 'Only me';

  return (
    <article className="ui-card cx-post ui-rise" aria-labelledby={`post-${post.id}-author`} data-testid="post">
      {post.pinned && (
        <div className="cx-pinned"><Icon name="pin" size={14} /> Pinned by family admin</div>
      )}
      <header className="cx-post-head">
        <PersonAvatar person={author} />
        <div style={{ minWidth: 0, flex: 1 }}>
          <div className="ui-row" style={{ gap: 6, flexWrap: 'wrap' }}>
            <strong id={`post-${post.id}-author`}>{author?.name ?? 'Family member'}</strong>
            {label && <span className="ui-chip" style={{ fontSize: '.72em' }}><Icon name={label.icon} size={12} />{label.text}</span>}
          </div>
          <div className="ui-subtle">
            {relativeTime(post.createdAt, now)} · <Icon name={post.audience === 'family' ? 'users' : 'lock'} size={12} /> {audienceText}
            {post.editedAt && ' · edited'}
          </div>
        </div>
        {(actions.onDelete || actions.onMuteAuthor || actions.onReport) && (
          <div style={{ position: 'relative' }}>
            <button className="ui-btn ui-btn-quiet ui-icon-btn" aria-label="Post options" aria-expanded={menu} onClick={() => setMenu((v) => !v)}>
              <Icon name="more" />
            </button>
            {menu && (
              <div className="cx-menu ui-card" role="menu" onClick={() => setMenu(false)}>
                {isAuthor && actions.onEdit && <button role="menuitem" onClick={() => setEditing(true)}><Icon name="edit" size={16} />Edit post</button>}
                {actions.onToggleSave && <button role="menuitem" onClick={actions.onToggleSave}><Icon name="bookmark" size={16} />{saved ? 'Remove from saved' : 'Save post'}</button>}
                {isAdmin && actions.onTogglePin && <button role="menuitem" onClick={actions.onTogglePin}><Icon name="pin" size={16} />{post.pinned ? 'Unpin' : 'Pin as announcement'}</button>}
                {actions.onMakeMemory && !post.isMemory && <button role="menuitem" onClick={actions.onMakeMemory}><Icon name="archive" size={16} />Keep as a permanent memory</button>}
                {taggedMe && actions.onRemoveMyTag && <button role="menuitem" onClick={actions.onRemoveMyTag}><Icon name="x" size={16} />Remove my tag</button>}
                {!isAuthor && actions.onMuteAuthor && <button role="menuitem" onClick={actions.onMuteAuthor}><Icon name="mute" size={16} />Mute {author?.name.split(' ')[0]}</button>}
                {!isAuthor && actions.onBlockAuthor && <button role="menuitem" onClick={actions.onBlockAuthor}><Icon name="ban" size={16} />Block {author?.name.split(' ')[0]}</button>}
                {!isAuthor && actions.onReport && <button role="menuitem" onClick={actions.onReport}><Icon name="flag" size={16} />Report</button>}
                {(isAuthor || isAdmin) && actions.onDelete && <button role="menuitem" className="cx-danger" onClick={actions.onDelete}><Icon name="trash" size={16} />Delete post</button>}
              </div>
            )}
          </div>
        )}
      </header>

      {editing ? (
        <form className="ui-stack" style={{ gap: 8 }} onSubmit={(e) => { e.preventDefault(); actions.onEdit?.(editText.trim()); setEditing(false); }}>
          <label className="ui-sr" htmlFor={`edit-${post.id}`}>Edit post</label>
          <textarea id={`edit-${post.id}`} className="ui-textarea" value={editText} onChange={(e) => setEditText(e.target.value)} />
          <div className="ui-row"><button className="ui-btn ui-btn-primary" disabled={!editText.trim()}>Save changes</button>
            <button type="button" className="ui-btn ui-btn-ghost" onClick={() => setEditing(false)}>Cancel</button></div>
        </form>
      ) : (
        post.body && <p className="cx-body">{post.body}</p>
      )}

      {post.voice && (
        <div className="cx-voice">
          <div className="ui-row" style={{ justifyContent: 'space-between' }}>
            <div className="ui-row" style={{ gap: 8 }}>
              <span className="cx-voice-icon"><Icon name="mic" size={18} /></span>
              <div>
                <strong style={{ fontSize: '.9em' }}>{Math.floor(post.voice.seconds / 60)}:{String(post.voice.seconds % 60).padStart(2, '0')} · {post.voice.language}</strong>
                {post.voice.simulated && <div><span className="ui-badge-sim">Sample — no audio file</span></div>}
              </div>
            </div>
            {post.voice.audioUrl && <audio controls src={post.voice.audioUrl} preload="none" style={{ maxWidth: 220 }} />}
          </div>
          <div className="cx-transcript">
            <div className="ui-eyebrow">Original words</div>
            <p lang="hi">“{post.voice.transcript}”</p>
            {post.voice.translation && (
              <>
                <button className="ui-btn ui-btn-quiet" style={{ minHeight: 36, padding: '0 .4em' }} onClick={() => setShowTranslation((v) => !v)} aria-expanded={showTranslation}>
                  <Icon name="globe" size={16} /> {showTranslation ? 'Hide' : 'Show'} English translation
                </button>
                {showTranslation && <p className="ui-muted" style={{ fontSize: '.92em' }}>{post.voice.translation}</p>}
              </>
            )}
          </div>
        </div>
      )}

      {(photoScenes.length || post.photos?.length) ? (
        <div className={`cx-media cx-media-${Math.min(photoScenes.length + (post.photos?.length ?? 0), 3)}`}>
          {post.photos?.map((src, i) => (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={`p${i}`} src={src} alt={`Photo ${i + 1} shared by ${author?.name ?? 'a family member'}`} />
          ))}
          {photoScenes.map((s) => <Scene key={s} kind={s} rounded={false} />)}
        </div>
      ) : null}

      {post.poll && (
        <fieldset className="cx-poll">
          <legend className="ui-sr">{post.body}</legend>
          {post.poll.map((o) => {
            const pct = totalVotes ? Math.round((o.voters.length / totalVotes) * 100) : 0;
            const chosen = o.voters.includes(viewerId);
            return (
              <button key={o.id} className={`cx-poll-opt${chosen ? ' on' : ''}`} onClick={() => actions.onVote?.(o.id)}
                disabled={!actions.onVote} aria-pressed={chosen}>
                <span className="cx-poll-bar" style={{ width: `${pct}%` }} />
                <span className="cx-poll-label">{chosen && <Icon name="check" size={16} />} {o.label}</span>
                <span className="cx-poll-pct">{pct}%</span>
              </button>
            );
          })}
          <div className="ui-subtle">{totalVotes} vote{totalVotes === 1 ? '' : 's'} · tap again to remove your vote</div>
        </fieldset>
      )}

      {post.isMemory && <div className="ui-subtle cx-memory"><Icon name="archive" size={14} /> Kept in the Memory Vault</div>}

      <div className="cx-reactbar">
        {total > 0 && (
          <span className="ui-subtle" aria-label={`${total} reactions`}>
            {summary.slice(0, 3).map((r) => r.emoji).join('')} {total}
          </span>
        )}
        <span className="ui-subtle" style={{ marginLeft: 'auto' }}>
          {post.comments.length ? `${post.comments.length} comment${post.comments.length === 1 ? '' : 's'}` : ''}
        </span>
      </div>

      <div className="cx-actions">
        <div style={{ position: 'relative' }}>
          <button className={`ui-btn ui-btn-quiet${mine ? ' cx-on' : ''}`} aria-expanded={showPicker}
            disabled={!actions.onReact}
            onClick={() => setShowPicker((v) => !v)}>
            {mine ? <span className="cx-pop">{REACTIONS.find((r) => r.kind === mine)!.emoji}</span> : <Icon name="heart" />}
            {mine ? REACTIONS.find((r) => r.kind === mine)!.label : 'React'}
          </button>
          {showPicker && actions.onReact && (
            <div className="cx-picker ui-card" role="group" aria-label="Choose a reaction">
              {REACTIONS.map((r) => (
                <button key={r.kind} title={r.label} aria-label={r.label} aria-pressed={mine === r.kind}
                  onClick={() => { actions.onReact!(r.kind); setShowPicker(false); }}>{r.emoji}</button>
              ))}
            </div>
          )}
        </div>
        <button className="ui-btn ui-btn-quiet" disabled={!actions.onComment} aria-expanded={open}
          onClick={() => { setOpen(true); setTimeout(() => document.getElementById(`c-${post.id}`)?.focus(), 0); }}>
          <Icon name="comment" /> Comment
        </button>
        {actions.onToggleSave && (
          <button className={`ui-btn ui-btn-quiet${saved ? ' cx-on' : ''}`} onClick={actions.onToggleSave} aria-pressed={!!saved}>
            <Icon name="bookmark" /> {saved ? 'Saved' : 'Save'}
          </button>
        )}
      </div>

      {!open && post.comments.length > 1 && (
        <button className="cx-more" onClick={() => setOpen(true)}>View all {post.comments.length} comments</button>
      )}
      {post.comments.length > 0 && (
        <ul className="cx-comments">
          {visibleThreads.map(({ comment, replies }) => (
            <li key={comment.id}>
              <Comment c={comment} people={people} now={now} onReply={actions.onComment ? () => { setReplyTo(comment.id); setOpen(true); } : undefined} />
              {replies.length > 0 && (
                <ul className="cx-replies">
                  {replies.map((r) => <li key={r.id}><Comment c={r} people={people} now={now} /></li>)}
                </ul>
              )}
            </li>
          ))}
        </ul>
      )}

      {actions.onComment && open && (
        <form className="cx-comment-form" onSubmit={submitComment}>
          <PersonAvatar person={people[viewerId]} size={32} />
          <div style={{ flex: 1 }}>
            {replyTo && (
              <div className="ui-subtle" style={{ marginBottom: 4 }}>
                Replying to {people[post.comments.find((c) => c.id === replyTo)?.authorId ?? '']?.name.split(' ')[0]}
                <button type="button" className="ui-btn ui-btn-quiet" style={{ minHeight: 28 }} onClick={() => setReplyTo(null)}>Cancel</button>
              </div>
            )}
            <label className="ui-sr" htmlFor={`c-${post.id}`}>Write a comment</label>
            <input id={`c-${post.id}`} className="ui-input" placeholder="Write something kind…" value={commentText}
              onChange={(e) => setCommentText(e.target.value)} maxLength={4000} />
          </div>
          <button className="ui-btn ui-btn-primary ui-icon-btn" aria-label="Post comment" disabled={!commentText.trim()}>
            <Icon name="send" size={18} />
          </button>
        </form>
      )}
    </article>
  );
}

function Comment({ c, people, now, onReply }: { c: { authorId: string; body: string; createdAt: string }; people: Record<string, Person>; now: number; onReply?: () => void }) {
  const p = people[c.authorId];
  return (
    <div className="cx-comment" data-testid="comment">
      <PersonAvatar person={p} size={32} />
      <div>
        <div className="cx-comment-bubble">
          <strong>{p?.name ?? 'Family member'}</strong>
          <p>{c.body}</p>
        </div>
        <div className="ui-subtle" style={{ paddingLeft: 12 }}>
          {relativeTime(c.createdAt, now)}
          {onReply && <button className="ui-btn ui-btn-quiet" style={{ minHeight: 28, fontSize: '1em' }} onClick={onReply}>Reply</button>}
        </div>
      </div>
    </div>
  );
}
