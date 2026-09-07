'use client';

import type {
  SavedMember, SavedStory, Contribution, LoadedPhoto,
} from '@/lib/familyStore';
import type { FlowState } from '@/components/FlowProvider';

/**
 * Demo / Test Mode (#6-#8). A fully client-side sample family so the whole
 * product can be explored end-to-end WITHOUT a real account or backend — it
 * never reads or writes Supabase, only this in-browser store, and it is clearly
 * marked in the UI. Never a production data bypass: it exposes only fake data.
 *
 * Enable with enterDemo(); the flag lives in localStorage (client) and a cookie
 * (so middleware lets protected pages render). Reset with resetDemo().
 */

const FLAG = 'ank-demo';
const STORE = 'ank-demo-store';
export const DEMO_FAMILY_ID = 'demo-family';
export const DEMO_PROFILE_ID = 'demo-me';

export function isDemo(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return localStorage.getItem(FLAG) === '1';
  } catch {
    return false;
  }
}

export function enterDemo() {
  try {
    localStorage.setItem(FLAG, '1');
    // Cookie so server middleware lets protected routes through in demo.
    document.cookie = `${FLAG}=1; path=/; max-age=86400; SameSite=Lax`;
    if (!localStorage.getItem(STORE)) localStorage.setItem(STORE, JSON.stringify(seed()));
  } catch {
    /* ignore */
  }
}

export function exitDemo() {
  try {
    localStorage.removeItem(FLAG);
    document.cookie = `${FLAG}=; path=/; max-age=0`;
  } catch {
    /* ignore */
  }
}

export function resetDemo() {
  try {
    localStorage.setItem(STORE, JSON.stringify(seed()));
  } catch {
    /* ignore */
  }
}

// ── Store shape ─────────────────────────────────────────────────────────────
interface DemoMemberRow extends SavedMember {
  story: SavedStory;
}
interface DemoStore {
  familyName: string;
  design: string;
  members: DemoMemberRow[];
  contributions: Contribution[];
  photos: LoadedPhoto[];
}

function read(): DemoStore {
  try {
    const raw = localStorage.getItem(STORE);
    if (raw) return JSON.parse(raw) as DemoStore;
  } catch {
    /* ignore */
  }
  const s = seed();
  try {
    localStorage.setItem(STORE, JSON.stringify(s));
  } catch {
    /* ignore */
  }
  return s;
}

function write(s: DemoStore) {
  try {
    localStorage.setItem(STORE, JSON.stringify(s));
  } catch {
    /* ignore */
  }
}

// ── Public accessors used by familyStore short-circuits ─────────────────────
export const demo = {
  familyName: () => read().familyName,
  members: (): SavedMember[] => read().members.map(({ story, ...m }) => m),
  memberStory: (id: string): { member: SavedMember; story: SavedStory } | null => {
    const row = read().members.find((m) => m.id === id);
    if (!row) return null;
    const { story, ...member } = row;
    return { member, story };
  },
  contributions: (opts?: { status?: string; profileId?: string }): Contribution[] =>
    read().contributions.filter(
      (c) =>
        (!opts?.status || c.status === opts.status) &&
        (!opts?.profileId || c.profile_id === opts.profileId),
    ),
  photos: (): LoadedPhoto[] => read().photos,
  updateMember: (id: string, patch: Partial<SavedMember>) => {
    const s = read();
    s.members = s.members.map((m) => (m.id === id ? { ...m, ...patch } : m));
    write(s);
  },
  deleteMember: (id: string) => {
    const s = read();
    s.members = s.members.filter((m) => m.id !== id);
    write(s);
  },
  // Persist a member created through the full /begin flow (or the AI assistant).
  saveMember: (state: FlowState): string => {
    const s = read();
    const id = `demo-${Date.now()}`;
    const chapter = state.chapter;
    s.members.push({
      id,
      full_name: state.name || 'A family member',
      birth_year: state.year || null,
      hometown: state.town || null,
      known_for: state.known || null,
      relationship_status: state.relationshipStatus || null,
      relationship: state.who || null,
      social_links: state.socials ?? {},
      photo_url: state.photo || null,
      role: 'contributor',
      is_admin: false,
      story: {
        written_version: chapter?.bodyParagraphs.join('\n\n') ?? null,
        raw_answers: { answers: state.answers, milestones: state.milestones, known: state.known },
        tags: chapter?.tags ?? [],
        portrait_quote: chapter?.quote ?? null,
        language: state.language || 'en',
        versions: chapter ? { full: chapter } : {},
      },
    });
    write(s);
    return id;
  },
  addMember: (name: string, relationship: string): string => {
    const s = read();
    const id = `demo-${Date.now()}`;
    s.members.push({
      id, full_name: name, birth_year: null, hometown: null, known_for: null,
      relationship_status: null, relationship, social_links: {}, photo_url: null,
      role: 'contributor', is_admin: false,
      story: { written_version: null, raw_answers: null, tags: [], portrait_quote: null, language: 'en', versions: {} },
    });
    write(s);
    return id;
  },
  addContribution: (profileId: string, author: string, body: string) => {
    const s = read();
    s.contributions.push({
      id: `demo-c-${Date.now()}`, profile_id: profileId, author_name: author,
      kind: 'testimonial', body, status: 'pending', created_at: new Date(0).toISOString(),
    });
    write(s);
  },
  setContributionStatus: (id: string, status: Contribution['status']) => {
    const s = read();
    s.contributions = s.contributions.map((c) => (c.id === id ? { ...c, status } : c));
    write(s);
  },
  saveFamilyName: (name: string) => {
    const s = read();
    s.familyName = name;
    write(s);
  },
  futureMessages: () => [
    { id: 'demo-fm1', recipient_description: 'My granddaughter Aanya', unlock_condition: 'Opens on her 18th birthday', unlock_date: null },
    { id: 'demo-fm2', recipient_description: 'Priya', unlock_condition: 'Opens on her wedding day', unlock_date: null },
  ],
};

// ── The seed: a realistic Indian sample family ──────────────────────────────
function story(
  answers: Record<string, string>,
  written: string,
  tags: string[],
  quote: string,
): SavedStory {
  const paragraphs = written.split(/\n\n+/).filter(Boolean);
  return {
    written_version: written,
    raw_answers: { answers, milestones: [], known: answers.knownfor ?? '' },
    tags,
    portrait_quote: quote,
    language: 'en',
    // Populate the "full" version so the chapter renders in the profile tabs.
    versions: { full: { bodyParagraphs: paragraphs, tags, quote, timeline: [] } },
  };
}

function seed(): DemoStore {
  return {
    familyName: 'The Sharma Family',
    design: 'heritage',
    members: [
      {
        id: 'demo-me', full_name: 'Arjun Sharma', birth_year: '1988', hometown: 'Delhi',
        known_for: 'keeping everyone connected', relationship_status: 'Married', relationship: 'myself',
        social_links: { linkedin: 'linkedin.com/in/arjunsharma', instagram: '@arjun.sharma' },
        photo_url: null, role: 'owner', is_admin: true,
        story: story(
          { oneword: 'Dependable', knownfor: 'keeping everyone connected', work: 'Software engineer in Bangalore', values: 'Family first, and never stop learning', q_three_words: 'calm, curious, loyal' },
          'Arjun grew up in Delhi in a home always full of cousins and conversation. Today he is the one who keeps the family threads tied together — the group calls, the reunions, the quiet check-ins.',
          ['connector', 'engineer', 'steady'],
          'Family is the one project that is never finished — and worth every hour.',
        ),
      },
      {
        id: 'demo-dadi', full_name: 'Kamala Devi Sharma', birth_year: '1938', hometown: 'Varanasi',
        known_for: 'her kitchen and her prayers', relationship_status: 'Widowed', relationship: 'grandparent',
        social_links: {}, photo_url: null, role: 'contributor', is_admin: false,
        story: story(
          { oneword: 'Devoted', knownfor: 'her kitchen and her prayers', birthplace: 'A narrow lane near the ghats of Varanasi', work: 'She raised seven children and fed half the mohalla', values: 'Feed anyone who comes to your door', proud: 'That no one ever left her home hungry', memory: 'The smell of her kachoris on Diwali morning', q_food: 'Aloo kachori', q_festival: 'Diwali', q_advice: 'Keep your heart bigger than your worries' },
          'Kamala Devi was born in a narrow lane near the ghats of Varanasi in 1938. She raised seven children and, it was said, fed half the neighbourhood besides. Her kitchen was the true temple of the house — the place where every festival began and every worry was quietly dissolved in the steam of chai.',
          ['matriarch', 'devoted', 'generous'],
          'Feed anyone who comes to your door — you never know whose blessing it is.',
        ),
      },
      {
        id: 'demo-papa', full_name: 'Rajesh Sharma', birth_year: '1961', hometown: 'Delhi',
        known_for: 'his integrity and his terrible jokes', relationship_status: 'Married', relationship: 'father',
        social_links: { facebook: 'facebook.com/rajesh.sharma' }, photo_url: null, role: 'contributor', is_admin: false,
        story: story(
          { oneword: 'Principled', knownfor: 'his integrity and his terrible jokes', work: 'A schoolteacher for 34 years in Delhi', education: 'The village school, then Delhi University on a scholarship', values: 'An honest rupee is worth more than a dishonest lakh', unique: 'He remembered every student he ever taught', achievement: 'Built the family home brick by brick' },
          'Rajesh Sharma taught mathematics in a Delhi government school for thirty-four years. Thousands of students passed through his classroom, and he claimed — with a straight face — to remember every one. He built the family home slowly, brick by honest brick, and filled it with the worst jokes anyone had ever heard.',
          ['teacher', 'principled', 'devoted'],
          'An honest rupee is worth more than a dishonest lakh.',
        ),
      },
      {
        id: 'demo-mummy', full_name: 'Sunita Sharma', birth_year: '1965', hometown: 'Jaipur',
        known_for: 'her strength and her sarees', relationship_status: 'Married', relationship: 'mother',
        social_links: { instagram: '@sunita.sharma' }, photo_url: null, role: 'contributor', is_admin: false,
        story: story(
          { oneword: 'Resilient', knownfor: 'her strength and her sarees', birthplace: 'Jaipur, the pink city', work: 'Ran a small tailoring business from home', values: 'Stand tall, and dress like it', memory: 'Teaching all the cousins to fly kites on Makar Sankranti', q_hobby: 'Collecting handloom sarees', q_travel: 'Rishikesh' },
          'Sunita came to Delhi from Jaipur when she married, carrying a suitcase of handloom sarees and a fierce independence. She built a small tailoring business from the front room and, on Makar Sankranti, taught every cousin in the family how to cut a rival kite from the sky.',
          ['resilient', 'creative', 'warm'],
          'Stand tall — and dress like it.',
        ),
      },
      {
        id: 'demo-behen', full_name: 'Priya Sharma', birth_year: '1992', hometown: 'Delhi',
        known_for: 'being the brave one', relationship_status: 'Single', relationship: 'sister',
        social_links: { linkedin: 'linkedin.com/in/priyasharma', x: '@priyawrites' }, photo_url: null, role: 'contributor', is_admin: false,
        story: story(
          { oneword: 'Fearless', knownfor: 'being the brave one', work: 'A journalist in Mumbai', values: 'Ask the question no one else will', q_book: 'The God of Small Things', q_dream_dest: 'Reporting from Ladakh' },
          'Priya was the first in the family to leave for Mumbai alone, at twenty-two, with a notebook and no plan. She became a journalist because, as she put it, someone in the family had to ask the questions everyone else was too polite to.',
          ['fearless', 'sharp', 'kind'],
          'Ask the question no one else will.',
        ),
      },
    ],
    contributions: [
      { id: 'demo-c1', profile_id: 'demo-dadi', author_name: 'Rajesh Sharma', kind: 'testimonial', body: 'Amma could stretch one pot of dal to feed anyone who walked in. I never understood how, and I never went hungry.', status: 'approved', created_at: new Date(0).toISOString() },
      { id: 'demo-c2', profile_id: 'demo-dadi', author_name: 'Priya Sharma', kind: 'testimonial', body: 'Dadi taught me to make kachoris the winter before she passed. I still hear her voice: "gently, beta, the dough can feel if you are angry."', status: 'approved', created_at: new Date(0).toISOString() },
      { id: 'demo-c3', profile_id: 'demo-papa', author_name: 'Arjun Sharma', kind: 'testimonial', body: 'Papa marked our exam papers stricter than the school did. It felt cruel then. It feels like love now.', status: 'pending', created_at: new Date(0).toISOString() },
    ],
    photos: [],
  };
}
