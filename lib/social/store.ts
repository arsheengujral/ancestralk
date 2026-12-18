/**
 * Family Connect state + actions (pure, framework-free, unit-tested).
 *
 * The same rules are enforced in Postgres by migration 0008 (can_see_post,
 * guard_posts, start_direct_conversation, blocks, conversation membership).
 * This module is what the demo family runs on; the production adapter calls
 * Supabase and relies on RLS, never on these checks alone.
 */
import type { ComposerDraft } from '@/components/connect/Composer';
import {
  PermissionError, assertCanComment, assertCanPin, canDeletePost, canEditPost, canSeePost,
  isBlockedBetween, toggleReaction, vote,
  type FamilyGroup, type FeedPost, type ReactionKind, type SocialContext,
} from '@/lib/social/model';

export interface Conversation {
  id: string;
  kind: 'direct' | 'group';
  title?: string;
  members: string[];
  admins: string[];
  /** member → ISO time until which notifications are muted. */
  mutedUntil: Record<string, string>;
  /** Read receipts are opt-in per member (default off). */
  readReceipts: Record<string, boolean>;
  lastRead: Record<string, string>;
  createdAt: string;
}

export interface Message {
  id: string;
  conversationId: string;
  authorId: string;
  body: string;
  photo?: string;
  createdAt: string;
  deletedAt?: string;
}

export interface Report {
  id: string;
  reporter: string;
  targetType: 'post' | 'comment' | 'message' | 'member';
  targetId: string;
  reason: string;
  createdAt: string;
}

export interface NotificationPrefs {
  comments: boolean;
  reactions: boolean;
  mentions: boolean;
  messages: boolean;
  birthdays: boolean;
  weeklyQuestion: boolean;
}

export interface SocialState {
  v: 1;
  posts: FeedPost[];
  groups: FamilyGroup[];
  admins: string[];
  blocks: [string, string][];
  mutes: Record<string, string[]>;
  saved: Record<string, string[]>;
  reports: Report[];
  conversations: Conversation[];
  messages: Message[];
  notificationPrefs: Record<string, NotificationPrefs>;
}

export const DEFAULT_NOTIFICATION_PREFS: NotificationPrefs = {
  comments: true, reactions: false, mentions: true, messages: true, birthdays: true, weeklyQuestion: true,
};

export function contextOf(s: SocialState, now = Date.now()): SocialContext {
  return { now, groups: s.groups, blocks: s.blocks, mutes: s.mutes, admins: s.admins };
}

let seq = 0;
export const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${(seq++).toString(36)}`;

const MAX_POST = 5000;
const MAX_COMMENT = 2000;
const MAX_MESSAGE = 4000;

function findPost(s: SocialState, id: string): FeedPost {
  const p = s.posts.find((x) => x.id === id);
  if (!p) throw new PermissionError('That post no longer exists.');
  return p;
}
const replacePost = (s: SocialState, id: string, fn: (p: FeedPost) => FeedPost): SocialState => ({
  ...s, posts: s.posts.map((p) => (p.id === id ? fn(p) : p)),
});

// ── Posts ───────────────────────────────────────────────────────────────────

export function addPost(s: SocialState, me: string, d: ComposerDraft, now = Date.now()): SocialState {
  const body = d.body.trim();
  if (!body && !d.photos?.length && !d.poll?.length) throw new PermissionError('Write something or add a photo first.');
  if (body.length > MAX_POST) throw new PermissionError(`Posts can be up to ${MAX_POST} characters.`);
  if (d.pinned) assertCanPin(me, contextOf(s, now));
  if (d.audience === 'group') {
    const g = s.groups.find((x) => x.id === d.groupId);
    if (!g || !g.members.includes(me)) throw new PermissionError('You can only post to groups you belong to.');
  }
  if (d.audience === 'members' && !d.audienceMembers?.length) throw new PermissionError('Choose at least one person to share with.');
  const post: FeedPost = {
    id: newId('post'), authorId: me, kind: d.kind, body, audience: d.audience,
    groupId: d.audience === 'group' ? d.groupId : undefined,
    audienceMembers: d.audience === 'members' ? d.audienceMembers : undefined,
    photos: d.photos, createdAt: new Date(now).toISOString(), scheduledFor: d.scheduledFor,
    expiresAt: d.expiresIn24h ? new Date(now + 864e5).toISOString() : undefined, pinned: d.pinned,
    poll: d.poll?.map((label, i) => ({ id: `o${i}`, label, voters: [] })), reactions: {}, comments: [],
  };
  return { ...s, posts: [post, ...s.posts] };
}

export function editPost(s: SocialState, me: string, id: string, body: string, now = Date.now()): SocialState {
  const p = findPost(s, id);
  if (!canEditPost(p, me)) throw new PermissionError('Only the author can edit a post.');
  const text = body.trim();
  if (!text) throw new PermissionError('A post can’t be empty.');
  if (text.length > MAX_POST) throw new PermissionError(`Posts can be up to ${MAX_POST} characters.`);
  return replacePost(s, id, (x) => ({ ...x, body: text, editedAt: new Date(now).toISOString() }));
}

export function deletePost(s: SocialState, me: string, id: string): SocialState {
  const p = findPost(s, id);
  if (!canDeletePost(p, me, contextOf(s))) throw new PermissionError('Only the author or a family admin can delete this.');
  return replacePost(s, id, (x) => ({ ...x, deleted: true }));
}

function visiblePost(s: SocialState, me: string, id: string): FeedPost {
  const p = findPost(s, id);
  if (!canSeePost(p, me, contextOf(s))) throw new PermissionError('You can’t interact with this post.');
  return p;
}

export function react(s: SocialState, me: string, id: string, kind: ReactionKind): SocialState {
  visiblePost(s, me, id);
  return replacePost(s, id, (p) => toggleReaction(p, me, kind));
}

export function votePoll(s: SocialState, me: string, id: string, optionId: string): SocialState {
  visiblePost(s, me, id);
  return replacePost(s, id, (p) => vote(p, me, optionId));
}

export function comment(s: SocialState, me: string, id: string, body: string, parentId?: string, now = Date.now()): SocialState {
  const p = findPost(s, id);
  assertCanComment(p, me, contextOf(s, now));
  const text = body.trim();
  if (!text) throw new PermissionError('Write a comment first.');
  if (text.length > MAX_COMMENT) throw new PermissionError(`Comments can be up to ${MAX_COMMENT} characters.`);
  if (parentId && !p.comments.some((c) => c.id === parentId)) throw new PermissionError('That comment no longer exists.');
  return replacePost(s, id, (x) => ({
    ...x, comments: [...x.comments, { id: newId('c'), authorId: me, body: text, parentId, createdAt: new Date(now).toISOString() }],
  }));
}

export function togglePin(s: SocialState, me: string, id: string): SocialState {
  assertCanPin(me, contextOf(s));
  findPost(s, id);
  return replacePost(s, id, (p) => ({ ...p, pinned: !p.pinned }));
}

export function makeMemory(s: SocialState, me: string, id: string): SocialState {
  const p = findPost(s, id);
  if (p.authorId !== me) throw new PermissionError('Only the author can turn a post into a permanent memory.');
  // A 24-hour update becomes permanent when kept as a memory.
  return replacePost(s, id, (x) => ({ ...x, isMemory: true, expiresAt: undefined }));
}

export function toggleSave(s: SocialState, me: string, id: string): SocialState {
  visiblePost(s, me, id);
  const mine = s.saved[me] ?? [];
  return { ...s, saved: { ...s.saved, [me]: mine.includes(id) ? mine.filter((x) => x !== id) : [...mine, id] } };
}

export function removeMyTag(s: SocialState, me: string, id: string): SocialState {
  const p = findPost(s, id);
  if (!p.tags?.includes(me)) return s;
  return replacePost(s, id, (x) => ({ ...x, tags: x.tags?.filter((t) => t !== me), removedTags: [...(x.removedTags ?? []), me] }));
}

// ── Safety: mute, block, report ─────────────────────────────────────────────

export function mute(s: SocialState, me: string, who: string): SocialState {
  if (who === me) return s;
  const mine = s.mutes[me] ?? [];
  return mine.includes(who) ? s : { ...s, mutes: { ...s.mutes, [me]: [...mine, who] } };
}

export function unmute(s: SocialState, me: string, who: string): SocialState {
  return { ...s, mutes: { ...s.mutes, [me]: (s.mutes[me] ?? []).filter((x) => x !== who) } };
}

export function block(s: SocialState, me: string, who: string): SocialState {
  if (who === me) throw new PermissionError('You can’t block yourself.');
  if (s.blocks.some(([a, b]) => a === me && b === who)) return s;
  return { ...s, blocks: [...s.blocks, [me, who]] };
}

export function unblock(s: SocialState, me: string, who: string): SocialState {
  return { ...s, blocks: s.blocks.filter(([a, b]) => !(a === me && b === who)) };
}

export function report(s: SocialState, me: string, targetType: Report['targetType'], targetId: string, reason: string, now = Date.now()): SocialState {
  const r = reason.trim();
  if (!r) throw new PermissionError('Tell us briefly what’s wrong so the family admins can help.');
  return { ...s, reports: [...s.reports, { id: newId('r'), reporter: me, targetType, targetId, reason: r.slice(0, 1000), createdAt: new Date(now).toISOString() }] };
}

// ── Messaging ───────────────────────────────────────────────────────────────

export function conversationsFor(s: SocialState, me: string): Conversation[] {
  const last = (c: Conversation) => {
    const m = s.messages.filter((x) => x.conversationId === c.id);
    return m.length ? m[m.length - 1].createdAt : c.createdAt;
  };
  return s.conversations.filter((c) => c.members.includes(me)).sort((a, b) => Date.parse(last(b)) - Date.parse(last(a)));
}

function memberConversation(s: SocialState, me: string, id: string): Conversation {
  const c = s.conversations.find((x) => x.id === id);
  if (!c || !c.members.includes(me)) throw new PermissionError('You’re not part of this conversation.');
  return c;
}

/** Messages a member may read; blocked people's messages are hidden for the blocker. */
export function messagesIn(s: SocialState, me: string, id: string): Message[] {
  memberConversation(s, me, id);
  const ctx = contextOf(s);
  return s.messages.filter((m) => m.conversationId === id && !isBlockedBetween(ctx, me, m.authorId));
}

export function unreadCount(s: SocialState, me: string): number {
  return conversationsFor(s, me).reduce((n, c) => {
    const since = c.lastRead[me] ? Date.parse(c.lastRead[me]) : 0;
    return n + s.messages.filter((m) => m.conversationId === c.id && m.authorId !== me && !m.deletedAt && Date.parse(m.createdAt) > since).length;
  }, 0);
}

export function startDirect(s: SocialState, me: string, other: string, now = Date.now()): { state: SocialState; id: string } {
  if (other === me) throw new PermissionError('Pick someone other than yourself.');
  if (isBlockedBetween(contextOf(s), me, other)) throw new PermissionError('You can’t message this person.');
  const existing = s.conversations.find((c) => c.kind === 'direct' && c.members.length === 2 && c.members.includes(me) && c.members.includes(other));
  if (existing) return { state: s, id: existing.id };
  const c: Conversation = {
    id: newId('dm'), kind: 'direct', members: [me, other], admins: [], mutedUntil: {}, readReceipts: {}, lastRead: {},
    createdAt: new Date(now).toISOString(),
  };
  return { state: { ...s, conversations: [...s.conversations, c] }, id: c.id };
}

export function createGroupChat(s: SocialState, me: string, title: string, members: string[], now = Date.now()): { state: SocialState; id: string } {
  const t = title.trim();
  if (!t) throw new PermissionError('Give the group a name.');
  const ctx = contextOf(s);
  const ms = Array.from(new Set([me, ...members])).filter((m) => m === me || !isBlockedBetween(ctx, me, m));
  if (ms.length < 2) throw new PermissionError('Add at least one other person.');
  const c: Conversation = {
    id: newId('grp'), kind: 'group', title: t.slice(0, 80), members: ms, admins: [me], mutedUntil: {}, readReceipts: {}, lastRead: {},
    createdAt: new Date(now).toISOString(),
  };
  return { state: { ...s, conversations: [...s.conversations, c] }, id: c.id };
}

export function sendMessage(s: SocialState, me: string, id: string, body: string, photo?: string, now = Date.now()): SocialState {
  const c = memberConversation(s, me, id);
  const text = body.trim();
  if (!text && !photo) throw new PermissionError('Write a message first.');
  if (text.length > MAX_MESSAGE) throw new PermissionError(`Messages can be up to ${MAX_MESSAGE} characters.`);
  if (c.kind === 'direct' && c.members.some((m) => m !== me && isBlockedBetween(contextOf(s), me, m))) {
    throw new PermissionError('You can’t message this person.');
  }
  const at = new Date(now).toISOString();
  const m: Message = { id: newId('m'), conversationId: id, authorId: me, body: text, photo, createdAt: at };
  return {
    ...s, messages: [...s.messages, m],
    conversations: s.conversations.map((x) => (x.id === id ? { ...x, lastRead: { ...x.lastRead, [me]: at } } : x)),
  };
}

/** Authors can delete their own messages for everyone; the text is removed, a tombstone stays. */
export function deleteMessage(s: SocialState, me: string, messageId: string, now = Date.now()): SocialState {
  const m = s.messages.find((x) => x.id === messageId);
  if (!m) return s;
  memberConversation(s, me, m.conversationId);
  if (m.authorId !== me) throw new PermissionError('You can only delete your own messages.');
  return { ...s, messages: s.messages.map((x) => (x.id === messageId ? { ...x, body: '', photo: undefined, deletedAt: new Date(now).toISOString() } : x)) };
}

export function markRead(s: SocialState, me: string, id: string, now = Date.now()): SocialState {
  memberConversation(s, me, id);
  return { ...s, conversations: s.conversations.map((x) => (x.id === id ? { ...x, lastRead: { ...x.lastRead, [me]: new Date(now).toISOString() } } : x)) };
}

export function setConversationMute(s: SocialState, me: string, id: string, hours: number | null, now = Date.now()): SocialState {
  memberConversation(s, me, id);
  return {
    ...s, conversations: s.conversations.map((x) => {
      if (x.id !== id) return x;
      const mutedUntil = { ...x.mutedUntil };
      if (hours === null) delete mutedUntil[me];
      else mutedUntil[me] = new Date(now + hours * 3600_000).toISOString();
      return { ...x, mutedUntil };
    }),
  };
}

export function setReadReceipts(s: SocialState, me: string, id: string, on: boolean): SocialState {
  memberConversation(s, me, id);
  return { ...s, conversations: s.conversations.map((x) => (x.id === id ? { ...x, readReceipts: { ...x.readReceipts, [me]: on } } : x)) };
}

/** "Seen by" is only shown for members who opted in to read receipts AND only to viewers who share theirs. */
export function seenBy(c: Conversation, viewer: string, m: Message): string[] {
  if (!c.readReceipts[viewer]) return [];
  return c.members.filter((x) => x !== m.authorId && x !== viewer && c.readReceipts[x] && c.lastRead[x] && Date.parse(c.lastRead[x]) >= Date.parse(m.createdAt));
}

export function addGroupMember(s: SocialState, me: string, id: string, who: string): SocialState {
  const c = memberConversation(s, me, id);
  if (c.kind !== 'group' || !c.admins.includes(me)) throw new PermissionError('Only group admins can add people.');
  if (c.members.includes(who)) return s;
  return { ...s, conversations: s.conversations.map((x) => (x.id === id ? { ...x, members: [...x.members, who] } : x)) };
}

export function leaveConversation(s: SocialState, me: string, id: string): SocialState {
  const c = memberConversation(s, me, id);
  const members = c.members.filter((x) => x !== me);
  let admins = c.admins.filter((x) => x !== me);
  if (c.kind === 'group' && !admins.length && members.length) admins = [members[0]];
  return { ...s, conversations: s.conversations.map((x) => (x.id === id ? { ...x, members, admins } : x)) };
}

export function setNotificationPrefs(s: SocialState, me: string, prefs: Partial<NotificationPrefs>): SocialState {
  return { ...s, notificationPrefs: { ...s.notificationPrefs, [me]: { ...DEFAULT_NOTIFICATION_PREFS, ...s.notificationPrefs[me], ...prefs } } };
}
