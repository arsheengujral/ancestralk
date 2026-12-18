/**
 * Family Connect domain model + pure rules. These mirror the database policies
 * in supabase/migrations/0008_family_network.sql (can_see_post, block rules,
 * pin rules) so demo mode behaves exactly like production, and both are tested.
 */
import type { SceneKind } from '@/components/ui/Scene';

export type ReactionKind = 'love' | 'proud' | 'grateful' | 'laugh' | 'hug' | 'blessing';
export const REACTIONS: { kind: ReactionKind; emoji: string; label: string }[] = [
  { kind: 'love', emoji: '❤️', label: 'Love' },
  { kind: 'proud', emoji: '🌟', label: 'So proud' },
  { kind: 'grateful', emoji: '🙏', label: 'Grateful' },
  { kind: 'laugh', emoji: '😄', label: 'Haha' },
  { kind: 'hug', emoji: '🤗', label: 'Sending a hug' },
  { kind: 'blessing', emoji: '🪔', label: 'Blessings' },
];

export type PostKind = 'text' | 'photo' | 'voice' | 'poll' | 'announcement' | 'achievement' | 'milestone' | 'update24h';
export type Audience = 'family' | 'group' | 'members' | 'only_me';

export interface VoiceClip {
  seconds: number;
  /** Original-language transcript, exactly as spoken. */
  transcript: string;
  language: string;
  /** Optional approved translation — never replaces the original. */
  translation?: string;
  /** Demo/preview clips have no real audio file. */
  simulated?: boolean;
  audioUrl?: string;
}

export interface FeedComment {
  id: string;
  authorId: string;
  body: string;
  parentId?: string;
  createdAt: string;
  deleted?: boolean;
}

export interface PollOption {
  id: string;
  label: string;
  voters: string[];
}

export interface FeedPost {
  id: string;
  authorId: string;
  kind: PostKind;
  body: string;
  scenes?: SceneKind[];
  photos?: string[];          // data/object URLs for uploaded images (demo) or signed URLs
  voice?: VoiceClip;
  audience: Audience;
  groupId?: string;
  audienceMembers?: string[];
  pinned?: boolean;
  isMemory?: boolean;
  tags?: string[];
  removedTags?: string[];
  createdAt: string;
  scheduledFor?: string;
  expiresAt?: string;
  editedAt?: string;
  deleted?: boolean;
  reactions: Record<string, ReactionKind>;
  comments: FeedComment[];
  poll?: PollOption[];
}

export interface FamilyGroup {
  id: string;
  name: string;
  members: string[];
  admins: string[];
}

export interface SocialContext {
  now: number;
  groups: FamilyGroup[];
  /** [blocker, blocked] pairs. */
  blocks: [string, string][];
  /** viewer → people whose posts they muted (hidden from feed, not blocked). */
  mutes: Record<string, string[]>;
  admins: string[];
}

export function isBlockedBetween(ctx: SocialContext, a: string, b: string): boolean {
  return ctx.blocks.some(([x, y]) => (x === a && y === b) || (x === b && y === a));
}

/** Mirror of public.can_see_post(). */
export function canSeePost(post: FeedPost, viewer: string, ctx: SocialContext): boolean {
  if (post.deleted) return false;
  if (post.authorId === viewer) return true;
  if (post.scheduledFor && Date.parse(post.scheduledFor) > ctx.now) return false;
  if (post.expiresAt && Date.parse(post.expiresAt) <= ctx.now) return false;
  if (isBlockedBetween(ctx, viewer, post.authorId)) return false;
  switch (post.audience) {
    case 'family':
      return true;
    case 'group':
      return !!ctx.groups.find((g) => g.id === post.groupId)?.members.includes(viewer);
    case 'members':
      return !!post.audienceMembers?.includes(viewer);
    case 'only_me':
      return false;
  }
}

/** Feed for a viewer: visible, not muted, pinned first then strictly chronological. */
export function feedFor(posts: FeedPost[], viewer: string, ctx: SocialContext): FeedPost[] {
  const muted = new Set(ctx.mutes[viewer] ?? []);
  return posts
    .filter((p) => canSeePost(p, viewer, ctx) && (p.authorId === viewer || !muted.has(p.authorId)))
    .map((p) => ({
      ...p,
      comments: p.comments.filter((c) => !isBlockedBetween(ctx, viewer, c.authorId)),
    }))
    .sort((a, b) => {
      if (!!b.pinned !== !!a.pinned) return b.pinned ? 1 : -1;
      return Date.parse(b.createdAt) - Date.parse(a.createdAt);
    });
}

export class PermissionError extends Error {}

export function assertCanPin(viewer: string, ctx: SocialContext) {
  if (!ctx.admins.includes(viewer)) throw new PermissionError('Only family admins can pin announcements.');
}

export function assertCanComment(post: FeedPost, viewer: string, ctx: SocialContext) {
  if (!canSeePost(post, viewer, ctx)) throw new PermissionError('You can’t comment on this post.');
}

export function canEditPost(post: FeedPost, viewer: string): boolean {
  return post.authorId === viewer;
}

export function canDeletePost(post: FeedPost, viewer: string, ctx: SocialContext): boolean {
  return post.authorId === viewer || ctx.admins.includes(viewer);
}

/** Toggle: same kind removes, a different kind replaces (one reaction per person). */
export function toggleReaction(post: FeedPost, viewer: string, kind: ReactionKind): FeedPost {
  const reactions = { ...post.reactions };
  if (reactions[viewer] === kind) delete reactions[viewer];
  else reactions[viewer] = kind;
  return { ...post, reactions };
}

export function vote(post: FeedPost, viewer: string, optionId: string): FeedPost {
  if (!post.poll) return post;
  return {
    ...post,
    poll: post.poll.map((o) => ({
      ...o,
      voters: o.id === optionId
        ? (o.voters.includes(viewer) ? o.voters.filter((v) => v !== viewer) : [...o.voters, viewer])
        : o.voters.filter((v) => v !== viewer),
    })),
  };
}

export function reactionSummary(post: FeedPost): { kind: ReactionKind; emoji: string; count: number }[] {
  const counts = new Map<ReactionKind, number>();
  for (const k of Object.values(post.reactions)) counts.set(k, (counts.get(k) ?? 0) + 1);
  return REACTIONS.filter((r) => counts.has(r.kind))
    .map((r) => ({ kind: r.kind, emoji: r.emoji, count: counts.get(r.kind)! }))
    .sort((a, b) => b.count - a.count);
}

/** Threaded view: top-level comments with their replies. */
export function threadComments(comments: FeedComment[]): { comment: FeedComment; replies: FeedComment[] }[] {
  const top = comments.filter((c) => !c.parentId);
  return top.map((c) => ({ comment: c, replies: comments.filter((r) => r.parentId === c.id) }));
}

/** Extract @mentions that resolve to known people (by first name or preferred name). */
export function extractMentions(text: string, people: { id: string; name: string; preferredName?: string }[]): string[] {
  const out = new Set<string>();
  const re = /@([\p{L}][\p{L}\s.]{0,30})/gu;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text))) {
    const handle = m[1].toLowerCase();
    for (const p of people) {
      const first = p.name.split(' ')[0].toLowerCase();
      const pref = p.preferredName?.toLowerCase();
      if (handle.startsWith(first) || (pref && handle.startsWith(pref))) out.add(p.id);
    }
  }
  return Array.from(out);
}

export function relativeTime(iso: string, now = Date.now()): string {
  const s = Math.round((now - Date.parse(iso)) / 1000);
  if (s < 0) {
    const d = new Date(iso);
    return `scheduled for ${d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`;
  }
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  if (s < 86400 * 7) return `${Math.floor(s / 86400)} d ago`;
  return new Date(iso).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}
