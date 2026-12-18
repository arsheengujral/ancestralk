'use client';

import { useRef, useState } from 'react';
import Icon from '@/components/ui/Icon';
import { PersonAvatar, type Person } from '@/components/connect/PostCard';
import type { Audience, FamilyGroup, PostKind } from '@/lib/social/model';

export interface ComposerDraft {
  kind: PostKind;
  body: string;
  audience: Audience;
  groupId?: string;
  audienceMembers?: string[];
  photos: string[];
  poll?: string[];
  scheduledFor?: string;
  expiresIn24h?: boolean;
  pinned?: boolean;
}

const MAX_PHOTOS = 6;
const MAX_PHOTO_BYTES = 8 * 1024 * 1024;
const ALLOWED = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];

/** Create-post composer: text, photos, poll, audience, schedule, 24h updates. */
export default function Composer({
  viewer, people, groups, isAdmin, onSubmit,
}: {
  viewer: Person;
  people: Person[];
  groups: FamilyGroup[];
  isAdmin?: boolean;
  onSubmit: (d: ComposerDraft) => Promise<void> | void;
}) {
  const [open, setOpen] = useState(false);
  const [body, setBody] = useState('');
  const [audience, setAudience] = useState<string>('family');
  const [members, setMembers] = useState<string[]>([]);
  const [photos, setPhotos] = useState<string[]>([]);
  const [poll, setPoll] = useState<string[] | null>(null);
  const [schedule, setSchedule] = useState('');
  const [temp, setTemp] = useState(false);
  const [pin, setPin] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  const myGroups = groups.filter((g) => g.members.includes(viewer.id));

  function reset() {
    setBody(''); setAudience('family'); setMembers([]); setPhotos([]); setPoll(null);
    setSchedule(''); setTemp(false); setPin(false); setError(null); setOpen(false);
  }

  async function onFiles(files: FileList | null) {
    if (!files) return;
    setError(null);
    const next: string[] = [];
    for (const f of Array.from(files)) {
      if (!ALLOWED.includes(f.type)) { setError(`“${f.name}” isn’t a supported photo. Use JPG, PNG, WebP or GIF.`); continue; }
      if (f.size > MAX_PHOTO_BYTES) { setError(`“${f.name}” is larger than 8 MB. Please choose a smaller photo.`); continue; }
      next.push(await downscale(f));
    }
    setPhotos((p) => [...p, ...next].slice(0, MAX_PHOTOS));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const cleanPoll = poll?.map((o) => o.trim()).filter(Boolean);
    if (!body.trim() && !photos.length) { setError('Write something or add a photo before posting.'); return; }
    if (poll && (!cleanPoll || cleanPoll.length < 2)) { setError('A poll needs at least two options.'); return; }
    if (audience === 'members' && !members.length) { setError('Choose at least one person to share this with.'); return; }
    if (schedule && Date.parse(schedule) <= Date.now()) { setError('Choose a time in the future to schedule this post.'); return; }
    const isGroup = audience.startsWith('g:');
    setBusy(true);
    try {
      await onSubmit({
        kind: poll ? 'poll' : temp ? 'update24h' : pin ? 'announcement' : photos.length ? 'photo' : 'text',
        body: body.trim(),
        audience: isGroup ? 'group' : (audience as Audience),
        groupId: isGroup ? audience.slice(2) : undefined,
        audienceMembers: audience === 'members' ? members : undefined,
        photos,
        poll: cleanPoll,
        scheduledFor: schedule ? new Date(schedule).toISOString() : undefined,
        expiresIn24h: temp,
        pinned: pin,
      });
      reset();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong. Your post was not shared — please try again.');
    } finally {
      setBusy(false);
    }
  }

  if (!open) {
    return (
      <div className="ui-card cx-composer-closed">
        <PersonAvatar person={viewer} />
        <button className="cx-composer-trigger" onClick={() => setOpen(true)} data-testid="open-composer">
          Share something with the family…
        </button>
        <button className="ui-btn ui-btn-quiet ui-icon-btn" aria-label="Add photos" onClick={() => { setOpen(true); setTimeout(() => fileRef.current?.click(), 50); }}>
          <Icon name="image" />
        </button>
      </div>
    );
  }

  return (
    <form className="ui-card cx-composer" onSubmit={submit} aria-label="Create a post">
      <div className="ui-row" style={{ alignItems: 'flex-start' }}>
        <PersonAvatar person={viewer} />
        <div style={{ flex: 1 }}>
          <label htmlFor="composer-body" className="ui-sr">What would you like to share?</label>
          <textarea id="composer-body" className="ui-textarea" autoFocus value={body} maxLength={10000}
            onChange={(e) => setBody(e.target.value)}
            placeholder={poll ? 'Ask the family a question…' : 'Share a moment, a memory, some good news… Use @ to mention someone.'} />
        </div>
      </div>

      {photos.length > 0 && (
        <div className="cx-thumbs">
          {photos.map((src, i) => (
            <div key={i} className="cx-thumb">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt={`Selected photo ${i + 1}`} />
              <button type="button" aria-label={`Remove photo ${i + 1}`} onClick={() => setPhotos((p) => p.filter((_, j) => j !== i))}><Icon name="x" size={14} /></button>
            </div>
          ))}
        </div>
      )}

      {poll && (
        <div className="ui-stack" style={{ gap: 8 }}>
          {poll.map((o, i) => (
            <div key={i} className="ui-row">
              <label className="ui-sr" htmlFor={`opt-${i}`}>Option {i + 1}</label>
              <input id={`opt-${i}`} className="ui-input" placeholder={`Option ${i + 1}`} value={o} maxLength={120}
                onChange={(e) => setPoll((p) => p!.map((x, j) => (j === i ? e.target.value : x)))} />
              {poll.length > 2 && <button type="button" className="ui-btn ui-btn-quiet ui-icon-btn" aria-label={`Remove option ${i + 1}`} onClick={() => setPoll((p) => p!.filter((_, j) => j !== i))}><Icon name="x" /></button>}
            </div>
          ))}
          {poll.length < 6 && <button type="button" className="ui-btn ui-btn-ghost" onClick={() => setPoll((p) => [...p!, ''])}><Icon name="plus" size={16} />Add option</button>}
        </div>
      )}

      <div className="cx-composer-grid">
        <div>
          <label className="ui-label" htmlFor="composer-audience">Who can see this?</label>
          <select id="composer-audience" className="ui-select" value={audience} onChange={(e) => setAudience(e.target.value)}>
            <option value="family">Whole family</option>
            {myGroups.map((g) => <option key={g.id} value={`g:${g.id}`}>Group: {g.name}</option>)}
            <option value="members">Selected people…</option>
            <option value="only_me">Only me (private note)</option>
          </select>
        </div>
        <div>
          <label className="ui-label" htmlFor="composer-schedule">Schedule (optional)</label>
          <input id="composer-schedule" type="datetime-local" className="ui-input" value={schedule} onChange={(e) => setSchedule(e.target.value)} />
        </div>
      </div>

      {audience === 'members' && (
        <fieldset className="cx-member-pick">
          <legend className="ui-label">Share with</legend>
          {people.filter((p) => p.id !== viewer.id).map((p) => (
            <label key={p.id} className={`ui-chip ${members.includes(p.id) ? '' : 'ui-chip-outline'}`} style={{ cursor: 'pointer' }}>
              <input type="checkbox" className="ui-sr" checked={members.includes(p.id)}
                onChange={(e) => setMembers((m) => (e.target.checked ? [...m, p.id] : m.filter((x) => x !== p.id)))} />
              {members.includes(p.id) && <Icon name="check" size={12} />}{p.name.split(' ')[0]}
            </label>
          ))}
        </fieldset>
      )}

      <div className="ui-row" style={{ flexWrap: 'wrap', gap: 8 }}>
        <input ref={fileRef} type="file" accept={ALLOWED.join(',')} multiple className="ui-sr" id="composer-photos"
          onChange={(e) => { onFiles(e.target.files); e.target.value = ''; }} />
        <label htmlFor="composer-photos" className="ui-btn ui-btn-ghost" style={{ cursor: 'pointer' }}><Icon name="image" size={18} />Photos</label>
        <button type="button" className={`ui-btn ui-btn-ghost${poll ? ' cx-on' : ''}`} aria-pressed={!!poll} onClick={() => setPoll((p) => (p ? null : ['', '']))}><Icon name="poll" size={18} />Poll</button>
        <button type="button" className={`ui-btn ui-btn-ghost${temp ? ' cx-on' : ''}`} aria-pressed={temp} onClick={() => setTemp((v) => !v)}><Icon name="clock" size={18} />24-hour update</button>
        {isAdmin && <button type="button" className={`ui-btn ui-btn-ghost${pin ? ' cx-on' : ''}`} aria-pressed={pin} onClick={() => setPin((v) => !v)}><Icon name="pin" size={18} />Pin as announcement</button>}
      </div>

      {error && <div className="ui-alert ui-alert-error" role="alert"><Icon name="x" size={18} />{error}</div>}

      <div className="ui-row" style={{ justifyContent: 'flex-end' }}>
        <button type="button" className="ui-btn ui-btn-ghost" onClick={reset}>Cancel</button>
        <button className="ui-btn ui-btn-primary" disabled={busy} data-testid="submit-post">
          {busy ? 'Sharing…' : schedule ? 'Schedule post' : 'Share'}
        </button>
      </div>
    </form>
  );
}

/** Downscale to ≤1600px JPEG so demo storage stays small and uploads stay fast. */
function downscale(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read that photo.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('That file could not be opened as an image.'));
      img.onload = () => {
        const scale = Math.min(1, 1600 / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.round(img.width * scale);
        c.height = Math.round(img.height * scale);
        c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
        resolve(c.toDataURL('image/jpeg', 0.82));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
