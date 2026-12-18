/**
 * FICTIONAL seed content for the Sharma Family (demo mode + design previews).
 * Every post, comment, transcript and event is invented.
 */
import type { FeedPost, FamilyGroup, SocialContext } from '@/lib/social/model';

const H = 3600_000;
const D = 24 * H;
const iso = (now: number, offset: number) => new Date(now + offset).toISOString();

export const SAMPLE_GROUPS: FamilyGroup[] = [
  { id: 'g-cousins', name: 'Cousins', members: ['arjun', 'priya', 'rohan', 'meera'], admins: ['priya'] },
  { id: 'g-reunion', name: 'Lucknow reunion 2027', members: ['arjun', 'vikram', 'neha', 'rajesh', 'sunita', 'kavita', 'priya', 'rohan'], admins: ['vikram'] },
  { id: 'g-nanihaal', name: 'Nanihaal (Verma side)', members: ['arjun', 'priya', 'sunita', 'anil', 'shanti'], admins: ['sunita'] },
];

export function samplePosts(now = Date.now()): FeedPost[] {
  return [
    {
      id: 'p-reunion', authorId: 'vikram', kind: 'announcement', pinned: true, audience: 'family',
      body: 'Family reunion in Lucknow on 26 January! Sharma Sweets is closed for the day — the kitchen is ours. RSVP in the group so Neha can plan rooms.',
      createdAt: iso(now, -2 * D), reactions: { kamala: 'blessing', rajesh: 'love', priya: 'love', arjun: 'love', anil: 'hug' },
      comments: [
        { id: 'c1', authorId: 'priya', body: 'Booking flights from London tonight 🎉', createdAt: iso(now, -2 * D + 3 * H) },
        { id: 'c2', authorId: 'anil', body: 'Will try to come from Dubai with Nani’s favourite dates.', createdAt: iso(now, -2 * D + 5 * H) },
        { id: 'c3', authorId: 'vikram', parentId: 'c2', body: 'Bring two boxes, Mama. One for Nani, one for me.', createdAt: iso(now, -2 * D + 6 * H) },
      ],
    },
    {
      id: 'p-achaar', authorId: 'kamala', kind: 'voice', audience: 'family',
      body: 'Aam ka achaar — the way my mother taught me.',
      voice: {
        seconds: 94, language: 'Hindi', simulated: true,
        transcript: 'Pehle aam ko dhoop mein do din sukhana. Sarson ka tel garam karke thanda karna — yeh sabse zaroori hai. Methi, saunf, kalonji… aur thoda sa pyaar.',
        translation: 'First dry the mangoes in the sun for two days. Heat the mustard oil and let it cool — this is the most important part. Fenugreek, fennel, nigella seeds… and a little love.',
      },
      scenes: ['kitchen'], isMemory: true, tags: ['kamala'],
      createdAt: iso(now, -5 * H), reactions: { sunita: 'grateful', meera: 'love', arjun: 'grateful', priya: 'love', rohan: 'proud', neha: 'grateful' },
      comments: [
        { id: 'c4', authorId: 'meera', body: 'Dadi, I’m saving this. Anaya wants to help next summer!', createdAt: iso(now, -4 * H) },
        { id: 'c5', authorId: 'rohan', body: 'Can I put a version of this on the Sharma Sweets menu? 🙏', createdAt: iso(now, -3 * H) },
      ],
    },
    {
      id: 'p-rohan', authorId: 'rohan', kind: 'achievement', audience: 'family',
      body: 'Won second place at the Lucknow Young Pastry Chefs competition with a gulab-jamun cheesecake. Chacha says it’s “acceptable”. 😅',
      scenes: ['sweets'], createdAt: iso(now, -1 * D),
      reactions: { vikram: 'proud', neha: 'proud', arjun: 'proud', kamala: 'blessing', priya: 'laugh', rajesh: 'proud', kavita: 'proud' },
      comments: [{ id: 'c6', authorId: 'kamala', body: 'Bahut badhiya beta. Next time bring one for Dadi.', createdAt: iso(now, -20 * H) }],
    },
    {
      id: 'p-poll', authorId: 'neha', kind: 'poll', audience: 'group', groupId: 'g-reunion',
      body: 'Reunion dinner menu — which sweet should Rohan make for the 26th?',
      poll: [
        { id: 'o1', label: 'Gulab-jamun cheesecake', voters: ['priya', 'arjun'] },
        { id: 'o2', label: 'Classic jalebi (Chacha’s recipe)', voters: ['vikram', 'rajesh', 'kavita'] },
        { id: 'o3', label: 'Dadi’s besan laddoo', voters: ['sunita'] },
      ],
      createdAt: iso(now, -9 * H), reactions: { rohan: 'laugh' }, comments: [],
    },
    {
      id: 'p-london', authorId: 'priya', kind: 'photo', audience: 'family',
      body: 'First snow in London this winter. Called Nani on video so she could see it — she asked if I’m wearing two sweaters. (I am.)',
      scenes: ['city'], createdAt: iso(now, -2 * D - 4 * H),
      reactions: { shanti: 'hug', sunita: 'hug', anil: 'laugh', arjun: 'love' }, comments: [],
    },
    {
      id: 'p-garden', authorId: 'rajesh', kind: 'photo', audience: 'family',
      body: 'The tulsi survived another Delhi winter. Sunita says it’s her doing. Let the record show I watered it.',
      scenes: ['garden'], createdAt: iso(now, -3 * D),
      reactions: { sunita: 'laugh', kamala: 'blessing', priya: 'laugh' },
      comments: [{ id: 'c7', authorId: 'sunita', body: 'Ocimum tenuiflorum. And yes, it was me.', createdAt: iso(now, -3 * D + 2 * H) }],
    },
    {
      id: 'p-cousins', authorId: 'priya', kind: 'text', audience: 'group', groupId: 'g-cousins',
      body: 'Secret plan: let’s make Dadi a “90 Reasons We Love You” book for her birthday in March. Who’s in?',
      createdAt: iso(now, -6 * H), reactions: { arjun: 'love', rohan: 'love', meera: 'love' },
      comments: [{ id: 'c8', authorId: 'arjun', body: 'In. I’ll start collecting voice notes from everyone.', createdAt: iso(now, -5 * H) }],
    },
    {
      id: 'p-update', authorId: 'arjun', kind: 'update24h', audience: 'family',
      body: 'Anaya just declared that dinosaurs and Dadi are her two favourite things. In that order.',
      createdAt: iso(now, -2 * H), expiresAt: iso(now, 22 * H),
      reactions: { kamala: 'laugh', meera: 'love' }, comments: [],
    },
  ];
}

export function sampleContext(now = Date.now()): SocialContext {
  return { now, groups: SAMPLE_GROUPS, blocks: [], mutes: {}, admins: ['arjun', 'vikram'] };
}

export const ON_THIS_DAY = {
  year: 2016,
  text: 'Ten years ago today: Dada ji’s last kite-flying Sankranti on the Varanasi rooftop.',
  scene: 'kite' as const,
};

export const UPCOMING = [
  { id: 'e1', kind: 'birthday', personId: 'sunita', label: 'Mummy’s birthday', when: 'Sunday, 21 Dec' },
  { id: 'e2', kind: 'anniversary', personId: 'vikram', label: 'Vikram & Neha — 30th anniversary', when: '2 Jan' },
  { id: 'e3', kind: 'event', personId: 'vikram', label: 'Lucknow reunion', when: '26 Jan' },
];
