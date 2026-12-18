import { describe, expect, it } from 'vitest';
import * as A from '@/lib/social/store';
import { seedSocial } from '@/lib/social/demoClient';
import { feedFor } from '@/lib/social/model';
import { searchFamily } from '@/lib/social/search';
import { SAMPLE_PEOPLE } from '@/lib/sampleFamily';
import type { ComposerDraft } from '@/components/connect/Composer';

const draft = (over: Partial<ComposerDraft> = {}): ComposerDraft => ({ kind: 'text', body: 'Hello family', audience: 'family', photos: [], ...over });
const visible = (s: A.SocialState, who: string) => feedFor(s.posts, who, A.contextOf(s)).map((p) => p.id);

describe('posts', () => {
  it('adds a family post visible to everyone', () => {
    const s = A.addPost(seedSocial(), 'arjun', draft());
    const id = s.posts[0].id;
    expect(visible(s, 'kamala')).toContain(id);
  });

  it('group posts are visible only to group members, and only members may post there', () => {
    const s = A.addPost(seedSocial(), 'arjun', draft({ audience: 'group', groupId: 'g-cousins' }));
    const id = s.posts[0].id;
    expect(visible(s, 'priya')).toContain(id);
    expect(visible(s, 'kamala')).not.toContain(id);
    expect(() => A.addPost(seedSocial(), 'kamala', draft({ audience: 'group', groupId: 'g-cousins' }))).toThrow(/groups you belong to/);
  });

  it('selected-member posts reach only those members', () => {
    const s = A.addPost(seedSocial(), 'arjun', draft({ audience: 'members', audienceMembers: ['priya'] }));
    expect(visible(s, 'priya')).toContain(s.posts[0].id);
    expect(visible(s, 'rohan')).not.toContain(s.posts[0].id);
  });

  it('rejects empty posts and non-admin pins', () => {
    expect(() => A.addPost(seedSocial(), 'arjun', draft({ body: '  ' }))).toThrow();
    expect(() => A.addPost(seedSocial(), 'priya', draft({ pinned: true }))).toThrow(/admins/);
  });

  it('only the author edits; author or admin deletes', () => {
    let s = A.addPost(seedSocial(), 'priya', draft());
    const id = s.posts[0].id;
    expect(() => A.editPost(s, 'rohan', id, 'x')).toThrow();
    s = A.editPost(s, 'priya', id, 'Edited');
    expect(s.posts[0].body).toBe('Edited');
    expect(s.posts[0].editedAt).toBeTruthy();
    expect(() => A.deletePost(s, 'rohan', id)).toThrow();
    s = A.deletePost(s, 'arjun', id); // arjun is an admin
    expect(visible(s, 'priya')).not.toContain(id);
  });

  it('comments and reactions require visibility', () => {
    const s = A.addPost(seedSocial(), 'arjun', draft({ audience: 'members', audienceMembers: ['priya'] }));
    const id = s.posts[0].id;
    expect(() => A.comment(s, 'rohan', id, 'hi')).toThrow();
    expect(() => A.react(s, 'rohan', id, 'love')).toThrow();
    const s2 = A.comment(A.react(s, 'priya', id, 'love'), 'priya', id, 'Lovely');
    expect(s2.posts[0].reactions.priya).toBe('love');
    expect(s2.posts[0].comments).toHaveLength(1);
  });

  it('makeMemory keeps a 24-hour update permanently', () => {
    let s = A.addPost(seedSocial(), 'arjun', draft({ expiresIn24h: true, kind: 'update24h' }), Date.now());
    const id = s.posts[0].id;
    expect(s.posts[0].expiresAt).toBeTruthy();
    s = A.makeMemory(s, 'arjun', id);
    expect(s.posts[0].expiresAt).toBeUndefined();
    expect(s.posts[0].isMemory).toBe(true);
    expect(() => A.makeMemory(s, 'priya', id)).toThrow();
  });

  it('saves are per person', () => {
    const s = A.toggleSave(seedSocial(), 'arjun', 'p-reunion');
    expect(s.saved.arjun).toEqual(['p-reunion']);
    expect(s.saved.priya).toBeUndefined();
  });
});

describe('safety', () => {
  it('blocking hides posts both ways and stops direct messages', () => {
    let s = seedSocial();
    s = A.block(s, 'arjun', 'vikram');
    expect(visible(s, 'arjun')).not.toContain('p-reunion');
    s = A.addPost(s, 'arjun', draft());
    expect(visible(s, 'vikram')).not.toContain(s.posts[0].id);
    expect(() => A.startDirect(s, 'vikram', 'arjun')).toThrow();
    s = A.unblock(s, 'arjun', 'vikram');
    expect(visible(s, 'arjun')).toContain('p-reunion');
  });

  it('muting hides only from the muter', () => {
    const s = A.mute(seedSocial(), 'arjun', 'vikram');
    expect(visible(s, 'arjun')).not.toContain('p-reunion');
    expect(visible(s, 'priya')).toContain('p-reunion');
  });

  it('reports need a reason', () => {
    expect(() => A.report(seedSocial(), 'arjun', 'post', 'p-reunion', ' ')).toThrow();
    expect(A.report(seedSocial(), 'arjun', 'post', 'p-reunion', 'spam').reports).toHaveLength(1);
  });
});

describe('messaging', () => {
  it('non-members cannot read or send', () => {
    const s = seedSocial();
    expect(() => A.messagesIn(s, 'kamala', 'dm-priya')).toThrow();
    expect(() => A.sendMessage(s, 'kamala', 'dm-priya', 'hi')).toThrow();
  });

  it('sends, deletes own only, and tracks unread', () => {
    let s = seedSocial();
    const before = A.unreadCount(s, 'arjun');
    expect(before).toBeGreaterThan(0);
    s = A.sendMessage(s, 'priya', 'dm-priya', 'Are you there?');
    expect(A.unreadCount(s, 'arjun')).toBe(before + 1);
    const mid = s.messages[s.messages.length - 1].id;
    expect(() => A.deleteMessage(s, 'arjun', mid)).toThrow();
    s = A.deleteMessage(s, 'priya', mid);
    expect(s.messages.find((m) => m.id === mid)!.body).toBe('');
    s = A.markRead(s, 'arjun', 'dm-priya');
    s = A.markRead(s, 'arjun', 'grp-cousins');
    s = A.markRead(s, 'arjun', 'grp-reunion');
    expect(A.unreadCount(s, 'arjun')).toBe(0);
  });

  it('startDirect reuses an existing conversation', () => {
    const { id } = A.startDirect(seedSocial(), 'arjun', 'priya');
    expect(id).toBe('dm-priya');
  });

  it('read receipts are opt-in both ways', () => {
    let s = A.sendMessage(seedSocial(), 'arjun', 'dm-priya', 'Hi');
    s = A.markRead(s, 'priya', 'dm-priya', Date.now() + 1000);
    const c = () => s.conversations.find((x) => x.id === 'dm-priya')!;
    const m = s.messages[s.messages.length - 1];
    expect(A.seenBy(c(), 'arjun', m)).toEqual([]);
    s = A.setReadReceipts(s, 'priya', 'dm-priya', true);
    expect(A.seenBy(c(), 'arjun', m)).toEqual([]); // arjun hasn't opted in
    s = A.setReadReceipts(s, 'arjun', 'dm-priya', true);
    expect(A.seenBy(c(), 'arjun', m)).toEqual(['priya']);
  });

  it('group admin rules', () => {
    const { state, id } = A.createGroupChat(seedSocial(), 'arjun', 'Abroad', ['priya', 'anil']);
    expect(() => A.addGroupMember(state, 'priya', id, 'rohan')).toThrow();
    const s2 = A.addGroupMember(state, 'arjun', id, 'rohan');
    expect(s2.conversations.find((c) => c.id === id)!.members).toContain('rohan');
    const s3 = A.leaveConversation(s2, 'arjun', id);
    expect(s3.conversations.find((c) => c.id === id)!.admins).toEqual(['priya']);
  });
});

describe('search', () => {
  it('finds visible posts and own messages, never others’ private content', () => {
    let s = A.addPost(seedSocial(), 'priya', draft({ body: 'Secret zebra plan', audience: 'members', audienceMembers: ['rohan'] }));
    expect(searchFamily(s, 'rohan', SAMPLE_PEOPLE, 'zebra').posts).toHaveLength(1);
    expect(searchFamily(s, 'arjun', SAMPLE_PEOPLE, 'zebra').posts).toHaveLength(0);
    s = A.sendMessage(s, 'arjun', 'dm-priya', 'giraffe');
    expect(searchFamily(s, 'priya', SAMPLE_PEOPLE, 'giraffe').messages).toHaveLength(1);
    expect(searchFamily(s, 'kamala', SAMPLE_PEOPLE, 'giraffe').messages).toHaveLength(0);
    expect(searchFamily(s, 'arjun', SAMPLE_PEOPLE, 'london').people).toContain('priya');
  });
});
