import { describe, it, expect } from 'vitest';
import {
  canSeePost, feedFor, toggleReaction, vote, reactionSummary, threadComments, extractMentions,
  assertCanPin, assertCanComment, PermissionError, type FeedPost, type SocialContext,
} from '@/lib/social/model';
import { samplePosts, sampleContext } from '@/lib/social/sampleContent';
import { SAMPLE_PEOPLE } from '@/lib/sampleFamily';

const NOW = Date.parse('2026-12-18T12:00:00Z');
const posts = samplePosts(NOW);
const ctx = sampleContext(NOW);
const byId = (id: string) => posts.find((p) => p.id === id)!;

describe('audience rules (mirror of can_see_post)', () => {
  it('group posts are visible only to group members', () => {
    expect(canSeePost(byId('p-cousins'), 'rohan', ctx)).toBe(true);
    expect(canSeePost(byId('p-cousins'), 'kamala', ctx)).toBe(false);
  });
  it('selected-member posts', () => {
    const p: FeedPost = { ...byId('p-london'), id: 'x', audience: 'members', audienceMembers: ['shanti'] };
    expect(canSeePost(p, 'shanti', ctx)).toBe(true);
    expect(canSeePost(p, 'arjun', ctx)).toBe(false);
    expect(canSeePost(p, 'priya', ctx)).toBe(true); // author
  });
  it('scheduled and expired posts hidden from others, shown to author', () => {
    const sched: FeedPost = { ...byId('p-garden'), id: 's', scheduledFor: new Date(NOW + 1e6).toISOString() };
    const exp: FeedPost = { ...byId('p-update'), id: 'e', expiresAt: new Date(NOW - 1).toISOString() };
    expect(canSeePost(sched, 'arjun', ctx)).toBe(false);
    expect(canSeePost(sched, 'rajesh', ctx)).toBe(true);
    expect(canSeePost(exp, 'kamala', ctx)).toBe(false);
  });
  it('blocking hides posts and comments in both directions', () => {
    const c: SocialContext = { ...ctx, blocks: [['arjun', 'rohan']] };
    const feed = feedFor(posts, 'arjun', c);
    expect(feed.find((p) => p.id === 'p-rohan')).toBeUndefined();
    const achaar = feed.find((p) => p.id === 'p-achaar')!;
    expect(achaar.comments.some((x) => x.authorId === 'rohan')).toBe(false);
    expect(feedFor(posts, 'rohan', c).find((p) => p.authorId === 'arjun')).toBeUndefined();
  });
  it('muting hides posts without blocking', () => {
    const c: SocialContext = { ...ctx, mutes: { arjun: ['rajesh'] } };
    expect(feedFor(posts, 'arjun', c).find((p) => p.authorId === 'rajesh')).toBeUndefined();
    expect(canSeePost(byId('p-garden'), 'arjun', c)).toBe(true);
  });
  it('pinned first, then strictly chronological (no engagement ranking)', () => {
    const feed = feedFor(posts, 'arjun', ctx);
    expect(feed[0].id).toBe('p-reunion');
    const rest = feed.slice(1).map((p) => Date.parse(p.createdAt));
    expect([...rest].sort((a, b) => b - a)).toEqual(rest);
  });
});

describe('interactions', () => {
  it('one reaction per person; same kind toggles off', () => {
    let p = toggleReaction(byId('p-garden'), 'arjun', 'love');
    expect(p.reactions.arjun).toBe('love');
    p = toggleReaction(p, 'arjun', 'proud');
    expect(p.reactions.arjun).toBe('proud');
    p = toggleReaction(p, 'arjun', 'proud');
    expect(p.reactions.arjun).toBeUndefined();
  });
  it('poll: one vote, switchable', () => {
    let p = vote(byId('p-poll'), 'arjun', 'o2');
    expect(p.poll!.find((o) => o.id === 'o1')!.voters).not.toContain('arjun');
    expect(p.poll!.find((o) => o.id === 'o2')!.voters).toContain('arjun');
    p = vote(p, 'arjun', 'o2');
    expect(p.poll!.some((o) => o.voters.includes('arjun'))).toBe(false);
  });
  it('reaction summary counts', () => {
    expect(reactionSummary(byId('p-reunion'))[0]).toMatchObject({ kind: 'love', count: 3 });
  });
  it('nested replies', () => {
    const t = threadComments(byId('p-reunion').comments);
    expect(t).toHaveLength(2);
    expect(t[1].replies[0].authorId).toBe('vikram');
  });
  it('mentions resolve by first or preferred name', () => {
    expect(extractMentions('Thanks @Dadi and @Rohan!', SAMPLE_PEOPLE).sort()).toEqual(['kamala', 'rohan']);
  });
  it('only admins pin; cannot comment on invisible posts', () => {
    expect(() => assertCanPin('priya', ctx)).toThrow(PermissionError);
    expect(() => assertCanPin('arjun', ctx)).not.toThrow();
    expect(() => assertCanComment(byId('p-cousins'), 'kamala', ctx)).toThrow(PermissionError);
  });
});
