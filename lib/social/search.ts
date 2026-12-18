import { feedFor } from '@/lib/social/model';
import { contextOf, conversationsFor, messagesIn, type SocialState } from '@/lib/social/store';

export interface SearchablePerson { id: string; name: string; preferredName?: string; city?: string; country?: string; profession?: string; interests?: string[]; languages?: string[] }

export interface SearchResults {
  people: string[];
  posts: string[];
  messages: { conversationId: string; messageId: string }[];
}

/**
 * Family search that only looks at what the viewer may already see: posts via
 * the same visibility rules as the feed (audience, blocks, schedule, expiry),
 * and messages only in conversations the viewer belongs to.
 */
export function searchFamily(s: SocialState, me: string, people: SearchablePerson[], query: string): SearchResults {
  const q = query.trim().toLowerCase();
  if (q.length < 2) return { people: [], posts: [], messages: [] };
  const has = (...xs: (string | undefined)[]) => xs.some((x) => x?.toLowerCase().includes(q));
  const visible = feedFor(s.posts, me, contextOf(s));
  return {
    people: people.filter((p) => has(p.name, p.preferredName, p.city, p.country, p.profession, ...(p.interests ?? []), ...(p.languages ?? []))).map((p) => p.id),
    posts: visible.filter((p) => has(p.body, p.voice?.transcript, p.voice?.translation, ...p.comments.map((c) => c.body))).map((p) => p.id),
    messages: conversationsFor(s, me).flatMap((c) => messagesIn(s, me, c.id).filter((m) => !m.deletedAt && has(m.body)).map((m) => ({ conversationId: c.id, messageId: m.id }))),
  };
}
