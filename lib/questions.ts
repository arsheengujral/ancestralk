/**
 * The onboarding questionnaire (redesigned per feedback):
 *  - very specific, simple, quick questions (answerable in ~5 seconds)
 *  - multiple-choice wherever possible, max 5 options, always with a
 *    "type your own" fallback
 *  - deeper questions so family learn about each other, feeding the life story
 *
 * Answers are stored in flow state under `answers`, keyed by `id`, and passed to
 * the story generator.
 */

export interface Question {
  id: string;
  label: string;
  hint?: string;
  type: 'choice' | 'text';
  options?: string[]; // choice: up to 5 quick options
  multi?: boolean; // choice: allow selecting more than one
  voice?: boolean; // text: offer voice input
  placeholder?: string;
}

export const QUESTIONS: Question[] = [
  {
    id: 'oneword',
    label: 'In one word, how would you describe them?',
    type: 'choice',
    options: ['Kind', 'Strong', 'Funny', 'Wise', 'Generous'],
  },
  {
    id: 'knownfor',
    label: 'What were they best known for in the family?',
    hint: 'Choose any that fit',
    type: 'choice',
    multi: true,
    options: ['Their cooking', 'Their stories', 'Always helping', 'Their advice', 'Their humour'],
  },
  {
    id: 'birthplace',
    label: 'Where were they born?',
    type: 'text',
    voice: true,
    placeholder: 'Town, city, or village…',
  },
  {
    id: 'grewup',
    label: 'Where did they grow up?',
    type: 'text',
    voice: true,
    placeholder: 'If different from where they were born…',
  },
  {
    id: 'education',
    label: 'What was their education or schooling?',
    type: 'text',
    voice: true,
    placeholder: 'School, college, a trade they trained in…',
  },
  {
    id: 'work',
    label: 'What did they mainly do?',
    type: 'choice',
    options: ['Homemaker', 'Teacher', 'Farmer', 'Ran a business', 'Healthcare'],
  },
  {
    id: 'values',
    label: 'What values did they live by?',
    hint: 'Choose any that fit',
    type: 'choice',
    multi: true,
    options: ['Honesty', 'Family first', 'Hard work', 'Generosity', 'Faith'],
  },
  {
    id: 'unique',
    label: 'What makes them unique?',
    hint: 'Choose any that fit',
    type: 'choice',
    multi: true,
    options: ['Their humour', 'Their kindness', 'Their resilience', 'Their creativity', 'Their wisdom'],
  },
  {
    id: 'proud',
    label: 'What are people most proud of about them?',
    type: 'text',
    voice: true,
    placeholder: 'The thing the family is proudest of…',
  },
  {
    id: 'achievement',
    label: 'What is their biggest achievement?',
    type: 'text',
    voice: true,
    placeholder: 'Big or small — what they achieved…',
  },
  {
    id: 'memory',
    label: 'A favourite memory with them',
    type: 'text',
    voice: true,
    placeholder: 'A moment you never want to forget…',
  },
];

/**
 * Quick one-line questions — small personal details that make a profile feel
 * alive and memorable. All optional; each is a short single-line answer, stored
 * in `answers` under its id and woven into the story.
 */
export interface QuickQuestion {
  id: string;
  label: string;
  placeholder?: string;
}

export const QUICK_QUESTIONS: QuickQuestion[] = [
  { id: 'q_three_words', label: 'Three words that describe them', placeholder: 'e.g. warm, stubborn, generous' },
  { id: 'q_smile', label: 'What always makes them smile?', placeholder: '…' },
  { id: 'q_grateful', label: 'What are they most grateful for?', placeholder: '…' },
  { id: 'q_food', label: 'Favourite food', placeholder: '…' },
  { id: 'q_song', label: 'Favourite song', placeholder: '…' },
  { id: 'q_movie', label: 'Favourite movie', placeholder: '…' },
  { id: 'q_show', label: 'Favourite TV show', placeholder: '…' },
  { id: 'q_book', label: 'Favourite book', placeholder: '…' },
  { id: 'q_cartoon', label: 'Favourite cartoon character', placeholder: '…' },
  { id: 'q_quote', label: 'Favourite quote or saying', placeholder: '…' },
  { id: 'q_festival', label: 'Favourite festival', placeholder: '…' },
  { id: 'q_hobby', label: 'Favourite hobby', placeholder: '…' },
  { id: 'q_travel', label: 'Favourite place they travelled', placeholder: '…' },
  { id: 'q_dream_dest', label: 'Dream destination', placeholder: '…' },
  { id: 'q_child_memory', label: 'Favourite childhood memory', placeholder: '…' },
  { id: 'q_life_lesson', label: 'Biggest life lesson', placeholder: '…' },
  { id: 'q_advice', label: 'One piece of advice for future generations', placeholder: '…' },
];

/** Social / web links a person can add to their profile (all optional). */
export interface SocialLink {
  id: string;
  label: string;
  icon: string; // tabler icon class
  placeholder: string;
}

export const SOCIAL_LINKS: SocialLink[] = [
  { id: 'linkedin', label: 'LinkedIn', icon: 'ti-brand-linkedin', placeholder: 'linkedin.com/in/…' },
  { id: 'instagram', label: 'Instagram', icon: 'ti-brand-instagram', placeholder: '@username' },
  { id: 'facebook', label: 'Facebook', icon: 'ti-brand-facebook', placeholder: 'facebook.com/…' },
  { id: 'x', label: 'X (Twitter)', icon: 'ti-brand-x', placeholder: '@username' },
  { id: 'youtube', label: 'YouTube', icon: 'ti-brand-youtube', placeholder: 'youtube.com/@…' },
  { id: 'website', label: 'Personal website', icon: 'ti-world', placeholder: 'https://…' },
  { id: 'other', label: 'Other link', icon: 'ti-link', placeholder: 'https://…' },
];

/** Milestone types for the timeline step (specific life events, not just dates). */
export const MILESTONE_TYPES = [
  'Birth',
  'School',
  'Graduation',
  'First job',
  'Marriage',
  'Children',
  'Career',
  'Started a business',
  'Retirement',
  'Award',
  'Major achievement',
  'Moved / migrated',
  'Other',
] as const;

export type MilestoneType = (typeof MILESTONE_TYPES)[number];

export interface Milestone {
  type: MilestoneType;
  year: string;
  detail: string;
}
