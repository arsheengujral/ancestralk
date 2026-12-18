'use client';

/**
 * Demo backend for Family Connect: the fictional Sharma family, persisted in
 * this browser's localStorage only. Never touches Supabase or real accounts.
 * Reset restores the seed; exiting demo mode leaves real data untouched.
 */
import { useCallback, useSyncExternalStore } from 'react';
import { samplePosts, SAMPLE_GROUPS } from '@/lib/social/sampleContent';
import { PermissionError } from '@/lib/social/model';
import type { SocialState } from '@/lib/social/store';

const KEY = 'ank-social-v1';
const EVT = 'ank-social-change';
const H = 3600_000;

export function seedSocial(now = Date.now()): SocialState {
  const t = (offset: number) => new Date(now + offset).toISOString();
  return {
    v: 1,
    posts: samplePosts(now),
    groups: SAMPLE_GROUPS,
    admins: ['arjun', 'vikram'],
    blocks: [],
    mutes: {},
    saved: {},
    reports: [],
    notificationPrefs: {},
    conversations: [
      { id: 'dm-priya', kind: 'direct', members: ['arjun', 'priya'], admins: [], mutedUntil: {}, readReceipts: {}, lastRead: { arjun: t(-30 * H) }, createdAt: t(-200 * H) },
      { id: 'grp-cousins', kind: 'group', title: 'Cousins', members: ['arjun', 'priya', 'rohan', 'meera'], admins: ['priya'], mutedUntil: {}, readReceipts: {}, lastRead: { arjun: t(-3 * H) }, createdAt: t(-400 * H) },
      { id: 'grp-reunion', kind: 'group', title: 'Lucknow reunion 2027', members: ['arjun', 'vikram', 'neha', 'rajesh', 'sunita', 'kavita', 'priya', 'rohan'], admins: ['vikram'], mutedUntil: {}, readReceipts: {}, lastRead: { arjun: t(-1 * H) }, createdAt: t(-300 * H) },
    ],
    messages: [
      { id: 'm1', conversationId: 'dm-priya', authorId: 'priya', body: 'Bhaiya, did Mummy say yes to the birthday book idea? 🤫', createdAt: t(-28 * H) },
      { id: 'm2', conversationId: 'dm-priya', authorId: 'arjun', body: 'She has no idea. I’ve asked Mama and Nani for voice notes.', createdAt: t(-27 * H) },
      { id: 'm3', conversationId: 'dm-priya', authorId: 'priya', body: 'Perfect. I’ll record mine tonight after work.', createdAt: t(-2 * H) },
      { id: 'm4', conversationId: 'grp-cousins', authorId: 'rohan', body: 'Who’s bringing the carrom board to Lucknow?', createdAt: t(-6 * H) },
      { id: 'm5', conversationId: 'grp-cousins', authorId: 'meera', body: 'Anaya says she is. She can barely lift it 😄', createdAt: t(-5 * H) },
      { id: 'm6', conversationId: 'grp-reunion', authorId: 'neha', body: 'Rooms are sorted. Kamala Dadi gets the ground floor.', createdAt: t(-4 * H) },
    ],
  };
}

let cache: SocialState | null = null;

function read(): SocialState {
  if (cache) return cache;
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as SocialState;
      if (parsed?.v === 1) return (cache = parsed);
    }
  } catch { /* corrupted → reseed */ }
  cache = seedSocial();
  write(cache);
  return cache;
}

function write(s: SocialState) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
    cache = s;
  } catch {
    // Quota exceeded (large photos): nothing is saved and the UI is told.
    throw new PermissionError('Your browser’s demo storage is full. Remove some photos or reset the demo.');
  }
  window.dispatchEvent(new Event(EVT));
}

function subscribe(cb: () => void) {
  const onStorage = (e: StorageEvent) => { if (e.key === KEY) { cache = null; cb(); } };
  window.addEventListener(EVT, cb);
  window.addEventListener('storage', onStorage);
  return () => { window.removeEventListener(EVT, cb); window.removeEventListener('storage', onStorage); };
}

export function resetSocialDemo() {
  write(seedSocial());
}

/**
 * React hook: current demo state (null during server render) and `run`, which
 * applies a pure action and persists it. Errors (permission, validation,
 * storage) come back as a message — never a silent failure.
 */
export function useSocialDemo() {
  const state = useSyncExternalStore(subscribe, read, () => null);
  const run = useCallback((fn: (s: SocialState) => SocialState): string | null => {
    try {
      write(fn(read()));
      return null;
    } catch (e) {
      if (e instanceof PermissionError) return e.message;
      return 'Something went wrong. Your change was not saved.';
    }
  }, []);
  return { state, run };
}
